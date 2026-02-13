"""
OpenCV DNN face detector — replaces dlib from original repo.

Uses the SSD face detection model with a ResNet-10 backbone.
Model files must be placed in backend/face_models/:
  - deploy.prototxt
  - res10_300x300_ssd_iter_140000_fp16.caffemodel
"""

import logging
import os
from dataclasses import dataclass
from typing import Optional

import cv2
import numpy as np
from PIL import Image

logger = logging.getLogger(__name__)

# Resolve paths relative to this file
_BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_FACE_MODELS_DIR = os.path.join(_BASE_DIR, "face_models")
_PROTOTXT = os.path.join(_FACE_MODELS_DIR, "deploy.prototxt")
_CAFFEMODEL = os.path.join(_FACE_MODELS_DIR, "res10_300x300_ssd_iter_140000_fp16.caffemodel")

# Minimum confidence to consider a detection valid
FACE_CONFIDENCE_THRESHOLD = 0.5


@dataclass
class BoundingBox:
    """Face bounding box coordinates."""
    x1: int
    y1: int
    x2: int
    y2: int
    confidence: float


class FaceDetector:
    """OpenCV DNN-based face detector."""

    def __init__(self):
        self.net = None
        self._loaded = False

    def load(self) -> None:
        """Load the Caffe face detection model."""
        if not os.path.isfile(_PROTOTXT):
            raise FileNotFoundError(
                f"Face model prototxt not found: {_PROTOTXT}\n"
                "Download deploy.prototxt and place in backend/face_models/"
            )
        if not os.path.isfile(_CAFFEMODEL):
            raise FileNotFoundError(
                f"Face model weights not found: {_CAFFEMODEL}\n"
                "Download res10_300x300_ssd_iter_140000_fp16.caffemodel "
                "and place in backend/face_models/"
            )

        self.net = cv2.dnn.readNetFromCaffe(_PROTOTXT, _CAFFEMODEL)
        logger.info("[FACE_DETECTOR] OpenCV DNN face detector loaded.")
        self._loaded = True

    @property
    def is_loaded(self) -> bool:
        return self._loaded

    def detect_faces(self, image: np.ndarray) -> list[BoundingBox]:
        """
        Detect faces in a BGR numpy image.

        Args:
            image: BGR numpy array (h, w, 3), as OpenCV reads it.

        Returns:
            List of BoundingBox for each detected face, sorted by confidence desc.
        """
        if not self._loaded:
            raise RuntimeError("Face detector not loaded. Call load() first.")

        h, w = image.shape[:2]

        # Create blob: resize to 300x300, scale by 1.0, mean subtraction
        blob = cv2.dnn.blobFromImage(
            cv2.resize(image, (300, 300)), 1.0, (300, 300),
            (104.0, 177.0, 123.0)
        )
        self.net.setInput(blob)
        detections = self.net.forward()

        boxes = []
        for i in range(detections.shape[2]):
            confidence = float(detections[0, 0, i, 2])
            if confidence < FACE_CONFIDENCE_THRESHOLD:
                continue

            x1 = max(0, int(detections[0, 0, i, 3] * w))
            y1 = max(0, int(detections[0, 0, i, 4] * h))
            x2 = min(w, int(detections[0, 0, i, 5] * w))
            y2 = min(h, int(detections[0, 0, i, 6] * h))

            boxes.append(BoundingBox(x1=x1, y1=y1, x2=x2, y2=y2,
                                     confidence=confidence))

        # Sort by confidence descending
        boxes.sort(key=lambda b: b.confidence, reverse=True)
        return boxes

    def crop_face(
        self,
        image: np.ndarray,
        box: BoundingBox,
        scale: float = 1.3,
    ) -> Optional[Image.Image]:
        """
        Crop a face region from a BGR image, with bounding box scaling.

        Matches the get_boundingbox() scaling from the original dlib-based repo.

        Args:
            image: BGR numpy array.
            box: Face bounding box.
            scale: Scale factor to enlarge the crop (default 1.3, matching repo).

        Returns:
            PIL Image of the cropped face, or None if crop is invalid.
        """
        h, w = image.shape[:2]

        # Calculate center and size
        cx = (box.x1 + box.x2) // 2
        cy = (box.y1 + box.y2) // 2
        face_w = box.x2 - box.x1
        face_h = box.y2 - box.y1
        size = int(max(face_w, face_h) * scale)

        # Calculate crop coordinates (square crop centered on face)
        x1 = max(0, cx - size // 2)
        y1 = max(0, cy - size // 2)
        x2 = min(w, x1 + size)
        y2 = min(h, y1 + size)

        if x2 - x1 < 10 or y2 - y1 < 10:
            return None

        crop = image[y1:y2, x1:x2]
        # Convert BGR → RGB for PIL
        crop_rgb = cv2.cvtColor(crop, cv2.COLOR_BGR2RGB)
        return Image.fromarray(crop_rgb)

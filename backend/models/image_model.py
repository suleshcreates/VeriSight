"""
HuggingFace SigLIP Vision Transformer wrapper for deepfake image detection.

Model: prithivMLmods/deepfake-detector-model-v1
Base: google/siglip2-base-patch16-512
"""

import logging
from typing import Optional

import torch
from PIL import Image
# from transformers import AutoImageProcessor, SiglipForImageClassification -- Removed to fix import error

logger = logging.getLogger(__name__)


class ImageModel:
    """Wrapper around HuggingFace image classification models."""

    # Updated to user-requested model
    MODEL_NAME = "dima806/deepfake_vs_real_image_detection"

    def __init__(self):
        self.pipe = None
        self._loaded = False

    def load(self) -> None:
        """Load the image classification pipeline from HuggingFace."""
        logger.info(f"[IMAGE_MODEL] Loading {self.MODEL_NAME}...")
        try:
            # Use high-level pipeline for architecture agnosticism
            from transformers import pipeline
            self.pipe = pipeline("image-classification", model=self.MODEL_NAME)
            self._loaded = True
            logger.info(f"[IMAGE_MODEL] Successfully loaded {self.MODEL_NAME}.")
        except Exception as e:
            logger.error(f"[IMAGE_MODEL] Failed to load model: {e}")
            raise

    @property
    def is_loaded(self) -> bool:
        return self._loaded

    def predict(self, image: Image.Image) -> dict:
        """
        Run inference on a single PIL image.

        Returns:
            {
                "fake_score": float (0-1),
                "real_score": float (0-1),
                "label": "fake" or "real"
            }
        """
        if not self._loaded:
            raise RuntimeError("Model not loaded. Call load() first.")

        # Pipeline handles preprocessing (resizing, normalization)
        results = self.pipe(image)
        # Result format: [{'label': 'REAL', 'score': 0.9}, {'label': 'FAKE', 'score': 0.1}]
        
        fake_score = 0.0
        real_score = 0.0

        # Parse generic labels
        for r in results:
            label = r["label"].upper()
            score = r["score"]
            if "FAKE" in label or "DEEPFAKE" in label:
                fake_score = score
            elif "REAL" in label:
                real_score = score
        
        # Fallback if only one label is returned
        if fake_score == 0.0 and real_score > 0:
            fake_score = 1.0 - real_score
        elif real_score == 0.0 and fake_score > 0:
            real_score = 1.0 - fake_score

        verdict = "fake" if fake_score > real_score else "real"
        
        if fake_score == 0.0 and real_score == 0.0:
            logger.warning(f"[IMAGE_MODEL] Could not parse labels from results: {results}")

        return {
            "fake_score": round(fake_score, 4),
            "real_score": round(real_score, 4),
            "label": verdict,
        }

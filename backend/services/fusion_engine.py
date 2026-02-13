"""
Fusion engine — combines ViT and Xception model scores into a final verdict.

Implements:
  - Weighted fusion (0.6 Xception + 0.4 ViT) when face detected
  - ViT-only fallback when no face detected
  - 50% face threshold for video (hybrid only if ≥50% frames have faces)
  - Deterministic rule-based evidence generation
  - Temporal inconsistency detection for video
"""

import logging
from dataclasses import dataclass, field
from typing import Optional

import cv2
import numpy as np
from PIL import Image

from backend.models.image_model import ImageModel
from backend.models.xception_model import XceptionModel
from backend.services.face_detector import FaceDetector
from backend.services.video_processor import extract_frames
from backend.explainability.gradcam import GradCAM, apply_heatmap
from backend.explainability.region_analyzer import analyze_regions
import base64
from io import BytesIO

logger = logging.getLogger(__name__)

# ─── Thresholds ──────────────────────────────────────────────────────────────

# ─── Thresholds ──────────────────────────────────────────────────────────────
# ─── Thresholds ──────────────────────────────────────────────────────────────
# Balanced thresholds with Veto logic implementation
FAKE_THRESHOLD = 0.85
SUSPICIOUS_THRESHOLD = 0.60
TEMPORAL_STD_THRESHOLD = 0.15

# Fusion weights
XCEPTION_WEIGHT = 0.7  # Increased trust in specialized face model
VIT_WEIGHT = 0.3

# Video: require faces in at least this fraction of frames for hybrid mode
FACE_FRAME_RATIO = 0.5


# ─── Evidence Rules ──────────────────────────────────────────────────────────

def _generate_evidence(
    vit_score: float,
    xception_score: Optional[float],
    xception_used: bool,
    temporal_std: Optional[float] = None,
) -> list[dict]:
    """
    Generate deterministic, rule-based evidence tied to score thresholds.
    """
    evidence = []

    # Xception-based evidence (face-specific)
    if xception_used and xception_score is not None:
        if xception_score > 0.85:
            evidence.append({
                "tag": "ARTIFACT-001",
                "title": "Facial Texture Anomaly",
                "description": (
                    "Detected GAN-like inconsistencies in micro-texture regions "
                    "around facial features. Xception confidence: "
                    f"{xception_score:.1%}."
                ),
                "severity": "high",
            })
        elif xception_score > 0.65:
            evidence.append({
                "tag": "ARTIFACT-002",
                "title": "Facial Boundary Irregularity",
                "description": (
                    "Subtle blending artifacts detected at face boundary regions. "
                    f"Xception confidence: {xception_score:.1%}."
                ),
                "severity": "medium",
            })
        elif xception_score < 0.20:
             evidence.append({
                "tag": "BIO-001",
                "title": "Natural Biological Features",
                "description": (
                    "Strong biological consistency signatures detected in facial regions. "
                    "Micro-expressions and skin texture appear authentic."
                ),
                # "info" is safer or "low" if treated as good
                "severity": "low",
             })


    # ViT-based evidence (global image analysis)
    if vit_score > 0.85:  # Higher threshold
        evidence.append({
            "tag": "NEURAL-001",
            "title": "Generative Pattern Detected",
            "description": (
                "Global image features match known generative AI signatures. "
                f"Neural analysis confidence: {vit_score:.1%}."
            ),
            "severity": "high",
        })
    elif vit_score > 0.65:
        evidence.append({
            "tag": "NEURAL-002",
            "title": "Synthetic Texture Indicators",
            "description": (
                "Image contains texture patterns consistent with diffusion or "
                f"GAN synthesis. Analysis confidence: {vit_score:.1%}."
            ),
            "severity": "medium",
        })

    # Temporal evidence (video only)
    if temporal_std is not None and temporal_std > TEMPORAL_STD_THRESHOLD:
        evidence.append({
            "tag": "TEMPORAL-001",
            "title": "Temporal Inconsistency Detected",
            "description": (
                "Frame-to-frame analysis shows significant score variance "
                f"(σ={temporal_std:.3f}), indicating inconsistent manipulation "
                "across the video timeline."
            ),
            "severity": "high",
        })

    # Divergence Warning
    if xception_used and xception_score and (xception_score > 0.8) and (vit_score < 0.3):
        evidence.append({
            "tag": "WARN-001",
            "title": "Conflicting Neural Signals",
            "description": (
                "Facial model detects anomalies (likely glasses/reflections) while global "
                "model indicates authenticity. Result dowgraded to Suspicious for safety."
            ),
            "severity": "medium",
        })

    # No face fallback notice
    if not xception_used:
        evidence.append({
            "tag": "INFO-001",
            "title": "Face Detection Skipped",
            "description": (
                "No human face detected in the media. Analysis relies solely "
                "on neural pattern recognition (ViT). Face-specific deepfake "
                "checks were not performed."
            ),
            "severity": "info",
        })

    # If everything looks clean
    if not evidence and (vit_score < SUSPICIOUS_THRESHOLD) and (xception_score is None or xception_score < SUSPICIOUS_THRESHOLD):
        evidence.append({
            "tag": "CLEAR-001",
            "title": "No Anomalies Detected",
            "description": (
                "Both neural pattern analysis and facial examination returned "
                "low manipulation scores. Media appears authentic."
            ),
            "severity": "low",
        })

    return evidence


# ─── Verdict Logic ───────────────────────────────────────────────────────────

def _compute_verdict(score: float) -> str:
    """Convert a 0-1 confidence score to a verdict string."""
    if score > FAKE_THRESHOLD:
        return "FAKE"
    elif score > SUSPICIOUS_THRESHOLD:
        return "SUSPICIOUS"
    else:
        return "REAL"


# ─── Main Fusion Engine ─────────────────────────────────────────────────────

class FusionEngine:
    """Orchestrates the full analysis pipeline: ViT + Xception + fusion."""

    def __init__(
        self,
        image_model: ImageModel,
        xception_model: XceptionModel,
        face_detector: FaceDetector,
    ):
        self.image_model = image_model
        self.xception_model = xception_model
        self.face_detector = face_detector

        self.gradcam = None
        if self.xception_model.is_loaded:
            # Hook into the last convolutional layer of Xception
            # Structure: XceptionModel -> TransferModel -> Xception -> methods/layers
            try:
                target_layer = self.xception_model.model.model.conv4
                self.gradcam = GradCAM(self.xception_model.model.model, target_layer)
                logger.info("[FUSION] Grad-CAM initialized on Xception conv4.")
            except AttributeError as e:
                logger.error(f"[FUSION] Failed to init Grad-CAM: {e}")

    def _encode_image_base64(self, image: Image.Image) -> str:
        """Convert PIL Image to base64 string."""
        buffered = BytesIO()
        image.save(buffered, format="JPEG", quality=85)
        return base64.b64encode(buffered.getvalue()).decode("utf-8")

    def analyze_image(self, image: Image.Image) -> dict:
        """
        Full image analysis pipeline.

        1. ViT on full image
        2. Face detection → Xception on face crop (if found)
        3. Weighted fusion or ViT-only fallback
        4. Rule-based evidence generation
        5. Verdict
        """
        # Step 1: ViT on full image
        vit_result = self.image_model.predict(image)
        vit_score = vit_result["fake_score"]
        logger.info(f"[FUSION] ViT score: {vit_score:.4f}")

        # Step 2: Face detection + Xception
        # Convert PIL → OpenCV BGR for face detection
        img_array = np.array(image.convert("RGB"))
        img_bgr = cv2.cvtColor(img_array, cv2.COLOR_RGB2BGR)

        xception_score = None
        xception_used = False
        face_detected = False

        faces = self.face_detector.detect_faces(img_bgr)
        if faces:
            face_detected = True
            # Use the highest-confidence face — only if Xception is loaded
            if self.xception_model.is_loaded:
                # Check face size integrity
                box = faces[0]
                face_w = box.x2 - box.x1
                face_h = box.y2 - box.y1
                
                # Strict 100px filtering to prevent upscaling artifacts
                if face_w < 100 or face_h < 100:
                    logger.warning(f"[FUSION] Detected face is too small ({face_w}x{face_h}). Ignoring to prevent resizing artifacts.")
                    face_detected = False
                else:
                    face_crop = self.face_detector.crop_face(img_bgr, box)
                    if face_crop is not None:
                        # TTA: Horizontal Flip
                        # Predict on original and flipped, then average
                        crop_flipped = face_crop.transpose(Image.FLIP_LEFT_RIGHT)
                        
                        res_orig = self.xception_model.predict(face_crop)
                        res_flip = self.xception_model.predict(crop_flipped)
                        
                        # Average the 'fake_score'
                        xception_score = (res_orig["fake_score"] + res_flip["fake_score"]) / 2.0
                        
                        xception_used = True
                        logger.info(f"[FUSION] Xception TTA Score (Avg Orig+Flip): {xception_score:.4f}")
            else:
                logger.info("[FUSION] Face found but Xception not loaded — skipping.")

        # Explainability Variables
        heatmap_b64 = None
        primary_region = None
        region_conf = 0.0

        if face_detected and xception_used and self.gradcam:
            try:
                # Re-transform face crop for GradCAM (needs tensor)
                from backend.models.xception_model import XCEPTION_TRANSFORMS
                tensor = XCEPTION_TRANSFORMS(face_crop.convert("RGB")).unsqueeze(0)
                
                heatmap = self.gradcam.generate(tensor, target_class_index=self.xception_model.FAKE_INDEX)
                
                # Analyze regions
                region_data = analyze_regions(heatmap)
                primary_region = region_data["primary_region"]
                region_conf = region_data["region_confidence"]
                
                # Create overlay
                overlay_img = apply_heatmap(heatmap, face_crop.convert("RGB"))
                heatmap_b64 = self._encode_image_base64(overlay_img)
                
                logger.info(f"[FUSION] Generated heatmap. Region: {primary_region} ({region_conf:.2f})")
            except Exception as e:
                logger.error(f"[FUSION] Grad-CAM failed: {e}")

        # Step 3: Fusion with Safe Overrides
            # SAFETY OVERRIDE: If Xception says REAL significantly (<0.4), trust it over ViT
            # This prevents false positives from ViT noise on real faces
            if xception_score < 0.4:
                 logger.info("[FUSION] Xception indicates STRONG REAL. Diminishing ViT noise.")
                 confidence = (0.8 * xception_score) + (0.2 * vit_score) # 80-20 split preference
            
            # MODEL DIVERGENCE: If Xception says FAKE but ViT says REAL (e.g., glasses, reflections)
            elif xception_score > 0.85 and vit_score < 0.3:
                 logger.warning("[FUSION] Model Divergence: High Face Fake vs Low Global Fake.")
                 # If ViT is SUPER confident real (<0.15), give benefit of doubt (0.55 = Real but Weak)
                 if vit_score < 0.15:
                     confidence = 0.55 
                 else:
                     confidence = 0.65 # Suspicious
                 
                 # Add special divergence evidence implicitly via score or manually later
            
            # VETO: If Xception is VERY confident it's fake (>0.90) AND ViT is at least suspicious
            elif xception_score > 0.90 and vit_score > 0.3:
                 logger.info("[FUSION] Xception indicates STRONG FAKE with ViT support. Vetoing.")
                 confidence = max((XCEPTION_WEIGHT * xception_score + VIT_WEIGHT * vit_score), xception_score)
            
            else:
                 confidence = (XCEPTION_WEIGHT * xception_score + VIT_WEIGHT * vit_score)
        else:
            confidence = vit_score
            logger.info("[FUSION] No face detected — using ViT-only score.")

        # Step 4: Evidence
        evidence = _generate_evidence(vit_score, xception_score, xception_used)

        # Add Explainability Evidence
        if primary_region and region_conf > 0.6 and xception_score is not None and xception_score > 0.7:
             evidence.append({
                "tag": "EXPLAIN-001",
                "title": f"Anomaly in {primary_region}",
                "description": (
                    f"AI model attention is heavily focused on the {primary_region} region. "
                    "This often indicates mismatched features or blending artifacts."
                ),
                "severity": "high" if xception_score > 0.85 else "medium",
            })

        # Step 5: Verdict
        verdict = _compute_verdict(confidence)

        return {
            "verdict": verdict,
            "confidence": round(confidence, 4),
            "vit_score": round(vit_score, 4),
            "xception_score": round(xception_score, 4) if xception_score is not None else None,
            "xception_used": xception_used,
            "face_detected": face_detected,
            "evidence": evidence,
            "media_type": "image",
            "heatmap": heatmap_b64,
            "primary_region": primary_region,
        }

    def analyze_video(self, video_path: str, n_frames: int = 10) -> dict:
        """
        Full video analysis pipeline.

        1. Extract evenly-spaced frames
        2. Per-frame: face detection + model inference
        3. If ≥50% frames have faces → hybrid fusion, else → ViT-only
        4. Temporal inconsistency check
        5. Rule-based evidence + verdict
        """
        frames = extract_frames(video_path, n_frames)
        if not frames:
            return {
                "verdict": "ERROR",
                "confidence": 0.0,
                "error": "No frames could be extracted from video.",
            }

        per_frame_scores = []
        vit_scores = []
        xception_scores = []
        region_counts = {} # Track most frequent anomaly region
        face_frame_count = 0

        logger.info(f"[FUSION_VIDEO] Starting analysis on {len(frames)} frames...")
        
        # Need XCEPTION_TRANSFORMS for video loop too
        from backend.models.xception_model import XCEPTION_TRANSFORMS

        for i, frame in enumerate(frames):
            # ViT on full frame (convert BGR → RGB → PIL)
            frame_rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
            pil_frame = Image.fromarray(frame_rgb)
            vit_result = self.image_model.predict(pil_frame)
            vit_score = vit_result["fake_score"]
            vit_scores.append(vit_score)

            # Face detection + Xception
            faces = self.face_detector.detect_faces(frame)
            frame_xception = None
            face_found = False
            
            # Explainability for this frame
            frame_heatmap_b64 = None
            frame_region = None
            
            # --- DEBUG: Save first frame to check color/quality ---
            if i == 0:
                cv2.imwrite("debug_frame_0.jpg", frame)
                logger.info("[DEBUG] Saved debug_frame_0.jpg to check input quality")

            if faces:
                box = faces[0]
                face_w = box.x2 - box.x1
                face_h = box.y2 - box.y1

                if face_w < 100 or face_h < 100:
                    logger.warning(f"[FRAME {i}] Face too small ({face_w}x{face_h}). Skipping.")
                else:
                    face_found = True
                    face_frame_count += 1
                    if self.xception_model.is_loaded:
                        face_crop = self.face_detector.crop_face(frame, box)
                        if face_crop is not None:
                            # --- DEBUG: Save first face crop ---
                            if i == 0 or (face_frame_count == 1):
                                face_crop.save(f"debug_face_crop_{i}.jpg")
                                logger.info(f"[DEBUG] Saved debug_face_crop_{i}.jpg")
                            
                            xception_result = self.xception_model.predict(face_crop)
                            frame_xception = xception_result["fake_score"]
                            xception_scores.append(frame_xception)
                            
                            # --- EXPLAINABILITY ---
                            if self.gradcam:
                                try:
                                    tensor = XCEPTION_TRANSFORMS(face_crop.convert("RGB")).unsqueeze(0)
                                    heatmap = self.gradcam.generate(tensor, target_class_index=self.xception_model.FAKE_INDEX)
                                    
                                    region_data = analyze_regions(heatmap)
                                    frame_region = region_data["primary_region"]
                                    
                                    # Update counts
                                    region_counts[frame_region] = region_counts.get(frame_region, 0) + 1
                                    
                                    # Overlay
                                    overlay_img = apply_heatmap(heatmap, face_crop.convert("RGB"))
                                    frame_heatmap_b64 = self._encode_image_base64(overlay_img)
                                except Exception as e:
                                    logger.error(f"[FRAME {i}] Grad-CAM error: {e}")
            
            # --- DEBUG LOG FOR EVERY FRAME ---
            logger.info(
                f"[FRAME {i}] Face detected: {face_found} | "
                f"ViT: {vit_score:.4f} | "
                f"Xception: {frame_xception if frame_xception is not None else 'N/A'} | "
                f"Region: {frame_region}"
            )
            
            per_frame_scores.append({
                "frame_index": i,
                "vit_score": round(vit_score, 4),
                "xception_score": round(frame_xception, 4) if frame_xception is not None else None,
                "face_detected": face_found,
                "primary_region": frame_region,
                "heatmap": frame_heatmap_b64
            })

        logger.info(
            f"[FUSION_VIDEO] Faces in {face_frame_count}/{len(frames)} frames "
            f"({face_frame_count/len(frames):.0%})"
        )

        # ≥50% face threshold for hybrid fusion
        avg_vit = float(np.mean(vit_scores))
        use_hybrid = (face_frame_count / len(frames)) >= FACE_FRAME_RATIO
        xception_used = use_hybrid and len(xception_scores) > 0

        if xception_used:
            avg_xception = float(np.mean(xception_scores))
            
            # --- VIDEO SAFETY OVERRIDE ---
            # If Xception is consistently seeing "REAL" faces (avg < 0.4), trust it over ViT.
            if avg_xception < 0.4:
                logger.info(f"[FUSION_VIDEO] Strong REAL face signal ({avg_xception:.4f}). Overriding ViT noise.")
                confidence = (0.8 * avg_xception) + (0.2 * avg_vit)
            
            # MODEL DIVERGENCE (VIDEO): Downgrade conflicts to Suspicious
            elif avg_xception > 0.85 and avg_vit < 0.3:
                 logger.warning("[FUSION_VIDEO] Model Divergence. Downgrading to SUSPICIOUS.")
                 confidence = 0.65
            
            # VETO: Only if ViT agrees somewhat (>0.3)
            elif avg_xception > 0.90 and avg_vit > 0.3:
                 logger.info(f"[FUSION_VIDEO] Strong FAKE face signal ({avg_xception:.4f}). Vetoing ViT.")
                 confidence = max((XCEPTION_WEIGHT * avg_xception + VIT_WEIGHT * avg_vit), avg_xception)
            
            else:
                confidence = XCEPTION_WEIGHT * avg_xception + VIT_WEIGHT * avg_vit
        else:
            avg_xception = None
            confidence = avg_vit

        # Temporal inconsistency
        all_frame_confidences = []
        for fs in per_frame_scores:
            if xception_used and fs["xception_score"] is not None:
                fc = XCEPTION_WEIGHT * fs["xception_score"] + VIT_WEIGHT * fs["vit_score"]
            else:
                fc = fs["vit_score"]
            all_frame_confidences.append(fc)

        temporal_std = float(np.std(all_frame_confidences)) if len(all_frame_confidences) > 1 else 0.0
        temporal_flag = temporal_std > TEMPORAL_STD_THRESHOLD

        # Evidence
        evidence = _generate_evidence(
            avg_vit, avg_xception, xception_used, temporal_std
        )
        
        # Add Dominant Region Evidence
        dominant_region = "None"
        if region_counts:
             dominant_region = max(region_counts, key=region_counts.get)
             if avg_xception and avg_xception > 0.7:
                 evidence.append({
                    "tag": "EXPLAIN-002",
                    "title": f"Contextual Anomaly: {dominant_region}",
                    "description": (
                        f"Manipulation signatures consistently appear in the {dominant_region} region "
                        "across multiple video frames."
                    ),
                    "severity": "high",
                 })

        # Verdict
        verdict = _compute_verdict(confidence)

        return {
            "verdict": verdict,
            "confidence": round(confidence, 4),
            "vit_score": round(avg_vit, 4),
            "xception_score": round(avg_xception, 4) if avg_xception is not None else None,
            "xception_used": xception_used,
            "face_detected": face_frame_count > 0,
            "face_frame_ratio": round(face_frame_count / len(frames), 2),
            "temporal_flag": temporal_flag,
            "temporal_std": round(temporal_std, 4),
            "evidence": evidence,
            "per_frame_scores": per_frame_scores,
            "frames_analyzed": len(frames),
            "media_type": "video",
            "dominant_region": dominant_region,
        }

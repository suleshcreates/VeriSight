
import logging
from typing import Dict, Any
from PIL import Image
from transformers import pipeline

logger = logging.getLogger(__name__)

class HuggingFaceModel:
    """
    Wrapper for Hugging Face image classification models.
    Default: dima806/deepfake_vs_real_image_detection
    """

    def __init__(self, model_name: str = "dima806/deepfake_vs_real_image_detection"):
        self.model_name = model_name
        self.pipe = None
        self._loaded = False

    def load(self) -> None:
        """Load the generic image classification pipeline."""
        logger.info(f"[HF_MODEL] Loading {self.model_name}...")
        try:
            self.pipe = pipeline("image-classification", model=self.model_name)
            self._loaded = True
            logger.info(f"[HF_MODEL] Successfully loaded {self.model_name}.")
        except Exception as e:
            logger.error(f"[HF_MODEL] Failed to load model: {e}")
            raise

    @property
    def is_loaded(self) -> bool:
        return self._loaded

    def predict(self, image: Image.Image) -> Dict[str, Any]:
        """
        Run inference on a PIL image.
        Returns:
            {
                "fake_score": float (0-1),
                "real_score": float (0-1),
                "label": "fake" or "real"
            }
        """
        if not self._loaded:
            raise RuntimeError("Model not loaded. Call load() first.")

        # Pipeline handles preprocessing
        results = self.pipe(image)
        # Result format: [{'label': 'REAL', 'score': 0.9}, {'label': 'FAKE', 'score': 0.1}]
        
        fake_score = 0.0
        real_score = 0.0

        for r in results:
            label = r["label"].upper()
            score = r["score"]
            if "FAKE" in label or "DEEPFAKE" in label:
                fake_score = score
            elif "REAL" in label:
                real_score = score
        
        # Fallback if binary softmax logic isn't clean (some pipelines return only top-1)
        # But image-classification usually returns all if not specified otherwise? 
        # Actually default pipeline returns list.
        
        # If we only got one label, infer the other
        if fake_score == 0.0 and real_score > 0:
            fake_score = 1.0 - real_score
        elif real_score == 0.0 and fake_score > 0:
            real_score = 1.0 - fake_score

        verdict = "fake" if fake_score > real_score else "real"

        return {
            "fake_score": round(fake_score, 4),
            "real_score": round(real_score, 4),
            "label": verdict
        }

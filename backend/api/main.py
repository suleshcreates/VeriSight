"""
VERISIGHT Forensic Engine — FastAPI Backend

Serves two AI models (SigLIP ViT + Xception CNN) for deepfake detection.
Models are loaded once at startup as global singletons.

Usage:
    cd backend
    uvicorn api.main:app --host 0.0.0.0 --port 8000 --reload
"""

import logging
import os
import sys
import tempfile
import time
from contextlib import asynccontextmanager

import torch
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from PIL import Image

# Ensure backend package is importable
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from backend.models.image_model import ImageModel
from backend.models.xception_model import XceptionModel
from backend.services.face_detector import FaceDetector
from backend.services.fusion_engine import FusionEngine

# ─── Logging ─────────────────────────────────────────────────────────────────

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(name)s] %(levelname)s: %(message)s",
)
logger = logging.getLogger("verisight")

# ─── Configuration ───────────────────────────────────────────────────────────

BACKEND_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WEIGHTS_DIR = os.path.join(BACKEND_DIR, "weights")
XCEPTION_WEIGHTS = os.path.join(WEIGHTS_DIR, "ffpp_c23.pth")

ALLOWED_IMAGE_TYPES = {"image/jpeg", "image/png", "image/webp"}
ALLOWED_VIDEO_TYPES = {"video/mp4", "video/avi", "video/quicktime", "video/x-msvideo"}
MAX_FILE_SIZE = 50 * 1024 * 1024  # 50MB

# ─── Global model instances ─────────────────────────────────────────────────

image_model = ImageModel()
xception_model = XceptionModel()
face_detector = FaceDetector()
fusion_engine: FusionEngine = None  # type: ignore


# ─── Lifespan (startup / shutdown) ──────────────────────────────────────────

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Load all models before accepting requests."""
    global fusion_engine

    # RAM safety: limit CPU threads
    torch.set_num_threads(2)
    logger.info(f"[STARTUP] torch.num_threads set to {torch.get_num_threads()}")

    try:
        # Load ViT (will download on first run ~400MB)
        image_model.load()

        # Load Xception (requires weights file)
        if os.path.isfile(XCEPTION_WEIGHTS):
            xception_model.load(XCEPTION_WEIGHTS)
        else:
            logger.warning(
                f"[STARTUP] Xception weights not found at {XCEPTION_WEIGHTS}. "
                "Xception model will not be available — ViT-only mode."
            )

        # Load face detector
        face_detector.load()

        # Create fusion engine
        fusion_engine = FusionEngine(image_model, xception_model, face_detector)

        logger.info("[STARTUP] All models loaded. Server is ready.")
    except Exception as e:
        logger.error(f"[STARTUP] Failed to load models: {e}")
        raise

    yield  # Server runs here

    logger.info("[SHUTDOWN] Cleaning up...")


# ─── FastAPI App ─────────────────────────────────────────────────────────────

app = FastAPI(
    title="VERISIGHT Forensic Engine",
    description="AI-powered deepfake detection API",
    version="4.2.1",
    lifespan=lifespan,
)

# CORS for local dev
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:8080",
        "http://localhost:5173",
        "http://127.0.0.1:8080",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ─── Endpoints ───────────────────────────────────────────────────────────────

@app.get("/health")
async def health_check():
    """Check server health and model load status."""
    return {
        "status": "ok",
        "models_loaded": {
            "vit": image_model.is_loaded,
            "xception": xception_model.is_loaded,
            "face_detector": face_detector.is_loaded,
        },
        "version": "4.2.1",
    }


@app.post("/analyze/image")
async def analyze_image(file: UploadFile = File(...)):
    """
    Analyze an uploaded image for deepfake indicators.

    Accepts: JPEG, PNG, WEBP (max 10MB)
    Returns: Verdict, confidence scores, and evidence.
    """
    if file.content_type not in ALLOWED_IMAGE_TYPES:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported image type: {file.content_type}. "
                   f"Accepted: {', '.join(ALLOWED_IMAGE_TYPES)}",
        )

    start_time = time.time()

    try:
        contents = await file.read()
        if len(contents) > MAX_FILE_SIZE:
            raise HTTPException(status_code=400, detail="File too large (max 50MB).")

        # Open image
        import io
        image = Image.open(io.BytesIO(contents))

        # Run analysis
        result = fusion_engine.analyze_image(image)
        result["processing_time"] = round(time.time() - start_time, 2)
        result["filename"] = file.filename

        logger.info(
            f"[ANALYZE_IMAGE] {file.filename}: "
            f"{result['verdict']} ({result['confidence']:.1%}) "
            f"in {result['processing_time']}s"
        )
        return result

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"[ANALYZE_IMAGE] Error processing {file.filename}: {e}")
        raise HTTPException(status_code=500, detail=f"Analysis failed: {str(e)}")


@app.post("/analyze/video")
async def analyze_video(file: UploadFile = File(...)):
    """
    Analyze an uploaded video for deepfake indicators.

    Accepts: MP4, AVI, MOV (max 50MB)
    Returns: Verdict, per-frame scores, temporal analysis, and evidence.
    """
    if file.content_type not in ALLOWED_VIDEO_TYPES:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported video type: {file.content_type}. "
                   f"Accepted: {', '.join(ALLOWED_VIDEO_TYPES)}",
        )

    start_time = time.time()
    tmp_path = None

    try:
        contents = await file.read()
        if len(contents) > MAX_FILE_SIZE:
            raise HTTPException(status_code=400, detail="File too large (max 50MB).")

        # Write to temp file (OpenCV needs a file path)
        suffix = os.path.splitext(file.filename or ".mp4")[1]
        with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
            tmp.write(contents)
            tmp_path = tmp.name

        # Run analysis
        result = fusion_engine.analyze_video(tmp_path, n_frames=10)
        result["processing_time"] = round(time.time() - start_time, 2)
        result["filename"] = file.filename

        logger.info(
            f"[ANALYZE_VIDEO] {file.filename}: "
            f"{result['verdict']} ({result['confidence']:.1%}) "
            f"in {result['processing_time']}s"
        )
        return result

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"[ANALYZE_VIDEO] Error processing {file.filename}: {e}")
        raise HTTPException(status_code=500, detail=f"Analysis failed: {str(e)}")
    finally:
        # Cleanup temp file
        if tmp_path and os.path.exists(tmp_path):
            os.unlink(tmp_path)

"""
Video frame extraction service.

Evenly samples N frames from a video file using OpenCV.
"""

import logging
from typing import Optional

import cv2
import numpy as np

logger = logging.getLogger(__name__)

DEFAULT_N_FRAMES = 10


def extract_frames(
    video_path: str,
    n_frames: int = DEFAULT_N_FRAMES,
) -> list[np.ndarray]:
    """
    Extract evenly-spaced frames from a video file.

    Args:
        video_path: Path to the video file.
        n_frames: Number of frames to extract (default 10).

    Returns:
        List of BGR numpy arrays (one per frame).
    """
    cap = cv2.VideoCapture(video_path)
    if not cap.isOpened():
        raise ValueError(f"Could not open video file: {video_path}")

    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    if total_frames <= 0:
        cap.release()
        raise ValueError(f"Video has no frames: {video_path}")

    # Clamp n_frames to total available
    n_frames = min(n_frames, total_frames)

    # Calculate evenly spaced frame indices
    if n_frames == 1:
        indices = [total_frames // 2]
    else:
        indices = [int(i * (total_frames - 1) / (n_frames - 1))
                   for i in range(n_frames)]

    frames = []
    for idx in indices:
        cap.set(cv2.CAP_PROP_POS_FRAMES, idx)
        ret, frame = cap.read()
        if ret and frame is not None:
            frames.append(frame)
        else:
            logger.warning(f"[VIDEO_PROC] Failed to read frame at index {idx}")

    cap.release()
    logger.info(f"[VIDEO_PROC] Extracted {len(frames)}/{n_frames} frames "
                f"from {total_frames} total.")
    return frames


def get_video_info(video_path: str) -> Optional[dict]:
    """Get basic video metadata."""
    cap = cv2.VideoCapture(video_path)
    if not cap.isOpened():
        return None

    info = {
        "total_frames": int(cap.get(cv2.CAP_PROP_FRAME_COUNT)),
        "fps": round(cap.get(cv2.CAP_PROP_FPS), 2),
        "width": int(cap.get(cv2.CAP_PROP_FRAME_WIDTH)),
        "height": int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT)),
    }
    duration = info["total_frames"] / info["fps"] if info["fps"] > 0 else 0
    info["duration_seconds"] = round(duration, 2)

    cap.release()
    return info

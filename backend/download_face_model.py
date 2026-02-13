"""
Download OpenCV DNN face detection model files.

Downloads:
  - deploy.prototxt
  - res10_300x300_ssd_iter_140000_fp16.caffemodel

Run: python backend/download_face_model.py
"""

import os
import urllib.request

BASE_URL = "https://raw.githubusercontent.com/opencv/opencv/master/samples/dnn/face_detector"
FACE_MODELS_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "face_models")

FILES = {
    "deploy.prototxt": f"https://raw.githubusercontent.com/opencv/opencv/4.x/samples/dnn/face_detector/deploy.prototxt",
    "res10_300x300_ssd_iter_140000_fp16.caffemodel": "https://github.com/opencv/opencv_3rdparty/raw/dnn_samples_face_detector_20180205_fp16/res10_300x300_ssd_iter_140000_fp16.caffemodel",
}


def download():
    os.makedirs(FACE_MODELS_DIR, exist_ok=True)

    for filename, url in FILES.items():
        filepath = os.path.join(FACE_MODELS_DIR, filename)
        if os.path.exists(filepath):
            print(f"  ✓ {filename} already exists.")
            continue

        print(f"  ↓ Downloading {filename}...")
        try:
            urllib.request.urlretrieve(url, filepath)
            size_mb = os.path.getsize(filepath) / (1024 * 1024)
            print(f"  ✓ {filename} ({size_mb:.1f} MB)")
        except Exception as e:
            print(f"  ✗ Failed to download {filename}: {e}")
            raise


if __name__ == "__main__":
    print("[VERISIGHT] Downloading OpenCV face detection model...\n")
    download()
    print("\n[VERISIGHT] Face model files ready.")

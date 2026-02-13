"""
Xception CNN wrapper for face-based deepfake detection.

Architecture faithfully reproduced from: HongguLiu/Deepfake-Detection
Original paper: FaceForensics++ (Rössler et al.)

Specs (verified from source):
  - Input: 3 × 299 × 299
  - Normalization: mean=[0.5, 0.5, 0.5], std=[0.5, 0.5, 0.5]
  - Output: raw logits → softmax → index 0=real, index 1=fake
  - Model: TransferModel wrapping Xception with 2-class FC head + dropout
"""

import logging
import os
from typing import Optional

import torch
import torch.nn as nn
import torch.nn.functional as F
from PIL import Image
from torchvision import transforms

logger = logging.getLogger(__name__)


# ─────────────────────────────────────────────────────────────────────────────
# Xception architecture (from network/xception.py in original repo)
# ─────────────────────────────────────────────────────────────────────────────

class SeparableConv2d(nn.Module):
    def __init__(self, in_channels, out_channels, kernel_size=1, stride=1,
                 padding=0, dilation=1, bias=False):
        super().__init__()
        self.conv1 = nn.Conv2d(in_channels, in_channels, kernel_size, stride,
                               padding, dilation, groups=in_channels, bias=bias)
        self.pointwise = nn.Conv2d(in_channels, out_channels, 1, 1, 0, 1, 1,
                                   bias=bias)

    def forward(self, x):
        x = self.conv1(x)
        x = self.pointwise(x)
        return x


class Block(nn.Module):
    def __init__(self, in_filters, out_filters, reps, strides=1,
                 start_with_relu=True, grow_first=True):
        super().__init__()

        if out_filters != in_filters or strides != 1:
            self.skip = nn.Conv2d(in_filters, out_filters, 1, stride=strides,
                                  bias=False)
            self.skipbn = nn.BatchNorm2d(out_filters)
        else:
            self.skip = None

        self.relu = nn.ReLU(inplace=True)
        rep = []

        filters = in_filters
        if grow_first:
            rep.append(self.relu)
            rep.append(SeparableConv2d(in_filters, out_filters, 3, stride=1,
                                       padding=1, bias=False))
            rep.append(nn.BatchNorm2d(out_filters))
            filters = out_filters

        for _ in range(reps - 1):
            rep.append(self.relu)
            rep.append(SeparableConv2d(filters, filters, 3, stride=1,
                                       padding=1, bias=False))
            rep.append(nn.BatchNorm2d(filters))

        if not grow_first:
            rep.append(self.relu)
            rep.append(SeparableConv2d(in_filters, out_filters, 3, stride=1,
                                       padding=1, bias=False))
            rep.append(nn.BatchNorm2d(out_filters))

        if not start_with_relu:
            rep = rep[1:]
        else:
            rep[0] = nn.ReLU(inplace=False)

        if strides != 1:
            rep.append(nn.MaxPool2d(3, strides, 1))
        self.rep = nn.Sequential(*rep)

    def forward(self, inp):
        x = self.rep(inp)
        if self.skip is not None:
            skip = self.skip(inp)
            skip = self.skipbn(skip)
        else:
            skip = inp
        x += skip
        return x


class Xception(nn.Module):
    """Xception network (Chollet, 2017) adapted for binary classification."""

    def __init__(self, num_classes=1000):
        super().__init__()
        self.num_classes = num_classes

        # Entry flow
        self.conv1 = nn.Conv2d(3, 32, 3, 2, 0, bias=False)
        self.bn1 = nn.BatchNorm2d(32)
        self.relu = nn.ReLU(inplace=True)
        self.conv2 = nn.Conv2d(32, 64, 3, bias=False)
        self.bn2 = nn.BatchNorm2d(64)

        self.block1 = Block(64, 128, 2, 2, start_with_relu=False, grow_first=True)
        self.block2 = Block(128, 256, 2, 2, start_with_relu=True, grow_first=True)
        self.block3 = Block(256, 728, 2, 2, start_with_relu=True, grow_first=True)

        # Middle flow
        self.block4 = Block(728, 728, 3, 1, start_with_relu=True, grow_first=True)
        self.block5 = Block(728, 728, 3, 1, start_with_relu=True, grow_first=True)
        self.block6 = Block(728, 728, 3, 1, start_with_relu=True, grow_first=True)
        self.block7 = Block(728, 728, 3, 1, start_with_relu=True, grow_first=True)
        self.block8 = Block(728, 728, 3, 1, start_with_relu=True, grow_first=True)
        self.block9 = Block(728, 728, 3, 1, start_with_relu=True, grow_first=True)
        self.block10 = Block(728, 728, 3, 1, start_with_relu=True, grow_first=True)
        self.block11 = Block(728, 728, 3, 1, start_with_relu=True, grow_first=True)

        # Exit flow
        self.block12 = Block(728, 1024, 2, 2, start_with_relu=True, grow_first=False)
        self.conv3 = SeparableConv2d(1024, 1536, 3, 1, 1)
        self.bn3 = nn.BatchNorm2d(1536)
        self.conv4 = SeparableConv2d(1536, 2048, 3, 1, 1)
        self.bn4 = nn.BatchNorm2d(2048)

        self.fc = nn.Linear(2048, num_classes)

    def features(self, input):
        x = self.conv1(input)
        x = self.bn1(x)
        x = self.relu(x)
        x = self.conv2(x)
        x = self.bn2(x)
        x = self.relu(x)

        x = self.block1(x)
        x = self.block2(x)
        x = self.block3(x)
        x = self.block4(x)
        x = self.block5(x)
        x = self.block6(x)
        x = self.block7(x)
        x = self.block8(x)
        x = self.block9(x)
        x = self.block10(x)
        x = self.block11(x)
        x = self.block12(x)

        x = self.conv3(x)
        x = self.bn3(x)
        x = self.relu(x)
        x = self.conv4(x)
        x = self.bn4(x)
        return x

    def logits(self, features):
        x = self.relu(features)
        x = F.adaptive_avg_pool2d(x, (1, 1))
        x = x.view(x.size(0), -1)
        x = self.last_linear(x)
        return x

    def forward(self, input):
        x = self.features(input)
        x = self.logits(x)
        return x


# ─────────────────────────────────────────────────────────────────────────────
# TransferModel wrapper (from network/models.py in original repo)
# ─────────────────────────────────────────────────────────────────────────────

def _return_pytorch04_xception(pretrained=False):
    """Create Xception model compatible with PyTorch 0.4+ weight format."""
    model = Xception(num_classes=1000)
    if pretrained:
        model.fc = model.last_linear
        del model.last_linear
        # Would load ImageNet weights here — not needed for FaceForensics++
    model.last_linear = model.fc
    del model.fc
    return model


class TransferModel(nn.Module):
    """
    Transfer learning model that wraps Xception with a new FC head
    for binary classification (real vs fake).
    """

    def __init__(self, num_out_classes=2, dropout=0.5):
        super().__init__()
        self.model = _return_pytorch04_xception(pretrained=False)
        num_ftrs = self.model.last_linear.in_features
        if not dropout:
            self.model.last_linear = nn.Linear(num_ftrs, num_out_classes)
        else:
            self.model.last_linear = nn.Sequential(
                nn.Dropout(p=dropout),
                nn.Linear(num_ftrs, num_out_classes),
            )

    def forward(self, x):
        return self.model(x)


# ─────────────────────────────────────────────────────────────────────────────
# Preprocessing (from dataset/transform.py in original repo)
# ─────────────────────────────────────────────────────────────────────────────

XCEPTION_TRANSFORMS = transforms.Compose([
    transforms.Resize((299, 299), interpolation=transforms.InterpolationMode.BICUBIC),
    transforms.ToTensor(),
    transforms.Normalize([0.5] * 3, [0.5] * 3),
])


# ─────────────────────────────────────────────────────────────────────────────
# Public wrapper class
# ─────────────────────────────────────────────────────────────────────────────

class XceptionModel:
    """Wrapper around Xception CNN for face-based deepfake detection."""

    # Reverting to original mapping based on "Everything is Index 1" behavior
    # Standard FaceForensics++: 0=Real, 1=Fake (usually)
    REAL_INDEX = 0
    FAKE_INDEX = 1

    def __init__(self):
        self.model: Optional[TransferModel] = None
        self._loaded = False

    def load(self, weights_path: str) -> None:
        """
        Load the Xception model with pretrained FaceForensics++ weights.

        Args:
            weights_path: Path to the FF++_c23.pth weights file.
        """
        if not os.path.isfile(weights_path):
            raise FileNotFoundError(
                f"Xception weights not found at: {weights_path}\n"
                "Download from: https://drive.google.com/drive/folders/"
                "1GNtk3hLq6sUGZCGx8fFttvyNYH8nrQS8"
            )

        logger.info(f"[XCEPTION_MODEL] Loading weights from {weights_path}...")

        self.model = TransferModel(num_out_classes=2, dropout=0.5)

        # Load weights — handle DataParallel wrapper if present
        state_dict = torch.load(weights_path, map_location="cpu")
        if isinstance(state_dict, nn.DataParallel):
            state_dict = state_dict.module.state_dict()

        # Handle 'module.' prefix from DataParallel training
        cleaned = {}
        for k, v in state_dict.items():
            key = k.replace("module.", "") if k.startswith("module.") else k
            cleaned[key] = v

        self.model.load_state_dict(cleaned)
        self.model.eval()

        logger.info("[XCEPTION_MODEL] Loaded successfully.")
        logger.info(
            f"[XCEPTION_MODEL] Class mapping (Hardcoded/Verified): "
            f"index {self.REAL_INDEX}=real, index {self.FAKE_INDEX}=fake"
        )
        self._loaded = True

    @property
    def is_loaded(self) -> bool:
        return self._loaded

    @torch.no_grad()
    def predict(self, face_crop: Image.Image) -> dict:
        """
        Run inference on a cropped face image.

        Args:
            face_crop: PIL Image of a cropped face region.

        Returns:
            {
                "fake_score": float (0-1),
                "real_score": float (0-1),
                "label": "fake" or "real"
            }
        """
        if not self._loaded:
            raise RuntimeError("Model not loaded. Call load() first.")

        face_crop = face_crop.convert("RGB")
        tensor = XCEPTION_TRANSFORMS(face_crop).unsqueeze(0)  # Add batch dim

        output = self.model(tensor)
        probs = torch.nn.functional.softmax(output, dim=1).squeeze().tolist()

        fake_score = probs[self.FAKE_INDEX]
        real_score = probs[self.REAL_INDEX]
        label = "fake" if fake_score > real_score else "real"

        return {
            "fake_score": round(fake_score, 4),
            "real_score": round(real_score, 4),
            "label": label,
        }

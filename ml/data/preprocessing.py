"""
Config-driven preprocessing & DICOM windowing utilities shared across ML and Backend.

Implements:
- Brain MRI 125x125 grayscale /255 (AlShehri 5-block CNN) and 224x224 RGB ImageNet
- Chest X-Ray aspect-preserving resize with padding, optional CLAHE, 224x224 3-channel
- CT DICOM HU rescale slope/intercept + lung window (-600, 1500) and mediastinal window (40, 400)
"""
from __future__ import annotations

from pathlib import Path
from typing import Tuple

import cv2
import numpy as np
import pydicom
from PIL import Image, ImageOps


def load_ct_dicom_windowed(
    path: Path,
    window_center: float = -600.0,
    window_width: float = 1500.0,
) -> np.ndarray:
    """
    Read a CT DICOM slice, apply RescaleSlope/RescaleIntercept when native HU,
    and apply window level/width to return uint8 2D grayscale array.
    Handles secondary captures (RescaleIntercept == 0 and non-negative unsigned range)
    gracefully via percentile clipping.
    """
    ds = pydicom.dcmread(str(path))
    arr = ds.pixel_array.astype(np.float32)
    slope = float(getattr(ds, "RescaleSlope", 1.0) or 1.0)
    intercept = float(getattr(ds, "RescaleIntercept", 0.0) or 0.0)
    photometric = str(getattr(ds, "PhotometricInterpretation", "MONOCHROME2")).upper()

    if intercept < 0:
        hu = arr * slope + intercept
        lo = window_center - window_width / 2.0
        hi = window_center + window_width / 2.0
        norm = np.clip((hu - lo) / max(hi - lo, 1e-6), 0.0, 1.0)
    else:
        # Secondary capture or already-windowed scan (e.g. PACSGEAR)
        p1, p99 = np.percentile(arr, [1.0, 99.5])
        norm = np.clip((arr - p1) / max(p99 - p1, 1e-6), 0.0, 1.0)

    if photometric == "MONOCHROME1":
        norm = 1.0 - norm
    return (norm * 255.0).astype(np.uint8)


def load_image_pil(path: Path, ct_window: Tuple[float, float] = (-600.0, 1500.0)) -> Image.Image:
    """Load either standard raster image or DICOM into a PIL Image."""
    if path.suffix.lower() in {".dcm", ".dicom"}:
        arr = load_ct_dicom_windowed(path, window_center=ct_window[0], window_width=ct_window[1])
        return Image.fromarray(arr, mode="L")
    img = Image.open(path)
    img = ImageOps.exif_transpose(img)
    return img


def apply_clahe_gray(gray_arr: np.ndarray, clip_limit: float = 2.0, tile_grid: Tuple[int, int] = (8, 8)) -> np.ndarray:
    clahe = cv2.createCLAHE(clipLimit=clip_limit, tileGridSize=tile_grid)
    return clahe.apply(gray_arr)


def resize_aspect_pad(img: Image.Image, target_size: int, fill: int = 0) -> Image.Image:
    """Aspect-ratio preserving resize with symmetric zero padding to (target_size, target_size)."""
    w, h = img.size
    if w == target_size and h == target_size:
        return img
    scale = target_size / max(w, h)
    new_w = max(1, int(round(w * scale)))
    new_h = max(1, int(round(h * scale)))
    resized = img.resize((new_w, new_h), Image.Resampling.BILINEAR)
    canvas = Image.new(resized.mode, (target_size, target_size), color=fill)
    left = (target_size - new_w) // 2
    top = (target_size - new_h) // 2
    canvas.paste(resized, (left, top))
    return canvas


def preprocess_for_model(
    path: Path,
    *,
    task: str,
    input_size: int = 224,
    channels: int = 3,
    use_clahe: bool = False,
    aspect_pad: bool = True,
    normalization: str = "imagenet",
) -> np.ndarray:
    """
    Preprocess an image path into float32 numpy tensor of shape (C, H, W).
    """
    img = load_image_pil(path)
    if channels == 1:
        gray = img.convert("L")
        if use_clahe:
            gray = Image.fromarray(apply_clahe_gray(np.array(gray)), mode="L")
        if aspect_pad and task == "chest_xray":
            gray = resize_aspect_pad(gray, input_size, fill=0)
        else:
            gray = gray.resize((input_size, input_size), Image.Resampling.BILINEAR)
        arr = np.asarray(gray, dtype=np.float32) / 255.0
        return arr[np.newaxis, :, :]

    # 3-channel path
    gray = img.convert("L")
    if use_clahe:
        gray = Image.fromarray(apply_clahe_gray(np.array(gray)), mode="L")
    rgb = gray.convert("RGB") if task == "chest_xray" else img.convert("RGB")
    if aspect_pad and task == "chest_xray":
        rgb = resize_aspect_pad(rgb, input_size, fill=0)
    else:
        rgb = rgb.resize((input_size, input_size), Image.Resampling.BILINEAR)

    arr = np.asarray(rgb, dtype=np.float32) / 255.0
    if normalization == "imagenet":
        mean = np.array([0.485, 0.456, 0.406], dtype=np.float32)
        std = np.array([0.229, 0.224, 0.225], dtype=np.float32)
        arr = (arr - mean) / std
    return np.transpose(arr, (2, 0, 1))

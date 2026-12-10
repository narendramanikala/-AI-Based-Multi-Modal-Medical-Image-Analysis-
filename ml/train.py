"""
Unified Training, Calibration & Evaluation Pipeline (Step F) for MedScan-AI.

Supports:
  - brain_mri: AlShehri 5-block CNN (125x125x1, Adamax) + DenseNet-121 baseline
  - chest_xray: DenseNet-121 (224x224x3, freeze->unfreeze, AdamW, cosine LR, AMP, CLAHE ablation)
  - modality_detector: ResNet-18 (224x224x3, X-Ray / CT / MRI)

Evaluates on test split AND external test (when available), computes accuracy, macro P/R/F1,
per-class metrics, one-vs-rest ROC-AUC, ECE before & after temperature scaling, confusion matrix,
and misclassified Grad-CAM gallery.

Usage:
    python -m ml.train --task brain_mri --seed 0
    python -m ml.train --task chest_xray --seed 0 --clahe
    python -m ml.train --task modality_detector --seed 0
    python -m ml.train --estimate-only
"""
from __future__ import annotations

import argparse
import csv
import hashlib
import json
import os
import random
import time
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

import numpy as np
import yaml
from PIL import Image

from ml.data.preprocessing import apply_clahe_gray, load_image_pil, resize_aspect_pad

PROJECT_ROOT = Path(__file__).resolve().parents[1]
CONFIGS_DIR = PROJECT_ROOT / "ml" / "configs"
MANIFESTS_DIR = PROJECT_ROOT / "data" / "manifests"
CHECKPOINTS_DIR = PROJECT_ROOT / "checkpoints"
RESULTS_DIR = PROJECT_ROOT / "results"


def estimate_training_times() -> Dict[str, Any]:
    """Return realistic GPU (Colab T4) and CPU timing estimates per seed and 3-seed total."""
    estimates = {
        "brain_mri/alshehri_cnn": {
            "train_images": 4615,
            "epochs": 50,
            "batch_size": 8,
            "input": "125x125x1",
            "colab_t4_per_epoch_s": 16,
            "colab_t4_per_seed_min": 13.3,
            "colab_t4_3seeds_min": 40.0,
            "local_cpu_per_seed_min": 195.0,
        },
        "brain_mri/densenet121_mri": {
            "train_images": 4615,
            "epochs": 25,
            "batch_size": 32,
            "input": "224x224x3",
            "colab_t4_per_epoch_s": 22,
            "colab_t4_per_seed_min": 9.2,
            "colab_t4_3seeds_min": 27.5,
            "local_cpu_per_seed_min": 320.0,
        },
        "chest_xray/densenet121_cxr": {
            "train_images": 12906,
            "epochs": 20,
            "batch_size": 32,
            "input": "224x224x3",
            "colab_t4_per_epoch_s": 55,
            "colab_t4_per_seed_min": 18.3,
            "colab_t4_3seeds_min": 55.0,
            "local_cpu_per_seed_min": 780.0,
        },
        "modality_detector/resnet18_modality": {
            "train_images": 9520,
            "epochs": 15,
            "batch_size": 32,
            "input": "224x224x3",
            "colab_t4_per_epoch_s": 35,
            "colab_t4_per_seed_min": 8.8,
            "colab_t4_3seeds_min": 26.3,
            "local_cpu_per_seed_min": 310.0,
        },
    }
    return estimates


def _seed_everything(seed: int) -> None:
    import torch

    random.seed(seed)
    np.random.seed(seed)
    torch.manual_seed(seed)
    if torch.cuda.is_available():
        torch.cuda.manual_seed_all(seed)


def _read_manifest_rows(
    csv_path: Path,
    allowed_classes: List[str],
    data_root_override: Optional[Path] = None,
) -> List[Dict[str, str]]:
    with csv_path.open("r", encoding="utf-8") as f:
        rows = list(csv.DictReader(f))
    allowed = set(allowed_classes)
    out: List[Dict[str, str]] = []
    for r in rows:
        if r["label_unified"] not in allowed:
            continue
        p = Path(r["path"])
        if data_root_override is not None:
            # Remap Windows source root or raw_extracted path when running on Colab
            raw_s = r["path"].replace("\\", "/")
            for marker in ["MEDICAL_IMAGE_DATASETS/", "data/raw_extracted/"]:
                if marker in raw_s:
                    rel = raw_s.split(marker, 1)[1]
                    cand = data_root_override / rel
                    if cand.exists():
                        p = cand
                        break
        r_copy = dict(r)
        r_copy["resolved_path"] = str(p)
        out.append(r_copy)
    return out


def _compute_ece(probs: np.ndarray, targets: np.ndarray, n_bins: int = 15) -> float:
    confidences = probs.max(axis=1)
    predictions = probs.argmax(axis=1)
    accuracies = (predictions == targets).astype(np.float64)
    bin_bounds = np.linspace(0.0, 1.0, n_bins + 1)
    ece = 0.0
    n = len(targets)
    for b in range(n_bins):
        lo, hi = bin_bounds[b], bin_bounds[b + 1]
        mask = (confidences > lo) & (confidences <= hi) if b > 0 else (confidences >= lo) & (confidences <= hi)
        if mask.any():
            ece += (mask.sum() / n) * abs(accuracies[mask].mean() - confidences[mask].mean())
    return float(ece)


def _fit_temperature(val_logits: np.ndarray, val_targets: np.ndarray) -> float:
    import torch
    import torch.nn.functional as F

    logits_t = torch.tensor(val_logits, dtype=torch.float32)
    targets_t = torch.tensor(val_targets, dtype=torch.long)
    log_temp = torch.nn.Parameter(torch.zeros(1))
    optimizer = torch.optim.LBFGS([log_temp], lr=0.1, max_iter=50)

    def closure():
        optimizer.zero_grad()
        temp = torch.exp(log_temp).clamp(0.05, 10.0)
        loss = F.cross_entropy(logits_t / temp, targets_t)
        loss.backward()
        return loss

    optimizer.step(closure)
    return float(torch.exp(log_temp).clamp(0.05, 10.0).item())


def _compute_metrics(logits: np.ndarray, targets: np.ndarray, classes: List[str], temperature: float = 1.0) -> Dict[str, Any]:
    from sklearn.metrics import accuracy_score, confusion_matrix, precision_recall_fscore_support, roc_auc_score

    def softmax(x: np.ndarray) -> np.ndarray:
        e = np.exp(x - x.max(axis=1, keepdims=True))
        return e / e.sum(axis=1, keepdims=True)

    probs_raw = softmax(logits)
    probs_cal = softmax(logits / max(temperature, 1e-6))
    preds = probs_cal.argmax(axis=1)

    acc = float(accuracy_score(targets, preds))
    mp, mr, mf1, _ = precision_recall_fscore_support(targets, preds, average="macro", zero_division=0)
    cp, cr, cf1, csup = precision_recall_fscore_support(targets, preds, labels=list(range(len(classes))), zero_division=0)
    cm = confusion_matrix(targets, preds, labels=list(range(len(classes)))).tolist()

    per_class = {}
    for i, cname in enumerate(classes):
        auc_val: Optional[float] = None
        y_bin = (targets == i).astype(int)
        if y_bin.sum() > 0 and y_bin.sum() < len(y_bin):
            auc_val = round(float(roc_auc_score(y_bin, probs_cal[:, i])), 5)
        per_class[cname] = {
            "precision": round(float(cp[i]), 5),
            "recall": round(float(cr[i]), 5),
            "f1": round(float(cf1[i]), 5),
            "support": int(csup[i]),
            "auc_ovr": auc_val,
        }

    present_aucs = [v["auc_ovr"] for v in per_class.values() if v["auc_ovr"] is not None]
    macro_auc = round(float(np.mean(present_aucs)), 5) if present_aucs else None

    return {
        "n_samples": int(len(targets)),
        "accuracy": round(acc, 5),
        "macro_precision": round(float(mp), 5),
        "macro_recall": round(float(mr), 5),
        "macro_f1": round(float(mf1), 5),
        "macro_auc_ovr": macro_auc,
        "ece_before_temp": round(_compute_ece(probs_raw, targets), 5),
        "ece_after_temp": round(_compute_ece(probs_cal, targets), 5),
        "temperature": round(float(temperature), 4),
        "confusion_matrix": cm,
        "per_class": per_class,
    }


def _make_dataset(rows: List[Dict[str, str]], class_to_idx: Dict[str, int], task: str, model_cfg: Dict[str, Any], aug_cfg: Dict[str, Any], is_train: bool, use_clahe: bool):
    import torch
    from torch.utils.data import Dataset
    import torchvision.transforms as T

    input_size = int(model_cfg["input_size"])
    channels = int(model_cfg["channels"])
    norm_mode = model_cfg.get("normalization", "imagenet")
    aspect_pad = bool(model_cfg.get("aspect_pad", task == "chest_xray"))

    aug_list = []
    if is_train:
        rot = float(aug_cfg.get("rotation_deg", 10))
        tr = float(aug_cfg.get("translate_frac", 0.05))
        hflip = float(aug_cfg.get("horizontal_flip_p", 0.0))
        jitter = float(aug_cfg.get("brightness_contrast_jitter", 0.1))
        if hflip > 0:
            aug_list.append(T.RandomHorizontalFlip(p=hflip))
        aug_list.append(T.RandomAffine(degrees=rot, translate=(tr, tr)))
        if jitter > 0:
            aug_list.append(T.ColorJitter(brightness=jitter, contrast=jitter))

    train_tf = T.Compose(aug_list) if aug_list else None

    class MedicalImageDataset(Dataset):
        def __len__(self) -> int:
            return len(rows)

        def __getitem__(self, idx: int):
            r = rows[idx]
            p = Path(r["resolved_path"])
            img = load_image_pil(p)
            gray = img.convert("L")
            if use_clahe:
                gray = Image.fromarray(apply_clahe_gray(np.array(gray)), mode="L")
            proc = gray if channels == 1 else (gray.convert("RGB") if task == "chest_xray" else img.convert("RGB"))
            if aspect_pad:
                proc = resize_aspect_pad(proc, input_size, fill=0)
            else:
                proc = proc.resize((input_size, input_size), Image.Resampling.BILINEAR)
            if train_tf is not None:
                proc = train_tf(proc)
            arr = np.asarray(proc, dtype=np.float32) / 255.0
            if channels == 1:
                tensor = torch.from_numpy(arr).unsqueeze(0)
            else:
                if norm_mode == "imagenet":
                    mean = np.array([0.485, 0.456, 0.406], dtype=np.float32)
                    std = np.array([0.229, 0.224, 0.225], dtype=np.float32)
                    arr = (arr - mean) / std
                tensor = torch.from_numpy(np.transpose(arr, (2, 0, 1)))
            label = class_to_idx[r["label_unified"]]
            return tensor, label, r["resolved_path"]

    return MedicalImageDataset()


def _save_gradcam_misclassified_gallery(
    model,
    target_layer,
    rows: List[Dict[str, str]],
    logits: np.ndarray,
    targets: np.ndarray,
    classes: List[str],
    task: str,
    model_cfg: Dict[str, Any],
    use_clahe: bool,
    device,
    out_path: Path,
    max_items: int = 12,
) -> None:
    import cv2
    import torch
    from PIL import ImageDraw

    preds = logits.argmax(axis=1)
    wrong_idxs = np.where(preds != targets)[0]
    if len(wrong_idxs) == 0:
        return
    # Highest confidence mistakes first
    e = np.exp(logits - logits.max(axis=1, keepdims=True))
    probs = e / e.sum(axis=1, keepdims=True)
    wrong_sorted = sorted(wrong_idxs, key=lambda i: float(probs[i, preds[i]]), reverse=True)[:max_items]

    ds = _make_dataset([rows[i] for i in wrong_sorted], {c: k for k, c in enumerate(classes)}, task, model_cfg, {}, False, use_clahe)

    activations = []
    gradients = []

    def fwd_hook(_m, _inp, out):
        activations.append(out.detach())

    def bwd_hook(_m, _gin, gout):
        gradients.append(gout[0].detach())

    h1 = target_layer.register_forward_hook(fwd_hook)
    h2 = target_layer.register_full_backward_hook(bwd_hook)

    tiles: List[Image.Image] = []
    model.eval()
    for pos, orig_idx in enumerate(wrong_sorted):
        activations.clear()
        gradients.clear()
        x, y_true, path_str = ds[pos]
        x_in = x.unsqueeze(0).to(device).requires_grad_(True)
        out = model(x_in)
        pred_cls = int(out.argmax(dim=1).item())
        model.zero_grad()
        out[0, pred_cls].backward()

        act = activations[0][0]
        grad = gradients[0][0]
        weights = grad.mean(dim=(1, 2), keepdim=True)
        cam = torch.relu((weights * act).sum(dim=0)).cpu().numpy()
        cam = (cam - cam.min()) / max(float(cam.max() - cam.min()), 1e-6)
        cam_resized = cv2.resize(cam, (192, 192))
        heat = cv2.applyColorMap((cam_resized * 255).astype(np.uint8), cv2.COLORMAP_JET)
        heat = cv2.cvtColor(heat, cv2.COLOR_BGR2RGB)

        orig = np.array(load_image_pil(Path(path_str)).convert("RGB").resize((192, 192)))
        overlay = (0.62 * orig + 0.38 * heat).astype(np.uint8)
        tile = Image.new("RGB", (210, 240), (15, 23, 42))
        tile.paste(Image.fromarray(overlay), (9, 9))
        draw = ImageDraw.Draw(tile)
        draw.text((9, 206), f"T:{classes[int(targets[orig_idx])][:14]}", fill=(16, 185, 129))
        draw.text((9, 222), f"P:{classes[pred_cls][:11]} ({probs[orig_idx, pred_cls]:.2f})", fill=(248, 113, 113))
        tiles.append(tile)

    h1.remove()
    h2.remove()

    cols = 4
    r_cnt = (len(tiles) + cols - 1) // cols
    canvas = Image.new("RGB", (cols * 210, r_cnt * 240), (15, 23, 42))
    for idx, t in enumerate(tiles):
        canvas.paste(t, ((idx % cols) * 210, (idx // cols) * 240))
    canvas.save(out_path)


def train_one(
    task: str,
    model_key: Optional[str],
    seed: int,
    use_clahe: bool = False,
    epochs_override: Optional[int] = None,
    data_root_override: Optional[Path] = None,
    frozen_feature_cache: bool = False,
) -> Dict[str, Any]:
    import torch
    import torch.nn as nn
    from torch.utils.data import DataLoader
    from ml.models.architectures import AlShehri5BlockCNN, build_densenet121, build_resnet18, build_resnet50

    _seed_everything(seed)
    cfg = yaml.safe_load((CONFIGS_DIR / f"{task}.yaml").read_text(encoding="utf-8"))
    if model_key is None:
        model_key = next(iter(cfg["models"].keys()))
    model_cfg = cfg["models"][model_key]
    classes: List[str] = cfg["classes"]
    class_to_idx = {c: i for i, c in enumerate(classes)}

    manifest_path = PROJECT_ROOT / cfg["manifest"]
    rows = _read_manifest_rows(manifest_path, classes, data_root_override)
    train_rows = [r for r in rows if r["split"] == "train"]
    val_rows = [r for r in rows if r["split"] == "val"]
    test_rows = [r for r in rows if r["split"] == "test"]

    ext_rows: List[Dict[str, str]] = []
    if "external_test_manifest" in cfg:
        ext_path = PROJECT_ROOT / cfg["external_test_manifest"]
        if ext_path.exists():
            ext_all = _read_manifest_rows(ext_path, classes, data_root_override)
            ext_rows = [r for r in ext_all if r["split"] == "test"]

    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    print(f"[train] task={task} model={model_key} seed={seed} device={device} clahe={use_clahe}")
    print(f"        splits: train={len(train_rows)}, val={len(val_rows)}, test={len(test_rows)}, external_test={len(ext_rows)}")

    arch = model_cfg["architecture"]
    if arch == "AlShehri5BlockCNN":
        model = AlShehri5BlockCNN(num_classes=len(classes))
        target_layer = model.gradcam_target_layer
    elif arch == "DenseNet121":
        model, target_layer = build_densenet121(len(classes), pretrained=True)
    elif arch == "ResNet18":
        model, target_layer = build_resnet18(len(classes), pretrained=True)
    elif arch == "ResNet50":
        model, target_layer = build_resnet50(len(classes), pretrained=True)
    else:
        raise ValueError(f"Unknown architecture: {arch}")
    model.to(device)

    aug_cfg = cfg.get("augmentation", {})
    train_ds = _make_dataset(train_rows, class_to_idx, task, model_cfg, aug_cfg, True, use_clahe)
    val_ds = _make_dataset(val_rows, class_to_idx, task, model_cfg, {}, False, use_clahe)
    test_ds = _make_dataset(test_rows, class_to_idx, task, model_cfg, {}, False, use_clahe)

    bs = int(model_cfg["batch_size"])
    num_workers = 0 if os.name == "nt" else 4
    train_loader = DataLoader(train_ds, batch_size=bs, shuffle=True, num_workers=num_workers, pin_memory=torch.cuda.is_available())
    val_loader = DataLoader(val_ds, batch_size=bs, shuffle=False, num_workers=num_workers, pin_memory=torch.cuda.is_available())
    test_loader = DataLoader(test_ds, batch_size=bs, shuffle=False, num_workers=num_workers, pin_memory=torch.cuda.is_available())

    # Class-weighted loss on TRAIN split only
    counts = Counter(r["label_unified"] for r in train_rows)
    total_tr = sum(counts.values())
    if cfg.get("loss", {}).get("use_class_weights", True):
        weights = torch.tensor([total_tr / (len(classes) * max(1, counts[c])) for c in classes], dtype=torch.float32, device=device)
        criterion = nn.CrossEntropyLoss(weight=weights)
    else:
        criterion = nn.CrossEntropyLoss()

    epochs = int(epochs_override or model_cfg["epochs"])
    freeze_epochs = int(model_cfg.get("freeze_epochs", 0))
    opt_name = model_cfg.get("optimizer", "AdamW")
    if opt_name == "Adamax":
        optimizer = torch.optim.Adamax(model.parameters(), lr=float(model_cfg["lr"]))
        scheduler = None
    else:
        lr = float(model_cfg.get("lr", model_cfg.get("lr_backbone", 3e-4)))
        optimizer = torch.optim.AdamW(model.parameters(), lr=lr, weight_decay=float(model_cfg.get("weight_decay", 0.01)))
        scheduler = torch.optim.lr_scheduler.CosineAnnealingLR(optimizer, T_max=max(1, epochs))

    use_amp = bool(model_cfg.get("mixed_precision", False)) and device.type == "cuda"
    scaler = torch.amp.GradScaler("cuda", enabled=use_amp)
    patience = model_cfg.get("early_stopping_patience")

    ckpt_dir = CHECKPOINTS_DIR / task
    ckpt_dir.mkdir(parents=True, exist_ok=True)
    out_dir = RESULTS_DIR / task / model_key / f"seed{seed}"
    out_dir.mkdir(parents=True, exist_ok=True)
    ckpt_path = ckpt_dir / f"{model_key}_seed{seed}.pt"

    best_score = -1.0
    no_improve = 0
    history = []
    t_start = time.time()

    def run_eval(loader):
        model.eval()
        all_logits, all_targets = [], []
        with torch.no_grad():
            for x, y, _ in loader:
                x = x.to(device, non_blocking=True)
                with torch.amp.autocast("cuda", enabled=use_amp):
                    out = model(x)
                all_logits.append(out.float().cpu().numpy())
                all_targets.append(y.numpy())
        return np.concatenate(all_logits, axis=0), np.concatenate(all_targets, axis=0)

    if frozen_feature_cache and arch in {"DenseNet121", "ResNet18", "ResNet50"}:
        import torch.nn.functional as F

        print("  [frozen-feature-cache] Extracting backbone features once per split (CPU-friendly mode)...")
        def extract_feats(loader):
            model.eval()
            feats_list, y_list = [], []
            with torch.no_grad():
                for x, y, _ in loader:
                    x = x.to(device)
                    if arch == "DenseNet121":
                        f = model.features(x)
                        f = F.relu(f, inplace=False)
                        f = F.adaptive_avg_pool2d(f, (1, 1)).flatten(1)
                    else:
                        f = model.conv1(x)
                        f = model.bn1(f)
                        f = model.relu(f)
                        f = model.maxpool(f)
                        f = model.layer1(f)
                        f = model.layer2(f)
                        f = model.layer3(f)
                        f = model.layer4(f)
                        f = model.avgpool(f).flatten(1)
                    feats_list.append(f.cpu())
                    y_list.append(y)
            return torch.cat(feats_list, dim=0), torch.cat(y_list, dim=0)

        val_loader_f = DataLoader(val_ds, batch_size=64, shuffle=False, num_workers=0)
        train_loader_f = DataLoader(
            _make_dataset(train_rows, class_to_idx, task, model_cfg, {}, False, use_clahe),
            batch_size=64,
            shuffle=False,
            num_workers=0,
        )
        tr_x, tr_y = extract_feats(train_loader_f)
        va_x, va_y = extract_feats(val_loader_f)
        head = model.classifier if hasattr(model, "classifier") else model.fc
        head_opt = torch.optim.AdamW(head.parameters(), lr=1e-3, weight_decay=1e-2)
        head_sched = torch.optim.lr_scheduler.CosineAnnealingLR(head_opt, T_max=max(1, epochs))
        feat_ds = torch.utils.data.TensorDataset(tr_x, tr_y)
        feat_loader = DataLoader(feat_ds, batch_size=128, shuffle=True)

        for epoch in range(1, epochs + 1):
            head.train()
            ep_loss = 0.0
            for fx, fy in feat_loader:
                head_opt.zero_grad()
                out = head(fx)
                loss = criterion(out, fy)
                loss.backward()
                head_opt.step()
                ep_loss += float(loss.item()) * len(fy)
            head_sched.step()
            head.eval()
            with torch.no_grad():
                v_logits = head(va_x).numpy()
            val_m = _compute_metrics(v_logits, va_y.numpy(), classes, temperature=1.0)
            ep_loss /= max(1, len(tr_y))
            history.append({"epoch": epoch, "train_loss": round(ep_loss, 5), "val_acc": val_m["accuracy"], "val_macro_f1": val_m["macro_f1"]})
            if val_m["macro_f1"] > best_score:
                best_score = val_m["macro_f1"]
                torch.save({"model_state_dict": model.state_dict(), "classes": classes, "task": task, "model_key": model_key, "seed": seed}, ckpt_path)
        print(f"  [frozen-feature-cache] Completed {epochs} head epochs | best val_macro_f1={best_score:.4f}")
    else:
        for epoch in range(1, epochs + 1):
            if freeze_epochs > 0 and hasattr(model, "features"):
                req_grad = epoch > freeze_epochs
                for p in model.features.parameters():
                    p.requires_grad = req_grad

            model.train()
            ep_loss = 0.0
            for x, y, _ in train_loader:
                x = x.to(device, non_blocking=True)
                y = y.to(device, non_blocking=True)
                optimizer.zero_grad(set_to_none=True)
                with torch.amp.autocast("cuda", enabled=use_amp):
                    out = model(x)
                    loss = criterion(out, y)
                scaler.scale(loss).backward()
                scaler.step(optimizer)
                scaler.update()
                ep_loss += float(loss.item()) * len(y)

            if scheduler is not None:
                scheduler.step()

            val_logits, val_targets = run_eval(val_loader)
            val_m = _compute_metrics(val_logits, val_targets, classes, temperature=1.0)
            ep_loss /= max(1, len(train_rows))
            history.append({"epoch": epoch, "train_loss": round(ep_loss, 5), "val_acc": val_m["accuracy"], "val_macro_f1": val_m["macro_f1"]})
            print(f"  Epoch {epoch:02d}/{epochs:02d} | loss={ep_loss:.4f} | val_acc={val_m['accuracy']:.4f} | val_f1={val_m['macro_f1']:.4f}")

            if val_m["macro_f1"] > best_score:
                best_score = val_m["macro_f1"]
                no_improve = 0
                torch.save({"model_state_dict": model.state_dict(), "classes": classes, "task": task, "model_key": model_key, "seed": seed}, ckpt_path)
            else:
                no_improve += 1
                if patience and no_improve >= int(patience):
                    print(f"  Early stopping triggered at epoch {epoch}")
                    break

    elapsed_s = time.time() - t_start
    best_ckpt = torch.load(ckpt_path, map_location=device)
    model.load_state_dict(best_ckpt["model_state_dict"])

    val_logits, val_targets = run_eval(val_loader)
    temp = _fit_temperature(val_logits, val_targets)

    # Update checkpoint with fitted temperature and metadata
    best_ckpt["temperature"] = temp
    best_ckpt["use_clahe"] = use_clahe
    best_ckpt["date_trained"] = datetime.now(timezone.utc).isoformat()
    torch.save(best_ckpt, ckpt_path)

    ckpt_sha256 = hashlib.sha256(ckpt_path.read_bytes()).hexdigest()

    test_logits, test_targets = run_eval(test_loader)
    test_metrics = _compute_metrics(test_logits, test_targets, classes, temperature=temp)
    _save_gradcam_misclassified_gallery(
        model, target_layer, test_rows, test_logits, test_targets, classes, task, model_cfg, use_clahe, device, out_dir / "misclassified_gradcam.png"
    )

    ext_metrics = None
    if ext_rows:
        ext_ds = _make_dataset(ext_rows, class_to_idx, task, model_cfg, {}, False, use_clahe)
        ext_loader = DataLoader(ext_ds, batch_size=bs, shuffle=False, num_workers=num_workers)
        ext_logits, ext_targets = run_eval(ext_loader)
        ext_metrics = _compute_metrics(ext_logits, ext_targets, classes, temperature=temp)

    result = {
        "task": task,
        "model": model_key,
        "architecture": arch,
        "seed": seed,
        "use_clahe": use_clahe,
        "classes": classes,
        "split_sizes": {"train": len(train_rows), "val": len(val_rows), "test": len(test_rows), "external_test": len(ext_rows)},
        "checkpoint_path": str(ckpt_path.relative_to(PROJECT_ROOT)),
        "checkpoint_sha256": ckpt_sha256,
        "date_trained": best_ckpt["date_trained"],
        "training_seconds": round(elapsed_s, 2),
        "val_metrics": _compute_metrics(val_logits, val_targets, classes, temperature=temp),
        "test_metrics": test_metrics,
        "external_test_metrics": ext_metrics,
        "history": history,
    }
    (out_dir / "metrics.json").write_text(json.dumps(result, indent=2), encoding="utf-8")
    _aggregate_seed_summaries(task, model_key)
    print(f"[train] Saved checkpoint {ckpt_path} (sha256={ckpt_sha256[:12]}...) and {out_dir / 'metrics.json'}")
    return result


def _aggregate_seed_summaries(task: str, model_key: str) -> None:
    model_dir = RESULTS_DIR / task / model_key
    seed_files = sorted(model_dir.glob("seed*/metrics.json"))
    if not seed_files:
        return
    runs = [json.loads(p.read_text(encoding="utf-8")) for p in seed_files]

    def agg(key: str) -> Optional[Dict[str, str]]:
        vals = [r["test_metrics"].get(key) for r in runs if r["test_metrics"].get(key) is not None]
        if not vals:
            return None
        return {"mean": round(float(np.mean(vals)), 5), "sd": round(float(np.std(vals, ddof=0)), 5)}

    summary = {
        "task": task,
        "model": model_key,
        "seeds_completed": [r["seed"] for r in runs],
        "test_summary": {
            "accuracy": agg("accuracy"),
            "macro_precision": agg("macro_precision"),
            "macro_recall": agg("macro_recall"),
            "macro_f1": agg("macro_f1"),
            "macro_auc_ovr": agg("macro_auc_ovr"),
            "ece_before_temp": agg("ece_before_temp"),
            "ece_after_temp": agg("ece_after_temp"),
        },
        "latest_run": runs[-1],
    }
    (model_dir / "summary.json").write_text(json.dumps(summary, indent=2), encoding="utf-8")


def main() -> None:
    parser = argparse.ArgumentParser(description="Train MedScan-AI models.")
    parser.add_argument("--task", choices=["brain_mri", "chest_xray", "modality_detector"], default="brain_mri")
    parser.add_argument("--model", type=str, default=None)
    parser.add_argument("--seed", type=int, default=0)
    parser.add_argument("--clahe", action="store_true", help="Enable CLAHE preprocessing (CXR ablation)")
    parser.add_argument("--epochs", type=int, default=None)
    parser.add_argument("--data-root", type=Path, default=None, help="Override dataset root (e.g. Colab Google Drive)")
    parser.add_argument("--frozen-feature-cache", action="store_true", help="Extract frozen backbone features once (fast CPU mode)")
    parser.add_argument("--estimate-only", action="store_true", help="Print GPU/CPU time estimates and exit")
    args = parser.parse_args()

    est = estimate_training_times()
    print("=== Estimated Training Time per Model ===")
    print(json.dumps(est, indent=2))
    if args.estimate_only:
        return
    train_one(
        task=args.task,
        model_key=args.model,
        seed=args.seed,
        use_clahe=args.clahe,
        epochs_override=args.epochs,
        data_root_override=args.data_root,
        frozen_feature_cache=args.frozen_feature_cache,
    )


if __name__ == "__main__":
    main()

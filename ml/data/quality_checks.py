"""
Leakage, Class-Balance, Train-Only Mean/Std, and Shortcut Checks (Step D).

Reads generated manifests from data/manifests/ and writes:
- results/data_report/class_counts.csv
- results/data_report/class_counts.png
- results/data_report/train_stats.json
- results/data_report/shortcut_audit.json
- results/data_report/leakage_and_quality_report.json
"""
from __future__ import annotations

import csv
import json
import random
from collections import Counter, defaultdict
from pathlib import Path
from typing import Any, Dict, List

import numpy as np
from PIL import Image, ImageDraw

from ml.data.preprocessing import load_image_pil

PROJECT_ROOT = Path(__file__).resolve().parents[2]
MANIFESTS_DIR = PROJECT_ROOT / "data" / "manifests"
REPORT_DIR = PROJECT_ROOT / "results" / "data_report"


def read_manifest(csv_path: Path) -> List[Dict[str, str]]:
    with csv_path.open("r", encoding="utf-8") as f:
        return list(csv.DictReader(f))


def check_leakage(rows: List[Dict[str, str]], name: str) -> Dict[str, Any]:
    hash_splits: Dict[str, set] = defaultdict(set)
    pat_splits: Dict[str, set] = defaultdict(set)
    for r in rows:
        hash_splits[r["sha256"]].add(r["split"])
        if r["patient_id"]:
            pat_splits[r["patient_id"]].add(r["split"])

    hash_leaks = {h: sorted(sps) for h, sps in hash_splits.items() if len(sps) > 1}
    pat_leaks = {p: sorted(sps) for p, sps in pat_splits.items() if len(sps) > 1}
    return {
        "manifest": name,
        "total_rows": len(rows),
        "unique_sha256": len(hash_splits),
        "cross_split_hash_leaks": len(hash_leaks),
        "has_patient_ids": bool(pat_splits),
        "unique_patients": len(pat_splits),
        "cross_split_patient_leaks": len(pat_leaks),
        "sample_patient_leaks": list(pat_leaks.keys())[:10],
    }


def compute_train_stats(rows: List[Dict[str, str]], sample_limit: int = 800, seed: int = 42) -> Dict[str, Any]:
    """Compute pixel mean/std on TRAIN split ONLY (resized to 224x224)."""
    train_rows = [r for r in rows if r["split"] == "train"]
    if not train_rows:
        return {"n_sampled": 0, "mean": None, "std": None}
    rng = random.Random(seed)
    sampled = list(train_rows)
    if len(sampled) > sample_limit:
        sampled = rng.sample(sampled, sample_limit)

    sum_val = 0.0
    sum_sq = 0.0
    total_px = 0
    for r in sampled:
        img = load_image_pil(Path(r["path"])).convert("L").resize((224, 224), Image.Resampling.BILINEAR)
        arr = np.asarray(img, dtype=np.float64) / 255.0
        sum_val += float(arr.sum())
        sum_sq += float((arr ** 2).sum())
        total_px += arr.size

    mean = sum_val / total_px
    var = max(0.0, (sum_sq / total_px) - (mean ** 2))
    std = float(np.sqrt(var))
    return {
        "n_train_total": len(train_rows),
        "n_sampled": len(sampled),
        "grayscale_mean": round(mean, 5),
        "grayscale_std": round(std, 5),
    }


def run_shortcut_audit(rows: List[Dict[str, str]], sample_per_class: int = 120, seed: int = 42) -> Dict[str, Any]:
    """
    Inspect per-class image sizes, color modes, center vs border brightness, and contrast
    to detect potential dataset shortcuts or burned-in border artifacts.
    """
    rng = random.Random(seed)
    by_class: Dict[str, List[Dict[str, str]]] = defaultdict(list)
    for r in rows:
        by_class[r["label_unified"]].append(r)

    audit: Dict[str, Any] = {}
    for cls, cls_rows in sorted(by_class.items()):
        modes = Counter(r["mode"] for r in cls_rows)
        datasets = Counter(r["dataset"] for r in cls_rows)
        widths = [int(r["width"]) for r in cls_rows]
        heights = [int(r["height"]) for r in cls_rows]

        sampled = list(cls_rows)
        if len(sampled) > sample_per_class:
            sampled = rng.sample(sampled, sample_per_class)

        border_means: List[float] = []
        center_means: List[float] = []
        global_stds: List[float] = []
        for r in sampled:
            img = load_image_pil(Path(r["path"])).convert("L").resize((128, 128), Image.Resampling.BILINEAR)
            arr = np.asarray(img, dtype=np.float32) / 255.0
            border = np.concatenate([arr[:8, :].ravel(), arr[-8:, :].ravel(), arr[:, :8].ravel(), arr[:, -8:].ravel()])
            center = arr[32:96, 32:96].ravel()
            border_means.append(float(border.mean()))
            center_means.append(float(center.mean()))
            global_stds.append(float(arr.std()))

        audit[cls] = {
            "count": len(cls_rows),
            "datasets": dict(datasets),
            "modes": dict(modes),
            "width_range": [min(widths), max(widths)],
            "height_range": [min(heights), max(heights)],
            "median_size": [int(np.median(widths)), int(np.median(heights))],
            "border_mean_intensity": round(float(np.mean(border_means)), 4),
            "center_mean_intensity": round(float(np.mean(center_means)), 4),
            "mean_contrast_std": round(float(np.mean(global_stds)), 4),
        }
    return audit


def render_class_counts_chart(records: List[Dict[str, Any]], out_path: Path) -> None:
    """Render class-balance bar chart per task/split (matplotlib if installed, PIL fallback)."""
    try:
        import matplotlib
        matplotlib.use("Agg")
        import matplotlib.pyplot as plt

        tasks = sorted(set(r["task"] for r in records))
        fig, axes = plt.subplots(2, 2, figsize=(14, 9))
        axes_flat = axes.ravel()
        colors = {"train": "#06b6d4", "val": "#f59e0b", "test": "#10b981"}
        for idx, task in enumerate(tasks[:4]):
            ax = axes_flat[idx]
            sub = [r for r in records if r["task"] == task]
            classes = sorted(set(r["label_unified"] for r in sub))
            x = np.arange(len(classes))
            width = 0.25
            for s_idx, sp in enumerate(["train", "val", "test"]):
                vals = [
                    sum(r["count"] for r in sub if r["label_unified"] == c and r["split"] == sp)
                    for c in classes
                ]
                ax.bar(x + (s_idx - 1) * width, vals, width, label=sp, color=colors[sp])
            ax.set_title(task, fontsize=11, fontweight="bold")
            ax.set_xticks(x)
            ax.set_xticklabels(classes, rotation=18, ha="right", fontsize=8)
            ax.set_ylabel("Images")
            ax.legend(fontsize=8)
            ax.grid(axis="y", alpha=0.25)
        plt.tight_layout()
        fig.savefig(out_path, dpi=150)
        plt.close(fig)
        return
    except Exception:
        pass

    # Clean PIL fallback chart
    W, H = 1280, 820
    img = Image.new("RGB", (W, H), (15, 23, 42))
    draw = ImageDraw.Draw(img)
    draw.text((28, 20), "MedScan-AI Class Counts per Task & Split", fill=(226, 232, 240))

    tasks = sorted(set(r["task"] for r in records))
    palette = {"train": (6, 182, 212), "val": (245, 158, 11), "test": (16, 185, 129)}
    # Legend
    lx = 880
    for sp, col in palette.items():
        draw.rectangle([lx, 22, lx + 16, 36], fill=col)
        draw.text((lx + 22, 22), sp.upper(), fill=(226, 232, 240))
        lx += 90

    panel_w, panel_h = 590, 350
    for idx, task in enumerate(tasks[:4]):
        px0 = 30 + (idx % 2) * 620
        py0 = 65 + (idx // 2) * 375
        draw.rectangle([px0, py0, px0 + panel_w, py0 + panel_h], outline=(51, 65, 85), fill=(30, 41, 59))
        draw.text((px0 + 16, py0 + 12), f"Task: {task}", fill=(103, 232, 249))

        sub = [r for r in records if r["task"] == task]
        classes = sorted(set(r["label_unified"] for r in sub))
        max_c = max([r["count"] for r in sub] + [1])
        chart_top, chart_bot = py0 + 48, py0 + panel_h - 65
        chart_h = chart_bot - chart_top
        group_w = (panel_w - 60) // max(1, len(classes))

        for c_idx, cls in enumerate(classes):
            gx = px0 + 40 + c_idx * group_w
            bar_w = max(10, min(28, (group_w - 16) // 3))
            for s_idx, sp in enumerate(["train", "val", "test"]):
                cnt = sum(r["count"] for r in sub if r["label_unified"] == cls and r["split"] == sp)
                bh = int((cnt / max_c) * chart_h)
                bx0 = gx + s_idx * (bar_w + 3)
                by0 = chart_bot - bh
                draw.rectangle([bx0, by0, bx0 + bar_w, chart_bot], fill=palette[sp])
                if cnt > 0:
                    draw.text((bx0, max(chart_top - 12, by0 - 12)), str(cnt), fill=(203, 213, 225))
            draw.text((gx, chart_bot + 10), cls[:18], fill=(226, 232, 240))

    img.save(out_path)


def run_quality_checks() -> Dict[str, Any]:
    REPORT_DIR.mkdir(parents=True, exist_ok=True)

    task_manifests = {
        "brain_mri": MANIFESTS_DIR / "task_brain_mri.csv",
        "chest_xray": MANIFESTS_DIR / "task_chest_xray.csv",
        "chest_xray_external": MANIFESTS_DIR / "task_chest_xray_external.csv",
        "modality_detector": MANIFESTS_DIR / "task_modality_detector.csv",
    }

    all_manifests = {
        **task_manifests,
        "01_Pneumonia": MANIFESTS_DIR / "01_Pneumonia.csv",
        "02_Lung_Cancer": MANIFESTS_DIR / "02_Lung_Cancer.csv",
        "03_Brain_Tumors": MANIFESTS_DIR / "03_Brain_Tumors.csv",
        "04_COVID_19": MANIFESTS_DIR / "04_COVID_19.csv",
        "09_Pulmonary_Fibrosis": MANIFESTS_DIR / "09_Pulmonary_Fibrosis.csv",
    }

    leakage_reports: Dict[str, Any] = {}
    train_stats: Dict[str, Any] = {}
    shortcut_audits: Dict[str, Any] = {}
    class_count_rows: List[Dict[str, Any]] = []

    for name, path in all_manifests.items():
        if not path.exists():
            continue
        rows = read_manifest(path)
        leakage_reports[name] = check_leakage(rows, name)
        train_stats[name] = compute_train_stats(rows)
        if name in task_manifests:
            shortcut_audits[name] = run_shortcut_audit(rows)
            counts = Counter((r["split"], r["label_unified"]) for r in rows)
            for (sp, lbl), cnt in sorted(counts.items()):
                class_count_rows.append({"task": name, "split": sp, "label_unified": lbl, "count": cnt})

    with (REPORT_DIR / "class_counts.csv").open("w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=["task", "split", "label_unified", "count"])
        w.writeheader()
        w.writerows(class_count_rows)

    render_class_counts_chart(class_count_rows, REPORT_DIR / "class_counts.png")

    with (REPORT_DIR / "train_stats.json").open("w", encoding="utf-8") as f:
        json.dump(train_stats, f, indent=2)

    with (REPORT_DIR / "shortcut_audit.json").open("w", encoding="utf-8") as f:
        json.dump(shortcut_audits, f, indent=2)

    quality_report = {
        "leakage": leakage_reports,
        "train_stats": train_stats,
        "shortcut_audit": shortcut_audits,
    }
    with (REPORT_DIR / "leakage_and_quality_report.json").open("w", encoding="utf-8") as f:
        json.dump(quality_report, f, indent=2)

    print("[quality_checks] Wrote class_counts.csv, class_counts.png, train_stats.json, shortcut_audit.json, leakage_and_quality_report.json")
    return quality_report


if __name__ == "__main__":
    run_quality_checks()

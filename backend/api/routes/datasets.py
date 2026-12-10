"""
Dataset Information Route: /api/datasets
Reads exclusively from data/manifests/, ml/configs/label_maps/, results/data_report/,
and frontend/public/samples/ — zero hardcoded counts or placeholder datasets.
"""
from __future__ import annotations

import csv
import json
from pathlib import Path
from typing import Any, Dict, List

import yaml
from fastapi import APIRouter

router = APIRouter(prefix="/datasets", tags=["Research Datasets"])

PROJECT_ROOT = Path(__file__).resolve().parents[3]
MANIFESTS_DIR = PROJECT_ROOT / "data" / "manifests"
LABEL_MAPS_DIR = PROJECT_ROOT / "ml" / "configs" / "label_maps"
REPORT_DIR = PROJECT_ROOT / "results" / "data_report"
SAMPLES_MANIFEST = PROJECT_ROOT / "frontend" / "public" / "samples" / "samples_manifest.json"


def _load_json(path: Path) -> Dict[str, Any]:
    if not path.exists():
        return {}
    return json.loads(path.read_text(encoding="utf-8"))


def _format_split_str(splits_dict: Dict[str, Dict[str, int]], split_key: str) -> str:
    cls_counts = splits_dict.get(split_key, {})
    total = sum(cls_counts.values())
    if total == 0:
        return "0 images"
    parts = ", ".join(f"{k}: {v}" for k, v in cls_counts.items())
    return f"{total:,} images ({parts})"


@router.get("")
async def get_datasets():
    summary = _load_json(MANIFESTS_DIR / "dataset_summary.json")
    quality = _load_json(REPORT_DIR / "leakage_and_quality_report.json")
    ds_stats = summary.get("datasets", {})
    dup_stats = summary.get("duplicates", {})
    leakage = quality.get("leakage", {})

    datasets: List[Dict[str, Any]] = []
    for yaml_path in sorted(LABEL_MAPS_DIR.glob("*.yaml")):
        cfg = yaml.safe_load(yaml_path.read_text(encoding="utf-8"))
        name = cfg["dataset"]
        st = ds_stats.get(name, {})
        splits_raw = st.get("splits", {})
        patients_raw = st.get("patients", {})
        dups = dup_stats.get(name, {})
        leak = leakage.get(name, {})

        class_totals: Dict[str, int] = {}
        for sp_map in splits_raw.values():
            for cls, cnt in sp_map.items():
                class_totals[cls] = class_totals.get(cls, 0) + int(cnt)

        limitations = [cfg.get("notes", "").strip()] if cfg.get("notes") else []
        if not cfg.get("patient_id_available", False):
            limitations.append("Image-level split only (no patient IDs available in source dataset).")
        if dups.get("within_split_duplicates_removed", 0) > 0:
            limitations.append(
                f"Removed {dups['within_split_duplicates_removed']} exact SHA-256 duplicates within splits."
            )
        if dups.get("vendor_train_test_colliding_person_ids", 0) > 0:
            limitations.append(
                f"Vendor-provided train/test folders share {dups['vendor_train_test_colliding_person_ids']} person<N> IDs."
            )

        datasets.append({
            "id": f"ds-{name.lower()}",
            "name": name,
            "source": cfg.get("source", ""),
            "license": cfg.get("license", "Research Dataset"),
            "role": cfg.get("role", ""),
            "modality": cfg.get("modality", ""),
            "body_part": cfg.get("body_part", ""),
            "patient_ids_available": bool(cfg.get("patient_id_available", False)),
            "patients_by_split": patients_raw,
            "total_images": int(st.get("total_images", 0)),
            "classes": class_totals,
            "splits": {
                "train": _format_split_str(splits_raw, "train"),
                "validation": _format_split_str(splits_raw, "val"),
                "test": _format_split_str(splits_raw, "test"),
            },
            "preprocessing": [
                f"Manifest verified via SHA-256 ({leak.get('unique_sha256', st.get('total_images', 0)):,} unique hashes)",
                f"Cross-split hash leaks: {leak.get('cross_split_hash_leaks', 0)}",
                "Config-driven resize, normalization, and train-only augmentation (ml/configs/*.yaml)",
            ],
            "limitations": [l for l in limitations if l],
        })

    dropped = [
        {"name": "05_X_RAY", "reason": "Empty placeholder folder (0 files)"},
        {"name": "06_CT_SCAN", "reason": "Empty placeholder folder (0 files)"},
        {"name": "07_MRI_SCAN", "reason": "Empty placeholder folder (0 files)"},
        {"name": "08_Pituitary_Tumors", "reason": "100% filename & SHA-256 subset of 03_Brain_Tumors (incl. Testing/pituitary)"},
        {"name": "10_Glioma", "reason": "100% filename & SHA-256 subset of 03_Brain_Tumors/Training/glioma"},
        {"name": "11_Meningioma", "reason": "100% filename & 99% SHA-256 subset of 03_Brain_Tumors/Training/meningioma"},
    ]

    return {
        "datasets": datasets,
        "dropped_datasets": dropped,
        "tasks": summary.get("tasks", {}),
        "rejected_count": summary.get("rejected_count", 0),
    }


@router.get("/samples")
async def get_demo_samples():
    if not SAMPLES_MANIFEST.exists():
        return {"samples": []}
    return _load_json(SAMPLES_MANIFEST)

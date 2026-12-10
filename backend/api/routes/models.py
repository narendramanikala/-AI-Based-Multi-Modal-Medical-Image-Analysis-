"""
Model Center Route: /api/models
Reads model configs (ml/configs/*.yaml), manifest split sizes (data/manifests/),
and training/evaluation artifacts (results/<task>/<model>/summary.json & checkpoints/).
"""
from __future__ import annotations

import json
from pathlib import Path
from typing import Any, Dict, List

import yaml
from fastapi import APIRouter

router = APIRouter(prefix="/models", tags=["Model Center"])

PROJECT_ROOT = Path(__file__).resolve().parents[3]
CONFIGS_DIR = PROJECT_ROOT / "ml" / "configs"
MANIFESTS_DIR = PROJECT_ROOT / "data" / "manifests"
RESULTS_DIR = PROJECT_ROOT / "results"


def _fmt_mean_sd(stat: Any, pct: bool = True) -> str:
    if not isinstance(stat, dict) or stat.get("mean") is None:
        return "--"
    mean = float(stat["mean"])
    sd = float(stat.get("sd", 0.0))
    if pct:
        return f"{mean * 100:.2f}% ± {sd * 100:.2f}%"
    return f"{mean:.3f} ± {sd:.3f}"


def _task_dataset_label(task: str) -> str:
    mapping = {
        "brain_mri": "03_Brain_Tumors (7,013 unique scans; image-level split)",
        "chest_xray": "04_COVID_19 (18,432 scans; RSNA + BIMCV/SIRM/Eurorad) | Ext. Test: 01_Pneumonia (618 test scans)",
        "modality_detector": "Balanced X-Ray (4,500) + CT (4,500) + MRI (4,500) = 13,500 scans",
    }
    return mapping.get(task, task)


@router.get("")
async def get_models():
    summary_manifest = {}
    sm_path = MANIFESTS_DIR / "dataset_summary.json"
    if sm_path.exists():
        summary_manifest = json.loads(sm_path.read_text(encoding="utf-8"))
    tasks_info = summary_manifest.get("tasks", {})

    models: List[Dict[str, Any]] = []
    for task_name, modality_label, task_desc in [
        ("brain_mri", "Brain MRI", "4-Class Intracranial Neoplasm Classification"),
        ("chest_xray", "Chest X-Ray", "3-Class Thoracic Screening (Normal / Pneumonia / COVID-19)"),
        ("modality_detector", "Multi-Modal", "Automated Modality Detection (X-Ray / CT / MRI)"),
    ]:
        cfg_path = CONFIGS_DIR / f"{task_name}.yaml"
        if not cfg_path.exists():
            continue
        cfg = yaml.safe_load(cfg_path.read_text(encoding="utf-8"))
        classes = cfg.get("classes", [])
        splits_raw = tasks_info.get(task_name, {}).get("splits", {})
        split_sizes = {sp: sum(cnts.values()) for sp, cnts in splits_raw.items()}
        if task_name == "chest_xray" and "chest_xray_external" in tasks_info:
            ext_sp = tasks_info["chest_xray_external"].get("splits", {})
            split_sizes["external_test"] = sum(ext_sp.get("test", {}).values())

        for model_key, mcfg in cfg.get("models", {}).items():
            summary_path = RESULTS_DIR / task_name / model_key / "summary.json"
            res = json.loads(summary_path.read_text(encoding="utf-8")) if summary_path.exists() else None
            latest = res.get("latest_run", {}) if res else {}
            tsum = res.get("test_summary", {}) if res else {}
            ext_m = latest.get("external_test_metrics") if latest else None

            is_trained = res is not None and len(res.get("seeds_completed", [])) > 0
            status = (
                f"Trained ({len(res['seeds_completed'])} seed{'s' if len(res['seeds_completed']) > 1 else ''})"
                if is_trained
                else "Awaiting Training (Ready on Colab/Local)"
            )

            models.append({
                "id": f"{task_name}-{model_key}",
                "name": f"{mcfg['architecture']} ({model_key})",
                "modality": modality_label,
                "task": task_desc,
                "architecture": mcfg["architecture"],
                "version": f"seeds-{','.join(map(str, res['seeds_completed']))}" if is_trained else "untrained",
                "input_size": f"{mcfg['input_size']} x {mcfg['input_size']} x {mcfg['channels']}",
                "classes": classes,
                "training_dataset": _task_dataset_label(task_name),
                "split_sizes": split_sizes,
                "preprocessing": (
                    f"norm={mcfg.get('normalization', 'imagenet')}, "
                    f"clahe={mcfg.get('use_clahe', False)}, "
                    f"aspect_pad={mcfg.get('aspect_pad', task_name == 'chest_xray')}"
                ),
                "explainability_layer": mcfg.get("gradcam_layer", "--"),
                "status": status,
                "seeds": res.get("seeds_completed", []) if res else [],
                "checkpoint_hash": latest.get("checkpoint_sha256", "--")[:16] if latest.get("checkpoint_sha256") else "--",
                "date_trained": latest.get("date_trained", "--"),
                "metrics": {
                    "accuracy": _fmt_mean_sd(tsum.get("accuracy"), pct=True),
                    "precision": _fmt_mean_sd(tsum.get("macro_precision"), pct=True),
                    "recall": _fmt_mean_sd(tsum.get("macro_recall"), pct=True),
                    "f1_score": _fmt_mean_sd(tsum.get("macro_f1"), pct=True),
                    "auc_roc": _fmt_mean_sd(tsum.get("macro_auc_ovr"), pct=False),
                    "ece_before": _fmt_mean_sd(tsum.get("ece_before_temp"), pct=False),
                    "ece_after": _fmt_mean_sd(tsum.get("ece_after_temp"), pct=False),
                    "external_test_accuracy": f"{ext_m['accuracy'] * 100:.2f}%" if ext_m else "--",
                    "external_test_f1": f"{ext_m['macro_f1'] * 100:.2f}%" if ext_m else "--",
                    "is_calibrated": is_trained,
                    "source": (
                        f"Empirical results/{task_name}/{model_key}/summary.json"
                        if is_trained
                        else "Uncalibrated — run python -m ml.train"
                    ),
                },
            })

    # Explicitly document deferred CT disease classifier
    models.append({
        "id": "ct-disease-deferred",
        "name": "ResNet-50 (CT Disease Classifier)",
        "modality": "CT",
        "task": "CT Disease Classification (Deferred — Awaiting Matched-FoV Multi-Class CT Dataset)",
        "architecture": "ResNet-50 (DICOM HU Windowing)",
        "version": "deferred",
        "input_size": "224 x 224 x 3",
        "classes": ["Pulmonary Fibrosis", "Lung Nodule (Unlabeled)"],
        "training_dataset": "09_Pulmonary_Fibrosis (IPF only) & 02_Lung_Cancer (128x128 unlabeled nodule crops)",
        "split_sizes": {},
        "preprocessing": "DICOM RescaleSlope/Intercept + Lung Window (-600, 1500)",
        "explainability_layer": "layer4.2.conv3",
        "status": "Deferred (No Multi-Class Labeled CT Cohort)",
        "seeds": [],
        "checkpoint_hash": "--",
        "date_trained": "--",
        "metrics": {
            "accuracy": "--",
            "precision": "--",
            "recall": "--",
            "f1_score": "--",
            "auc_roc": "--",
            "is_calibrated": False,
            "source": "Deferred to prevent 128x128 crop vs 512x512 full-slice FoV shortcut",
        },
    })

    return {
        "total_models": len(models),
        "models": models,
    }

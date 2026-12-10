"""
End-to-End Dataset Preparation Pipeline (Steps A -> D) for MedScan-AI.

Runs:
1. Archive extraction check (04_COVID_19 -> data/raw_extracted/04_COVID_19/)
2. Unified manifest generation + SHA-256 deduplication + patient-level/stratified splits
3. Leakage checks, train-only mean/std, class-balance chart, and shortcut audit
4. Staging real held-out test demo samples to frontend/public/samples/ with license notes

Usage:
    PYTHONUTF8=1 python -m ml.prepare_all
"""
from __future__ import annotations

import argparse
import csv
import json
import os
import shutil
import zipfile
from pathlib import Path
from typing import Any, Dict, List

from ml.data.build_manifest import DEFAULT_DATASET_ROOT, EXTRACTED_ROOT, MANIFESTS_DIR, run_build_all
from ml.data.preprocessing import load_ct_dicom_windowed
from ml.data.quality_checks import run_quality_checks

from PIL import Image

PROJECT_ROOT = Path(__file__).resolve().parents[1]
SAMPLES_DIR = PROJECT_ROOT / "frontend" / "public" / "samples"


def ensure_archives_extracted(dataset_root: Path) -> None:
    target = EXTRACTED_ROOT / "04_COVID_19" / "COVID-19_Radiography_Dataset"
    if target.exists():
        return
    zip_path = dataset_root / "04_COVID_19" / "archive.zip"
    if zip_path.exists():
        print(f"[prepare_all] Extracting {zip_path} -> {EXTRACTED_ROOT / '04_COVID_19'}...")
        (EXTRACTED_ROOT / "04_COVID_19").mkdir(parents=True, exist_ok=True)
        with zipfile.ZipFile(zip_path, "r") as z:
            z.extractall(EXTRACTED_ROOT / "04_COVID_19")


def _read_csv(path: Path) -> List[Dict[str, str]]:
    with path.open("r", encoding="utf-8") as f:
        return list(csv.DictReader(f))


def stage_demo_samples(per_class: int = 4) -> List[Dict[str, Any]]:
    """Copy verified held-out test images into frontend/public/samples/ with license metadata."""
    SAMPLES_DIR.mkdir(parents=True, exist_ok=True)
    # Remove old staged files so repeated runs stay clean
    for old in SAMPLES_DIR.iterdir():
        if old.is_file():
            old.unlink()

    staged: List[Dict[str, Any]] = []

    brain_rows = [r for r in _read_csv(MANIFESTS_DIR / "task_brain_mri.csv") if r["split"] == "test"]
    cxr_rows = [r for r in _read_csv(MANIFESTS_DIR / "task_chest_xray.csv") if r["split"] == "test"]
    cxr_ext_rows = [r for r in _read_csv(MANIFESTS_DIR / "task_chest_xray_external.csv") if r["split"] == "test"]
    ct_pf_rows = [r for r in _read_csv(MANIFESTS_DIR / "09_Pulmonary_Fibrosis.csv") if r["split"] == "test"]
    ct_lc_rows = [r for r in _read_csv(MANIFESTS_DIR / "02_Lung_Cancer.csv") if r["split"] == "test"]

    def pick_evenly(items: List[Dict[str, str]], k: int) -> List[Dict[str, str]]:
        if len(items) <= k:
            return items
        step = len(items) // k
        return [items[i * step] for i in range(k)]

    # Brain MRI (4 per class)
    brain_specs = [
        ("No Tumor", "brain_no_tumor", "Brain MRI", "03_Brain_Tumors (Figshare/SARTAJ/Br35H)", "Public Academic Benchmark"),
        ("Glioma", "brain_glioma", "Brain MRI", "03_Brain_Tumors (Figshare/SARTAJ/Br35H)", "Public Academic Benchmark"),
        ("Meningioma", "brain_meningioma", "Brain MRI", "03_Brain_Tumors (Figshare/SARTAJ/Br35H)", "Public Academic Benchmark"),
        ("Pituitary Tumor", "brain_pituitary", "Brain MRI", "03_Brain_Tumors (Figshare/SARTAJ/Br35H)", "Public Academic Benchmark"),
    ]
    for label, slug, modality, src_name, lic in brain_specs:
        pool = [r for r in brain_rows if r["label_unified"] == label]
        for idx, row in enumerate(pick_evenly(pool, per_class), start=1):
            src = Path(row["path"])
            dst_name = f"{slug}_{idx}{src.suffix.lower()}"
            shutil.copy2(src, SAMPLES_DIR / dst_name)
            staged.append({
                "id": f"{slug}_{idx}",
                "file": f"/samples/{dst_name}",
                "modality": modality,
                "label": label,
                "split": "test",
                "dataset": row["dataset"],
                "source": src_name,
                "license": lic,
                "original_filename": src.name,
            })

    # Chest X-Ray Normal & Pneumonia from 01_Pneumonia test
    for label, slug in [("Normal / No Infiltrate", "cxr_normal"), ("Pneumonia", "cxr_pneumonia")]:
        pool = [r for r in cxr_ext_rows if r["label_unified"] == label]
        if label == "Pneumonia":
            bact = [r for r in pool if "bacteria" in Path(r["path"]).name]
            vir = [r for r in pool if "virus" in Path(r["path"]).name]
            chosen = pick_evenly(bact, 2) + pick_evenly(vir, 2)
        else:
            chosen = pick_evenly(pool, per_class)
        for idx, row in enumerate(chosen, start=1):
            src = Path(row["path"])
            dst_name = f"{slug}_{idx}{src.suffix.lower()}"
            shutil.copy2(src, SAMPLES_DIR / dst_name)
            staged.append({
                "id": f"{slug}_{idx}",
                "file": f"/samples/{dst_name}",
                "modality": "Chest X-Ray",
                "label": label,
                "split": "test (external)",
                "dataset": row["dataset"],
                "source": "Kermany et al. (2018) Cell / Kaggle CXR Pneumonia",
                "license": "CC BY 4.0",
                "original_filename": src.name,
            })

    # Chest X-Ray COVID-19 from 04_COVID_19 test
    covid_pool = [r for r in cxr_rows if r["label_unified"] == "COVID-19"]
    for idx, row in enumerate(pick_evenly(covid_pool, per_class), start=1):
        src = Path(row["path"])
        dst_name = f"cxr_covid19_{idx}{src.suffix.lower()}"
        shutil.copy2(src, SAMPLES_DIR / dst_name)
        staged.append({
            "id": f"cxr_covid19_{idx}",
            "file": f"/samples/{dst_name}",
            "modality": "Chest X-Ray",
            "label": "COVID-19",
            "split": "test",
            "dataset": row["dataset"],
            "source": "COVID-19 Radiography Database (Chowdhury et al. 2020; Rahman et al. 2021)",
            "license": "Public Research Dataset (BIMCV/SIRM/Eurorad/GitHub)",
            "original_filename": src.name,
        })

    # CT Samples (3 OSIC lung-windowed test slices + 3 LIDC-IDRI test nodule slices)
    pf_by_pat: Dict[str, List[Dict[str, str]]] = {}
    for r in ct_pf_rows:
        pf_by_pat.setdefault(r["patient_id"], []).append(r)
    for idx, (pid, slices) in enumerate(sorted(pf_by_pat.items())[:3], start=1):
        ordered = sorted(slices, key=lambda x: int(Path(x["path"]).stem) if Path(x["path"]).stem.isdigit() else 0)
        mid_row = ordered[len(ordered) // 2]
        src = Path(mid_row["path"])
        arr = load_ct_dicom_windowed(src, window_center=-600.0, window_width=1500.0)
        dst_name = f"ct_fibrosis_{idx}.png"
        Image.fromarray(arr, mode="L").save(SAMPLES_DIR / dst_name)
        staged.append({
            "id": f"ct_fibrosis_{idx}",
            "file": f"/samples/{dst_name}",
            "modality": "CT",
            "label": "Pulmonary Fibrosis (CT Reference)",
            "split": "test",
            "dataset": mid_row["dataset"],
            "source": "OSIC Pulmonary Fibrosis Progression (Lung Window: C=-600, W=1500)",
            "license": "OSIC Research Competition Licence",
            "original_filename": f"{pid}/{src.name}",
        })

    for idx, row in enumerate(pick_evenly(ct_lc_rows, 3), start=1):
        src = Path(row["path"])
        dst_name = f"ct_nodule_{idx}{src.suffix.lower()}"
        shutil.copy2(src, SAMPLES_DIR / dst_name)
        staged.append({
            "id": f"ct_nodule_{idx}",
            "file": f"/samples/{dst_name}",
            "modality": "CT",
            "label": "Pulmonary Nodule Patch (CT Reference)",
            "split": "test",
            "dataset": row["dataset"],
            "source": "LIDC-IDRI Slices (Armato et al., 2011)",
            "license": "CC BY 3.0",
            "original_filename": f"{row['patient_id']}/{src.name}",
        })

    with (SAMPLES_DIR / "samples_manifest.json").open("w", encoding="utf-8") as f:
        json.dump({"samples": staged}, f, indent=2)

    md_lines = [
        "# Evaluation Demo Samples (`frontend/public/samples/`)",
        "",
        "All images here are real, de-identified scans drawn strictly from held-out `test` / `Testing` splits (never from training splits).",
        "",
        "| ID | File | Modality | Label | Dataset | Source & Licence |",
        "|---|---|---|---|---|---|",
    ]
    for s in staged:
        md_lines.append(
            f"| `{s['id']}` | `{s['file']}` | {s['modality']} | {s['label']} | `{s['dataset']}` | {s['source']} ({s['license']}) |"
        )
    (SAMPLES_DIR / "README_SAMPLES.md").write_text("\n".join(md_lines) + "\n", encoding="utf-8")
    print(f"[prepare_all] Staged {len(staged)} held-out demo samples into {SAMPLES_DIR}")
    return staged


def main() -> None:
    parser = argparse.ArgumentParser(description="Run MedScan-AI data preparation end-to-end (A->D).")
    parser.add_argument("--data-root", type=Path, default=DEFAULT_DATASET_ROOT)
    args = parser.parse_args()

    ensure_archives_extracted(args.data_root)
    run_build_all(args.data_root)
    run_quality_checks()
    stage_demo_samples(per_class=4)
    print("[prepare_all] Completed Steps A->D successfully.")


if __name__ == "__main__":
    main()

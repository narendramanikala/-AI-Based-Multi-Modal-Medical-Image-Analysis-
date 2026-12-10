"""
Unified Manifest Builder (Step C & D) for MedScan-AI.

Reads all datasets from the read-only dataset root (and extracted zip archives in
data/raw_extracted/), verifies readability and SHA-256 hashes, removes corrupt/unreadable
files into data/manifests/rejected.csv, deduplicates within and across splits, enforces
patient-level splits where patient IDs exist, and generates per-dataset and per-task manifests.

Usage:
    python -m ml.data.build_manifest
"""
from __future__ import annotations

import argparse
import csv
import hashlib
import json
import os
import random
import re
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

import pydicom
import yaml
from PIL import Image

PROJECT_ROOT = Path(__file__).resolve().parents[2]
DEFAULT_DATASET_ROOT = Path(
    os.environ.get("MEDSCAN_DATASET_ROOT", r"C:\Users\home\Desktop\MEDICAL_IMAGE_DATASETS")
)
EXTRACTED_ROOT = PROJECT_ROOT / "data" / "raw_extracted"
MANIFESTS_DIR = PROJECT_ROOT / "data" / "manifests"
LABEL_MAPS_DIR = PROJECT_ROOT / "ml" / "configs" / "label_maps"

MANIFEST_COLUMNS = [
    "path",
    "dataset",
    "modality",
    "body_part",
    "label_raw",
    "label_unified",
    "split",
    "patient_id",
    "width",
    "height",
    "mode",
    "sha256",
]

SPLIT_PRIORITY = {"train": 0, "val": 1, "test": 2}


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        while True:
            chunk = f.read(1024 * 1024)
            if not chunk:
                break
            h.update(chunk)
    return h.hexdigest()


def inspect_image_file(path: Path) -> Tuple[bool, Optional[int], Optional[int], Optional[str], str, Optional[str]]:
    """Verify image/DICOM readability and return (ok, width, height, mode, sha256, error)."""
    try:
        file_hash = sha256_file(path)
        ext = path.suffix.lower()
        if ext in {".dcm", ".dicom"}:
            ds = pydicom.dcmread(str(path), stop_before_pixels=False)
            arr = ds.pixel_array
            h, w = int(arr.shape[0]), int(arr.shape[1])
            mod = str(getattr(ds, "Modality", "DICOM"))
            return True, w, h, f"DICOM:{mod}", file_hash, None
        with Image.open(path) as img:
            img.verify()
        with Image.open(path) as img:
            w, h = img.size
            mode = img.mode
        return True, int(w), int(h), str(mode), file_hash, None
    except Exception as exc:
        return False, None, None, None, "", f"{type(exc).__name__}: {exc}"


def inspect_batch(paths: List[Path], workers: int = 8) -> Dict[Path, Tuple[bool, Optional[int], Optional[int], Optional[str], str, Optional[str]]]:
    results: Dict[Path, Any] = {}
    with ThreadPoolExecutor(max_workers=workers) as pool:
        for path, res in zip(paths, pool.map(inspect_image_file, paths)):
            results[path] = res
    return results


def load_label_map(dataset_name: str) -> Dict[str, Any]:
    cfg_path = LABEL_MAPS_DIR / f"{dataset_name}.yaml"
    with cfg_path.open("r", encoding="utf-8") as f:
        return yaml.safe_load(f)


def extract_pneumonia_patient_id(filename: str) -> str:
    m1 = re.match(r"^(person\d+)_(?:bacteria|virus)_", filename, re.IGNORECASE)
    if m1:
        return m1.group(1)
    m2 = re.match(r"^((?:NORMAL2-)?IM-\d+)", filename, re.IGNORECASE)
    if m2:
        return m2.group(1)
    return Path(filename).stem


def stratified_split_indices(labels: List[str], ratios: Tuple[float, ...], names: Tuple[str, ...], seed: int = 42) -> List[str]:
    """Deterministic stratified split by label."""
    rng = random.Random(seed)
    by_label: Dict[str, List[int]] = defaultdict(list)
    for idx, lbl in enumerate(labels):
        by_label[lbl].append(idx)

    assigned = [""] * len(labels)
    for lbl in sorted(by_label.keys()):
        idxs = list(by_label[lbl])
        rng.shuffle(idxs)
        n = len(idxs)
        pos = 0
        for s_idx, (ratio, name) in enumerate(zip(ratios, names)):
            if s_idx == len(ratios) - 1:
                take = n - pos
            else:
                take = int(round(n * ratio))
            for i in idxs[pos : pos + take]:
                assigned[i] = name
            pos += take
    return assigned


def group_split_by_patient(
    patient_ids: List[str],
    labels: List[str],
    ratios: Tuple[float, ...],
    names: Tuple[str, ...],
    seed: int = 42,
) -> List[str]:
    """Deterministic patient-grouped stratified split."""
    rng = random.Random(seed)
    pat_to_indices: Dict[str, List[int]] = defaultdict(list)
    pat_label: Dict[str, str] = {}
    for idx, (pid, lbl) in enumerate(zip(patient_ids, labels)):
        pat_to_indices[pid].append(idx)
        pat_label.setdefault(pid, lbl)

    by_lbl_pats: Dict[str, List[str]] = defaultdict(list)
    for pid, lbl in pat_label.items():
        by_lbl_pats[lbl].append(pid)

    assigned = [""] * len(patient_ids)
    for lbl in sorted(by_lbl_pats.keys()):
        pats = sorted(by_lbl_pats[lbl])
        rng.shuffle(pats)
        n = len(pats)
        pos = 0
        for s_idx, (ratio, name) in enumerate(zip(ratios, names)):
            if s_idx == len(ratios) - 1:
                take = n - pos
            else:
                take = max(1, int(round(n * ratio))) if n >= len(ratios) else int(round(n * ratio))
                take = min(take, n - pos)
            for pid in pats[pos : pos + take]:
                for i in pat_to_indices[pid]:
                    assigned[i] = name
            pos += take
    return assigned


def deduplicate_rows(rows: List[Dict[str, Any]], rejected: List[Dict[str, str]]) -> Tuple[List[Dict[str, Any]], Dict[str, Any]]:
    """
    Remove exact SHA-256 duplicates within a split and resolve cross-split duplicates
    by keeping the train copy only (never val/test).
    """
    by_hash: Dict[str, List[Dict[str, Any]]] = defaultdict(list)
    for r in rows:
        by_hash[r["sha256"]].append(r)

    kept: List[Dict[str, Any]] = []
    within_removed = 0
    cross_split_moved_to_train = 0
    cross_split_pairs: Dict[str, int] = Counter()

    for h, group in by_hash.items():
        if len(group) == 1:
            kept.append(group[0])
            continue
        # Sort so 'train' comes first, then 'val', then 'test', then deterministic path order
        group_sorted = sorted(group, key=lambda x: (SPLIT_PRIORITY.get(x["split"], 9), x["path"]))
        splits_present = sorted(set(x["split"] for x in group_sorted))
        winner = group_sorted[0]
        if len(splits_present) > 1:
            cross_split_pairs["+".join(splits_present)] += 1
            if winner["split"] != "train":
                winner = dict(winner)
                winner["split"] = "train"
                cross_split_moved_to_train += 1
        kept.append(winner)
        for loser in group_sorted[1:]:
            if loser["split"] == winner["split"]:
                within_removed += 1
                reason = f"exact_duplicate_within_{loser['split']}"
            else:
                reason = f"exact_duplicate_cross_split_kept_{winner['split']}"
            rejected.append({
                "path": loser["path"],
                "dataset": loser["dataset"],
                "reason": reason,
            })

    stats = {
        "input_count": len(rows),
        "kept_count": len(kept),
        "within_split_duplicates_removed": within_removed,
        "cross_split_duplicate_groups": sum(cross_split_pairs.values()),
        "cross_split_pairs": dict(cross_split_pairs),
        "moved_to_train": cross_split_moved_to_train,
    }
    return kept, stats


def write_manifest_csv(path: Path, rows: List[Dict[str, Any]]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=MANIFEST_COLUMNS)
        writer.writeheader()
        for r in sorted(rows, key=lambda x: (x["split"], x["label_unified"], x["path"])):
            writer.writerow({k: r.get(k, "") for k in MANIFEST_COLUMNS})


def build_01_pneumonia(dataset_root: Path, rejected: List[Dict[str, str]]) -> Tuple[List[Dict[str, Any]], Dict[str, Any]]:
    cfg = load_label_map("01_Pneumonia")
    base = dataset_root / "01_Pneumonia" / "chest_xray"
    # Log __MACOSX AppleDouble unreadable files cleanly without threading overhead
    macosx_dir = base / "__MACOSX"
    if macosx_dir.exists():
        for p in sorted(macosx_dir.rglob("*.jpeg")):
            rejected.append({"path": str(p), "dataset": "01_Pneumonia", "reason": "unreadable_appledouble_macosx"})

    candidates: List[Tuple[Path, str, str]] = []
    for sp in ["train", "val", "test"]:
        for raw_cls in ["NORMAL", "PNEUMONIA"]:
            folder = base / sp / raw_cls
            if not folder.exists():
                continue
            for p in sorted(folder.iterdir()):
                if p.is_file() and p.suffix.lower() in {".jpeg", ".jpg", ".png"}:
                    candidates.append((p, sp, raw_cls))

    inspected = inspect_batch([c[0] for c in candidates])
    rows: List[Dict[str, Any]] = []
    for p, sp, raw_cls in candidates:
        ok, w, h, mode, digest, err = inspected[p]
        if not ok:
            rejected.append({"path": str(p), "dataset": "01_Pneumonia", "reason": f"corrupt_or_unreadable: {err}"})
            continue
        pid = extract_pneumonia_patient_id(p.name)
        rows.append({
            "path": str(p),
            "dataset": "01_Pneumonia",
            "modality": cfg["modality"],
            "body_part": cfg["body_part"],
            "label_raw": raw_cls,
            "label_unified": cfg["label_map"][raw_cls],
            "split": sp,
            "patient_id": pid,
            "width": w,
            "height": h,
            "mode": mode,
            "sha256": digest,
        })

    deduped, dup_stats = deduplicate_rows(rows, rejected)
    # Re-assign train+val (patient-grouped 85/15) while keeping vendor test untouched
    tv_indices = [i for i, r in enumerate(deduped) if r["split"] in {"train", "val"}]
    if tv_indices:
        tv_pids = [deduped[i]["patient_id"] for i in tv_indices]
        tv_lbls = [deduped[i]["label_unified"] for i in tv_indices]
        new_splits = group_split_by_patient(tv_pids, tv_lbls, (0.85, 0.15), ("train", "val"), seed=42)
        for idx, sp in zip(tv_indices, new_splits):
            deduped[idx]["split"] = sp

    # Check vendor train/test colliding person IDs
    train_pids = {r["patient_id"] for r in deduped if r["split"] in {"train", "val"}}
    test_pids = {r["patient_id"] for r in deduped if r["split"] == "test"}
    dup_stats["vendor_train_test_colliding_person_ids"] = len(train_pids & test_pids)
    return deduped, dup_stats


def build_02_lung_cancer(dataset_root: Path, rejected: List[Dict[str, str]]) -> Tuple[List[Dict[str, Any]], Dict[str, Any]]:
    cfg = load_label_map("02_Lung_Cancer")
    base = dataset_root / "02_Lung_Cancer" / "LIDC-IDRI-slices"
    candidates: List[Tuple[Path, str]] = []
    for pat_dir in sorted(base.iterdir()):
        if not pat_dir.is_dir():
            continue
        pid = pat_dir.name
        for nod_dir in sorted(pat_dir.iterdir()):
            img_dir = nod_dir / "images"
            if not img_dir.is_dir():
                continue
            for p in sorted(img_dir.iterdir()):
                if p.is_file() and p.suffix.lower() == ".png":
                    candidates.append((p, pid))

    inspected = inspect_batch([c[0] for c in candidates])
    rows: List[Dict[str, Any]] = []
    for p, pid in candidates:
        ok, w, h, mode, digest, err = inspected[p]
        if not ok:
            rejected.append({"path": str(p), "dataset": "02_Lung_Cancer", "reason": f"corrupt_or_unreadable: {err}"})
            continue
        rows.append({
            "path": str(p),
            "dataset": "02_Lung_Cancer",
            "modality": cfg["modality"],
            "body_part": cfg["body_part"],
            "label_raw": "nodule_slice",
            "label_unified": cfg["label_map"]["nodule_slice"],
            "split": "train",
            "patient_id": pid,
            "width": w,
            "height": h,
            "mode": mode,
            "sha256": digest,
        })

    # Assign patient-grouped 70/15/15 splits BEFORE dedup so cross-split dups resolve cleanly
    splits = group_split_by_patient(
        [r["patient_id"] for r in rows],
        [r["label_unified"] for r in rows],
        (0.70, 0.15, 0.15),
        ("train", "val", "test"),
        seed=42,
    )
    for r, sp in zip(rows, splits):
        r["split"] = sp

    deduped, dup_stats = deduplicate_rows(rows, rejected)
    return deduped, dup_stats


def build_03_brain_tumors(dataset_root: Path, rejected: List[Dict[str, str]]) -> Tuple[List[Dict[str, Any]], Dict[str, Any]]:
    cfg = load_label_map("03_Brain_Tumors")
    base = dataset_root / "03_Brain_Tumors"
    candidates: List[Tuple[Path, str, str]] = []
    for folder_sp, split_name in [("Training", "train"), ("Testing", "test")]:
        sp_dir = base / folder_sp
        if not sp_dir.exists():
            continue
        for raw_cls, uni_cls in cfg["label_map"].items():
            cls_dir = sp_dir / raw_cls
            if not cls_dir.exists():
                continue
            for p in sorted(cls_dir.iterdir()):
                if p.is_file() and p.suffix.lower() in {".jpg", ".jpeg", ".png"}:
                    candidates.append((p, split_name, raw_cls))

    inspected = inspect_batch([c[0] for c in candidates])
    rows: List[Dict[str, Any]] = []
    for p, sp, raw_cls in candidates:
        ok, w, h, mode, digest, err = inspected[p]
        if not ok:
            rejected.append({"path": str(p), "dataset": "03_Brain_Tumors", "reason": f"corrupt_or_unreadable: {err}"})
            continue
        rows.append({
            "path": str(p),
            "dataset": "03_Brain_Tumors",
            "modality": cfg["modality"],
            "body_part": cfg["body_part"],
            "label_raw": raw_cls,
            "label_unified": cfg["label_map"][raw_cls],
            "split": sp,
            "patient_id": "",
            "width": w,
            "height": h,
            "mode": mode,
            "sha256": digest,
        })

    deduped, dup_stats = deduplicate_rows(rows, rejected)
    # Keep Testing untouched; split Training stratified 85/15 into train/val
    train_indices = [i for i, r in enumerate(deduped) if r["split"] == "train"]
    train_lbls = [deduped[i]["label_unified"] for i in train_indices]
    sub_splits = stratified_split_indices(train_lbls, (0.85, 0.15), ("train", "val"), seed=42)
    for idx, sp in zip(train_indices, sub_splits):
        deduped[idx]["split"] = sp

    return deduped, dup_stats


def build_04_covid_19(dataset_root: Path, rejected: List[Dict[str, str]]) -> Tuple[List[Dict[str, Any]], Dict[str, Any]]:
    cfg = load_label_map("04_COVID_19")
    extracted_base = EXTRACTED_ROOT / "04_COVID_19" / "COVID-19_Radiography_Dataset"
    base = extracted_base if extracted_base.exists() else (dataset_root / "04_COVID_19" / "COVID-19_Radiography_Dataset")

    cutoff_idx = int(cfg.get("exclude_kermany_normal_from_idx", 8852))
    candidates: List[Tuple[Path, str]] = []

    # Log Viral Pneumonia as excluded overlap with 01_Pneumonia
    vp_dir = base / "Viral Pneumonia" / "images"
    if vp_dir.exists():
        for p in sorted(vp_dir.iterdir()):
            if p.is_file():
                rejected.append({"path": str(p), "dataset": "04_COVID_19", "reason": "excluded_kermany_01_pneumonia_overlap_viral"})

    for raw_cls in ["COVID", "Lung_Opacity", "Normal"]:
        img_dir = base / raw_cls / "images"
        if not img_dir.exists():
            continue
        for p in sorted(img_dir.iterdir()):
            if not p.is_file() or p.suffix.lower() not in {".png", ".jpg", ".jpeg"}:
                continue
            if raw_cls == "Normal":
                m = re.search(r"(\d+)", p.stem)
                if m and int(m.group(1)) >= cutoff_idx:
                    rejected.append({"path": str(p), "dataset": "04_COVID_19", "reason": "excluded_kermany_01_pneumonia_overlap_normal"})
                    continue
            candidates.append((p, raw_cls))

    inspected = inspect_batch([c[0] for c in candidates])
    rows: List[Dict[str, Any]] = []
    for p, raw_cls in candidates:
        ok, w, h, mode, digest, err = inspected[p]
        if not ok:
            rejected.append({"path": str(p), "dataset": "04_COVID_19", "reason": f"corrupt_or_unreadable: {err}"})
            continue
        rows.append({
            "path": str(p),
            "dataset": "04_COVID_19",
            "modality": cfg["modality"],
            "body_part": cfg["body_part"],
            "label_raw": raw_cls,
            "label_unified": cfg["label_map"][raw_cls],
            "split": "train",
            "patient_id": "",
            "width": w,
            "height": h,
            "mode": mode,
            "sha256": digest,
        })

    # Assign stratified 70/15/15 splits before deduplicating so any cross-split dups move to train
    splits = stratified_split_indices([r["label_unified"] for r in rows], (0.70, 0.15, 0.15), ("train", "val", "test"), seed=42)
    for r, sp in zip(rows, splits):
        r["split"] = sp

    deduped, dup_stats = deduplicate_rows(rows, rejected)
    return deduped, dup_stats


def build_09_pulmonary_fibrosis(dataset_root: Path, rejected: List[Dict[str, str]]) -> Tuple[List[Dict[str, Any]], Dict[str, Any]]:
    cfg = load_label_map("09_Pulmonary_Fibrosis")
    base = dataset_root / "09_Pulmonary_Fibrosis" / "osic-pulmonary-fibrosis-progression"
    candidates: List[Tuple[Path, str, str]] = []
    for sp in ["train", "test"]:
        sp_dir = base / sp
        if not sp_dir.exists():
            continue
        for pat_dir in sorted(sp_dir.iterdir()):
            if not pat_dir.is_dir():
                continue
            pid = pat_dir.name
            for p in sorted(pat_dir.iterdir()):
                if p.is_file() and p.suffix.lower() in {".dcm", ".dicom"}:
                    candidates.append((p, sp, pid))

    inspected = inspect_batch([c[0] for c in candidates])
    rows: List[Dict[str, Any]] = []
    for p, sp, pid in candidates:
        ok, w, h, mode, digest, err = inspected[p]
        if not ok:
            rejected.append({"path": str(p), "dataset": "09_Pulmonary_Fibrosis", "reason": f"corrupt_or_unreadable: {err}"})
            continue
        rows.append({
            "path": str(p),
            "dataset": "09_Pulmonary_Fibrosis",
            "modality": cfg["modality"],
            "body_part": cfg["body_part"],
            "label_raw": "pulmonary_fibrosis",
            "label_unified": cfg["label_map"]["pulmonary_fibrosis"],
            "split": sp,
            "patient_id": pid,
            "width": w,
            "height": h,
            "mode": mode,
            "sha256": digest,
        })

    deduped, dup_stats = deduplicate_rows(rows, rejected)
    # Keep vendor test patients (5 patients) untouched; split train patients 85/15 into train/val
    tv_indices = [i for i, r in enumerate(deduped) if r["split"] == "train"]
    if tv_indices:
        tv_pids = [deduped[i]["patient_id"] for i in tv_indices]
        tv_lbls = [deduped[i]["label_unified"] for i in tv_indices]
        new_splits = group_split_by_patient(tv_pids, tv_lbls, (0.85, 0.15), ("train", "val"), seed=42)
        for idx, sp in zip(tv_indices, new_splits):
            deduped[idx]["split"] = sp

    return deduped, dup_stats


def build_modality_manifest(
    ds_rows: Dict[str, List[Dict[str, Any]]],
    samples_per_modality: int = 4500,
    seed: int = 42,
) -> List[Dict[str, Any]]:
    """
    Create a count-balanced Modality Detector manifest (X-Ray / CT / MRI).
    Respects existing train/val/test split boundaries and patient-level CT/CXR splits.
    For 09_Pulmonary_Fibrosis, uses uniform middle slices per patient (max 16/patient).
    """
    rng = random.Random(seed)
    target_ratios = {"train": 0.70, "val": 0.15, "test": 0.15}

    def sample_balanced_by_split(pool: List[Dict[str, Any]], total: int, modality_label: str) -> List[Dict[str, Any]]:
        by_sp: Dict[str, List[Dict[str, Any]]] = defaultdict(list)
        for r in pool:
            by_sp[r["split"]].append(r)
        selected: List[Dict[str, Any]] = []
        for sp, ratio in target_ratios.items():
            want = int(round(total * ratio))
            avail = list(by_sp.get(sp, []))
            rng.shuffle(avail)
            for item in avail[:want]:
                copy_item = dict(item)
                copy_item["label_raw"] = item["modality"]
                copy_item["label_unified"] = modality_label
                selected.append(copy_item)
        return selected

    # X-Ray pool: 04_COVID_19 (all 3 active classes) + 01_Pneumonia (canonical)
    xray_pool = list(ds_rows["04_COVID_19"]) + list(ds_rows["01_Pneumonia"])
    xray_sel = sample_balanced_by_split(xray_pool, samples_per_modality, "X-Ray")

    # MRI pool: 03_Brain_Tumors
    # Note: 03_Brain_Tumors has ~77.8% train+val and ~22.2% test; resample proportionally within splits
    mri_sel = sample_balanced_by_split(ds_rows["03_Brain_Tumors"], samples_per_modality, "MRI")

    # CT pool: half from 02_Lung_Cancer (2,250) + half from 09_Pulmonary_Fibrosis (middle slices, up to 2,250)
    # Note: 09_Pulmonary_Fibrosis test has 5 patients (1,261 slices), train has ~69 patients, val ~12 patients.
    pf_by_pat: Dict[str, List[Dict[str, Any]]] = defaultdict(list)
    for r in ds_rows["09_Pulmonary_Fibrosis"]:
        pf_by_pat[r["patient_id"]].append(r)

    pf_middle_pool: List[Dict[str, Any]] = []
    for pid, slices in sorted(pf_by_pat.items()):
        # Sort numerically by filename stem where possible
        def slice_key(row: Dict[str, Any]) -> Tuple[int, str]:
            stem = Path(row["path"]).stem
            return (int(stem), stem) if stem.isdigit() else (0, stem)

        ordered = sorted(slices, key=slice_key)
        n = len(ordered)
        lo, hi = int(n * 0.2), max(int(n * 0.2) + 1, int(n * 0.8))
        mid = ordered[lo:hi]
        step = max(1, len(mid) // 16)
        pf_middle_pool.extend(mid[::step][:16])

    ct_pf = sample_balanced_by_split(pf_middle_pool, 1200, "CT")
    ct_lc = sample_balanced_by_split(ds_rows["02_Lung_Cancer"], samples_per_modality - len(ct_pf), "CT")
    ct_sel = ct_pf + ct_lc

    return xray_sel + ct_sel + mri_sel


def run_build_all(dataset_root: Path = DEFAULT_DATASET_ROOT) -> Dict[str, Any]:
    MANIFESTS_DIR.mkdir(parents=True, exist_ok=True)
    rejected: List[Dict[str, str]] = []

    print(f"[build_manifest] Dataset root: {dataset_root}")
    builders = {
        "01_Pneumonia": build_01_pneumonia,
        "02_Lung_Cancer": build_02_lung_cancer,
        "03_Brain_Tumors": build_03_brain_tumors,
        "04_COVID_19": build_04_covid_19,
        "09_Pulmonary_Fibrosis": build_09_pulmonary_fibrosis,
    }

    ds_rows: Dict[str, List[Dict[str, Any]]] = {}
    dup_reports: Dict[str, Any] = {}
    for name, fn in builders.items():
        print(f"[build_manifest] Processing {name}...")
        rows, stats = fn(dataset_root, rejected)
        ds_rows[name] = rows
        dup_reports[name] = stats
        write_manifest_csv(MANIFESTS_DIR / f"{name}.csv", rows)
        print(f"  -> {len(rows)} kept rows | dup stats: {stats}")

    # Task-specific manifests
    write_manifest_csv(MANIFESTS_DIR / "task_brain_mri.csv", ds_rows["03_Brain_Tumors"])
    write_manifest_csv(MANIFESTS_DIR / "task_chest_xray.csv", ds_rows["04_COVID_19"])
    write_manifest_csv(MANIFESTS_DIR / "task_chest_xray_external.csv", ds_rows["01_Pneumonia"])

    modality_rows = build_modality_manifest(ds_rows, samples_per_modality=4500, seed=42)
    write_manifest_csv(MANIFESTS_DIR / "task_modality_detector.csv", modality_rows)

    # Write rejected.csv
    with (MANIFESTS_DIR / "rejected.csv").open("w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=["path", "dataset", "reason"])
        w.writeheader()
        w.writerows(rejected)

    # Build summary JSON for reporting & backend
    summary: Dict[str, Any] = {"datasets": {}, "tasks": {}, "duplicates": dup_reports, "rejected_count": len(rejected)}
    for name, rows in ds_rows.items():
        split_cls = defaultdict(Counter)
        patients_per_split = defaultdict(set)
        for r in rows:
            split_cls[r["split"]][r["label_unified"]] += 1
            if r["patient_id"]:
                patients_per_split[r["split"]].add(r["patient_id"])
        summary["datasets"][name] = {
            "total_images": len(rows),
            "splits": {sp: dict(cnt) for sp, cnt in split_cls.items()},
            "patients": {sp: len(pids) for sp, pids in patients_per_split.items()} if patients_per_split else {},
        }

    for task_name, task_rows in [
        ("brain_mri", ds_rows["03_Brain_Tumors"]),
        ("chest_xray", ds_rows["04_COVID_19"]),
        ("chest_xray_external", ds_rows["01_Pneumonia"]),
        ("modality_detector", modality_rows),
    ]:
        split_cls = defaultdict(Counter)
        for r in task_rows:
            split_cls[r["split"]][r["label_unified"]] += 1
        summary["tasks"][task_name] = {
            "total_images": len(task_rows),
            "splits": {sp: dict(cnt) for sp, cnt in split_cls.items()},
        }

    with (MANIFESTS_DIR / "dataset_summary.json").open("w", encoding="utf-8") as f:
        json.dump(summary, f, indent=2)

    print(f"[build_manifest] Done. Rejected entries logged: {len(rejected)}")
    return summary


def main() -> None:
    parser = argparse.ArgumentParser(description="Build MedScan-AI dataset manifests.")
    parser.add_argument("--data-root", type=Path, default=DEFAULT_DATASET_ROOT)
    args = parser.parse_args()
    run_build_all(args.data_root)


if __name__ == "__main__":
    main()

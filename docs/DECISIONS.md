# Dataset Integration & Modeling Decisions (`docs/DECISIONS.md`)

This document records every ambiguity, data-quality finding, leakage safeguard, dropped class/dataset, and preprocessing decision made prior to training.

---

## Decision 1: Treat `C:\Users\home\Desktop\MEDICAL_IMAGE_DATASETS` as Read-Only & Extract Incomplete Archives Locally
- **Finding:** `04_COVID_19\COVID-19_Radiography_Dataset` on Desktop was only partially extracted (`Normal/images` stopped at `2,961` of `10,192`, `Normal/masks` was empty/missing, and `Viral Pneumonia/` was absent), whereas `04_COVID_19\archive.zip` contains the complete `42,335`-entry dataset (`21,165` images + `21,165` masks + `4` `.xlsx` metadata files + `README.md.txt`).
- **Decision:** Extract `04_COVID_19\archive.zip` into `data/raw_extracted/04_COVID_19/` inside the workspace, leaving `C:\Users\home\Desktop\MEDICAL_IMAGE_DATASETS` completely unmodified.
- **Note:** All segmentation mask folders (`*/masks` in `04_COVID_19` and `mask-0..3` in `02_Lung_Cancer`) are excluded from classification manifests.

## Decision 2: Drop `08_Pituitary_Tumors`, `10_Glioma`, and `11_Meningioma`
- **Finding:** Exact filename and SHA-256 verification against `03_Brain_Tumors` proved:
  - `08_Pituitary_Tumors` (1,800 images): **1,800/1,800** filenames match `03_Brain_Tumors`; `1,362` SHA-256 match `Training/pituitary` and `400` match `Testing/pituitary`.
  - `10_Glioma` (1,400 images): **1,400/1,400** SHA-256 match `03_Brain_Tumors/Training/glioma`.
  - `11_Meningioma` (1,400 images): **1,400/1,400** filenames match `03_Brain_Tumors/Training/meningioma` (including `Tr-aug-me_*` pre-augmented files); `1,386` exact SHA-256 match.
- **Decision:** Drop `08_Pituitary_Tumors`, `10_Glioma`, and `11_Meningioma` completely. Using them would inflate dataset size with duplicates and leak `03_Brain_Tumors/Testing/pituitary` into training.

## Decision 3: Drop Empty Folders (`05_X_RAY`, `06_CT_SCAN`, `07_MRI_SCAN`)
- **Finding:** All three directories contain `0` subdirectories and `0` files.
- **Decision:** Record as empty in `DATASET_REGISTRY.md` and exclude from manifest generation.

## Decision 4: `01_Pneumonia` Canonicalization, Deduplication & Patient-Level Warning
- **Finding:**
  - `01_Pneumonia\chest_xray\__MACOSX\` contains `5,856` unreadable AppleDouble `._*` files -> rejected to `data/manifests/rejected.csv` (or skipped as macOS metadata).
  - `01_Pneumonia\chest_xray\chest_xray\` is an exact mirror of `01_Pneumonia\chest_xray\{train,val,test}\` (`5,856` duplicate JPEGs).
  - Canonical `01_Pneumonia\chest_xray\{train,val,test}` still contains `32` exact intra-dataset SHA-256 duplicates (`train/PNEUMONIA`: 23, `test/NORMAL`: 3, `test/PNEUMONIA`: 3, `train/NORMAL`: 1, plus cross-split checks).
  - Filename inspection reveals `170` `person<N>` identifiers appear in both the vendor-provided `train/` and `test/` folders (a known artifact of the Kaggle Kermany `chest_xray` release), while `val/` has only `16` images (`8` NORMAL, `8` PNEUMONIA).
- **Decision:**
  1. Use canonical `01_Pneumonia\chest_xray\{train,val,test}` only (ignore `chest_xray\chest_xray\` mirror and `__MACOSX`).
  2. Remove exact SHA-256 duplicates (prioritizing `train` if any hash appears across splits).
  3. Keep vendor `test/` untouched (`621` unique images: `231` Normal, `387` Pneumonia) as the primary external pediatric test split; combine `train` + `val` and group by `patient_id` (`person<N>`, `IM-<N>`, `NORMAL2-IM-<N>`) if splitting internally, while explicitly documenting the 170 colliding `person<N>` IDs across vendor `train`/`test`.

## Decision 5: Prevent Cross-Dataset Leakage Between `04_COVID_19` and `01_Pneumonia`
- **Finding:** Per `04_COVID_19/README.md.txt` and `*.metadata.xlsx`:
  - `Normal-1`..`Normal-8851` (`8,851` images) come from **RSNA Pneumonia Detection Challenge**.
  - `Normal-8852`..`Normal-10192` (`1,341` images) come from **Kaggle `paultimothymooney/chest-xray-pneumonia`** (`01_Pneumonia`).
  - `Viral Pneumonia-1`..`Viral Pneumonia-1345` (`1,345` images) come 100% from **Kaggle `01_Pneumonia`**.
  - `Lung_Opacity-1`..`Lung_Opacity-6012` (`6,012` images) come 100% from **RSNA** (`Non-COVID lung infection`).
  - `COVID-1`..`COVID-3616` (`3,616` images) come from BIMCV-COVID19+ (`2,474`), GitHub (`765`), Eurorad (`258`), and SIRM (`119`).
  - Because `04_COVID_19` images were resized/re-encoded to `299×299` PNGs, exact SHA-256 hashing against `01_Pneumonia` JPEGs would NOT detect these duplicates!
- **Decision:**
  1. Exclude `Normal-8852..10192` (`1,341` images) and `Viral Pneumonia-1..1345` (`1,345` images) from `04_COVID_19` training/val/test (`excluded_overlap` / logged in `rejected.csv`), leaving `04_COVID_19` with **RSNA `Normal` (8,851)**, **RSNA `Lung_Opacity` → `Pneumonia` (6,012)**, and **`COVID` → `COVID-19` (3,616)**.
  2. Hold **`01_Pneumonia`** completely out of Chest X-Ray training/validation so it serves as a **100% independent external generalisation test set** (no Kermany overlap, distinct pediatric cohort).
  3. **Documented Shortcut Warning:** Within `04_COVID_19`, `Normal` and `Lung_Opacity` come from RSNA whereas `COVID` comes from BIMCV/EURORAD/SIRM/GitHub. Although all images share uniform `299×299` PNG dimensions and grayscale `L` mode, source-specific contrast/annotations/borders may exist. We will inspect Grad-CAM overlays on `COVID` vs `Pneumonia` vs `Normal` and report `01_Pneumonia` external test metrics separately.

## Decision 6: Drop Unsupported Chest X-Ray Classes (`Tuberculosis`, `Lung Cancer`, `Pulmonary Fibrosis`)
- **Finding:** Although the app's UI schema lists 6 thoracic labels (`Pneumonia, Tuberculosis, COVID-19, Lung Cancer, Pulmonary Fibrosis, Normal / No Infiltrate`), the dataset folder contains **0 Chest X-Ray images** for `Tuberculosis`, `Lung Cancer` (`02_Lung_Cancer` is CT nodule patches), or `Pulmonary Fibrosis` (`09_Pulmonary_Fibrosis` is Chest CT DICOMs).
- **Decision:** Train the Chest X-Ray DenseNet-121 classifier strictly on the **3 supported CXR classes** (`Normal / No Infiltrate`, `Pneumonia`, `COVID-19`). Document `Tuberculosis`, `Lung Cancer (CXR)`, and `Pulmonary Fibrosis (CXR)` as unsupported/dropped in `DATASET_REGISTRY.md` and expose the active 3-class capability honestly in `/api/models`.

## Decision 7: CT Disease Classifier Deferred; CT Datasets Used for Modality Detector & DICOM Pipeline
- **Finding:**
  - `02_Lung_Cancer` (`LIDC-IDRI-slices`, 875 patients, 15,548 `128×128` PNGs) contains only nodule patches + 4 radiologist segmentation masks, with **no benign/malignant or normal labels**.
  - `09_Pulmonary_Fibrosis` (86 extracted patients, 17,705 `.dcm` CT slices) contains **only IPF patients** with no healthy/control CT cohort, plus heterogeneous `RescaleIntercept` (`-1024` vs `0`) and secondary-capture sizes (`888×1100`).
- **Decision:** Do **not** train a binary CT classifier pitting `02_Lung_Cancer` against `09_Pulmonary_Fibrosis` (that would learn a 100% FoV/crop-size shortcut: `128×128` cropped patch vs `512×512` full thorax). Instead:
  - Use both `02_Lung_Cancer` and `09_Pulmonary_Fibrosis` (patient-level split; fixed middle/uniform-k slice selection for 3D DICOM volumes) as the `CT` class in the **Modality Detector**.
  - Implement full DICOM HU rescaling (`RescaleSlope * px + RescaleIntercept`) + Lung Window (`center=-600, width=1500`) and Mediastinal Window (`center=40, width=400`) in `ml/` and `backend/` so CT DICOMs render and preprocess accurately.
  - Keep CT Disease Classifier status in Model Center as `"Awaiting Multi-Class Labeled CT Dataset"` with zero fabricated metrics.

## Decision 8: Brain MRI Split & Absence of External Brain MRI Test Set
- **Finding:** `03_Brain_Tumors` is the sole independent Brain MRI source on disk (since `08`, `10`, `11` are subsets of `03_Brain_Tumors`). It has no patient IDs (image-level split).
- **Decision:**
  - Deduplicate intra-split exact SHA-256 duplicates (`187` removed -> `5,429` Training, `1,584` Testing).
  - Keep `Testing` (`1,584` images) completely untouched as `test`.
  - Split `Training` (`5,429` images) stratified 85/15 with `seed=42` into `train` (`4,614`) and `val` (`815`), saved in `data/manifests/03_Brain_Tumors.csv`.
  - Explicitly document in `DATASET_REGISTRY.md` and the UI limitations section that Brain MRI uses an **image-level split (no patient IDs)** and has **no independent external test dataset on disk**.

## Decision 9: Pre-Training Hardware & Google Colab Strategy
- **Finding:** Local workstation has Python 3.11.9 (`CPU` only, no `nvidia-smi` / CUDA GPU, `torch` not installed locally).
- **Decision:** Support both local CPU/CUDA execution and **Google Colab GPU** execution via `ml/train.py` + `docs/datasets/COLAB_SETUP.md` (reading a zipped dataset bundle from Google Drive and saving checkpoints/metrics back to Drive/project).

## Decision 10: Shortcut Audit Findings (`results/data_report/shortcut_audit.json`)
- **Brain MRI (`03_Brain_Tumors`):**
  - `No Tumor` has median size `227×242` and is `98.0% RGB` (`1,648 RGB / 29 L / 3 RGBA / 1 P`) with higher border brightness (`0.0689`) and contrast (`0.2210`).
  - Tumor classes (`Glioma`, `Meningioma`, `Pituitary Tumor`) have median size `512×512` and much lower border brightness for `Glioma` (`0.0178`) and `Meningioma` (`0.0275`), reflecting Br35H vs Figshare/SARTAJ sub-source mixing.
  - **Mitigation:** Convert all Brain MRI inputs uniformly to grayscale (`L`) for `AlShehri5BlockCNN` (and consistent RGB replication + resize for transfer learning), and inspect Grad-CAM overlays for border/background shortcuts.
- **Chest X-Ray (`04_COVID_19`):**
  - Uniform `299×299` `L` PNGs across all 3 classes (`COVID-19`, `Pneumonia`, `Normal / No Infiltrate`), removing image-size and mode shortcuts. However, `COVID-19` border intensity (`0.4469`) is higher than `Normal` (`0.3905`) and `Pneumonia` (`0.3744`) because `COVID` comes from BIMCV/SIRM/Eurorad/GitHub whereas `Normal` and `Lung_Opacity` come from RSNA.
  - **Mitigation:** Evaluate on independent `01_Pneumonia` external test (`Normal` & `Pneumonia`) and audit misclassified Grad-CAM overlays for border/text shortcuts.
- **Modality Detector (`X-Ray / CT / MRI`):**
  - Balanced equally (`4,500` per class), with mixed resolutions (`CT`: 128×128 & 512×512 DICOMs; `MRI`: median 512×512; `X-Ray`: 299×299 & 1160×768) uniformly resized to `224×224` 3-channel inputs.


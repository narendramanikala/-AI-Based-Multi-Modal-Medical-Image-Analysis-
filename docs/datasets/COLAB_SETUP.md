# Google Colab GPU Training Setup (`COLAB_SETUP.md`)

Local hardware inspection confirmed **no NVIDIA CUDA GPU** on this workstation (CPU-only Python 3.11.9). Running full 3-seed training locally on CPU would take ~3–13 hours per seed, whereas an NVIDIA T4 / L4 / A100 on Google Colab finishes each seed in **~9–18 minutes**.

---

## 1. Prepare Dataset Bundle for Google Drive

On your PC, create a zip (or copy the clean source folders, skipping `05_X_RAY`, `06_CT_SCAN`, `07_MRI_SCAN`, `08_Pituitary_Tumors`, `10_Glioma`, `11_Meningioma`, `01_Pneumonia/chest_xray/__MACOSX`, and `01_Pneumonia/chest_xray/chest_xray`) to Google Drive at:

```text
MyDrive/MedScan_AI/
├── project/                     # zipped copy of this project repo (incl. data/manifests/)
└── MEDICAL_IMAGE_DATASETS.zip   # zipped datasets:
                                 #   01_Pneumonia/chest_xray/{train,val,test}
                                 #   02_Lung_Cancer/LIDC-IDRI-slices
                                 #   03_Brain_Tumors/{Training,Testing}
                                 #   04_COVID_19/COVID-19_Radiography_Dataset (full zip extracted)
                                 #   09_Pulmonary_Fibrosis/osic-pulmonary-fibrosis-progression
```

---

## 2. Colab Notebook Cells (Copy-Paste Ready)

### Cell 1 — Mount Drive & Verify GPU
```python
from google.colab import drive
drive.mount('/content/drive')

!nvidia-smi
```

### Cell 2 — Unpack Code & Datasets to Local Colab SSD (`/content`)
*(Extracting to `/content/` instead of reading directly over Drive FUSE makes DataLoader I/O ~10× faster.)*
```bash
mkdir -p /content/medscan /content/datasets
unzip -q "/content/drive/MyDrive/MedScan_AI/project.zip" -d /content/medscan
unzip -q "/content/drive/MyDrive/MedScan_AI/MEDICAL_IMAGE_DATASETS.zip" -d /content/datasets
cd /content/medscan
pip install -q torch torchvision pydicom pillow pyyaml scikit-learn opencv-python-headless
```

### Cell 3 — Train Models (Seeds 0, 1, 2)
`--data-root /content/datasets` automatically remaps the Windows paths in `data/manifests/*.csv` to `/content/datasets/...`.

```bash
# 1. Brain MRI — AlShehri 5-block CNN (seeds 0, 1, 2)
for s in 0 1 2; do
  PYTHONUTF8=1 python -m ml.train --task brain_mri --model alshehri_cnn --seed $s --data-root /content/datasets
done

# 2. Brain MRI — DenseNet-121 Transfer Learning Baseline (seeds 0, 1, 2)
for s in 0 1 2; do
  PYTHONUTF8=1 python -m ml.train --task brain_mri --model densenet121_mri --seed $s --data-root /content/datasets
done

# 3. Chest X-Ray — DenseNet-121 (no CLAHE vs CLAHE ablation on seed 0, then 3 seeds on winner)
PYTHONUTF8=1 python -m ml.train --task chest_xray --model densenet121_cxr --seed 0 --data-root /content/datasets
PYTHONUTF8=1 python -m ml.train --task chest_xray --model densenet121_cxr --seed 0 --clahe --data-root /content/datasets
# Once val macro-F1 confirms whether --clahe helps:
for s in 1 2; do
  PYTHONUTF8=1 python -m ml.train --task chest_xray --model densenet121_cxr --seed $s --data-root /content/datasets
done

# 4. Modality Detector — ResNet-18 (X-Ray / CT / MRI, seeds 0, 1, 2)
for s in 0 1 2; do
  PYTHONUTF8=1 python -m ml.train --task modality_detector --model resnet18_modality --seed $s --data-root /content/datasets
done
```

### Cell 4 — Copy Checkpoints & Results Back to Google Drive
```bash
mkdir -p /content/drive/MyDrive/MedScan_AI/artifacts
cp -r checkpoints /content/drive/MyDrive/MedScan_AI/artifacts/
cp -r results /content/drive/MyDrive/MedScan_AI/artifacts/
```

Download `artifacts/checkpoints/` and `artifacts/results/` back into your local project root (`c:\Users\home\Downloads\project 4-2\checkpoints\` and `results/`). The FastAPI backend reads `results/` and `checkpoints/` automatically with no code edits.

---

## 3. Estimated Colab T4 GPU Time

| Task / Model | Train Images | Epochs / Seed | Est. Time / Seed (T4) | Est. 3-Seed Total (T4) |
|---|---|---|---|---|
| `brain_mri / alshehri_cnn` | 4,614 | 50 | ~13.3 min | ~40.0 min |
| `brain_mri / densenet121_mri` | 4,614 | 25 | ~9.2 min | ~27.5 min |
| `chest_xray / densenet121_cxr` | 12,935 | 20 | ~18.3 min | ~55.0 min |
| `modality_detector / resnet18_modality` | 9,450 | 15 | ~8.8 min | ~26.3 min |
| **Total (all 4 models × 3 seeds)** | — | — | — | **~2.5 hours** |

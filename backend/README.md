# Backend: AI-Based Multi-Modal Medical Image Analysis & Explainable Disease Diagnosis

**Institution:** Vasireddy Venkatadri Institute of Technology (VVIT)  
**Department:** Computer Science and Engineering / Artificial Intelligence & Machine Learning  
**Batch:** AIML – B11  

---

## Architecture Overview

```
Medical Image Upload
       ↓
Modality Detection (/api/modality-detect)
       ↓
Image Preprocessing (Histogram Equalization / Resampling)
       ↓
CNN Disease Classification (/api/predict)
       ↓
Grad-CAM Explainability (/api/gradcam)
       ↓
RAG Biomedical Evidence Retrieval (/api/rag/retrieve)
       ↓
LLM Clinical Synthesis (/api/analyze)
       ↓
Structured Decision-Support Report (/api/report/generate)
```

---

## Quickstart

1. Install requirements:
   ```bash
   pip install -r requirements.txt
   ```

2. Run the development server:
   ```bash
   uvicorn backend.main:app --host 0.0.0.0 --port 8000 --reload
   ```

3. Open Swagger Interactive API Documentation:
   ```
   http://localhost:8000/api/docs
   ```

---

## Integrating Real Trained PyTorch Checkpoints

1. Place your checkpoint weights in `backend/checkpoints/`:
   - `efficientnet_b4_brain_mri.pth` (Brain MRI 4-class model)
   - `densenet121_chest_xray.pth` (Thoracic X-Ray multi-disease model)

2. Update `backend/services/cnn_inference.py`:
   - Uncomment `import torch` and `torchvision.models`
   - Set `self.models_loaded = True`
   - Load the model:
     ```python
     self.brain_model = torch.load("checkpoints/efficientnet_b4_brain_mri.pth", map_location=self.device)
     self.brain_model.eval()
     ```
   - In `run_inference()`, forward tensor through `self.brain_model` and apply `torch.softmax(logits, dim=1)`.

3. Update `backend/services/gradcam_engine.py`:
   - Register target layer hooks:
     ```python
     # For DenseNet-121:
     target_layer = model.features.denseblock4.denselayer16.conv2
     # For EfficientNet-B4:
     target_layer = model.features.top_conv
     ```
   - Compute gradient-weighted feature maps:
     $$L^c_{\text{Grad-CAM}} = \text{ReLU}\left(\sum_k \alpha_k^c A^k\right)$$
   - Blend with original image using OpenCV colormaps.

---

## Clinical Notice
This backend is an academic research prototype and clinical decision-support system. It must **not** be deployed as a primary diagnostic tool. All outputs require clinical validation by certified medical practitioners.

# AI-Based Multi-Modal Medical Image Analysis & Explainable Disease Diagnosis

**Research & Clinical Decision-Support Workstation**  
**Institution:** Vasireddy Venkatadri Institute of Technology (VVIT)  
**Department:** Computer Science and Engineering / Artificial Intelligence & Machine Learning  
**Batch:** AIML – B11  

---

## Academic Disclaimer
> **IMPORTANT:** This system is an **AI-assisted research and clinical decision-support prototype**. It does **NOT** claim to replace radiologists, physicians, or clinical diagnosis. Every diagnostic result must clearly be interpreted as an auxiliary statistical pattern match and **not** a final medical diagnosis.

---

## Features & Capabilities

- **Multi-Modal Imaging Support:**
  - **Chest X-Ray / Thoracic:** Pneumonia, COVID-19, Tuberculosis, Lung Cancer, Pulmonary Fibrosis, Normal Baseline.
  - **Brain MRI:** Pituitary Tumors, Glioma, Meningioma, No Tumor Control.
  - **Computed Tomography (CT):** Axial pulmonary slice exploration and Hounsfield Unit windowing.
- **Explainable AI (Grad-CAM):**
  - Gradient-weighted Class Activation Mapping computed at deepest convolutional feature layers.
  - Interactive opacity slider, colormaps (Jet, Turbo, Viridis, Inferno), synchronized split-screen comparison, and peak coordinate attribution.
- **RAG Biomedical Literature Retrieval:**
  - Grounded in authentic peer-reviewed publications from *JAMA*, *The Lancet*, *Radiology*, and *ATS/IDSA*.
  - Cosine vector relevance scoring with verifiable DOIs and excerpts.
- **Guarded LLM Clinical Synthesis:**
  - Non-prescriptive, structured clinical summaries: AI Interpretation, Pathology Overview, Model Findings, Explainability, Considerations, and Diagnostic Workup.
- **Structured Report Generation:**
  - One-click print / PDF export with VVIT institutional header, case metadata, probability distribution table, Grad-CAM attention footprint, and regulatory disclaimers.
- **Analysis History & Split-Screen Comparison:**
  - Longitudinal case archives and synchronized dual-viewport comparison.

---

## Directory Structure

```
med-multimodal-ai/
├── frontend/            # React 18 + TypeScript + Vite + Tailwind CSS + Lucide
│   ├── src/
│   │   ├── components/  # Diagnostic workspace, viewers, results, Grad-CAM studio, RAG, reports
│   │   ├── context/     # Global state management and pipeline execution
│   │   ├── data/        # High-resolution benchmark cases and SVG scans
│   │   ├── services/    # Centralized typed API client with offline fallback
│   │   └── types/       # Strict clinical & SaMD TypeScript interfaces
│   └── package.json
└── backend/             # FastAPI microservice
    ├── api/routes/      # analyze, predict, gradcam, rag, report, models, datasets, history, system
    ├── core/            # Config, CORS, sanitization
    ├── models/          # Strict Pydantic schemas
    ├── services/        # CNN inference, Grad-CAM engine, RAG retrieval, LLM synthesis
    ├── requirements.txt
    └── README.md        # Guide for plugging in real PyTorch checkpoints (.pt/.pth)
```

---

## Quickstart Instructions

### 1. Launching the Frontend
From `frontend/`:
```bash
npm install
npm run dev
```
Open your browser at `http://localhost:3000` (or `http://localhost:5173`).

### 2. Launching the FastAPI Backend (Optional)
From `backend/`:
```bash
pip install -r requirements.txt
uvicorn backend.main:app --host 0.0.0.0 --port 8000 --reload
```
Interactive Swagger API documentation will be available at `http://localhost:8000/api/docs`.

*Note: The frontend operates fully and autonomously in **Pre-calibrated Benchmark Demo Mode** even when the backend is offline!*

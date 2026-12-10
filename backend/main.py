"""
FastAPI Main Entry Point: AI-Based Multi-Modal Medical Image Analysis
Serves both /api/* endpoints and the built React SPA (frontend/dist/) + /samples/
so the full-stack application runs cleanly from a single URL.
"""
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from .api.routes import (
    analyze,
    datasets,
    gradcam,
    history,
    modality_detect,
    models,
    predict,
    rag,
    report,
    system,
)
from .core.config import settings

PROJECT_ROOT = Path(__file__).resolve().parents[1]
FRONTEND_DIST = PROJECT_ROOT / "frontend" / "dist"
SAMPLES_DIR = PROJECT_ROOT / "frontend" / "public" / "samples"

app = FastAPI(
    title=settings.PROJECT_NAME,
    description=(
        "Research-grade clinical decision-support backend combining "
        "CNNs, Grad-CAM explainability, RAG, and guarded clinical reasoning."
    ),
    version="1.1.0",
    docs_url="/api/docs",
    openapi_url="/api/openapi.json",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(analyze.router, prefix=settings.API_PREFIX)
app.include_router(modality_detect.router, prefix=settings.API_PREFIX)
app.include_router(predict.router, prefix=settings.API_PREFIX)
app.include_router(gradcam.router, prefix=settings.API_PREFIX)
app.include_router(rag.router, prefix=settings.API_PREFIX)
app.include_router(report.router, prefix=settings.API_PREFIX)
app.include_router(models.router, prefix=settings.API_PREFIX)
app.include_router(datasets.router, prefix=settings.API_PREFIX)
app.include_router(system.router, prefix=settings.API_PREFIX)
app.include_router(history.router, prefix=settings.API_PREFIX)


@app.get("/api/health")
async def health():
    return {
        "status": "online",
        "service": settings.PROJECT_NAME,
        "institution": settings.INSTITUTION,
        "department": settings.DEPARTMENT,
        "batch": settings.BATCH,
        "docs": "/api/docs",
    }


if SAMPLES_DIR.exists():
    app.mount("/samples", StaticFiles(directory=str(SAMPLES_DIR)), name="samples")

if (FRONTEND_DIST / "assets").exists():
    app.mount("/assets", StaticFiles(directory=str(FRONTEND_DIST / "assets")), name="assets")


@app.get("/{full_path:path}")
async def serve_spa(full_path: str):
    index_file = FRONTEND_DIST / "index.html"
    if index_file.exists():
        candidate = FRONTEND_DIST / full_path
        if full_path and candidate.is_file():
            return FileResponse(str(candidate))
        return FileResponse(str(index_file))
    return {
        "status": "online",
        "service": settings.PROJECT_NAME,
        "docs": "/api/docs",
        "note": "Build frontend/dist to serve UI from root URL.",
    }


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("backend.main:app", host="0.0.0.0", port=8000, reload=False)

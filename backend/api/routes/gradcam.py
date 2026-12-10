"""
Grad-CAM Explainability Route: /api/gradcam
"""
from fastapi import APIRouter, File, Form, UploadFile

from ...models.schemas import GradCAMResponse
from ...services.gradcam_engine import gradcam_engine

router = APIRouter(prefix="/gradcam", tags=["Grad-CAM Explainability"])


@router.post("", response_model=GradCAMResponse)
async def generate_gradcam(
    file: UploadFile = File(...),
    modality: str = Form("Chest X-Ray"),
    target_class: str = Form("Pneumonia"),
    case_id: str = Form("DEMO-CASE"),
):
    content = await file.read()
    return gradcam_engine.compute_gradcam(
        image_bytes=content,
        modality=modality,
        target_class=target_class,
        case_id=case_id,
        filename=file.filename or "",
    )

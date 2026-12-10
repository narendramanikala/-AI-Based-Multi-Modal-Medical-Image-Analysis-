"""
CNN Disease Classification Route: /api/predict
"""
import uuid
from fastapi import APIRouter, File, Form, UploadFile

from ...models.schemas import PredictionResponse
from ...services.cnn_inference import cnn_service

router = APIRouter(prefix="/predict", tags=["CNN Disease Prediction"])


@router.post("", response_model=PredictionResponse)
async def predict_disease(
    file: UploadFile = File(...),
    modality: str = Form("Chest X-Ray"),
    force_demo: bool = Form(True),
):
    case_id = f"CASE-{uuid.uuid4().hex[:8].upper()}"
    content = await file.read()
    return cnn_service.run_inference(content, modality, case_id, force_demo, filename=file.filename or "")

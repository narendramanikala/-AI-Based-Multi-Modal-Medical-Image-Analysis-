"""
Modality Detection Route: /api/modality-detect
Uses DICOM tags, trained ResNet-18 checkpoint (when present), or image-statistic heuristics.
"""
from fastapi import APIRouter, File, UploadFile

from ...models.schemas import ModalityDetectResponse
from ...services.cnn_inference import cnn_service

router = APIRouter(prefix="/modality-detect", tags=["Modality Detection"])


@router.post("", response_model=ModalityDetectResponse)
async def detect_modality(file: UploadFile = File(...)):
    content = await file.read()
    mod, conf, details, is_demo = cnn_service.detect_modality(content, file.filename or "")
    details["content_type"] = file.content_type
    details["size"] = len(content)
    return ModalityDetectResponse(
        detected_modality=mod,
        confidence=conf,
        modality_details=details,
        is_demo=is_demo,
    )

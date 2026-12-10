"""
Clinical AI Report Generation Route: /api/report/generate
"""
from fastapi import APIRouter
from ...models.schemas import ReportGenerateRequest
from ...services.report_generator import report_service

router = APIRouter(prefix="/report", tags=["Clinical Report Generation"])

@router.post("/generate")
async def generate_report(req: ReportGenerateRequest):
    return report_service.generate_report(req)

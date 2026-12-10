"""
System configuration for AI-Based Multi-Modal Medical Image Analysis
VVIT CSE/AIML - Batch AIML-B11
"""
import os
from pydantic import BaseModel

class Settings(BaseModel):
    PROJECT_NAME: str = "AI-Based Multi-Modal Disease Diagnosis"
    INSTITUTION: str = "Vasireddy Venkatadri Institute of Technology (VVIT)"
    DEPARTMENT: str = "CSE / Artificial Intelligence & Machine Learning"
    BATCH: str = "AIML - B11"
    API_PREFIX: str = "/api"
    CORS_ORIGINS: list[str] = [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ]
    MAX_UPLOAD_SIZE_MB: int = 25
    ALLOWED_EXTENSIONS: set[str] = {".png", ".jpg", ".jpeg", ".dcm", ".dicom", ".webp"}
    DEVICE: str = "cuda" if os.getenv("USE_CUDA", "0") == "1" else "cpu"
    MODELS_DIR: str = os.getenv("MODELS_DIR", "./checkpoints")

settings = Settings()

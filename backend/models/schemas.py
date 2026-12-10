"""
Pydantic Schemas for Multi-Modal Medical AI
Strict scientific types with FDA SaMD clinical guardrails
"""
from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field

class ModalityDetectResponse(BaseModel):
    detected_modality: str = Field(..., description="X-Ray | CT | MRI | Unknown")
    confidence: float = Field(..., description="Detection confidence 0.0 - 1.0")
    modality_details: Dict[str, Any] = Field(default_factory=dict)
    anatomical_region: Optional[str] = None
    is_demo: bool = False

class ClassProbability(BaseModel):
    label: str
    probability: float
    percentage: str
    risk_level: str = "normal" # normal | moderate | high

class PredictionResponse(BaseModel):
    case_id: str
    modality: str
    model_name: str
    model_version: str
    predicted_condition: str
    confidence: float
    risk_status: str
    probabilities: List[ClassProbability]
    inference_time_ms: float
    input_shape: List[int]
    is_demo: bool = False
    disclaimer: str = (
        "AI-assisted analysis only. This output is not a definitive diagnosis. "
        "Clinical interpretation must be performed by a qualified healthcare professional."
    )

class GradCAMResponse(BaseModel):
    case_id: str
    target_class: str
    model_layer: str
    heatmap_base64: str
    overlay_base64: str
    peak_activation_coords: Dict[str, int]
    coverage_percentage: float
    max_intensity: float
    disclaimer: str = (
        "Highlighted regions represent image areas that contributed most strongly "
        "to the model's prediction. Highlighted regions do not represent confirmed pathology."
    )

class RAGEvidenceItem(BaseModel):
    id: str
    title: str
    authors: str
    journal: str
    year: int
    doi: str
    relevance_score: float
    key_findings: str
    excerpt: str
    url: Optional[str] = None
    source_type: str = "Peer-Reviewed Literature" # or Clinical Guideline, Consensus Protocol

class RAGRetrieveResponse(BaseModel):
    query: str
    condition: str
    total_found: int
    items: List[RAGEvidenceItem]

class LLMSummaryResponse(BaseModel):
    case_id: str
    condition: str
    ai_interpretation: str
    disease_overview: str
    model_findings: str
    explainability_summary: str
    supporting_evidence: str
    patient_context_correlation: Optional[str] = None
    dataset_grounding: Optional[Dict[str, Any]] = None
    possible_considerations: List[str]
    suggested_investigations: List[str]
    limitations: List[str]
    sources_cited: List[str]
    clinical_safety_notice: str = (
        "Based on the model output and retrieved biomedical literature. "
        "This is an automated decision-support synthesis and does not constitute "
        "medical advice or prescriptive treatment recommendations."
    )

class ReportGenerateRequest(BaseModel):
    case_id: str
    patient_identifier: Optional[str] = "ANON-RESEARCH-CASE"
    age: Optional[str] = "--"
    gender: Optional[str] = "--"
    clinical_notes: Optional[str] = None
    prediction: PredictionResponse
    gradcam: Optional[GradCAMResponse] = None
    evidence: Optional[List[RAGEvidenceItem]] = None
    summary: Optional[LLMSummaryResponse] = None

class SystemStatusResponse(BaseModel):
    cnn_online: bool
    gradcam_ready: bool
    rag_connected: bool
    llm_connected: bool
    active_models_count: int
    indexed_documents_count: int
    total_analyses_performed: int
    device: str
    institution: str
    department: str
    batch: str

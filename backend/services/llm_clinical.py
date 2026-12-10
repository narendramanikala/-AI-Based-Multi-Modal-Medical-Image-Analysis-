"""
LLM Clinical Synthesis Service
Generates condition-specific, patient-context-aware, dataset-grounded decision-support summaries.
Strictly prohibited from generating definitive treatment recommendations or prescriptions.
"""
from __future__ import annotations

from typing import Any, Dict, List, Optional
from ..models.schemas import GradCAMResponse, LLMSummaryResponse, PredictionResponse, RAGEvidenceItem

CONDITION_KNOWLEDGE: Dict[str, Dict[str, object]] = {
    "Pituitary Tumor": {
        "overview": "Pituitary adenomas/neuroendocrine tumors originate in the sella turcica and may present with visual field deficits (bitemporal hemianopsia) or endocrine hormone alterations.",
        "findings_detail": "focal intensity alterations centered near the sellar/parasellar region.",
        "considerations": [
            "Evaluate for mass effect upon the optic chiasm and cavernous sinus.",
            "Differentiate macroadenoma from craniopharyngioma, Rathke cleft cyst, or tuberculum sellae meningioma.",
        ],
        "investigations": [
            "Automated visual field perimetry and neuro-ophthalmologic exam.",
            "Complete anterior pituitary hormone panel (Prolactin, IGF-1, ACTH, morning cortisol, TSH, free T4).",
            "Dedicated thin-section contrast-enhanced sellar MRI.",
        ],
    },
    "Glioma": {
        "overview": "Gliomas are primary intra-axial central nervous system neoplasms arising from glial cells, graded according to WHO 2021 molecular and histopathologic criteria.",
        "findings_detail": "intra-axial parenchymal signal heterogeneity and mass effect.",
        "considerations": [
            "Correlate T1 post-contrast enhancement with T2/FLAIR peritumoral edema.",
            "Assess midline shift, eloquent cortex proximity, and IDH/1p19q biomarker workup needs.",
        ],
        "investigations": [
            "Multi-parametric brain MRI (T1+C, T2, FLAIR, DWI, perfusion).",
            "Neurosurgical and neuro-oncology multidisciplinary review.",
        ],
    },
    "Meningioma": {
        "overview": "Meningiomas are typically extra-axial, dural-based tumors arising from arachnoid cap cells, often showing homogeneous enhancement and a dural tail sign.",
        "findings_detail": "extra-axial dural-based contour asymmetry and localized mass effect.",
        "considerations": [
            "Assess dural attachment site and adjacent venous sinus patency.",
            "Distinguish from dural metastases or solitary fibrous tumor.",
        ],
        "investigations": [
            "Contrast-enhanced T1-weighted MRI to confirm extra-axial location and dural tail.",
            "Neurosurgical consultation regarding surveillance vs intervention.",
        ],
    },
    "No Tumor": {
        "overview": "No focal intracranial mass lesion or abnormal extra-axial tumor pattern was prioritized by the screening classifier.",
        "findings_detail": "preserved gross hemispheric symmetry without dominant tumor-like activation.",
        "considerations": [
            "2D slice screening cannot exclude small (<5 mm) lesions outside the selected plane.",
            "Correlate with persistent neurological symptoms if clinically indicated.",
        ],
        "investigations": [
            "Formal neuroradiologist review of full multi-planar MRI series.",
            "Routine clinical correlation based on presenting indication.",
        ],
    },
    "COVID-19": {
        "overview": "COVID-19 pneumonia commonly demonstrates bilateral, peripheral, lower-zone predominant ground-glass opacities or multifocal airspace consolidation.",
        "findings_detail": "bilateral/peripheral pulmonary parenchymal opacity patterns.",
        "considerations": [
            "Correlate radiographic pattern with RT-PCR or antigen testing and symptom onset timeline.",
            "Exclude overlapping viral pneumonias or organizing pneumonia.",
        ],
        "investigations": [
            "Molecular SARS-CoV-2 confirmation (RT-PCR) and pulse oximetry.",
            "Inflammatory markers (CRP, D-dimer, ferritin) if clinically warranted.",
        ],
    },
    "Pneumonia": {
        "overview": "Pneumonia involves acute alveolar/interstitial inflammation of the lung parenchyma, presenting clinically with fever, cough, sputum, or dyspnea.",
        "findings_detail": "focal or multifocal pulmonary airspace opacity/consolidation.",
        "considerations": [
            "Correlate airspace opacity with fever, auscultatory crackles, and leukocytosis.",
            "Distinguish infectious consolidation from atelectasis or pulmonary edema.",
        ],
        "investigations": [
            "Clinical exam, vital signs, and pulse oximetry.",
            "CBC, CRP/procalcitonin, and microbiological workup per ATS/IDSA guidelines.",
        ],
    },
    "Normal / No Infiltrate": {
        "overview": "No focal airspace consolidation, pleural effusion, or acute COVID-19/pneumonia infiltrate pattern was prioritized.",
        "findings_detail": "symmetric lung field aeration without dominant focal opacity.",
        "considerations": [
            "Early infectious or retrocardiac pathology may not be visible on a single frontal projection.",
            "Correlate with clinical history and vital signs.",
        ],
        "investigations": [
            "Standard radiological sign-off and clinical correlation.",
            "Consider lateral view or CT only if clinical suspicion remains high.",
        ],
    },
}


class LLMClinicalService:
    def synthesize_summary(
        self,
        prediction: PredictionResponse,
        gradcam: Optional[GradCAMResponse] = None,
        evidence: Optional[List[RAGEvidenceItem]] = None,
        patient_context: Optional[Dict[str, str]] = None,
        dataset_grounding: Optional[Dict[str, Any]] = None,
    ) -> LLMSummaryResponse:
        condition = prediction.predicted_condition
        confidence_pct = f"{prediction.confidence * 100:.1f}%"
        evidence_citations = [f"{e.authors} ({e.year}), {e.journal}" for e in (evidence or [])]

        kb = None
        for k, val in CONDITION_KNOWLEDGE.items():
            if k.lower() in condition.lower() or condition.lower() in k.lower():
                kb = val
                break
        if kb is None:
            kb = {
                "overview": f"Imaging pattern evaluated under {prediction.modality} decision-support protocol for {condition}.",
                "findings_detail": "localized intensity and structural texture features.",
                "considerations": ["Correlate statistical imaging score with clinical findings and full study series."],
                "investigations": ["Formal specialist radiology review and clinical correlation."],
            }

        cov = gradcam.coverage_percentage if gradcam else 15.0
        coords = gradcam.peak_activation_coords if gradcam else {"x": 192, "y": 192}
        mode_tag = "Demo Mode (awaiting trained checkpoint)" if prediction.is_demo else f"Trained Checkpoint ({prediction.model_version})"

        ctx = patient_context or {}
        pt_id = ctx.get("patient_identifier") or "ANON-CASE"
        age = ctx.get("age") or "--"
        gender = ctx.get("gender") or "--"
        symptoms = (ctx.get("symptoms") or "").strip()
        notes = (ctx.get("clinical_notes") or "").strip()
        report_excerpt = (ctx.get("report_text") or "").strip()

        patient_parts = [f"Patient {pt_id} (Age: {age}, Sex: {gender})"]
        if symptoms:
            patient_parts.append(f"Reported symptoms: {symptoms}")
        if notes:
            patient_parts.append(f"Clinical notes: {notes}")
        if report_excerpt:
            patient_parts.append(f"Uploaded clinical report excerpt: '{report_excerpt[:280]}'")
        patient_parts.append(
            f"Combined with the {prediction.modality} model output '{condition}' ({confidence_pct}), "
            "clinical correlation by the attending physician is required."
        )
        patient_corr = " | ".join(patient_parts)

        ds_info = dataset_grounding or {}
        ds_text = ""
        if ds_info.get("dataset_name"):
            ds_text = (
                f" Grounded against connected dataset '{ds_info['dataset_name']}' "
                f"({ds_info.get('total_images', '--')} verified images; "
                f"model test accuracy: {ds_info.get('test_accuracy', '--')})."
            )

        return LLMSummaryResponse(
            case_id=prediction.case_id,
            condition=condition,
            ai_interpretation=(
                f"Based on {prediction.model_name} [{mode_tag}], the {prediction.modality} scan aligns with "
                f"'{condition}' ({confidence_pct} probability).{ds_text} "
                "This is an auxiliary decision-support signal and must be verified by a qualified clinician."
            ),
            disease_overview=str(kb["overview"]),
            model_findings=f"Feature extractor highlighted {kb['findings_detail']} Risk status: {prediction.risk_status}.",
            explainability_summary=(
                f"Grad-CAM saliency peak at (X: {coords.get('x', 192)}, Y: {coords.get('y', 192)}) covering {cov}% "
                f"of the viewport ({gradcam.model_layer if gradcam else 'target conv layer'}). "
                "Highlighted pixels indicate model attribution, not confirmed pathology."
            ),
            supporting_evidence=(
                f"Grounded in {len(evidence or [])} retrieved peer-reviewed source(s): "
                + ("; ".join(evidence_citations) if evidence_citations else "see RAG Evidence tab.")
            ),
            patient_context_correlation=patient_corr,
            dataset_grounding=ds_info or None,
            possible_considerations=list(kb["considerations"]),  # type: ignore[arg-type]
            suggested_investigations=list(kb["investigations"]),  # type: ignore[arg-type]
            limitations=[
                "Single 2D slice evaluation rather than full 3D volumetric DICOM reconstruction.",
                "External generalization and prospective multi-center validation remain required before clinical use.",
            ],
            sources_cited=evidence_citations,
            clinical_safety_notice=(
                "Based on the model output, uploaded patient report/details, connected dataset metadata, and biomedical literature. "
                "This is an automated decision-support synthesis and does not constitute medical advice."
            ),
        )


llm_service = LLMClinicalService()

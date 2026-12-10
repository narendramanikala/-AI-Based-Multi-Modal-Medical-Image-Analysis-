"""
Unified Analysis Pipeline Endpoint: /api/analyze
Accepts target disease test, patient details, optional uploaded clinical/lab report,
and medical scan; runs Modality Detection, Preprocessing, Trained/Demo CNN Inference,
Grad-CAM, RAG Retrieval, Dataset Grounding, and Clinical Synthesis.
"""
import base64
import io
import json
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, Optional

from fastapi import APIRouter, File, Form, UploadFile

from ...models.schemas import ModalityDetectResponse
from ...services.cnn_inference import cnn_service, decode_uploaded_image
from ...services.gradcam_engine import gradcam_engine
from ...services.llm_clinical import llm_service
from ...services.rag_retrieval import rag_service
from .history import append_history_record

router = APIRouter(prefix="/analyze", tags=["Analysis Pipeline"])

PROJECT_ROOT = Path(__file__).resolve().parents[3]
MANIFESTS_DIR = PROJECT_ROOT / "data" / "manifests"
RESULTS_DIR = PROJECT_ROOT / "results"


def _build_dataset_grounding(modality: str, target_task: str, predicted_condition: str) -> Dict[str, Any]:
    task_key = target_task if target_task in {"brain_mri", "chest_xray"} else (
        "brain_mri" if "MRI" in modality.upper() else ("chest_xray" if "X-RAY" in modality.upper() else "modality_detector")
    )
    summary_path = MANIFESTS_DIR / "dataset_summary.json"
    ds_summary = json.loads(summary_path.read_text(encoding="utf-8")) if summary_path.exists() else {}
    task_info = ds_summary.get("tasks", {}).get(task_key, {})

    ds_name = {
        "brain_mri": "03_Brain_Tumors (Figshare/SARTAJ/Br35H)",
        "chest_xray": "04_COVID_19 + External Test 01_Pneumonia",
        "modality_detector": "02_Lung_Cancer + 09_Pulmonary_Fibrosis (CT)",
    }.get(task_key, task_key)

    # Check trained model metrics in results/<task>/<model>/summary.json
    model_metrics: Dict[str, Any] = {}
    task_results_dir = RESULTS_DIR / task_key
    if task_results_dir.exists():
        for sum_file in sorted(task_results_dir.glob("*/summary.json")):
            data = json.loads(sum_file.read_text(encoding="utf-8"))
            tsum = data.get("test_summary", {})
            acc = tsum.get("accuracy", {}).get("mean") if isinstance(tsum.get("accuracy"), dict) else None
            mf1 = tsum.get("macro_f1", {}).get("mean") if isinstance(tsum.get("macro_f1"), dict) else None
            ext = data.get("latest_run", {}).get("external_test_metrics")
            model_metrics = {
                "model": data.get("model"),
                "seeds": data.get("seeds_completed", []),
                "test_accuracy": f"{acc * 100:.2f}%" if acc is not None else "--",
                "test_macro_f1": f"{mf1 * 100:.2f}%" if mf1 is not None else "--",
                "external_test_accuracy": f"{ext['accuracy'] * 100:.2f}%" if ext else "--",
                "checkpoint_sha256": (data.get("latest_run", {}).get("checkpoint_sha256") or "")[:16],
            }
            break

    splits = task_info.get("splits", {})
    class_train_count = splits.get("train", {}).get(predicted_condition, "--")
    return {
        "task": task_key,
        "dataset_name": ds_name,
        "total_images": task_info.get("total_images", 0),
        "train_split_class_count": class_train_count,
        "splits": splits,
        **model_metrics,
    }


@router.post("")
async def analyze_medical_image(
    file: UploadFile = File(...),
    target_task: str = Form("auto"),
    modality_hint: Optional[str] = Form(None),
    patient_identifier: str = Form("ANON-PATIENT"),
    age: str = Form("--"),
    gender: str = Form("--"),
    symptoms: str = Form(""),
    clinical_notes: str = Form(""),
    report_text: str = Form(""),
    report_file: Optional[UploadFile] = File(None),
    force_demo: bool = Form(True),
):
    case_id = f"CASE-{uuid.uuid4().hex[:8].upper()}"
    content = await file.read()
    filename = file.filename or "scan.png"

    parsed_report = report_text.strip()
    if report_file is not None:
        rep_bytes = await report_file.read()
        try:
            file_txt = rep_bytes.decode("utf-8", errors="ignore").strip()
            if file_txt:
                parsed_report = f"{parsed_report}\n[{report_file.filename}] {file_txt}".strip()
        except Exception:
            pass

    img, img_meta = decode_uploaded_image(content, filename)
    buf = io.BytesIO()
    img.convert("RGB").save(buf, format="PNG")
    preview_b64 = "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode("ascii")

    # Map explicit target_task selection to modality when chosen by user
    task_to_mod = {
        "brain_mri": "Brain MRI",
        "chest_xray": "Chest X-Ray",
        "ct_reference": "CT",
    }
    if target_task in task_to_mod:
        detected_mod = task_to_mod[target_task]
        mod_conf = 1.0
        mod_demo = False
    elif modality_hint and modality_hint != "auto":
        detected_mod = modality_hint
        mod_conf = 1.0
        mod_demo = False
    else:
        detected_mod, mod_conf, img_meta, mod_demo = cnn_service.detect_modality(content, filename)

    mod_resp = ModalityDetectResponse(
        detected_modality=detected_mod,
        confidence=mod_conf,
        modality_details={**img_meta, "target_task": target_task, "format": file.content_type, "size_bytes": len(content)},
        is_demo=mod_demo,
    )

    pred_resp = cnn_service.run_inference(
        image_bytes=content,
        modality=detected_mod,
        case_id=case_id,
        force_demo=force_demo,
        filename=filename,
    )

    gradcam_resp = gradcam_engine.compute_gradcam(
        image_bytes=content,
        modality=detected_mod,
        target_class=pred_resp.predicted_condition,
        case_id=case_id,
        filename=filename,
    )

    rag_query = " ".join(x for x in [detected_mod, pred_resp.predicted_condition, symptoms, parsed_report[:160]] if x)
    rag_resp = rag_service.retrieve_evidence(
        condition=pred_resp.predicted_condition,
        query=rag_query,
    )

    dataset_grounding = _build_dataset_grounding(detected_mod, target_task, pred_resp.predicted_condition)

    summary_resp = llm_service.synthesize_summary(
        prediction=pred_resp,
        gradcam=gradcam_resp,
        evidence=rag_resp.items,
        patient_context={
            "patient_identifier": patient_identifier,
            "age": age,
            "gender": gender,
            "symptoms": symptoms,
            "clinical_notes": clinical_notes,
            "report_text": parsed_report,
        },
        dataset_grounding=dataset_grounding,
    )

    append_history_record({
        "case_id": case_id,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "modality": detected_mod,
        "prediction": pred_resp.predicted_condition,
        "confidence": pred_resp.confidence,
        "confidence_pct": f"{pred_resp.confidence * 100:.1f}%",
        "model": pred_resp.model_name,
        "status": "Clinical Correlation Recommended",
        "priority": "Normal" if "no tumor" in pred_resp.predicted_condition.lower() or "normal" in pred_resp.predicted_condition.lower() else "High",
        "patient_identifier": patient_identifier,
        "has_gradcam": True,
        "has_report": True,
        "is_demo": pred_resp.is_demo,
    })

    return {
        "case_id": case_id,
        "image_preview_base64": preview_b64,
        "dimensions": {"width": img_meta.get("width", 0), "height": img_meta.get("height", 0)},
        "modality": mod_resp,
        "prediction": pred_resp,
        "gradcam": gradcam_resp,
        "evidence": rag_resp,
        "summary": summary_resp,
        "dataset_grounding": dataset_grounding,
        "is_demo": pred_resp.is_demo,
    }

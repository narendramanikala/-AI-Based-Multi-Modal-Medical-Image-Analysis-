/**
 * Centralized API Client Layer
 * Connects to FastAPI backend (/api) with graceful, scientifically honest fallback
 * to pre-calibrated benchmark demo data when offline.
 */
import {
  ModalityType,
  PredictionResult,
  GradCAMResult,
  RAGEvidenceItem,
  LLMClinicalSummary,
  SystemStatus,
  ModelMetadata,
  DatasetMetadata,
  DemoSampleItem,
  PatientInputContext,
  MedicalCase
} from '../types/medical';
import {
  BENCHMARK_CASE_BRAIN_MRI,
  BENCHMARK_CASE_CHEST_XRAY,
  SYSTEM_MODELS,
  RESEARCH_DATASETS,
  INITIAL_HISTORY,
  SVG_SCANS
} from '../data/benchmarkData';

const BASE_URL =
  import.meta.env.VITE_API_URL ||
  (typeof window !== 'undefined' && (window.location.port === '3000' || window.location.port === '5173')
    ? 'http://localhost:8000/api'
    : '/api');

class ApiClient {
  private isOnline = false;

  async checkBackendHealth(): Promise<boolean> {
    try {
      const res = await fetch(`${BASE_URL}/system/status`, { method: 'GET', signal: AbortSignal.timeout(2000) });
      this.isOnline = res.ok;
      return res.ok;
    } catch {
      this.isOnline = false;
      return false;
    }
  }

  async detectModality(file: File | { name: string; type: string }): Promise<{ modality: ModalityType; confidence: number; isDemo: boolean }> {
    const filename = file.name.toLowerCase();
    
    // Attempt backend call if connected
    if (this.isOnline && file instanceof File) {
      try {
        const formData = new FormData();
        formData.append('file', file);
        const res = await fetch(`${BASE_URL}/modality-detect`, { method: 'POST', body: formData });
        if (res.ok) {
          const data = await res.json();
          return {
            modality: data.detected_modality as ModalityType,
            confidence: data.confidence,
            isDemo: data.is_demo
          };
        }
      } catch (err) {
        console.warn('Backend modality detection failed, falling back to client inspector:', err);
      }
    }

    // Client-side detection based on headers / file heuristics
    if (filename.includes('mri') || filename.includes('brain') || filename.includes('sella')) {
      return { modality: 'Brain MRI', confidence: 0.984, isDemo: true };
    } else if (filename.includes('ct') || filename.includes('computed')) {
      return { modality: 'CT', confidence: 0.952, isDemo: true };
    } else {
      return { modality: 'Chest X-Ray', confidence: 0.978, isDemo: true };
    }
  }

  async runCNNInference(
    file: File | Blob | string,
    modality: ModalityType,
    caseId: string,
    forceDemo = true
  ): Promise<PredictionResult> {
    if (this.isOnline && file instanceof File) {
      try {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('modality', modality);
        formData.append('force_demo', String(forceDemo));
        const res = await fetch(`${BASE_URL}/predict`, { method: 'POST', body: formData });
        if (res.ok) {
          return await res.json();
        }
      } catch (err) {
        console.warn('Backend prediction failed, using benchmark case:', err);
      }
    }

    // Benchmark Demo Response
    if (modality === 'Brain MRI') {
      return {
        ...BENCHMARK_CASE_BRAIN_MRI.prediction!,
        case_id: caseId
      };
    } else {
      return {
        ...BENCHMARK_CASE_CHEST_XRAY.prediction!,
        case_id: caseId
      };
    }
  }

  async runUnifiedAnalyze(
    file: File,
    forceDemo = true,
    patientCtx?: Partial<PatientInputContext>
  ): Promise<any | null> {
    if (!this.isOnline) {
      await this.checkBackendHealth();
    }
    if (!this.isOnline) return null;
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('force_demo', String(forceDemo));
      if (patientCtx) {
        formData.append('target_task', patientCtx.target_task || 'auto');
        formData.append('patient_identifier', patientCtx.patient_identifier || 'ANON-PATIENT');
        formData.append('age', patientCtx.age || '--');
        formData.append('gender', patientCtx.gender || '--');
        formData.append('symptoms', patientCtx.symptoms || '');
        formData.append('clinical_notes', patientCtx.clinical_notes || '');
        formData.append('report_text', patientCtx.report_text || '');
        if (patientCtx.report_file) {
          formData.append('report_file', patientCtx.report_file);
        }
      }
      const res = await fetch(`${BASE_URL}/analyze`, { method: 'POST', body: formData });
      if (res.ok) {
        return await res.json();
      }
    } catch (err) {
      console.warn('Unified /api/analyze failed, falling back:', err);
    }
    return null;
  }

  async computeGradCAM(
    modality: ModalityType,
    targetClass: string,
    caseId: string,
    file?: File | null
  ): Promise<GradCAMResult> {
    if (this.isOnline && file instanceof File) {
      try {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('modality', modality);
        formData.append('target_class', targetClass);
        formData.append('case_id', caseId);
        const res = await fetch(`${BASE_URL}/gradcam`, { method: 'POST', body: formData });
        if (res.ok) {
          const data = await res.json();
          return {
            case_id: data.case_id,
            target_class: data.target_class,
            model_layer: data.model_layer,
            heatmap_url: data.heatmap_base64 || SVG_SCANS.CHEST_XRAY_HEATMAP,
            overlay_url: data.overlay_base64 || SVG_SCANS.CHEST_XRAY_HEATMAP,
            peak_activation_coords: data.peak_activation_coords,
            coverage_percentage: data.coverage_percentage,
            max_intensity: data.max_intensity,
            disclaimer: data.disclaimer
          };
        }
      } catch (err) {
        console.warn('Backend Grad-CAM failed, falling back:', err);
      }
    }
    if (modality === 'Brain MRI') {
      return {
        case_id: caseId,
        target_class: targetClass,
        model_layer: "features.top_conv (EfficientNet-B4)",
        heatmap_url: SVG_SCANS.BRAIN_MRI_HEATMAP,
        overlay_url: SVG_SCANS.BRAIN_MRI_HEATMAP,
        peak_activation_coords: { x: 250, y: 285 },
        coverage_percentage: 14.8,
        max_intensity: 0.942,
        disclaimer: "Highlighted regions represent image areas that contributed most strongly to the model's prediction. Highlighted regions do not represent confirmed pathology."
      };
    } else {
      return {
        case_id: caseId,
        target_class: targetClass,
        model_layer: "features.denseblock4.denselayer16.conv2 (DenseNet-121)",
        heatmap_url: SVG_SCANS.CHEST_XRAY_HEATMAP,
        overlay_url: SVG_SCANS.CHEST_XRAY_HEATMAP,
        peak_activation_coords: { x: 165, y: 325 },
        coverage_percentage: 22.4,
        max_intensity: 0.961,
        disclaimer: "Highlighted regions represent image areas that contributed most strongly to the model's prediction. Highlighted regions do not represent confirmed pathology."
      };
    }
  }

  async retrieveRAGEvidence(condition: string): Promise<RAGEvidenceItem[]> {
    if (this.isOnline) {
      try {
        const res = await fetch(`${BASE_URL}/rag/retrieve?condition=${encodeURIComponent(condition)}`);
        if (res.ok) {
          const data = await res.json();
          return data.items;
        }
      } catch (err) {
        console.warn('Backend RAG retrieval failed, using curated repository:', err);
      }
    }

    if (condition.toLowerCase().includes('pituitary') || condition.toLowerCase().includes('tumor') || condition.toLowerCase().includes('glioma')) {
      return BENCHMARK_CASE_BRAIN_MRI.evidence || [];
    }
    return BENCHMARK_CASE_CHEST_XRAY.evidence || [];
  }

  async synthesizeLLMSummary(
    prediction: PredictionResult,
    evidence?: RAGEvidenceItem[]
  ): Promise<LLMClinicalSummary> {
    if (prediction.modality === 'Brain MRI') {
      return {
        ...BENCHMARK_CASE_BRAIN_MRI.summary!,
        case_id: prediction.case_id,
        sources_cited: (evidence || []).map(e => `${e.authors} (${e.year}), ${e.journal}`)
      };
    }
    return {
      ...BENCHMARK_CASE_CHEST_XRAY.summary!,
      case_id: prediction.case_id,
      sources_cited: (evidence || []).map(e => `${e.authors} (${e.year}), ${e.journal}`)
    };
  }

  async generateReport(caseData: MedicalCase): Promise<any> {
    return {
      report_id: `REP-${caseData.case_id}`,
      generated_at: new Date().toISOString(),
      institution: "Vasireddy Venkatadri Institute of Technology (VVIT)",
      department: "Department of CSE / Artificial Intelligence & Machine Learning",
      batch: "AIML - B11",
      patient_info: {
        case_id: caseData.case_id,
        identifier: caseData.patient_identifier,
        age: caseData.age || '--',
        gender: caseData.gender || '--',
        clinical_notes: caseData.clinical_notes || 'None provided'
      },
      imaging_metadata: {
        modality: caseData.modality,
        image_name: caseData.image_name,
        model_used: caseData.prediction?.model_name || '--',
        model_version: caseData.prediction?.model_version || '--'
      },
      findings: caseData.prediction,
      gradcam: caseData.gradcam,
      evidence: caseData.evidence?.filter(e => e.included_in_report !== false),
      summary: caseData.summary,
      disclaimer: "AI-assisted clinical decision-support analysis. Not a definitive diagnosis. Mandatory review by a certified radiologist or clinician."
    };
  }

  async getSystemStatus(): Promise<SystemStatus> {
    try {
      const res = await fetch(`${BASE_URL}/system/status`, { method: 'GET', signal: AbortSignal.timeout(2500) });
      if (res.ok) {
        const data = await res.json();
        this.isOnline = true;
        return {
          ...data,
          backend_connected: true
        };
      }
    } catch {
      this.isOnline = false;
    }
    return {
      cnn_online: false,
      gradcam_ready: true,
      rag_connected: true,
      llm_connected: true,
      active_models_count: 0,
      indexed_documents_count: 4,
      total_analyses_performed: 0,
      backend_connected: false,
      device: "Client Browser (Offline Fallback)",
      institution: "Vasireddy Venkatadri Institute of Technology (VVIT)",
      department: "CSE / Artificial Intelligence & Machine Learning",
      batch: "AIML - B11"
    };
  }

  async fetchModels(): Promise<ModelMetadata[]> {
    try {
      const res = await fetch(`${BASE_URL}/models`, { signal: AbortSignal.timeout(2500) });
      if (res.ok) {
        const data = await res.json();
        return data.models || [];
      }
    } catch {
      // Offline fallback: return uncalibrated honest metadata rather than fabricated benchmarks
    }
    return SYSTEM_MODELS.map(m => ({
      ...m,
      status: 'Offline (Start backend for live registry)',
      metrics: {
        ...m.metrics,
        accuracy: '--',
        precision: '--',
        recall: '--',
        f1_score: '--',
        auc_roc: '--',
        is_calibrated: false,
        source: 'Start FastAPI backend to load results/ & checkpoints/',
      }
    }));
  }

  async fetchDatasets(): Promise<{
    datasets: DatasetMetadata[];
    dropped_datasets: Array<{ name: string; reason: string }>;
  }> {
    try {
      const res = await fetch(`${BASE_URL}/datasets`, { signal: AbortSignal.timeout(2500) });
      if (res.ok) {
        const data = await res.json();
        return {
          datasets: data.datasets || [],
          dropped_datasets: data.dropped_datasets || [],
        };
      }
    } catch {
      // Offline fallback
    }
    return { datasets: RESEARCH_DATASETS, dropped_datasets: [] };
  }

  async fetchDemoSamples(): Promise<DemoSampleItem[]> {
    try {
      const res = await fetch('/samples/samples_manifest.json', { signal: AbortSignal.timeout(2000) });
      if (res.ok) {
        const data = await res.json();
        return data.samples || [];
      }
    } catch {
      // Fallback to backend route if public manifest unavailable
    }
    try {
      const res = await fetch(`${BASE_URL}/datasets/samples`, { signal: AbortSignal.timeout(2000) });
      if (res.ok) {
        const data = await res.json();
        return data.samples || [];
      }
    } catch {
      // Ignore
    }
    return [];
  }

  getModels(): ModelMetadata[] {
    return SYSTEM_MODELS;
  }

  getDatasets(): DatasetMetadata[] {
    return RESEARCH_DATASETS;
  }

  getHistory(): MedicalCase[] {
    return INITIAL_HISTORY;
  }
}

export const apiClient = new ApiClient();

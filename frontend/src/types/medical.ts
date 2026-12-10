/**
 * Multi-Modal Medical AI Type Definitions
 * Designed for clinical decision-support and academic research rigor
 */

export type ModalityType = 'Chest X-Ray' | 'Brain MRI' | 'CT' | 'Unknown';

export type PipelineStageStatus = 'waiting' | 'processing' | 'completed' | 'warning' | 'failed';

export interface PipelineStage {
  id: string;
  name: string;
  description: string;
  status: PipelineStageStatus;
  durationMs?: number;
  details?: Record<string, any>;
  iconName: string;
}

export interface ClassProbability {
  label: string;
  probability: number;
  percentage: string;
  risk_level: 'normal' | 'moderate' | 'high';
}

export interface PredictionResult {
  case_id: string;
  modality: ModalityType;
  model_name: string;
  model_version: string;
  predicted_condition: string;
  confidence: number;
  risk_status: string;
  probabilities: ClassProbability[];
  inference_time_ms: number;
  input_shape: number[];
  is_demo: boolean;
  disclaimer: string;
}

export interface GradCAMResult {
  case_id: string;
  target_class: string;
  model_layer: string;
  heatmap_url: string;
  overlay_url: string;
  peak_activation_coords: { x: number; y: number };
  coverage_percentage: number;
  max_intensity: number;
  disclaimer: string;
}

export interface RAGEvidenceItem {
  id: string;
  title: string;
  authors: string;
  journal: string;
  year: number;
  doi: string;
  relevance_score: number;
  key_findings: string;
  excerpt: string;
  url?: string;
  source_type: string;
  included_in_report?: boolean;
}

export interface LLMClinicalSummary {
  case_id: string;
  condition: string;
  ai_interpretation: string;
  disease_overview: string;
  model_findings: string;
  explainability_summary: string;
  supporting_evidence: string;
  patient_context_correlation?: string;
  dataset_grounding?: {
    task?: string;
    dataset_name?: string;
    total_images?: number;
    train_split_class_count?: number | string;
    model?: string;
    seeds?: number[];
    test_accuracy?: string;
    test_macro_f1?: string;
    external_test_accuracy?: string;
    checkpoint_sha256?: string;
  };
  possible_considerations: string[];
  suggested_investigations: string[];
  limitations: string[];
  sources_cited: string[];
  clinical_safety_notice: string;
}

export interface PatientInputContext {
  target_task: 'brain_mri' | 'chest_xray' | 'ct_reference' | 'auto' | '';
  patient_identifier: string;
  age: string;
  gender: string;
  symptoms: string;
  clinical_notes: string;
  report_text: string;
  report_file?: File | null;
}

export interface MedicalCase {
  case_id: string;
  timestamp: string;
  modality: ModalityType;
  target_task?: string;
  image_url: string;
  image_name: string;
  image_size_kb: number;
  dimensions?: { width: number; height: number };
  patient_identifier: string;
  age?: string;
  gender?: string;
  symptoms?: string;
  clinical_notes?: string;
  report_text?: string;
  prediction?: PredictionResult;
  gradcam?: GradCAMResult;
  evidence?: RAGEvidenceItem[];
  summary?: LLMClinicalSummary;
  is_demo: boolean;
  status: 'In Progress' | 'Review Completed' | 'Clinical Correlation Recommended' | 'Archived';
  priority: 'Normal' | 'Moderate' | 'High';
}

export interface ModelMetadata {
  id: string;
  name: string;
  modality: ModalityType | 'Multi-Modal';
  task: string;
  architecture: string;
  version: string;
  input_size: string;
  classes: string[];
  training_dataset: string;
  split_sizes?: Record<string, number>;
  preprocessing: string;
  explainability_layer: string;
  status: string;
  seeds?: number[];
  checkpoint_hash?: string;
  date_trained?: string;
  metrics: {
    accuracy: string;
    precision: string;
    recall: string;
    f1_score: string;
    auc_roc: string;
    ece_before?: string;
    ece_after?: string;
    external_test_accuracy?: string;
    external_test_f1?: string;
    is_calibrated: boolean;
    source: string;
  };
}

export interface DatasetMetadata {
  id: string;
  name: string;
  source: string;
  license?: string;
  role?: string;
  modality: string;
  body_part?: string;
  patient_ids_available?: boolean;
  patients_by_split?: Record<string, number>;
  total_images: number;
  classes: Record<string, number | string>;
  splits: {
    train: string;
    validation: string;
    test: string;
  };
  preprocessing: string[];
  limitations: string[];
}

export interface DemoSampleItem {
  id: string;
  file: string;
  modality: ModalityType;
  label: string;
  split: string;
  dataset: string;
  source: string;
  license: string;
  original_filename: string;
}

export interface SystemStatus {
  cnn_online: boolean;
  gradcam_ready: boolean;
  rag_connected: boolean;
  llm_connected: boolean;
  active_models_count: number;
  indexed_documents_count: number;
  total_analyses_performed: number;
  backend_connected: boolean;
  device: string;
  institution: string;
  department: string;
  batch: string;
}

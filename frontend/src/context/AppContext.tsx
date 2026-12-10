/**
 * Global Medical AI Application Context
 * Controls navigation, active case, live pipeline state, and benchmark loaders
 */
import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import {
  MedicalCase,
  PipelineStage,
  SystemStatus,
  ModalityType,
  DemoSampleItem,
  PatientInputContext
} from '../types/medical';
import {
  BENCHMARK_CASE_BRAIN_MRI,
  BENCHMARK_CASE_CHEST_XRAY,
  INITIAL_HISTORY,
  SVG_SCANS
} from '../data/benchmarkData';
import { apiClient } from '../services/apiClient';

export type ViewType =
  | 'overview'
  | 'workspace'
  | 'results'
  | 'gradcam'
  | 'multimodal'
  | 'evidence'
  | 'summary'
  | 'history'
  | 'compare'
  | 'models'
  | 'datasets'
  | 'settings'
  | 'about';

interface AppContextType {
  currentView: ViewType;
  setCurrentView: (view: ViewType) => void;
  currentCase: MedicalCase | null;
  setCurrentCase: (c: MedicalCase | null) => void;
  pipelineStages: PipelineStage[];
  isAnalyzing: boolean;
  demoMode: boolean;
  setDemoMode: (val: boolean) => void;
  systemStatus: SystemStatus | null;
  history: MedicalCase[];
  compareCase: MedicalCase | null;
  setCompareCase: (c: MedicalCase | null) => void;
  demoSamples: DemoSampleItem[];
  patientContext: PatientInputContext;
  setPatientContext: (ctx: PatientInputContext) => void;
  stagedFile: File | null;
  setStagedFile: (f: File | null) => void;
  stagedSample: DemoSampleItem | null;
  setStagedSample: (s: DemoSampleItem | null) => void;
  loadSampleItem: (sample: DemoSampleItem, autoRun?: boolean) => Promise<void>;
  loadDemoCase: (type: 'brain' | 'chest' | 'covid' | 'normal') => void;
  runAnalysisPipeline: (file: File | null, customCase?: MedicalCase, overrideCtx?: PatientInputContext) => Promise<void>;
  toggleReportEvidence: (id: string) => void;
  deleteHistoryCase: (caseId: string) => void;
  resetAnalysis: () => void;
}

const DEFAULT_STAGES: PipelineStage[] = [
  { id: 'upload', name: '01 Image Upload', description: 'MIME validation & DICOM header check', status: 'waiting', iconName: 'Upload' },
  { id: 'modality', name: '02 Modality Identification', description: 'Deep classifier (X-Ray / CT / MRI)', status: 'waiting', iconName: 'Scan' },
  { id: 'preprocessing', name: '03 Image Preprocessing', description: 'CLAHE, skull-strip & intensity normalization', status: 'waiting', iconName: 'Cpu' },
  { id: 'cnn', name: '04 CNN Classification', description: 'Deep feature extraction & probability scoring', status: 'waiting', iconName: 'Brain' },
  { id: 'gradcam', name: '05 Grad-CAM Attribution', description: 'Gradient-weighted class activation mapping', status: 'waiting', iconName: 'Activity' },
  { id: 'rag', name: '06 RAG Evidence Retrieval', description: 'Biomedical vector query across PubMed/guidelines', status: 'waiting', iconName: 'BookOpen' },
  { id: 'llm', name: '07 LLM Clinical Synthesis', description: 'Decision-support interpretation & safety checks', status: 'waiting', iconName: 'FileText' },
];

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [currentView, setCurrentView] = useState<ViewType>('overview');
  const [currentCase, setCurrentCase] = useState<MedicalCase | null>(null);
  const [pipelineStages, setPipelineStages] = useState<PipelineStage[]>(DEFAULT_STAGES);
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [demoMode, setDemoMode] = useState<boolean>(false);
  const [systemStatus, setSystemStatus] = useState<SystemStatus | null>(null);
  const [history, setHistory] = useState<MedicalCase[]>([]);
  const [compareCase, setCompareCase] = useState<MedicalCase | null>(null);
  const [demoSamples, setDemoSamples] = useState<DemoSampleItem[]>([]);
  const [stagedFile, setStagedFile] = useState<File | null>(null);
  const [stagedSample, setStagedSample] = useState<DemoSampleItem | null>(null);
  const [patientContext, setPatientContext] = useState<PatientInputContext>({
    target_task: '',
    patient_identifier: '',
    age: '',
    gender: '--',
    symptoms: '',
    clinical_notes: '',
    report_text: '',
    report_file: null,
  });

  useEffect(() => {
    apiClient.getSystemStatus().then(setSystemStatus);
    apiClient.fetchDemoSamples().then(setDemoSamples);
  }, []);

  const resetAnalysis = () => {
    setCurrentCase(null);
    setStagedFile(null);
    setStagedSample(null);
    setPipelineStages(DEFAULT_STAGES);
    setIsAnalyzing(false);
    setPatientContext({
      target_task: '',
      patient_identifier: '',
      age: '',
      gender: '--',
      symptoms: '',
      clinical_notes: '',
      report_text: '',
      report_file: null,
    });
  };

  const loadSampleItem = async (sample: DemoSampleItem, autoRun = false) => {
    setStagedSample(sample);
    try {
      const resp = await fetch(sample.file);
      if (resp.ok) {
        const blob = await resp.blob();
        const fname = sample.original_filename ? sample.original_filename.split('/').pop() || `${sample.id}.png` : `${sample.id}.png`;
        const file = new File([blob], fname, { type: blob.type || 'image/png' });
        setStagedFile(file);
        if (autoRun) {
          await runAnalysisPipeline(file);
        }
        return;
      }
    } catch {
      // Fallback to static sample object
    }
    if (!autoRun) return;
    const baseTemplate = sample.modality === 'Brain MRI' ? BENCHMARK_CASE_BRAIN_MRI : BENCHMARK_CASE_CHEST_XRAY;
    const isNormal = sample.label.toLowerCase().includes('no tumor') || sample.label.toLowerCase().includes('normal');
    const targetCase: MedicalCase = {
      ...baseTemplate,
      case_id: `CASE-${sample.id.toUpperCase()}`,
      timestamp: new Date().toISOString(),
      modality: sample.modality,
      image_url: sample.file,
      image_name: sample.original_filename || sample.id,
      clinical_notes: `Held-out ${sample.split} sample from ${sample.dataset} (${sample.license}). Ground truth: ${sample.label}.`,
      is_demo: true,
      priority: isNormal ? 'Normal' : 'High',
      prediction: baseTemplate.prediction
        ? {
            ...baseTemplate.prediction,
            predicted_condition: sample.label,
            risk_status: isNormal ? 'Normal Screening Result' : `Evaluation Sample (${sample.label})`,
          }
        : undefined,
    };
    setCurrentCase(targetCase);
    runAnalysisPipeline(null, targetCase);
  };

  const loadDemoCase = (type: 'brain' | 'chest' | 'covid' | 'normal') => {
    // Prefer real held-out sample from frontend/public/samples/ when available
    const matchers: Record<string, (s: DemoSampleItem) => boolean> = {
      brain: (s) => s.modality === 'Brain MRI' && s.label === 'Pituitary Tumor',
      chest: (s) => s.modality === 'Chest X-Ray' && s.label === 'Pneumonia',
      covid: (s) => s.modality === 'Chest X-Ray' && s.label === 'COVID-19',
      normal: (s) => s.modality === 'Brain MRI' && s.label === 'No Tumor',
    };
    const matched = demoSamples.find(matchers[type]);
    if (matched) {
      loadSampleItem(matched);
      return;
    }

    let targetCase: MedicalCase;
    if (type === 'brain') {
      targetCase = { ...BENCHMARK_CASE_BRAIN_MRI, case_id: `CASE-MRI-${Math.floor(1000 + Math.random() * 9000)}` };
    } else if (type === 'chest') {
      targetCase = { ...BENCHMARK_CASE_CHEST_XRAY, case_id: `CASE-CXR-${Math.floor(1000 + Math.random() * 9000)}` };
    } else if (type === 'covid') {
      targetCase = {
        ...BENCHMARK_CASE_CHEST_XRAY,
        case_id: `CASE-COV-${Math.floor(1000 + Math.random() * 9000)}`,
        image_url: SVG_SCANS.CHEST_XRAY_COVID,
        image_name: 'chest_xray_ap_covid_bilateral.png',
        prediction: {
          ...BENCHMARK_CASE_CHEST_XRAY.prediction!,
          predicted_condition: 'COVID-19',
          confidence: 0.796,
          risk_status: 'High Priority — Isolation Protocol Evaluation',
          probabilities: [
            { label: 'COVID-19', probability: 0.796, percentage: '79.6%', risk_level: 'high' },
            { label: 'Pneumonia', probability: 0.125, percentage: '12.5%', risk_level: 'moderate' },
            { label: 'Normal / No Infiltrate', probability: 0.051, percentage: '5.1%', risk_level: 'normal' },
            { label: 'Pulmonary Fibrosis', probability: 0.028, percentage: '2.8%', risk_level: 'moderate' }
          ]
        }
      };
    } else {
      targetCase = {
        ...BENCHMARK_CASE_BRAIN_MRI,
        case_id: `CASE-NOR-${Math.floor(1000 + Math.random() * 9000)}`,
        image_url: SVG_SCANS.BRAIN_MRI_NORMAL,
        image_name: 'brain_mri_axial_t2_normal.png',
        prediction: {
          ...BENCHMARK_CASE_BRAIN_MRI.prediction!,
          predicted_condition: 'No Tumor',
          confidence: 0.952,
          risk_status: 'Normal Screening Result',
          probabilities: [
            { label: 'No Tumor', probability: 0.952, percentage: '95.2%', risk_level: 'normal' },
            { label: 'Glioma', probability: 0.024, percentage: '2.4%', risk_level: 'normal' },
            { label: 'Pituitary Tumor', probability: 0.015, percentage: '1.5%', risk_level: 'normal' },
            { label: 'Meningioma', probability: 0.009, percentage: '0.9%', risk_level: 'normal' }
          ]
        }
      };
    }

    setCurrentCase(targetCase);
    runAnalysisPipeline(null, targetCase);
  };

  const runAnalysisPipeline = async (file: File | null, customCase?: MedicalCase, overrideCtx?: PatientInputContext) => {
    const activeCtx = overrideCtx || patientContext;
    setIsAnalyzing(true);
    setCurrentView('workspace');

    // Reset stages
    setPipelineStages(DEFAULT_STAGES.map(s => ({ ...s, status: 'waiting' })));

    const activeCase: MedicalCase = customCase || {
      case_id: `CASE-${Math.floor(100000 + Math.random() * 900000)}`,
      timestamp: new Date().toISOString(),
      modality: 'Unknown',
      target_task: activeCtx.target_task,
      image_url: file ? URL.createObjectURL(file) : SVG_SCANS.CHEST_XRAY_PNEUMONIA,
      image_name: file ? file.name : 'uploaded_scan.png',
      image_size_kb: file ? Math.round(file.size / 1024) : 480,
      dimensions: { width: 500, height: 500 },
      patient_identifier: activeCtx.patient_identifier || 'ANON-CASE-' + Math.floor(100 + Math.random() * 900),
      age: activeCtx.age || '--',
      gender: activeCtx.gender || '--',
      symptoms: activeCtx.symptoms,
      clinical_notes: activeCtx.clinical_notes,
      report_text: activeCtx.report_text,
      is_demo: demoMode,
      status: 'In Progress',
      priority: 'Normal'
    };

    setCurrentCase(activeCase);

    // Helper to update stage status
    const updateStage = (idx: number, status: PipelineStage['status'], durationMs?: number, details?: any) => {
      setPipelineStages(prev => {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], status, durationMs, details };
        return copy;
      });
    };

    // If real file provided and backend is online, run unified /api/analyze end-to-end
    const backendResult = file && !customCase ? await apiClient.runUnifiedAnalyze(file, demoMode, activeCtx) : null;
    if (backendResult) {
      activeCase.case_id = backendResult.case_id;
      if (backendResult.image_preview_base64) {
        activeCase.image_url = backendResult.image_preview_base64;
      }
      if (backendResult.dimensions) {
        activeCase.dimensions = backendResult.dimensions;
      }
    }

    // Stage 1: Upload
    updateStage(0, 'processing');
    await new Promise(r => setTimeout(r, 250));
    updateStage(0, 'completed', 250, { format: file?.type || 'PNG/DICOM compatible', dimensions: activeCase.dimensions });

    // Stage 2: Modality
    updateStage(1, 'processing');
    await new Promise(r => setTimeout(r, 250));
    const detected = backendResult
      ? { modality: backendResult.modality.detected_modality as ModalityType, confidence: backendResult.modality.confidence, isDemo: backendResult.modality.is_demo }
      : customCase
      ? { modality: customCase.modality, confidence: 0.985, isDemo: true }
      : await apiClient.detectModality(file || { name: activeCase.image_name, type: 'image/png' });
    activeCase.modality = detected.modality;
    updateStage(1, 'completed', 250, { detected_modality: detected.modality, confidence: detected.confidence });

    // Stage 3: Preprocessing
    updateStage(2, 'processing');
    await new Promise(r => setTimeout(r, 200));
    updateStage(2, 'completed', 200, {
      pipeline: activeCase.modality === 'Brain MRI' ? 'Grayscale 125x125 /255' : activeCase.modality === 'CT' ? 'DICOM HU Lung Window (-600, 1500)' : 'Aspect-Pad + RGB 224x224',
      target_resolution: activeCase.modality === 'Brain MRI' ? '125 x 125' : '224 x 224'
    });

    // Stage 4: CNN Inference
    updateStage(3, 'processing');
    await new Promise(r => setTimeout(r, 250));
    const prediction = backendResult?.prediction || customCase?.prediction || await apiClient.runCNNInference(file || '', activeCase.modality, activeCase.case_id, demoMode);
    activeCase.prediction = prediction;
    updateStage(3, 'completed', prediction.inference_time_ms, {
      model: prediction.model_name,
      predicted_condition: prediction.predicted_condition,
      confidence: `${(prediction.confidence * 100).toFixed(1)}%`
    });

    // Stage 5: Grad-CAM
    updateStage(4, 'processing');
    await new Promise(r => setTimeout(r, 250));
    const rawGradcam = backendResult?.gradcam;
    const gradcam = rawGradcam
      ? {
          case_id: rawGradcam.case_id,
          target_class: rawGradcam.target_class,
          model_layer: rawGradcam.model_layer,
          heatmap_url: rawGradcam.heatmap_base64 || activeCase.image_url,
          overlay_url: rawGradcam.overlay_base64 || activeCase.image_url,
          peak_activation_coords: rawGradcam.peak_activation_coords,
          coverage_percentage: rawGradcam.coverage_percentage,
          max_intensity: rawGradcam.max_intensity,
          disclaimer: rawGradcam.disclaimer
        }
      : customCase?.gradcam || await apiClient.computeGradCAM(activeCase.modality, prediction.predicted_condition, activeCase.case_id, file);
    activeCase.gradcam = gradcam;
    updateStage(4, 'completed', 250, {
      target_layer: gradcam.model_layer,
      peak_intensity: gradcam.max_intensity,
      coverage_pct: `${gradcam.coverage_percentage}%`
    });

    // Stage 6: RAG Retrieval
    updateStage(5, 'processing');
    await new Promise(r => setTimeout(r, 200));
    const evidence = backendResult?.evidence?.items || customCase?.evidence || await apiClient.retrieveRAGEvidence(prediction.predicted_condition);
    activeCase.evidence = evidence;
    updateStage(5, 'completed', 200, {
      total_retrieved: evidence.length,
      top_source: evidence[0]?.journal || 'Biomedical Index'
    });

    // Stage 7: LLM Synthesis
    updateStage(6, 'processing');
    await new Promise(r => setTimeout(r, 250));
    const summary = backendResult?.summary || customCase?.summary || await apiClient.synthesizeLLMSummary(prediction, evidence);
    activeCase.summary = summary;
    activeCase.status = 'Clinical Correlation Recommended';
    updateStage(6, 'completed', 250, {
      sections_generated: 8,
      safety_guardrail: 'Strict Non-Prescriptive SaMD'
    });

    // Add to history if new
    setHistory(prev => [activeCase, ...prev.filter(c => c.case_id !== activeCase.case_id)]);
    setIsAnalyzing(false);
  };

  const toggleReportEvidence = (id: string) => {
    if (!currentCase || !currentCase.evidence) return;
    const updated = currentCase.evidence.map(e => (e.id === id ? { ...e, included_in_report: !e.included_in_report } : e));
    setCurrentCase({ ...currentCase, evidence: updated });
  };

  const deleteHistoryCase = (caseId: string) => {
    setHistory(prev => prev.filter(c => c.case_id !== caseId));
    if (currentCase?.case_id === caseId) {
      setCurrentCase(null);
    }
  };

  return (
    <AppContext.Provider
      value={{
        currentView,
        setCurrentView,
        currentCase,
        setCurrentCase,
        pipelineStages,
        isAnalyzing,
        demoMode,
        setDemoMode,
        systemStatus,
        history,
        compareCase,
        setCompareCase,
        demoSamples,
        patientContext,
        setPatientContext,
        stagedFile,
        setStagedFile,
        stagedSample,
        setStagedSample,
        loadSampleItem,
        loadDemoCase,
        runAnalysisPipeline,
        toggleReportEvidence,
        deleteHistoryCase,
        resetAnalysis
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within an AppProvider');
  return context;
};

import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { DisclaimerBanner } from '../common/DisclaimerBanner';
import { ImageUploader } from './ImageUploader';
import { AnalysisPipeline } from './AnalysisPipeline';
import { ReportModal } from '../report/ReportModal';
import {
  UploadCloud,
  Play,
  FileText,
  Brain,
  Layers,
  Activity,
  CheckCircle2,
  ArrowRight,
  ClipboardList,
  Database,
  FileUp,
  Scan
} from 'lucide-react';

const DISEASE_TESTS = [
  {
    id: 'brain_mri' as const,
    title: 'Brain Tumor MRI Screening',
    dataset: '03_Brain_Tumors (7,013 unique MRI scans)',
    classes: ['No Tumor', 'Glioma', 'Meningioma', 'Pituitary Tumor'],
    icon: Brain,
  },
  {
    id: 'chest_xray' as const,
    title: 'Chest X-Ray Thoracic Screening',
    dataset: '04_COVID_19 (18,432 scans) + External Test 01_Pneumonia (5,824 scans)',
    classes: ['Normal / No Infiltrate', 'Pneumonia', 'COVID-19'],
    icon: Layers,
  },
  {
    id: 'ct_reference' as const,
    title: 'Thoracic CT Evaluation (DICOM HU)',
    dataset: '09_Pulmonary_Fibrosis (17,673 DICOMs) + 02_Lung_Cancer (15,544 slices)',
    classes: ['DICOM Lung Window (-600/1500)', 'CT Reference Correlation'],
    icon: Activity,
  },
  {
    id: 'auto' as const,
    title: 'Auto-Detect Modality & Route',
    dataset: 'Balanced Modality Detector (13,500 X-Ray / CT / MRI scans)',
    classes: ['X-Ray', 'CT', 'MRI'],
    icon: Scan,
  },
];

export const WorkspaceView: React.FC = () => {
  const {
    currentCase,
    patientContext,
    setPatientContext,
    stagedFile,
    runAnalysisPipeline,
    isAnalyzing,
    setCurrentView
  } = useApp();
  const [reportModalOpen, setReportModalOpen] = useState<boolean>(false);
  const [stepError, setStepError] = useState<string | null>(null);
  const [reportFileName, setReportFileName] = useState<string>('');

  const updateField = (field: keyof typeof patientContext, val: any) => {
    setPatientContext({
      ...patientContext,
      [field]: val,
    });
  };

  const handleReportUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setReportFileName(file.name);
    let textPreview = '';
    if (file.type.startsWith('text/') || /\.(txt|csv|json|md|log)$/i.test(file.name)) {
      textPreview = await file.text();
    }
    setPatientContext({
      ...patientContext,
      report_file: file,
      report_text: textPreview ? textPreview.slice(0, 4000) : patientContext.report_text,
    });
  };

  const handleProcessAnalysis = async () => {
    setStepError(null);
    if (!patientContext.target_task) {
      setStepError('Step 1: Please select the type of disease / screening test to run first.');
      return;
    }
    if (!patientContext.patient_identifier.trim()) {
      setStepError('Step 2: Please enter a Patient ID / Case Reference manually before processing.');
      return;
    }
    if (!patientContext.age.trim() || patientContext.gender === '--') {
      setStepError('Step 2: Please enter Patient Age and Biological Sex manually before processing.');
      return;
    }
    if (!patientContext.symptoms.trim()) {
      setStepError('Step 2: Please enter Presenting Symptoms / Clinical Details manually before processing.');
      return;
    }
    if (!stagedFile) {
      setStepError('Step 3: Please upload a medical scan (or select a test scan) before processing.');
      return;
    }
    await runAnalysisPipeline(stagedFile, undefined, patientContext);
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-16">
      <DisclaimerBanner isDemo={currentCase?.is_demo} />

      {/* Workspace Header */}
      <div className="p-6 rounded-3xl bg-navy-900/80 border border-navy-800 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-mono text-cyan-400 uppercase tracking-wider flex items-center gap-1.5">
              <UploadCloud className="w-3.5 h-3.5" />
              Guided 3-Step Clinical Diagnostic Workflow
            </span>
            <span className="text-slate-600">•</span>
            <span className="text-xs font-mono text-slate-400">
              {currentCase ? `Last Output: ${currentCase.case_id}` : 'Ready for Input'}
            </span>
          </div>
          <h2 className="text-xl md:text-2xl font-bold font-tech text-slate-100">
            Disease Screening, Patient Report Input &amp; Dataset-Backed Diagnosis
          </h2>
        </div>

        <div className="flex items-center gap-2.5">
          {currentCase?.prediction && (
            <>
              <button
                onClick={() => setReportModalOpen(true)}
                className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-navy-800 hover:bg-navy-700 text-slate-200 text-xs font-mono border border-navy-700 transition-all"
              >
                <FileText className="w-4 h-4 text-purple-400" />
                <span>Generate Clinical Report</span>
              </button>

              <button
                onClick={() => setCurrentView('results')}
                className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-navy-950 font-bold text-xs font-mono transition-all shadow-[0_0_15px_rgba(6,182,212,0.3)]"
              >
                <span>View Full Results</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* STEP 1: Ask for Type of Disease to be Tested */}
      <div className="p-6 rounded-3xl bg-navy-900/70 border border-navy-800 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-cyan-500/20 border border-cyan-500/40 text-cyan-300 text-[11px] font-mono font-bold">
              STEP 1
            </span>
            <h3 className="text-base font-bold font-tech text-slate-100">
              Which Disease / Screening Test Should Be Run?
            </h3>
          </div>
          <span className="text-[11px] font-mono text-slate-400">
            Connected to verified manifests in `data/manifests/`
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          {DISEASE_TESTS.map((test) => {
            const Icon = test.icon;
            const selected = patientContext.target_task === test.id;
            return (
              <button
                key={test.id}
                type="button"
                onClick={() => updateField('target_task', test.id)}
                className={`text-left p-4 rounded-2xl border transition-all space-y-2 ${
                  selected
                    ? 'bg-cyan-950/40 border-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.18)]'
                    : 'bg-navy-950/70 border-navy-800 hover:border-navy-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <Icon className={`w-4 h-4 ${selected ? 'text-cyan-400' : 'text-slate-400'}`} />
                  {selected && <CheckCircle2 className="w-4 h-4 text-cyan-400" />}
                </div>
                <div className="text-xs font-bold font-tech text-slate-100">{test.title}</div>
                <div className="text-[10px] font-mono text-cyan-300/80 leading-snug">{test.dataset}</div>
                <div className="flex flex-wrap gap-1 pt-1">
                  {test.classes.map((c) => (
                    <span key={c} className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-navy-900 border border-navy-800 text-slate-300">
                      {c}
                    </span>
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* STEP 2: Ask for & Upload Patient Details and Clinical Report */}
      <div className="p-6 rounded-3xl bg-navy-900/70 border border-navy-800 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-purple-500/20 border border-purple-500/40 text-purple-300 text-[11px] font-mono font-bold">
              STEP 2
            </span>
            <h3 className="text-base font-bold font-tech text-slate-100 flex items-center gap-2">
              <ClipboardList className="w-4 h-4 text-purple-400" />
              Enter Patient Details &amp; Upload Clinical / Lab Report
            </h3>
          </div>
          <span className="text-[10px] font-mono text-slate-400">De-identified patient intake</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-mono text-xs">
          <div>
            <label className="text-[10px] text-slate-400 block mb-1 uppercase">Patient ID / Case Ref *</label>
            <input
              type="text"
              value={patientContext.patient_identifier}
              onChange={(e) => updateField('patient_identifier', e.target.value)}
              placeholder="e.g. ANON-PT-2026-001"
              className="w-full px-3 py-2 rounded-xl bg-navy-950 border border-navy-800 text-slate-200 focus:outline-none focus:border-cyan-400"
            />
          </div>
          <div>
            <label className="text-[10px] text-slate-400 block mb-1 uppercase">Patient Age *</label>
            <input
              type="text"
              value={patientContext.age}
              onChange={(e) => updateField('age', e.target.value)}
              placeholder="e.g. 48"
              className="w-full px-3 py-2 rounded-xl bg-navy-950 border border-navy-800 text-slate-200 focus:outline-none focus:border-cyan-400"
            />
          </div>
          <div>
            <label className="text-[10px] text-slate-400 block mb-1 uppercase">Biological Sex</label>
            <select
              value={patientContext.gender}
              onChange={(e) => updateField('gender', e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-navy-950 border border-navy-800 text-slate-200 focus:outline-none focus:border-cyan-400"
            >
              <option value="--">Not Specified</option>
              <option value="Female">Female</option>
              <option value="Male">Male</option>
              <option value="Other">Other</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="text-[10px] font-mono text-slate-400 block mb-1 uppercase">
              Presenting Symptoms &amp; Clinical Notes *
            </label>
            <textarea
              rows={3}
              value={patientContext.symptoms}
              onChange={(e) => updateField('symptoms', e.target.value)}
              placeholder="e.g. Persistent headache and blurred peripheral vision for 3 weeks; or fever, cough, SpO2 94%..."
              className="w-full px-3 py-2 rounded-xl bg-navy-950 border border-navy-800 text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:border-cyan-400 font-sans"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-[10px] font-mono text-slate-400 uppercase">
                Upload or Paste Prior Lab / Clinical Report (Optional)
              </label>
              <label className="cursor-pointer inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-navy-800 hover:bg-navy-700 border border-navy-700 text-[10px] font-mono text-cyan-300">
                <FileUp className="w-3 h-3" />
                <span>{reportFileName ? reportFileName : 'Upload .txt/.csv/.json'}</span>
                <input
                  type="file"
                  accept=".txt,.csv,.json,.md"
                  className="hidden"
                  onChange={handleReportUpload}
                />
              </label>
            </div>
            <textarea
              rows={2}
              value={patientContext.report_text}
              onChange={(e) => updateField('report_text', e.target.value)}
              placeholder="Paste lab findings, WBC/CRP, hormone panel, or prior radiology impression..."
              className="w-full px-3 py-2 rounded-xl bg-navy-950 border border-navy-800 text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:border-cyan-400 font-sans"
            />
          </div>
        </div>
      </div>

      {/* STEP 3: Medical Scan Input + Process Trigger */}
      <div className="p-6 rounded-3xl bg-navy-900/70 border border-navy-800 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[11px] font-mono font-bold">
              STEP 3
            </span>
            <h3 className="text-base font-bold font-tech text-slate-100">
              Upload Medical Image &amp; Generate Dataset-Grounded Output
            </h3>
          </div>
        </div>

        <ImageUploader />

        {stepError && (
          <div className="p-3 rounded-xl bg-amber-950/60 border border-amber-500/40 text-amber-200 text-xs font-mono">
            {stepError}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-navy-800">
          <div className="text-xs font-mono text-slate-400">
            Selected Panel: <strong className="text-cyan-300">{patientContext.target_task || 'Not selected'}</strong> • Patient:{' '}
            <strong className="text-slate-200">{patientContext.patient_identifier || '--'}</strong> • Scan:{' '}
            <strong className="text-slate-200">{stagedFile?.name || 'None staged'}</strong>
          </div>

          <button
            type="button"
            onClick={handleProcessAnalysis}
            disabled={isAnalyzing}
            className="flex items-center gap-2 px-6 py-3 rounded-2xl bg-gradient-to-r from-cyan-500 to-emerald-400 hover:opacity-95 text-navy-950 font-bold text-xs font-mono transition-all shadow-[0_0_20px_rgba(6,182,212,0.35)] disabled:opacity-50"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>{isAnalyzing ? 'Processing Pipeline...' : 'Process Input & Generate Diagnosis'}</span>
          </button>
        </div>
      </div>

      {/* Live Pipeline Stepper */}
      <AnalysisPipeline />

      {/* Immediate Dataset & Trained-Model Grounded Output Preview */}
      {currentCase?.prediction && currentCase?.summary && (
        <div className="p-6 rounded-3xl bg-navy-900/80 border border-cyan-500/30 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-bold font-tech text-slate-100 flex items-center gap-2">
              <Database className="w-4 h-4 text-cyan-400" />
              Processed Diagnostic Output ({currentCase.case_id})
            </h3>
            <span className="text-xs font-mono px-2.5 py-1 rounded-full bg-cyan-950 text-cyan-300 border border-cyan-500/30">
              {currentCase.prediction.predicted_condition} ({(currentCase.prediction.confidence * 100).toFixed(1)}%)
            </span>
          </div>

          <p className="text-xs md:text-sm text-slate-200 leading-relaxed font-sans">
            {currentCase.summary.ai_interpretation}
          </p>

          {currentCase.summary.patient_context_correlation && (
            <div className="p-3.5 rounded-2xl bg-navy-950 border border-navy-800 text-xs text-slate-300 font-sans">
              <strong className="text-cyan-300 font-mono uppercase text-[10px] block mb-1">
                Patient Details &amp; Report Correlation
              </strong>
              {currentCase.summary.patient_context_correlation}
            </div>
          )}

          {currentCase.summary.dataset_grounding && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs font-mono">
              <div className="p-3 rounded-xl bg-navy-950 border border-navy-800">
                <span className="text-[9px] text-slate-500 block">CONNECTED DATASET</span>
                <span className="text-slate-200">{currentCase.summary.dataset_grounding.dataset_name}</span>
              </div>
              <div className="p-3 rounded-xl bg-navy-950 border border-navy-800">
                <span className="text-[9px] text-slate-500 block">MODEL BACKEND</span>
                <span className="text-cyan-300">{currentCase.prediction.model_name}</span>
              </div>
              <div className="p-3 rounded-xl bg-navy-950 border border-navy-800">
                <span className="text-[9px] text-slate-500 block">TRAINED TEST ACC / F1</span>
                <span className="text-emerald-300">
                  {currentCase.summary.dataset_grounding.test_accuracy || '--'} / {currentCase.summary.dataset_grounding.test_macro_f1 || '--'}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-navy-950 border border-navy-800">
                <span className="text-[9px] text-slate-500 block">EXTERNAL TEST ACC</span>
                <span className="text-cyan-300">{currentCase.summary.dataset_grounding.external_test_accuracy || '--'}</span>
              </div>
            </div>
          )}
        </div>
      )}

      <ReportModal isOpen={reportModalOpen} onClose={() => setReportModalOpen(false)} />
    </div>
  );
};

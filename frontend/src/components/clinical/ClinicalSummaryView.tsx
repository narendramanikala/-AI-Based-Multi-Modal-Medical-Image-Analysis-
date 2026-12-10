import React from 'react';
import { useApp } from '../../context/AppContext';
import { DisclaimerBanner } from '../common/DisclaimerBanner';
import {
  FileText,
  Brain,
  Activity,
  BookOpen,
  CheckCircle2,
  AlertTriangle,
  HelpCircle,
  ShieldAlert,
  ArrowRight,
  ClipboardList,
  Sparkles
} from 'lucide-react';

export const ClinicalSummaryView: React.FC = () => {
  const { currentCase, setCurrentView } = useApp();
  const summary = currentCase?.summary;

  if (!summary) {
    return (
      <div className="p-12 text-center rounded-3xl bg-navy-900/40 border border-navy-800 space-y-4">
        <FileText className="w-8 h-8 text-cyan-400 mx-auto" />
        <h3 className="font-tech text-base font-bold text-slate-200">
          Clinical Summary Not Yet Generated
        </h3>
        <p className="text-xs text-slate-400 max-w-sm mx-auto">
          Please run the analysis pipeline in the Diagnostic Workspace to synthesize an evidence-grounded summary.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      <DisclaimerBanner isDemo={currentCase?.is_demo} />

      {/* Header Bar */}
      <div className="p-6 rounded-3xl bg-navy-900/80 border border-navy-800 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-mono text-cyan-400 uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              Guarded Generative AI Clinical Reasoning
            </span>
            <span className="text-slate-600">•</span>
            <span className="text-xs font-mono text-slate-400">FDA SaMD Non-Prescriptive Protocol</span>
          </div>
          <h2 className="text-xl md:text-2xl font-bold font-tech text-slate-100">
            AI-Assisted Clinical Decision-Support Summary
          </h2>
        </div>

        <button
          onClick={() => setCurrentView('workspace')}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-cyan-500 text-navy-950 font-bold text-xs font-mono transition-all shadow-[0_0_15px_rgba(6,182,212,0.3)]"
        >
          <span>Run Another Scan</span>
        </button>
      </div>

      {/* Clinical Interpretation & Disease Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Section 1: AI Interpretation */}
        <div className="p-6 rounded-3xl bg-navy-900/70 border border-navy-800 space-y-3">
          <div className="flex items-center gap-2 text-cyan-400 font-mono text-xs font-bold uppercase tracking-wider">
            <Brain className="w-4 h-4" />
            01 — AI Interpretation
          </div>
          <p className="text-xs md:text-sm text-slate-200 leading-relaxed font-sans">
            {summary.ai_interpretation}
          </p>
        </div>

        {/* Section 2: Disease Overview */}
        <div className="p-6 rounded-3xl bg-navy-900/70 border border-navy-800 space-y-3">
          <div className="flex items-center gap-2 text-cyan-400 font-mono text-xs font-bold uppercase tracking-wider">
            <BookOpen className="w-4 h-4" />
            02 — Pathology Overview
          </div>
          <p className="text-xs md:text-sm text-slate-300 leading-relaxed font-sans">
            {summary.disease_overview}
          </p>
        </div>
      </div>

      {/* Deep Findings & Explainability Alignment */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Section 3: Model Findings */}
        <div className="p-6 rounded-3xl bg-navy-900/70 border border-navy-800 space-y-3">
          <div className="flex items-center gap-2 text-emerald-400 font-mono text-xs font-bold uppercase tracking-wider">
            <CheckCircle2 className="w-4 h-4" />
            03 — Convolutional Feature Findings
          </div>
          <p className="text-xs text-slate-300 leading-relaxed font-sans">
            {summary.model_findings}
          </p>
        </div>

        {/* Section 4: Explainability Summary */}
        <div className="p-6 rounded-3xl bg-navy-900/70 border border-navy-800 space-y-3">
          <div className="flex items-center gap-2 text-purple-400 font-mono text-xs font-bold uppercase tracking-wider">
            <Activity className="w-4 h-4" />
            04 — Grad-CAM Explainability Summary
          </div>
          <p className="text-xs text-slate-300 leading-relaxed font-sans">
            {summary.explainability_summary}
          </p>
        </div>
      </div>

      {/* Supporting Evidence */}
      <div className="p-6 rounded-3xl bg-navy-900/70 border border-navy-800 space-y-3">
        <div className="flex items-center gap-2 text-purple-400 font-mono text-xs font-bold uppercase tracking-wider">
          <BookOpen className="w-4 h-4" />
          05 — Retrieved Supporting Medical Evidence
        </div>
        <p className="text-xs md:text-sm text-slate-300 leading-relaxed font-sans">
          {summary.supporting_evidence}
        </p>
      </div>

      {/* Patient Context & Dataset Grounding */}
      {(summary.patient_context_correlation || summary.dataset_grounding) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {summary.patient_context_correlation && (
            <div className="p-6 rounded-3xl bg-navy-900/70 border border-cyan-500/30 space-y-3">
              <div className="flex items-center gap-2 text-cyan-300 font-mono text-xs font-bold uppercase tracking-wider">
                <ClipboardList className="w-4 h-4" />
                Patient Details & Report Correlation
              </div>
              <p className="text-xs text-slate-200 leading-relaxed font-sans">
                {summary.patient_context_correlation}
              </p>
            </div>
          )}

          {summary.dataset_grounding && (
            <div className="p-6 rounded-3xl bg-navy-900/70 border border-emerald-500/30 space-y-3">
              <div className="flex items-center gap-2 text-emerald-300 font-mono text-xs font-bold uppercase tracking-wider">
                <CheckCircle2 className="w-4 h-4" />
                Connected Dataset & Trained Model Grounding
              </div>
              <div className="text-xs font-mono text-slate-300 space-y-1">
                <div>Dataset: <span className="text-white">{summary.dataset_grounding.dataset_name}</span></div>
                <div>Total Verified Scans: <span className="text-cyan-300">{summary.dataset_grounding.total_images?.toLocaleString()}</span></div>
                <div>Trained Model: <span className="text-slate-200">{summary.dataset_grounding.model || 'Pending Checkpoint'}</span></div>
                <div>Test Accuracy: <span className="text-emerald-300">{summary.dataset_grounding.test_accuracy || '--'}</span> | Macro-F1: <span className="text-emerald-300">{summary.dataset_grounding.test_macro_f1 || '--'}</span></div>
                {summary.dataset_grounding.external_test_accuracy && summary.dataset_grounding.external_test_accuracy !== '--' && (
                  <div>External Test Accuracy: <span className="text-cyan-300">{summary.dataset_grounding.external_test_accuracy}</span></div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Clinical Considerations & Follow-up Investigations */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Section 6: Possible Considerations */}
        <div className="p-6 rounded-3xl bg-navy-900/70 border border-navy-800 space-y-3">
          <div className="flex items-center gap-2 text-amber-400 font-mono text-xs font-bold uppercase tracking-wider">
            <AlertTriangle className="w-4 h-4" />
            06 — Differential & Diagnostic Considerations
          </div>
          <ul className="space-y-2 text-xs text-slate-300 font-sans">
            {summary.possible_considerations.map((c, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0 mt-1.5" />
                <span>{c}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Section 7: Suggested Investigations */}
        <div className="p-6 rounded-3xl bg-navy-900/70 border border-navy-800 space-y-3">
          <div className="flex items-center gap-2 text-cyan-400 font-mono text-xs font-bold uppercase tracking-wider">
            <ClipboardList className="w-4 h-4" />
            07 — Suggested Clinical Investigations
          </div>
          <ul className="space-y-2 text-xs text-slate-300 font-sans">
            {summary.suggested_investigations.map((inv, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 shrink-0 mt-1.5" />
                <span>{inv}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Limitations & Sources */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Section 8: Limitations */}
        <div className="p-6 rounded-3xl bg-navy-900/70 border border-navy-800 space-y-3">
          <div className="flex items-center gap-2 text-slate-400 font-mono text-xs font-bold uppercase tracking-wider">
            <HelpCircle className="w-4 h-4" />
            08 — System Limitations & Precautionary Scope
          </div>
          <ul className="space-y-2 text-xs text-slate-400 font-sans">
            {summary.limitations.map((lim, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-slate-500 shrink-0 mt-1.5" />
                <span>{lim}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Section 9: Sources Cited */}
        <div className="p-6 rounded-3xl bg-navy-900/70 border border-navy-800 space-y-3">
          <div className="flex items-center gap-2 text-slate-400 font-mono text-xs font-bold uppercase tracking-wider">
            <BookOpen className="w-4 h-4" />
            09 — Primary Scientific Sources Cited
          </div>
          <ul className="space-y-2 text-xs text-slate-300 font-mono">
            {summary.sources_cited.map((src, i) => (
              <li key={i} className="p-2 rounded-xl bg-navy-950 border border-navy-800 text-[11px] truncate">
                {src}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Safety Notice Banner */}
      <div className="p-4 rounded-2xl bg-navy-950 border border-navy-800 text-xs font-mono text-slate-400 leading-relaxed text-center">
        {summary.clinical_safety_notice}
      </div>
    </div>
  );
};

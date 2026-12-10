import React from 'react';
import { useApp } from '../../context/AppContext';
import { DisclaimerBanner } from '../common/DisclaimerBanner';
import {
  ArrowRight,
  Brain,
  Activity,
  Layers,
  BookOpen,
  FileText,
  Scan,
  ShieldCheck,
  CheckCircle2,
  ChevronRight,
  Microscope,
  FileCheck,
  Database
} from 'lucide-react';

export const LandingView: React.FC = () => {
  const { setCurrentView, patientContext, setPatientContext } = useApp();

  const startGuidedTest = (task: 'brain_mri' | 'chest_xray' | 'auto') => {
    setPatientContext({ ...patientContext, target_task: task });
    setCurrentView('workspace');
  };

  return (
    <div className="space-y-12 pb-16 max-w-7xl mx-auto">
      {/* Research Disclaimer Banner */}
      <DisclaimerBanner />

      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-3xl border border-navy-800 bg-gradient-to-b from-navy-900 via-navy-950 to-navy-950 p-8 md:p-12 shadow-2xl">
        <div className="absolute top-0 right-0 -mr-20 -mt-20 w-96 h-96 rounded-full bg-cyan-500/10 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 -mb-20 w-80 h-80 rounded-full bg-purple-500/10 blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-xs font-mono mb-4">
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
            MAJOR RESEARCH PROJECT • VVIT CSE / AIML (BATCH B11)
          </div>

          <h1 className="text-3xl md:text-5xl font-extrabold font-tech text-slate-100 tracking-tight leading-tight">
            AI-Based Multi-Modal Medical Image Analysis
          </h1>

          <p className="mt-4 text-base md:text-lg text-slate-300 font-sans leading-relaxed">
            Explainable disease detection powered by <strong>CNNs</strong>, <strong>Grad-CAM</strong>, 
            <strong> Retrieval-Augmented Generation (RAG)</strong>, and <strong>Large Language Models (LLMs)</strong>.
          </p>

          {/* Quick Actions */}
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <button
              onClick={() => setCurrentView('workspace')}
              className="flex items-center gap-2 px-6 py-3.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-navy-950 font-bold text-sm tracking-wide transition-all shadow-[0_0_20px_rgba(6,182,212,0.4)]"
            >
              <span>Start Analysis</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              onClick={() => setCurrentView('about')}
              className="flex items-center gap-2 px-6 py-3.5 rounded-xl bg-navy-800 hover:bg-navy-700 border border-navy-700 text-slate-200 font-medium text-sm transition-all"
            >
              <Microscope className="w-4 h-4 text-cyan-400" />
              <span>Explore Research</span>
            </button>

            <button
              onClick={() => startGuidedTest('brain_mri')}
              className="flex items-center gap-2 px-5 py-3.5 rounded-xl bg-purple-950/60 hover:bg-purple-900/60 border border-purple-500/40 text-purple-200 font-medium text-sm transition-all"
            >
              <Brain className="w-4 h-4 text-purple-400" />
              <span>Test Brain MRI</span>
            </button>

            <button
              onClick={() => startGuidedTest('chest_xray')}
              className="flex items-center gap-2 px-5 py-3.5 rounded-xl bg-cyan-950/60 hover:bg-cyan-900/60 border border-cyan-500/40 text-cyan-200 font-medium text-sm transition-all"
            >
              <Layers className="w-4 h-4 text-cyan-400" />
              <span>Test Chest X-Ray</span>
            </button>
          </div>
        </div>

        {/* Sophisticated Pipeline Architecture Diagram */}
        <div className="mt-12 pt-8 border-t border-navy-800/80">
          <div className="text-xs font-mono text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-2">
            <Activity className="w-3.5 h-3.5 text-cyan-400" />
            End-to-End Diagnostic & Explainability Architecture
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {[
              { title: 'X-Ray / CT / MRI', desc: 'DICOM / High-Res Upload', icon: Scan, tag: 'INPUT' },
              { title: 'Deep CNNs', desc: 'ResNet / DenseNet / EfficientNet', icon: Brain, tag: 'INFERENCE' },
              { title: 'Grad-CAM', desc: 'Activation Heatmap Mapping', icon: Activity, tag: 'EXPLAINABILITY' },
              { title: 'RAG Pipeline', desc: 'PubMed Literature Grounding', icon: BookOpen, tag: 'EVIDENCE' },
              { title: 'Guarded LLM', desc: 'Clinical Synthesis & Guardrails', icon: FileText, tag: 'REASONING' },
              { title: 'Clinical Report', desc: 'SaMD Decision-Support PDF', icon: FileCheck, tag: 'SYNTHESIS' },
            ].map((node, idx) => {
              const Icon = node.icon;
              return (
                <div
                  key={idx}
                  className="relative p-4 rounded-2xl bg-navy-900/90 border border-navy-800 hover:border-cyan-500/40 transition-all flex flex-col justify-between group"
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-navy-800 text-cyan-300 border border-navy-700">
                      {node.tag}
                    </span>
                    <Icon className="w-4 h-4 text-cyan-400 group-hover:scale-110 transition-transform" />
                  </div>
                  <div>
                    <h3 className="font-tech text-xs font-bold text-slate-200 leading-tight">
                      {node.title}
                    </h3>
                    <p className="text-[11px] text-slate-400 mt-1 line-clamp-2">
                      {node.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How It Works: 5 Stages */}
      <section className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl md:text-2xl font-bold font-tech text-slate-100">
              Diagnostic Workflow: Five Core Stages
            </h2>
            <p className="text-xs md:text-sm text-slate-400 mt-1">
              Engineered to preserve radiological rigor, interpretability, and anti-hallucination protocols.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          {[
            {
              step: '01',
              title: 'Upload Scan',
              desc: 'High-resolution DICOM, PNG, or JPEG ingestion with client-side format & bit-depth integrity inspection.',
              icon: Scan
            },
            {
              step: '02',
              title: 'Identify Modality',
              desc: 'Automated deep convolutional classification routing between Thoracic Radiography, CT, and Brain MRI.',
              icon: Layers
            },
            {
              step: '03',
              title: 'CNN Analysis',
              desc: 'Domain-specific architectures compute categorical softmax distributions across target pathologies.',
              icon: Brain
            },
            {
              step: '04',
              title: 'Explain Attributions',
              desc: 'Grad-CAM computes gradient-weighted feature maps highlighting focal pixels that influenced prediction.',
              icon: Activity
            },
            {
              step: '05',
              title: 'Retrieve Evidence',
              desc: 'Vector embeddings match detected patterns with peer-reviewed literature from JAMA, Lancet, and ATS/IDSA.',
              icon: BookOpen
            }
          ].map((item, idx) => {
            const Icon = item.icon;
            return (
              <div
                key={idx}
                className="p-5 rounded-2xl bg-navy-900/60 border border-navy-800 hover:border-cyan-500/30 transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className="font-mono text-2xl font-black text-cyan-400/40">
                      {item.step}
                    </span>
                    <Icon className="w-5 h-5 text-cyan-400" />
                  </div>
                  <h3 className="font-tech text-sm font-bold text-slate-200">
                    {item.title}
                  </h3>
                  <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Target Pathologies & Modalities */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Thoracic Diseases */}
        <div className="p-6 rounded-2xl bg-navy-900/60 border border-navy-800">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/30">
                <Layers className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-base font-bold font-tech text-slate-200">
                  Thoracic X-Ray & Chest Imaging
                </h3>
                <span className="text-[11px] font-mono text-cyan-400">DenseNet-121 (04_COVID_19 Trained)</span>
              </div>
            </div>
            <button
              onClick={() => startGuidedTest('chest_xray')}
              className="text-xs font-mono text-cyan-400 hover:text-cyan-300 flex items-center gap-1"
            >
              Start Test <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <p className="text-xs text-slate-400 mb-4">
            Evaluates frontal chest radiographs for airspace consolidation, COVID-19 opacities, and normal baseline screening.
          </p>
          <div className="flex flex-wrap gap-2">
            {['Normal / No Infiltrate', 'Pneumonia', 'COVID-19'].map(
              (disease) => (
                <span
                  key={disease}
                  className="px-2.5 py-1 rounded-lg bg-navy-800 border border-navy-700 text-xs font-mono text-slate-300"
                >
                  {disease}
                </span>
              )
            )}
          </div>
        </div>

        {/* Brain MRI Neoplasms */}
        <div className="p-6 rounded-2xl bg-navy-900/60 border border-navy-800">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/30">
                <Brain className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-base font-bold font-tech text-slate-200">
                  Brain MRI Neuro-Oncology
                </h3>
                <span className="text-[11px] font-mono text-purple-400">DenseNet-121 (03_Brain_Tumors Trained)</span>
              </div>
            </div>
            <button
              onClick={() => startGuidedTest('brain_mri')}
              className="text-xs font-mono text-purple-400 hover:text-purple-300 flex items-center gap-1"
            >
              Start Test <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <p className="text-xs text-slate-400 mb-4">
            Classifies multi-sequence axial & coronal T1-CE, T2, and FLAIR scans for intracranial neoplasms and mass effect.
          </p>
          <div className="flex flex-wrap gap-2">
            {['Pituitary Tumor', 'Glioma', 'Meningioma', 'No Tumor (Control)'].map((neoplasm) => (
              <span
                key={neoplasm}
                className="px-2.5 py-1 rounded-lg bg-navy-800 border border-navy-700 text-xs font-mono text-purple-300"
              >
                {neoplasm}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Technology Stack Grid */}
      <section className="p-6 rounded-2xl bg-navy-900/40 border border-navy-800">
        <h3 className="text-sm font-mono font-bold text-slate-400 uppercase tracking-wider mb-4">
          Integrated Machine Learning & Systems Technology
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {[
            { name: 'CNNs', detail: 'DenseNet-121, EfficientNet-B4, ResNet-50' },
            { name: 'Grad-CAM', detail: 'Layer-level gradient attribution' },
            { name: 'RAG Pipeline', detail: 'Vector semantic search over PubMed' },
            { name: 'Guarded LLM', detail: 'SaMD decision-support synthesizers' },
            { name: 'Multi-Modal', detail: 'Radiography, CT, and Multi-Sequence MRI' }
          ].map((tech, idx) => (
            <div key={idx} className="p-3 rounded-xl bg-navy-950/70 border border-navy-800">
              <div className="text-xs font-bold font-tech text-cyan-300">{tech.name}</div>
              <div className="text-[11px] text-slate-400 mt-0.5 leading-snug">{tech.detail}</div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

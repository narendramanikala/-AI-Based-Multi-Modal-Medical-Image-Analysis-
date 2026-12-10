import React, { useEffect, useState } from 'react';
import { apiClient } from '../../services/apiClient';
import { DatasetMetadata } from '../../types/medical';
import { useApp } from '../../context/AppContext';
import {
  GraduationCap,
  BookOpen,
  Database,
  Layers,
  Brain,
  Activity,
  CheckCircle2,
  AlertTriangle,
  FileText,
  ExternalLink,
  Cpu
} from 'lucide-react';

export const ResearchView: React.FC = () => {
  const { currentView } = useApp();
  const [activeTab, setActiveTab] = useState<'overview' | 'datasets' | 'literature'>(
    currentView === 'datasets' ? 'datasets' : 'overview'
  );
  const [datasets, setDatasets] = useState<DatasetMetadata[]>([]);
  const [droppedDatasets, setDroppedDatasets] = useState<Array<{ name: string; reason: string }>>([]);

  useEffect(() => {
    apiClient.fetchDatasets().then((res) => {
      setDatasets(res.datasets);
      setDroppedDatasets(res.dropped_datasets);
    });
  }, []);

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Header Bar */}
      <div className="p-6 rounded-3xl bg-navy-900/80 border border-navy-800 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-mono text-cyan-400 uppercase tracking-wider flex items-center gap-1.5">
              <GraduationCap className="w-3.5 h-3.5" />
              Academic Research & Empirical Methodology
            </span>
            <span className="text-slate-600">•</span>
            <span className="text-xs font-mono text-slate-400">VVIT CSE / AIML (Batch B11)</span>
          </div>
          <h2 className="text-xl md:text-2xl font-bold font-tech text-slate-100">
            Project Research & Dataset Documentation
          </h2>
        </div>

        {/* Tab Controls */}
        <div className="flex items-center gap-1 p-1 rounded-xl bg-navy-950 border border-navy-800 text-xs font-mono">
          <button
            onClick={() => setActiveTab('overview')}
            className={`px-3 py-1.5 rounded-lg transition-all ${
              activeTab === 'overview' ? 'bg-cyan-500 text-navy-950 font-bold' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Methodology & Solution
          </button>
          <button
            onClick={() => setActiveTab('datasets')}
            className={`px-3 py-1.5 rounded-lg transition-all ${
              activeTab === 'datasets' ? 'bg-cyan-500 text-navy-950 font-bold' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Datasets & Splits
          </button>
          <button
            onClick={() => setActiveTab('literature')}
            className={`px-3 py-1.5 rounded-lg transition-all ${
              activeTab === 'literature' ? 'bg-cyan-500 text-navy-950 font-bold' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Literature Matrix
          </button>
        </div>
      </div>

      {/* Tab 1: Methodology & Architecture */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Problem Statement & Motivation */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-6 rounded-3xl bg-navy-900/70 border border-navy-800 space-y-3">
              <h3 className="font-tech text-base font-bold text-slate-100 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400" />
                Problem Statement
              </h3>
              <p className="text-xs md:text-sm text-slate-300 leading-relaxed font-sans">
                Conventional deep learning diagnostic tools operate as opaque "black boxes". In medical imaging (X-Ray, CT, MRI), high statistical accuracy without spatial interpretability or grounded clinical validation fails FDA SaMD standards and prevents radiologist adoption. Furthermore, multi-modal screening requires disjoint pipelines for intracranial neuro-oncology versus thoracic airspace opacities.
              </p>
            </div>

            <div className="p-6 rounded-3xl bg-navy-900/70 border border-navy-800 space-y-3">
              <h3 className="font-tech text-base font-bold text-slate-100 flex items-center gap-2">
                <Brain className="w-4 h-4 text-cyan-400" />
                Research Motivation & Proposed Solution
              </h3>
              <p className="text-xs md:text-sm text-slate-300 leading-relaxed font-sans">
                We propose a unified multimodal architecture combining automated modality detection, deep convolutional feature extractors (EfficientNet-B4, DenseNet-121), gradient-weighted class activation mapping (Grad-CAM), vector-based Retrieval-Augmented Generation (RAG) over peer-reviewed medical repositories, and strictly guard-railed LLM clinical synthesis.
              </p>
            </div>
          </div>

          {/* Architecture Flow Diagram */}
          <div className="p-6 rounded-3xl bg-navy-900/80 border border-navy-800 space-y-4">
            <h3 className="text-sm font-mono font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
              <Activity className="w-4 h-4 text-cyan-400" />
              System Architecture Flowchart
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2 text-center text-xs font-mono">
              {[
                { label: 'Medical Image', sub: 'DICOM/PNG' },
                { label: 'Modality Detect', sub: 'Multi-head Classifier' },
                { label: 'Preprocessing', sub: 'CLAHE / Z-Score' },
                { label: 'CNN Inference', sub: 'Feature Maps' },
                { label: 'Grad-CAM', sub: 'Attribution Gradients' },
                { label: 'RAG Retrieval', sub: 'PubMed Vectors' },
                { label: 'LLM Reasoning', sub: 'Guarded Clinical' },
                { label: 'Report Builder', sub: 'SaMD Decision Support' }
              ].map((step, i) => (
                <div key={i} className="p-3 rounded-2xl bg-navy-950 border border-navy-800 flex flex-col justify-center">
                  <span className="text-[10px] text-cyan-400 font-bold mb-1">0{i + 1}</span>
                  <span className="text-slate-200 font-semibold text-[11px] leading-tight">{step.label}</span>
                  <span className="text-[9px] text-slate-500 mt-1">{step.sub}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Limitations and Future Work */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-6 rounded-3xl bg-navy-900/70 border border-navy-800 space-y-3">
              <h3 className="font-tech text-base font-bold text-slate-200 flex items-center gap-2">
                <FileText className="w-4 h-4 text-slate-400" />
                Current Prototype Limitations
              </h3>
              <ul className="space-y-1.5 text-xs text-slate-400 font-sans list-disc pl-5">
                <li>Analysis operates on individual 2D radiological slices rather than full 3D volumetric DICOM voxels.</li>
                <li>In-distribution evaluation; performance under novel scanner artifact distributions requires prospective clinical calibration.</li>
                <li>Uncalibrated model architectures (ResNet-50, ViT-CT) await full weight integration.</li>
              </ul>
            </div>

            <div className="p-6 rounded-3xl bg-navy-900/70 border border-navy-800 space-y-3">
              <h3 className="font-tech text-base font-bold text-slate-200 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-cyan-400" />
                Future Work & Planned Extensions
              </h3>
              <ul className="space-y-1.5 text-xs text-slate-400 font-sans list-disc pl-5">
                <li>Integration of 3D U-Net voxel segmentation for precise volumetric tumor measurement.</li>
                <li>Federated hospital learning architecture to train on multi-center private PACS archives.</li>
                <li>End-to-end DICOM-SR structured reporting integration into hospital EHR systems.</li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Datasets & Splitting */}
      {activeTab === 'datasets' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {datasets.map((ds) => (
              <div key={ds.id} className="p-6 rounded-3xl bg-navy-900/70 border border-navy-800 space-y-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-500/30">
                      {ds.modality}
                    </span>
                    {ds.role && (
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-purple-950 text-purple-300 border border-purple-500/30">
                        {ds.role}
                      </span>
                    )}
                    {ds.license && (
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-navy-950 text-slate-400 border border-navy-800">
                        {ds.license}
                      </span>
                    )}
                  </div>
                  <h3 className="text-base font-bold font-tech text-slate-100 mt-2">
                    {ds.name}
                  </h3>
                  <div className="text-xs text-slate-400 font-sans mt-0.5">
                    Source: {ds.source}
                  </div>
                </div>

                <div className="p-3 rounded-2xl bg-navy-950 border border-navy-800 text-xs font-mono flex items-center justify-between">
                  <span className="text-slate-500">TOTAL SCANS:</span>
                  <span className="text-cyan-300 font-bold">{ds.total_images.toLocaleString()} images</span>
                </div>

                {/* Class Distribution */}
                <div>
                  <span className="text-[10px] font-mono text-slate-400 uppercase block mb-1.5">Class Breakdown</span>
                  <div className="grid grid-cols-2 gap-1.5 text-[11px] font-mono">
                    {Object.entries(ds.classes).map(([c, count]) => (
                      <div key={c} className="p-2 rounded-xl bg-navy-950/80 border border-navy-800 flex items-center justify-between">
                        <span className="text-slate-400 truncate mr-1">{c}</span>
                        <span className="text-slate-200 font-semibold">{count}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Splits */}
                <div>
                  <span className="text-[10px] font-mono text-slate-400 uppercase block mb-1.5">Partition Splits</span>
                  <div className="grid grid-cols-3 gap-2 text-center text-xs font-mono">
                    <div className="p-2 rounded-xl bg-navy-950 border border-navy-800">
                      <span className="text-[9px] text-slate-500 block">TRAIN</span>
                      <span className="text-slate-200">{ds.splits.train}</span>
                    </div>
                    <div className="p-2 rounded-xl bg-navy-950 border border-navy-800">
                      <span className="text-[9px] text-slate-500 block">VAL</span>
                      <span className="text-slate-200">{ds.splits.validation}</span>
                    </div>
                    <div className="p-2 rounded-xl bg-navy-950 border border-navy-800">
                      <span className="text-[9px] text-slate-500 block">TEST</span>
                      <span className="text-cyan-300 font-bold">{ds.splits.test}</span>
                    </div>
                  </div>
                </div>

                {/* Preprocessing */}
                <div>
                  <span className="text-[10px] font-mono text-slate-400 uppercase block mb-1">Preprocessing & Augmentation</span>
                  <ul className="text-[11px] text-slate-400 font-sans space-y-1 list-disc pl-4">
                    {ds.preprocessing.map((p, i) => (
                      <li key={i}>{p}</li>
                    ))}
                  </ul>
                </div>
                {/* Limitations */}
                {ds.limitations && ds.limitations.length > 0 && (
                  <div>
                    <span className="text-[10px] font-mono text-amber-400/90 uppercase block mb-1">Limitations & Audit Notes</span>
                    <ul className="text-[11px] text-slate-400 font-sans space-y-1 list-disc pl-4">
                      {ds.limitations.map((lim, i) => (
                        <li key={i}>{lim}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ))}
          </div>

          {droppedDatasets.length > 0 && (
            <div className="p-6 rounded-3xl bg-navy-900/70 border border-navy-800 space-y-3">
              <h3 className="font-tech text-base font-bold text-slate-100">
                Excluded / Dropped Dataset Folders (Leakage & Quality Audit)
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs font-mono">
                {droppedDatasets.map((d) => (
                  <div key={d.name} className="p-3 rounded-xl bg-navy-950 border border-navy-800">
                    <span className="text-amber-300 font-bold">{d.name}</span>
                    <p className="text-slate-400 font-sans mt-1 text-[11px]">{d.reason}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Literature Matrix */}
      {activeTab === 'literature' && (
        <div className="space-y-4">
          <div className="p-5 rounded-3xl bg-navy-900/70 border border-navy-800">
            <h3 className="font-tech text-base font-bold text-slate-100 mb-2">
              Primary Academic Literature Benchmark Matrix
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed font-sans mb-4">
              The project grounds both neural network target definitions and RAG retrieval nodes in authentic, peer-reviewed clinical guidelines and radiological literature.
            </p>

            <div className="space-y-3">
              {[
                {
                  title: 'Diagnosis and Management of Community-Acquired Pneumonia in Adults',
                  authors: 'Metlay JP, Waterer GW, Long AC, et al.',
                  journal: 'Am J Respir Crit Care Med (2019)',
                  doi: '10.1164/rccm.201908-1581ST',
                  role: 'Thoracic X-Ray Clinical Diagnostic Benchmark'
                },
                {
                  title: 'Deep learning for chest radiograph diagnosis: A comprehensive review',
                  authors: 'Qin C, Yao D, Shi Y, Song Z.',
                  journal: 'Radiology: Artificial Intelligence (2021)',
                  doi: '10.1148/ryai.2021200057',
                  role: 'DenseNet Architecture & Saliency Validation'
                },
                {
                  title: 'Diagnosis and Complications of Pituitary Adenomas: A Review',
                  authors: 'Molitch ME.',
                  journal: 'JAMA (2017)',
                  doi: '10.1001/jama.2016.19699',
                  role: 'Brain MRI Sellar Pathology Grounding'
                },
                {
                  title: 'The 2021 WHO Classification of Tumors of the Central Nervous System: a summary',
                  authors: 'Louis DN, Perry A, Wesseling P, et al.',
                  journal: 'Neuro-Oncology (2021)',
                  doi: '10.1093/neuonc/noab106',
                  role: 'Intracranial Neoplasm Categorical Taxonomy'
                }
              ].map((paper, idx) => (
                <div key={idx} className="p-4 rounded-2xl bg-navy-950 border border-navy-800 text-xs flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <span className="text-[10px] font-mono text-cyan-400 font-bold uppercase">{paper.role}</span>
                    <h4 className="font-bold text-slate-200">{paper.title}</h4>
                    <div className="text-[11px] text-slate-400 font-sans">{paper.authors} • <em>{paper.journal}</em></div>
                  </div>
                  <a
                    href={`https://doi.org/${paper.doi}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-navy-900 hover:bg-navy-800 text-cyan-300 font-mono text-xs border border-navy-700"
                  >
                    <span>View DOI</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

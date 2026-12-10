import React, { useEffect, useState } from 'react';
import { apiClient } from '../../services/apiClient';
import { ModelMetadata } from '../../types/medical';
import { ModalityBadge } from '../common/ModalityBadge';
import {
  Cpu,
  Brain,
  Layers,
  Activity,
  CheckCircle,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Info,
  Sliders
} from 'lucide-react';

export const ModelCenterView: React.FC = () => {
  const [models, setModels] = useState<ModelMetadata[]>([]);
  const [selectedModel, setSelectedModel] = useState<ModelMetadata | null>(null);

  useEffect(() => {
    apiClient.fetchModels().then(setModels);
  }, []);

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Header Bar */}
      <div className="p-6 rounded-3xl bg-navy-900/80 border border-navy-800 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-mono text-cyan-400 uppercase tracking-wider flex items-center gap-1.5">
              <Cpu className="w-3.5 h-3.5" />
              Neural Architecture & Weight Registry
            </span>
            <span className="text-slate-600">•</span>
            <span className="text-xs font-mono text-slate-400">{models.length} Models Indexed</span>
          </div>
          <h2 className="text-xl md:text-2xl font-bold font-tech text-slate-100">
            AI Model Center & Verification Benchmarks
          </h2>
        </div>
      </div>

      {/* Scientific Honesty Notice */}
      <div className="p-4 rounded-2xl bg-navy-900/60 border border-navy-800 text-xs font-mono text-slate-400 flex items-start gap-2.5">
        <Info className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong>Empirical Metric Protocol:</strong> All model cards read directly from <code className="text-slate-200">ml/configs/*.yaml</code>, <code className="text-slate-200">data/manifests/</code>, and <code className="text-slate-200">results/</code>. Untrained models display <code className="text-slate-200">--</code> placeholders until checkpoints and multi-seed test evaluations are written.
        </p>
      </div>

      {/* Model Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {models.map((model) => (
          <div
            key={model.id}
            className="p-6 rounded-3xl bg-navy-900/70 border border-navy-800 hover:border-navy-700 transition-all flex flex-col justify-between space-y-5"
          >
            <div className="space-y-4">
              {/* Card Header */}
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <ModalityBadge modality={model.modality} size="sm" />
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-navy-800 text-slate-400">
                      {model.version}
                    </span>
                  </div>
                  <h3 className="text-base font-bold font-tech text-slate-100">
                    {model.name}
                  </h3>
                  <div className="text-xs text-cyan-300/80 font-mono mt-0.5">
                    {model.task}
                  </div>
                </div>

                <span className={`text-[10px] font-mono px-2.5 py-1 rounded-full border ${
                  model.metrics.is_calibrated
                    ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300'
                    : 'bg-navy-950 border-navy-800 text-slate-500'
                }`}>
                  {model.status}
                </span>
              </div>

              {/* Performance Metrics Table */}
              <div className="grid grid-cols-4 gap-2 text-center font-mono">
                <div className="p-2.5 rounded-xl bg-navy-950/80 border border-navy-800">
                  <span className="text-[9px] text-slate-500 block uppercase">Accuracy</span>
                  <span className={`text-sm font-bold ${model.metrics.accuracy !== '--' ? 'text-cyan-300' : 'text-slate-500'}`}>
                    {model.metrics.accuracy}
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-navy-950/80 border border-navy-800">
                  <span className="text-[9px] text-slate-500 block uppercase">Precision</span>
                  <span className={`text-sm font-bold ${model.metrics.precision !== '--' ? 'text-slate-200' : 'text-slate-500'}`}>
                    {model.metrics.precision}
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-navy-950/80 border border-navy-800">
                  <span className="text-[9px] text-slate-500 block uppercase">Recall</span>
                  <span className={`text-sm font-bold ${model.metrics.recall !== '--' ? 'text-slate-200' : 'text-slate-500'}`}>
                    {model.metrics.recall}
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-navy-950/80 border border-navy-800">
                  <span className="text-[9px] text-slate-500 block uppercase">F1-Score</span>
                  <span className={`text-sm font-bold ${model.metrics.f1_score !== '--' ? 'text-emerald-400' : 'text-slate-500'}`}>
                    {model.metrics.f1_score}
                  </span>
                </div>
              </div>

              <div className="text-[10px] font-mono text-slate-500 space-y-1">
                <div>Validation Baseline: {model.metrics.source}</div>
                {model.split_sizes && Object.keys(model.split_sizes).length > 0 && (
                  <div>
                    Splits: train={model.split_sizes.train ?? 0}, val={model.split_sizes.val ?? 0}, test={model.split_sizes.test ?? 0}
                    {model.split_sizes.external_test ? `, ext_test=${model.split_sizes.external_test}` : ''}
                  </div>
                )}
                {model.metrics.external_test_accuracy && model.metrics.external_test_accuracy !== '--' && (
                  <div className="text-cyan-400">
                    External Test: Acc {model.metrics.external_test_accuracy} | Macro-F1 {model.metrics.external_test_f1}
                  </div>
                )}
                <div>
                  Seeds: {model.seeds && model.seeds.length > 0 ? model.seeds.join(', ') : '--'} • Ckpt SHA: {model.checkpoint_hash || '--'} • Trained: {model.date_trained || '--'}
                </div>
              </div>
            </div>

            {/* Expand / Details Trigger */}
            <div className="pt-3 border-t border-navy-800 flex items-center justify-between">
              <span className="text-xs font-mono text-slate-400 truncate max-w-[200px]">
                Layer: <strong className="text-slate-200">{model.explainability_layer}</strong>
              </span>

              <button
                onClick={() => setSelectedModel(model)}
                className="px-3 py-1.5 rounded-xl bg-navy-800 hover:bg-navy-700 text-slate-200 text-xs font-mono border border-navy-700 transition-all"
              >
                Model Details
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Modal / Drawer for Detailed Architecture Inspection */}
      {selectedModel && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-xl w-full p-6 rounded-3xl bg-navy-900 border border-navy-700 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold font-tech text-slate-100 flex items-center gap-2">
                <Brain className="w-4 h-4 text-cyan-400" /> {selectedModel.name} Specifications
              </h3>
              <button
                onClick={() => setSelectedModel(null)}
                className="text-slate-400 hover:text-slate-200 text-xs font-mono"
              >
                Close [ESC]
              </button>
            </div>

            <div className="space-y-3 font-mono text-xs">
              <div className="p-3 rounded-xl bg-navy-950 border border-navy-800">
                <span className="text-slate-500 text-[10px] block uppercase">Architecture</span>
                <span className="text-slate-200 font-semibold">{selectedModel.architecture}</span>
              </div>
              <div className="p-3 rounded-xl bg-navy-950 border border-navy-800">
                <span className="text-slate-500 text-[10px] block uppercase">Input Tensor Dimensions</span>
                <span className="text-cyan-300 font-semibold">{selectedModel.input_size}</span>
              </div>
              <div className="p-3 rounded-xl bg-navy-950 border border-navy-800">
                <span className="text-slate-500 text-[10px] block uppercase">Target Classification Classes</span>
                <div className="flex flex-wrap gap-1.5 mt-1">
                  {selectedModel.classes.map(c => (
                    <span key={c} className="px-2 py-0.5 rounded bg-navy-900 text-slate-300 border border-navy-700 text-[11px]">
                      {c}
                    </span>
                  ))}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-navy-950 border border-navy-800">
                <span className="text-slate-500 text-[10px] block uppercase">Training Dataset</span>
                <span className="text-slate-300">{selectedModel.training_dataset}</span>
              </div>
              <div className="p-3 rounded-xl bg-navy-950 border border-navy-800">
                <span className="text-slate-500 text-[10px] block uppercase">Preprocessing Pipeline</span>
                <span className="text-slate-300">{selectedModel.preprocessing}</span>
              </div>
              <div className="p-3 rounded-xl bg-navy-950 border border-navy-800">
                <span className="text-slate-500 text-[10px] block uppercase">Grad-CAM Hook Layer</span>
                <span className="text-cyan-400">{selectedModel.explainability_layer}</span>
              </div>
            </div>

            <button
              onClick={() => setSelectedModel(null)}
              className="w-full py-2.5 rounded-xl bg-cyan-500 text-navy-950 font-bold text-xs"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

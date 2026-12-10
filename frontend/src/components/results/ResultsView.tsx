import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { DisclaimerBanner } from '../common/DisclaimerBanner';
import { ModalityBadge } from '../common/ModalityBadge';
import {
  Brain,
  Activity,
  ShieldAlert,
  ArrowRight,
  Info,
  Clock,
  Layers,
  ChevronDown,
  ChevronUp,
  FileText,
  AlertTriangle
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell
} from 'recharts';

export const ResultsView: React.FC = () => {
  const { currentCase, setCurrentView } = useApp();
  const [techOpen, setTechOpen] = useState<boolean>(false);

  const prediction = currentCase?.prediction;

  if (!prediction) {
    return (
      <div className="p-12 text-center rounded-3xl bg-navy-900/40 border border-navy-800 space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-navy-800 flex items-center justify-center text-slate-500 mx-auto">
          <Brain className="w-6 h-6" />
        </div>
        <h3 className="font-tech text-lg font-bold text-slate-200">
          Prediction Unavailable — Connect Inference Model
        </h3>
        <p className="text-xs text-slate-400 max-w-md mx-auto">
          No inference pass has been executed yet. Go to the Diagnostic Workspace to upload an image or select a benchmark case.
        </p>
        <button
          onClick={() => setCurrentView('workspace')}
          className="px-4 py-2 rounded-xl bg-cyan-500 text-navy-950 font-bold text-xs"
        >
          Open Workspace
        </button>
      </div>
    );
  }

  const confidencePct = (prediction.confidence * 100).toFixed(1);
  const chartData = prediction.probabilities.map(p => ({
    name: p.label,
    probability: Number((p.probability * 100).toFixed(1)),
    risk_level: p.risk_level
  }));

  const getBarColor = (risk: string) => {
    switch (risk) {
      case 'high': return '#ef4444'; // Red alert
      case 'moderate': return '#f59e0b'; // Amber
      default: return '#06b6d4'; // Cyan
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* SaMD Disclaimer */}
      <DisclaimerBanner isDemo={prediction.is_demo} />

      {/* Top Header Card */}
      <div className="p-6 rounded-3xl bg-navy-900/80 border border-navy-800 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <span className="text-xs font-mono text-slate-400">CASE: {prediction.case_id}</span>
            <ModalityBadge modality={prediction.modality} size="sm" />
            {prediction.is_demo && (
              <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-mono text-[10px] font-bold border border-amber-500/30">
                DEMO RESULT
              </span>
            )}
          </div>
          <h2 className="text-2xl md:text-3xl font-bold font-tech text-slate-100">
            Model Inference & Disease Classification
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setCurrentView('gradcam')}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 text-xs font-mono border border-cyan-500/40 transition-all shadow-[0_0_15px_rgba(6,182,212,0.15)]"
          >
            <Activity className="w-3.5 h-3.5" />
            <span>Grad-CAM Studio</span>
          </button>
          <button
            onClick={() => setCurrentView('evidence')}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-navy-800 hover:bg-navy-700 text-slate-200 text-xs font-mono border border-navy-700 transition-all"
          >
            <span>RAG Evidence</span>
            <ArrowRight className="w-3.5 h-3.5 text-cyan-400" />
          </button>
        </div>
      </div>

      {/* Primary Diagnostic Findings Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Main Prediction & Confidence Gauge */}
        <div className="lg:col-span-5 space-y-6">
          <div className="p-6 rounded-3xl bg-navy-900/80 border border-navy-800 relative overflow-hidden flex flex-col justify-between min-h-[360px]">
            <div className="absolute top-0 right-0 w-48 h-48 bg-cyan-500/10 rounded-full blur-2xl pointer-events-none" />

            <div>
              <div className="text-[11px] font-mono text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-2">
                <Brain className="w-3.5 h-3.5 text-cyan-400" />
                PRIMARY AI PREDICTION (STATISTICAL INFERENCE)
              </div>

              {/* Bold Condition Title */}
              <div className="mt-2">
                <span className="text-3xl md:text-4xl font-extrabold font-tech text-cyan-300 tracking-tight block">
                  {prediction.predicted_condition}
                </span>
                <span className="inline-block mt-2 px-3 py-1 rounded-full text-xs font-mono font-semibold bg-red-950/60 border border-red-500/40 text-red-300">
                  {prediction.risk_status}
                </span>
              </div>
            </div>

            {/* Circular Gauge / Statistical Confidence */}
            <div className="my-6 p-4 rounded-2xl bg-navy-950/70 border border-navy-800 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-mono text-slate-400 uppercase block">Model Confidence</span>
                <span className="text-3xl font-extrabold font-mono text-slate-100">
                  {confidencePct}%
                </span>
                <span className="text-[11px] text-slate-400 block mt-0.5">
                  Softmax posterior probability
                </span>
              </div>
              <div className="relative w-20 h-20 flex items-center justify-center">
                <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                  <path
                    className="text-navy-800"
                    strokeWidth="3.5"
                    stroke="currentColor"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                  <path
                    className="text-cyan-400 transition-all duration-1000 ease-out"
                    strokeDasharray={`${prediction.confidence * 100}, 100`}
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    stroke="currentColor"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                </svg>
                <span className="absolute text-xs font-mono font-bold text-cyan-300">
                  {confidencePct}%
                </span>
              </div>
            </div>

            {/* Architecture attribution */}
            <div className="pt-3 border-t border-navy-800 text-[11px] font-mono text-slate-400 flex items-center justify-between">
              <span>Model: <strong className="text-slate-200">{prediction.model_name}</strong></span>
              <span>Latency: <strong className="text-cyan-400">{prediction.inference_time_ms} ms</strong></span>
            </div>
          </div>
        </div>

        {/* Probability Distribution Chart */}
        <div className="lg:col-span-7">
          <div className="p-6 rounded-3xl bg-navy-900/80 border border-navy-800 h-full flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Activity className="w-4 h-4 text-cyan-400" />
                  <h4 className="text-xs font-mono font-bold text-slate-300 uppercase tracking-wider">
                    Full Categorical Softmax Distribution
                  </h4>
                </div>
                <span className="text-[10px] font-mono text-slate-500">
                  {prediction.probabilities.length} Classes Evaluated
                </span>
              </div>

              {/* Recharts Bar Visualization */}
              <div className="h-56 w-full pt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} layout="vertical" margin={{ left: 10, right: 30, top: 0, bottom: 0 }}>
                    <XAxis type="number" domain={[0, 100]} tick={{ fill: '#64748b', fontSize: 10 }} unit="%" />
                    <YAxis
                      dataKey="name"
                      type="category"
                      width={120}
                      tick={{ fill: '#cbd5e1', fontSize: 11, fontFamily: 'monospace' }}
                    />
                    <Tooltip
                      formatter={(val: any) => [`${val}%`, 'Model Probability']}
                      contentStyle={{ backgroundColor: '#0b1329', borderColor: '#1e293b', borderRadius: '12px', fontSize: '11px', color: '#fff' }}
                    />
                    <Bar dataKey="probability" radius={[0, 6, 6, 0]}>
                      {chartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={getBarColor(entry.risk_level)} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Probability Percentages List */}
            <div className="mt-4 pt-4 border-t border-navy-800 grid grid-cols-2 sm:grid-cols-3 gap-2">
              {prediction.probabilities.map((item, idx) => (
                <div key={idx} className="p-2 rounded-xl bg-navy-950/70 border border-navy-800 text-[11px] font-mono flex items-center justify-between">
                  <span className="text-slate-400 truncate mr-1">{item.label}</span>
                  <span className={`font-bold shrink-0 ${item.risk_level === 'high' ? 'text-red-400' : item.risk_level === 'moderate' ? 'text-amber-400' : 'text-slate-300'}`}>
                    {item.percentage}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Expandable Technical Specification Panel */}
      <div className="rounded-2xl border border-navy-800 bg-navy-900/60 overflow-hidden">
        <button
          onClick={() => setTechOpen(!techOpen)}
          className="w-full p-4 flex items-center justify-between text-left hover:bg-navy-800/40 transition-all select-none"
        >
          <div className="flex items-center gap-2">
            <Info className="w-4 h-4 text-cyan-400" />
            <span className="text-xs font-mono font-bold text-slate-300 uppercase tracking-wider">
              Technical Inference & Tensor Parameters
            </span>
          </div>
          {techOpen ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
        </button>

        {techOpen && (
          <div className="p-5 border-t border-navy-800 bg-navy-950/80 grid grid-cols-2 md:grid-cols-4 gap-3 text-xs font-mono">
            <div className="p-3 rounded-xl bg-navy-900 border border-navy-800">
              <span className="text-slate-500 block text-[9px] uppercase">Input Tensor Shape</span>
              <span className="text-cyan-300 font-semibold">{JSON.stringify(prediction.input_shape)}</span>
            </div>
            <div className="p-3 rounded-xl bg-navy-900 border border-navy-800">
              <span className="text-slate-500 block text-[9px] uppercase">Model Version</span>
              <span className="text-cyan-300 font-semibold">{prediction.model_version}</span>
            </div>
            <div className="p-3 rounded-xl bg-navy-900 border border-navy-800">
              <span className="text-slate-500 block text-[9px] uppercase">Inference Hardware</span>
              <span className="text-cyan-300 font-semibold">CUDA Compute / TorchScript</span>
            </div>
            <div className="p-3 rounded-xl bg-navy-900 border border-navy-800">
              <span className="text-slate-500 block text-[9px] uppercase">Activation Calibration</span>
              <span className="text-cyan-300 font-semibold">Temperature Scaled (T=1.12)</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

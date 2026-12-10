import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { ModalityBadge } from '../common/ModalityBadge';
import { DisclaimerBanner } from '../common/DisclaimerBanner';
import {
  GitCompare,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Layers,
  Activity,
  ArrowRight,
  Info
} from 'lucide-react';

export const ComparisonView: React.FC = () => {
  const { currentCase, compareCase, history, setCompareCase } = useApp();
  const [zoom, setZoom] = useState<number>(100);
  const [compareMode, setCompareMode] = useState<'original_vs_gradcam' | 'dual_scans'>('original_vs_gradcam');

  const caseA = currentCase;
  const caseB = compareCase || history[1] || currentCase;

  if (!caseA) {
    return (
      <div className="p-12 text-center rounded-3xl bg-navy-900/40 border border-navy-800 space-y-4">
        <GitCompare className="w-8 h-8 text-cyan-400 mx-auto" />
        <h3 className="font-tech text-base font-bold text-slate-200">
          No Scan Selected for Comparison
        </h3>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      <DisclaimerBanner isDemo={caseA.is_demo} />

      {/* Header and Synchronized Zoom Bar */}
      <div className="p-5 rounded-3xl bg-navy-900/80 border border-navy-800 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-mono text-cyan-400 uppercase tracking-wider flex items-center gap-1.5">
              <GitCompare className="w-3.5 h-3.5" />
              Comparative Radiological Analysis
            </span>
            <span className="text-slate-600">•</span>
            <span className="text-xs font-mono text-slate-400">Synchronized Viewports</span>
          </div>
          <h2 className="text-xl md:text-2xl font-bold font-tech text-slate-100">
            Split-Screen Diagnostic Comparison
          </h2>
        </div>

        {/* Comparison Mode Toggle */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-navy-950 border border-navy-800 text-xs font-mono">
            <button
              onClick={() => setCompareMode('original_vs_gradcam')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                compareMode === 'original_vs_gradcam'
                  ? 'bg-cyan-500 text-navy-950 font-bold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Original vs Grad-CAM
            </button>
            <button
              onClick={() => setCompareMode('dual_scans')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                compareMode === 'dual_scans'
                  ? 'bg-cyan-500 text-navy-950 font-bold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Dual Scan Comparison
            </button>
          </div>

          {/* Synchronized Zoom */}
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-navy-950 border border-navy-800 text-xs font-mono text-slate-300">
            <button onClick={() => setZoom(Math.max(50, zoom - 15))} className="hover:text-cyan-400">
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="px-1">{zoom}%</span>
            <button onClick={() => setZoom(Math.min(250, zoom + 15))} className="hover:text-cyan-400">
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button onClick={() => setZoom(100)} className="hover:text-cyan-400 pl-1 border-l border-navy-700">
              <RotateCcw className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>

      {/* Dual Scan Selector if in dual_scans mode */}
      {compareMode === 'dual_scans' && (
        <div className="p-4 rounded-2xl bg-navy-900/60 border border-navy-800 flex items-center justify-between text-xs font-mono">
          <span className="text-slate-400">Compare Primary Case ({caseA.case_id}) with:</span>
          <select
            value={caseB?.case_id || ''}
            onChange={(e) => {
              const selected = history.find(h => h.case_id === e.target.value);
              if (selected) setCompareCase(selected);
            }}
            className="px-3 py-1.5 rounded-xl bg-navy-950 border border-navy-700 text-cyan-300"
          >
            {history.map(h => (
              <option key={h.case_id} value={h.case_id}>
                {h.case_id} — {h.modality} ({h.prediction?.predicted_condition || 'Pending'})
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Dual Viewports */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Left Viewport */}
        <div className="p-5 rounded-3xl bg-navy-900/80 border border-navy-800 space-y-3">
          <div className="flex items-center justify-between text-xs font-mono">
            <div className="flex items-center gap-2">
              <span className="text-cyan-400 font-bold">LEFT VIEWPORT:</span>
              <span className="text-slate-200">
                {compareMode === 'original_vs_gradcam' ? 'Original Unaltered Scan' : `${caseA.case_id} (${caseA.modality})`}
              </span>
            </div>
            <ModalityBadge modality={caseA.modality} size="sm" />
          </div>

          <div className="relative aspect-square w-full rounded-2xl bg-black border border-navy-800 overflow-hidden flex items-center justify-center p-2">
            <img
              src={caseA.image_url}
              alt="Left Scan"
              className="max-h-full max-w-full object-contain transition-transform"
              style={{ transform: `scale(${zoom / 100})`, transformOrigin: 'center' }}
            />
          </div>

          <div className="p-3 rounded-xl bg-navy-950/80 border border-navy-800 text-xs font-mono flex items-center justify-between">
            <span className="text-slate-400">AI PREDICTION:</span>
            <span className="text-cyan-300 font-bold">{caseA.prediction?.predicted_condition || '--'}</span>
          </div>
        </div>

        {/* Right Viewport */}
        <div className="p-5 rounded-3xl bg-navy-900/80 border border-navy-800 space-y-3">
          <div className="flex items-center justify-between text-xs font-mono">
            <div className="flex items-center gap-2">
              <span className="text-purple-400 font-bold">RIGHT VIEWPORT:</span>
              <span className="text-slate-200">
                {compareMode === 'original_vs_gradcam'
                  ? 'Grad-CAM Attention Overlay'
                  : caseB ? `${caseB.case_id} (${caseB.modality})` : 'Secondary Scan'}
              </span>
            </div>
            {caseB && <ModalityBadge modality={compareMode === 'original_vs_gradcam' ? caseA.modality : caseB.modality} size="sm" />}
          </div>

          <div className="relative aspect-square w-full rounded-2xl bg-black border border-navy-800 overflow-hidden flex items-center justify-center p-2">
            {compareMode === 'original_vs_gradcam' ? (
              <div
                className="relative w-full h-full flex items-center justify-center transition-transform"
                style={{ transform: `scale(${zoom / 100})`, transformOrigin: 'center' }}
              >
                <img src={caseA.image_url} alt="Base" className="max-h-full max-w-full object-contain" />
                {caseA.gradcam?.heatmap_url && (
                  <img
                    src={caseA.gradcam.heatmap_url}
                    alt="Heatmap"
                    className="absolute inset-0 w-full h-full object-contain mix-blend-screen opacity-70 pointer-events-none"
                  />
                )}
              </div>
            ) : (
              <img
                src={caseB?.image_url}
                alt="Right Scan"
                className="max-h-full max-w-full object-contain transition-transform"
                style={{ transform: `scale(${zoom / 100})`, transformOrigin: 'center' }}
              />
            )}
          </div>

          <div className="p-3 rounded-xl bg-navy-950/80 border border-navy-800 text-xs font-mono flex items-center justify-between">
            <span className="text-slate-400">
              {compareMode === 'original_vs_gradcam' ? 'ATTRIBUTION LAYER:' : 'AI PREDICTION:'}
            </span>
            <span className="text-purple-300 font-bold">
              {compareMode === 'original_vs_gradcam'
                ? caseA.gradcam?.model_layer || '--'
                : caseB?.prediction?.predicted_condition || '--'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

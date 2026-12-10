import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { ModalityBadge } from '../common/ModalityBadge';
import { DisclaimerBanner } from '../common/DisclaimerBanner';
import {
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Sun,
  Contrast,
  Sliders,
  Layers,
  ChevronLeft,
  ChevronRight,
  Eye,
  Info,
  Maximize2,
  Activity
} from 'lucide-react';

export const MultimodalViewer: React.FC = () => {
  const { currentCase } = useApp();
  const [zoom, setZoom] = useState<number>(100);
  const [brightness, setBrightness] = useState<number>(100);
  const [contrast, setContrast] = useState<number>(100);
  const [inverted, setInverted] = useState<boolean>(false);
  const [currentSlice, setCurrentSlice] = useState<number>(14);
  const [totalSlices, setTotalSlices] = useState<number>(28);
  const [showHeatmap, setShowHeatmap] = useState<boolean>(false);
  const [windowPreset, setWindowPreset] = useState<'standard' | 'lung' | 'bone' | 'brain'>('standard');

  const modality = currentCase?.modality || 'Chest X-Ray';
  const isMRI = modality === 'Brain MRI';
  const isCT = modality === 'CT';
  const isXRay = modality === 'Chest X-Ray';

  const resetFilters = () => {
    setZoom(100);
    setBrightness(100);
    setContrast(100);
    setInverted(false);
    setShowHeatmap(false);
    setWindowPreset('standard');
  };

  const applyWindowPreset = (preset: 'standard' | 'lung' | 'bone' | 'brain') => {
    setWindowPreset(preset);
    if (preset === 'lung') {
      setBrightness(120);
      setContrast(140);
    } else if (preset === 'bone') {
      setBrightness(85);
      setContrast(180);
    } else if (preset === 'brain') {
      setBrightness(105);
      setContrast(125);
    } else {
      setBrightness(100);
      setContrast(100);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      <DisclaimerBanner isDemo={currentCase?.is_demo} />

      {/* Viewer Header Bar */}
      <div className="p-5 rounded-3xl bg-navy-900/80 border border-navy-800 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-mono text-slate-400">DIAGNOSTIC VIEWPORT</span>
            <span className="text-slate-600">•</span>
            <ModalityBadge modality={modality} size="sm" />
          </div>
          <h2 className="text-xl md:text-2xl font-bold font-tech text-slate-100">
            {isMRI ? 'Brain MRI Multi-Planar Sellar Viewport' : isCT ? 'Computed Tomography (CT) Axial Viewport' : 'Thoracic Radiography Digital Illuminator'}
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowHeatmap(!showHeatmap)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-mono border transition-all ${
              showHeatmap
                ? 'bg-cyan-500/30 border-cyan-400 text-cyan-200'
                : 'bg-navy-950 border-navy-700 text-slate-400 hover:text-slate-200'
            }`}
          >
            <Activity className="w-3.5 h-3.5 text-cyan-400" />
            <span>Grad-CAM Overlay</span>
          </button>
          <button
            onClick={resetFilters}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-navy-800 hover:bg-navy-700 text-slate-300 text-xs font-mono border border-navy-700"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Display</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Main Canvas Viewport */}
        <div className="lg:col-span-8">
          <div className="relative rounded-3xl bg-black border border-navy-800 p-4 min-h-[500px] flex items-center justify-center overflow-hidden">
            {/* HUD Overlay Labels */}
            <div className="absolute top-4 left-4 z-20 pointer-events-none text-left font-mono text-[11px] text-cyan-400/90 bg-black/60 backdrop-blur px-2.5 py-1.5 rounded-lg border border-white/10 space-y-0.5">
              <div>CASE: {currentCase?.case_id || 'DEMO-CASE'}</div>
              <div>MOD: {modality}</div>
              <div>ZOOM: {zoom}%</div>
              <div>BRIGHT: {brightness}% | CONTRAST: {contrast}%</div>
            </div>

            {/* Slice HUD for MRI/CT */}
            {(isMRI || isCT) && (
              <div className="absolute top-4 right-4 z-20 font-mono text-[11px] text-slate-300 bg-black/60 backdrop-blur px-2.5 py-1.5 rounded-lg border border-white/10 flex items-center gap-2">
                <span>SLICE: {currentSlice} / {totalSlices}</span>
                <span className="text-[9px] px-1.5 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-500/30">
                  AXIAL T1-CE
                </span>
              </div>
            )}

            {/* Centered Rendered Image with CSS Filters */}
            <div
              className="relative max-w-full max-h-[480px] transition-transform duration-100"
              style={{
                transform: `scale(${zoom / 100})`,
                filter: `brightness(${brightness}%) contrast(${contrast}%) ${inverted ? 'invert(1)' : ''}`
              }}
            >
              {currentCase?.image_url && (
                <img
                  src={currentCase.image_url}
                  alt="Medical Viewport"
                  className="max-h-[480px] w-auto object-contain rounded-xl select-none"
                />
              )}

              {/* Heatmap overlay */}
              {showHeatmap && currentCase?.gradcam?.heatmap_url && (
                <img
                  src={currentCase.gradcam.heatmap_url}
                  alt="Grad-CAM Overlay"
                  className="absolute inset-0 w-full h-full object-contain pointer-events-none mix-blend-screen opacity-70"
                />
              )}
            </div>

            {/* Bottom Scrubber for Slice Stacks (MRI / CT) */}
            {(isMRI || isCT) && (
              <div className="absolute bottom-4 inset-x-6 z-20 flex items-center justify-between gap-4 p-2.5 rounded-2xl bg-navy-950/90 backdrop-blur border border-navy-700">
                <button
                  onClick={() => setCurrentSlice(Math.max(1, currentSlice - 1))}
                  className="p-1 rounded-lg bg-navy-800 hover:bg-navy-700 text-slate-300"
                  title="Previous Slice"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <div className="flex-1 flex items-center gap-3">
                  <span className="text-xs font-mono text-slate-400">Slice:</span>
                  <input
                    type="range"
                    min="1"
                    max={totalSlices}
                    value={currentSlice}
                    onChange={(e) => setCurrentSlice(Number(e.target.value))}
                    className="w-full h-1.5 bg-navy-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
                  />
                  <span className="text-xs font-mono font-bold text-cyan-300 w-10 text-right">
                    {currentSlice}
                  </span>
                </div>
                <button
                  onClick={() => setCurrentSlice(Math.min(totalSlices, currentSlice + 1))}
                  className="p-1 rounded-lg bg-navy-800 hover:bg-navy-700 text-slate-300"
                  title="Next Slice"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Viewport Control Panel */}
        <div className="lg:col-span-4 space-y-5">
          {/* Zoom and Scale Controls */}
          <div className="p-5 rounded-3xl bg-navy-900/80 border border-navy-800 space-y-4">
            <h4 className="text-xs font-mono font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
              <ZoomIn className="w-4 h-4 text-cyan-400" />
              Magnification & Geometry
            </h4>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setZoom(Math.max(50, zoom - 20))}
                className="flex-1 py-2 rounded-xl bg-navy-950 border border-navy-800 hover:border-navy-700 text-xs font-mono text-slate-300 flex items-center justify-center gap-1.5"
              >
                <ZoomOut className="w-3.5 h-3.5" /> -20%
              </button>
              <button
                onClick={() => setZoom(100)}
                className="px-3 py-2 rounded-xl bg-navy-950 border border-navy-800 hover:border-navy-700 text-xs font-mono text-slate-300"
              >
                Fit
              </button>
              <button
                onClick={() => setZoom(Math.min(300, zoom + 20))}
                className="flex-1 py-2 rounded-xl bg-navy-950 border border-navy-800 hover:border-navy-700 text-xs font-mono text-slate-300 flex items-center justify-center gap-1.5"
              >
                <ZoomIn className="w-3.5 h-3.5" /> +20%
              </button>
            </div>
          </div>

          {/* Radiographic Density Controls */}
          <div className="p-5 rounded-3xl bg-navy-900/80 border border-navy-800 space-y-4">
            <h4 className="text-xs font-mono font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
              <Sliders className="w-4 h-4 text-cyan-400" />
              Radiological Window & Level
            </h4>

            {/* Brightness */}
            <div>
              <div className="flex items-center justify-between text-xs font-mono text-slate-300 mb-1.5">
                <span className="flex items-center gap-1.5">
                  <Sun className="w-3.5 h-3.5 text-amber-400" /> Brightness (Level)
                </span>
                <span className="font-bold text-cyan-400">{brightness}%</span>
              </div>
              <input
                type="range"
                min="50"
                max="200"
                value={brightness}
                onChange={(e) => setBrightness(Number(e.target.value))}
                className="w-full h-1.5 bg-navy-950 rounded-lg appearance-none cursor-pointer accent-cyan-400"
              />
            </div>

            {/* Contrast */}
            <div>
              <div className="flex items-center justify-between text-xs font-mono text-slate-300 mb-1.5">
                <span className="flex items-center gap-1.5">
                  <Contrast className="w-3.5 h-3.5 text-cyan-400" /> Contrast (Window)
                </span>
                <span className="font-bold text-cyan-400">{contrast}%</span>
              </div>
              <input
                type="range"
                min="50"
                max="250"
                value={contrast}
                onChange={(e) => setContrast(Number(e.target.value))}
                className="w-full h-1.5 bg-navy-950 rounded-lg appearance-none cursor-pointer accent-cyan-400"
              />
            </div>

            {/* Invert Polarity */}
            <div className="pt-2 border-t border-navy-800">
              <button
                onClick={() => setInverted(!inverted)}
                className={`w-full py-2 px-3 rounded-xl border text-xs font-mono flex items-center justify-center gap-2 transition-all ${
                  inverted
                    ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300'
                    : 'bg-navy-950 border-navy-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                <span>Invert Grayscale Polarity (Black Bone)</span>
              </button>
            </div>
          </div>

          {/* Window / Level Diagnostic Presets */}
          <div className="p-5 rounded-3xl bg-navy-900/80 border border-navy-800 space-y-3">
            <h4 className="text-xs font-mono font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
              <Layers className="w-4 h-4 text-cyan-400" />
              Diagnostic Window Presets
            </h4>

            <div className="grid grid-cols-2 gap-2 text-xs font-mono">
              {[
                { id: 'standard', name: 'Standard (1:1)' },
                { id: 'lung', name: 'Lung Parenchyma' },
                { id: 'bone', name: 'Cortical Bone' },
                { id: 'brain', name: 'Brain Parenchyma' }
              ].map((p) => (
                <button
                  key={p.id}
                  onClick={() => applyWindowPreset(p.id as any)}
                  className={`p-2 rounded-xl border transition-all ${
                    windowPreset === p.id
                      ? 'border-cyan-400 bg-cyan-950/40 text-cyan-300 font-bold'
                      : 'border-navy-800 bg-navy-950 text-slate-400 hover:border-navy-700'
                  }`}
                >
                  {p.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

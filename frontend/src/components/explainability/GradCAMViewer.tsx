import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { DisclaimerBanner } from '../common/DisclaimerBanner';
import {
  Activity,
  Sliders,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Maximize2,
  Layers,
  Eye,
  Info,
  Palette,
  Crosshair,
  Percent,
  CheckCircle2
} from 'lucide-react';

export const GradCAMViewer: React.FC = () => {
  const { currentCase } = useApp();
  const [displayMode, setDisplayMode] = useState<'overlay' | 'original' | 'heatmap' | 'split'>('overlay');
  const [opacity, setOpacity] = useState<number>(65);
  const [zoom, setZoom] = useState<number>(100);
  const [colormap, setColormap] = useState<'jet' | 'turbo' | 'viridis' | 'inferno'>('jet');
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  const gradcam = currentCase?.gradcam;
  const originalImage = currentCase?.image_url;

  if (!gradcam || !originalImage) {
    return (
      <div className="p-12 text-center rounded-3xl bg-navy-900/40 border border-navy-800 space-y-4">
        <Activity className="w-8 h-8 text-cyan-400 mx-auto" />
        <h3 className="font-tech text-base font-bold text-slate-200">
          Grad-CAM Explainability Unavailable
        </h3>
        <p className="text-xs text-slate-400 max-w-sm mx-auto">
          Please run an inference analysis in the Diagnostic Workspace first to compute convolutional gradients.
        </p>
      </div>
    );
  }

  return (
    <div className={`space-y-6 max-w-7xl mx-auto pb-12 ${isFullscreen ? 'fixed inset-0 z-50 bg-navy-950 p-6 overflow-y-auto' : ''}`}>
      {/* SaMD Disclaimer */}
      <DisclaimerBanner isDemo={currentCase.is_demo} />

      {/* Header & Controls Bar */}
      <div className="p-5 rounded-3xl bg-navy-900/80 border border-navy-800 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-mono text-cyan-400 uppercase tracking-wider flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5" />
              Saliency & Attention Attribution
            </span>
            <span className="text-slate-600">•</span>
            <span className="text-xs font-mono text-slate-400">Target Class: {gradcam.target_class}</span>
          </div>
          <h2 className="text-xl md:text-2xl font-bold font-tech text-slate-100">
            Grad-CAM Explainability Studio
          </h2>
        </div>

        {/* View Mode Selectors */}
        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-navy-950 border border-navy-800 text-xs font-mono">
          {(['overlay', 'original', 'heatmap', 'split'] as const).map((mode) => (
            <button
              key={mode}
              onClick={() => setDisplayMode(mode)}
              className={`px-3 py-1.5 rounded-lg capitalize transition-all ${
                displayMode === mode
                  ? 'bg-cyan-500 text-navy-950 font-bold shadow-[0_0_12px_rgba(6,182,212,0.3)]'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-navy-900'
              }`}
            >
              {mode}
            </button>
          ))}
        </div>
      </div>

      {/* Main Studio Viewport & Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Interactive Viewport */}
        <div className="lg:col-span-8 flex flex-col">
          <div className="relative rounded-3xl bg-black border border-navy-800 overflow-hidden flex-1 min-h-[460px] flex items-center justify-center p-4">
            {/* Viewport Toolbar */}
            <div className="absolute top-4 left-4 z-20 flex items-center gap-2 px-3 py-1.5 rounded-xl bg-navy-950/80 backdrop-blur border border-navy-700 text-xs font-mono text-slate-300">
              <button
                onClick={() => setZoom(Math.max(50, zoom - 15))}
                className="hover:text-cyan-400 p-1"
                title="Zoom Out"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="px-1 text-slate-400">{zoom}%</span>
              <button
                onClick={() => setZoom(Math.min(250, zoom + 15))}
                className="hover:text-cyan-400 p-1"
                title="Zoom In"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setZoom(100)}
                className="hover:text-cyan-400 p-1 ml-1 border-l border-navy-700 pl-2"
                title="Reset Zoom"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="absolute top-4 right-4 z-20 flex items-center gap-2">
              <button
                onClick={() => setIsFullscreen(!isFullscreen)}
                className="p-2 rounded-xl bg-navy-950/80 backdrop-blur border border-navy-700 text-slate-300 hover:text-cyan-400"
                title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Split Screen View Mode */}
            {displayMode === 'split' ? (
              <div
                className="grid grid-cols-2 gap-4 w-full h-full items-center"
                style={{ transform: `scale(${zoom / 100})`, transformOrigin: 'center' }}
              >
                <div className="relative rounded-xl overflow-hidden border border-navy-800 bg-navy-950">
                  <div className="absolute top-2 left-2 z-10 px-2 py-0.5 rounded bg-black/70 text-[10px] font-mono text-slate-300">
                    Original Scan
                  </div>
                  <img src={originalImage} alt="Original" className="w-full h-auto object-contain" />
                </div>
                <div className="relative rounded-xl overflow-hidden border border-navy-800 bg-navy-950">
                  <div className="absolute top-2 left-2 z-10 px-2 py-0.5 rounded bg-black/70 text-[10px] font-mono text-cyan-300">
                    Grad-CAM Overlay
                  </div>
                  <img src={originalImage} alt="Base" className="w-full h-auto object-contain" />
                  <img
                    src={gradcam.heatmap_url}
                    alt="Heatmap"
                    className="absolute inset-0 w-full h-full object-contain pointer-events-none mix-blend-screen"
                    style={{ opacity: opacity / 100 }}
                  />
                </div>
              </div>
            ) : (
              /* Single Viewport Modes (Overlay, Original, Heatmap) */
              <div
                className="relative max-w-full max-h-full transition-transform duration-150"
                style={{ transform: `scale(${zoom / 100})`, transformOrigin: 'center' }}
              >
                {/* Original Base Image */}
                {(displayMode === 'overlay' || displayMode === 'original') && (
                  <img
                    src={originalImage}
                    alt="Medical Scan"
                    className="w-full max-h-[460px] object-contain rounded-xl"
                  />
                )}

                {/* Heatmap Layer */}
                {(displayMode === 'overlay' || displayMode === 'heatmap') && (
                  <img
                    src={gradcam.heatmap_url}
                    alt="Grad-CAM Saliency Map"
                    className={`max-h-[460px] object-contain rounded-xl pointer-events-none ${
                      displayMode === 'overlay'
                        ? 'absolute inset-0 w-full h-full mix-blend-screen'
                        : 'w-full'
                    }`}
                    style={{
                      opacity: displayMode === 'overlay' ? opacity / 100 : 1
                    }}
                  />
                )}

                {/* Peak Activation Crosshair Indicator */}
                <div
                  className="absolute pointer-events-none transform -translate-x-1/2 -translate-y-1/2 z-10"
                  style={{
                    left: `${(gradcam.peak_activation_coords.x / 500) * 100}%`,
                    top: `${(gradcam.peak_activation_coords.y / 500) * 100}%`
                  }}
                >
                  <div className="relative flex items-center justify-center">
                    <span className="w-8 h-8 rounded-full border border-red-400 animate-ping absolute" />
                    <span className="w-3 h-3 rounded-full bg-red-500 border-2 border-white" />
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Studio Adjustment Controls & Saliency Metadata */}
        <div className="lg:col-span-4 space-y-5">
          {/* Opacity & Colormap Palette Controls */}
          <div className="p-5 rounded-3xl bg-navy-900/80 border border-navy-800 space-y-5">
            <h4 className="text-xs font-mono font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
              <Sliders className="w-4 h-4 text-cyan-400" />
              Heatmap Blending Controls
            </h4>

            {/* Opacity Slider */}
            <div>
              <div className="flex items-center justify-between text-xs font-mono text-slate-300 mb-2">
                <span>Overlay Opacity:</span>
                <span className="font-bold text-cyan-400">{opacity}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={opacity}
                onChange={(e) => setOpacity(Number(e.target.value))}
                className="w-full h-2 bg-navy-950 rounded-lg appearance-none cursor-pointer accent-cyan-400"
              />
              <div className="flex justify-between text-[10px] font-mono text-slate-500 mt-1">
                <span>0% (Raw Scan)</span>
                <span>100% (Dense Map)</span>
              </div>
            </div>

            {/* Colormap Selector */}
            <div>
              <label className="text-xs font-mono text-slate-300 block mb-2">
                Spectral Colormap Palette:
              </label>
              <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                {[
                  { id: 'jet', name: 'Jet (Clinical)', colors: 'from-blue-600 via-yellow-400 to-red-600' },
                  { id: 'turbo', name: 'Turbo (High Res)', colors: 'from-cyan-400 via-green-400 to-red-500' },
                  { id: 'viridis', name: 'Viridis (Perceptual)', colors: 'from-purple-900 via-teal-500 to-yellow-300' },
                  { id: 'inferno', name: 'Inferno (Dark)', colors: 'from-black via-orange-600 to-yellow-200' }
                ].map((cm) => (
                  <button
                    key={cm.id}
                    onClick={() => setColormap(cm.id as any)}
                    className={`p-2 rounded-xl border text-left transition-all ${
                      colormap === cm.id
                        ? 'border-cyan-400 bg-cyan-950/40 text-cyan-200'
                        : 'border-navy-800 bg-navy-950 text-slate-400 hover:border-navy-700'
                    }`}
                  >
                    <div className="font-semibold text-[11px]">{cm.name}</div>
                    <div className={`h-1.5 rounded-full mt-1.5 bg-gradient-to-r ${cm.colors}`} />
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Explainability Metrics & Layer Attribution */}
          <div className="p-5 rounded-3xl bg-navy-900/80 border border-navy-800 space-y-4">
            <h4 className="text-xs font-mono font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
              <Crosshair className="w-4 h-4 text-cyan-400" />
              Convolutional Layer Attribution
            </h4>

            <div className="space-y-2 text-xs font-mono">
              <div className="p-2.5 rounded-xl bg-navy-950/80 border border-navy-800 flex items-center justify-between">
                <span className="text-slate-500 text-[10px]">ANALYZED LAYER</span>
                <span className="text-cyan-300 font-bold truncate max-w-[180px]">{gradcam.model_layer}</span>
              </div>
              <div className="p-2.5 rounded-xl bg-navy-950/80 border border-navy-800 flex items-center justify-between">
                <span className="text-slate-500 text-[10px]">PEAK COORDINATES</span>
                <span className="text-slate-200 font-bold">X: {gradcam.peak_activation_coords.x}, Y: {gradcam.peak_activation_coords.y}</span>
              </div>
              <div className="p-2.5 rounded-xl bg-navy-950/80 border border-navy-800 flex items-center justify-between">
                <span className="text-slate-500 text-[10px]">PEAK INTENSITY</span>
                <span className="text-emerald-400 font-bold">{gradcam.max_intensity}</span>
              </div>
              <div className="p-2.5 rounded-xl bg-navy-950/80 border border-navy-800 flex items-center justify-between">
                <span className="text-slate-500 text-[10px]">ATTENTION FOOTPRINT</span>
                <span className="text-amber-400 font-bold">{gradcam.coverage_percentage}% of parenchyma</span>
              </div>
            </div>

            {/* Scientific Rigor Disclaimer */}
            <div className="p-3 rounded-xl bg-navy-950/90 border border-navy-800 text-[11px] text-slate-400 leading-relaxed font-sans flex items-start gap-2">
              <Info className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
              <span>
                <strong>Methodological Principle:</strong> Highlighted regions represent image areas that contributed most strongly to the model's prediction. Highlighted regions do not represent confirmed histopathology.
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

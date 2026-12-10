import React from 'react';
import { useApp } from '../../context/AppContext';
import {
  Activity,
  Server,
  Cpu,
  Layers,
  Sparkles,
  Shield,
  User,
  FlaskConical,
  Wifi,
  WifiOff
} from 'lucide-react';

export const TopBar: React.FC = () => {
  const { systemStatus, demoMode, setDemoMode, currentView, setCurrentView } = useApp();

  return (
    <header className="h-16 border-b border-navy-800 bg-navy-950/95 backdrop-blur sticky top-0 z-40 px-6 flex items-center justify-between">
      {/* Left: Project Branding & Academic Institution */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => setCurrentView('overview')}
          className="flex items-center gap-3 text-left group"
        >
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500/20 to-navy-800 border border-cyan-500/40 flex items-center justify-center text-cyan-400 group-hover:border-cyan-400 group-hover:shadow-[0_0_15px_rgba(6,182,212,0.3)] transition-all">
            <Activity className="w-5 h-5 text-cyan-electric" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-tech font-bold text-slate-100 text-sm tracking-wide">
                MED-MULTIMODAL AI
              </span>
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-cyan-950 border border-cyan-500/30 text-cyan-300">
                v2.4 RESEARCH
              </span>
            </div>
            <div className="text-[11px] text-slate-400 flex items-center gap-1.5 font-sans">
              <span className="text-cyan-400/90 font-medium">VVIT</span>
              <span className="text-slate-600">•</span>
              <span>CSE / AIML (Batch B11)</span>
            </div>
          </div>
        </button>
      </div>

      {/* Center: Real-Time Diagnostic Subsystems Status */}
      <div className="hidden lg:flex items-center gap-2 px-3 py-1 rounded-full bg-navy-900/90 border border-navy-800 text-xs font-mono">
        <div className="flex items-center gap-1.5 px-2 py-0.5 text-slate-300">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span>CNN:</span>
          <span className="text-emerald-400 font-semibold">Online</span>
        </div>
        <span className="text-navy-700">|</span>
        <div className="flex items-center gap-1.5 px-2 py-0.5 text-slate-300">
          <span className="w-2 h-2 rounded-full bg-cyan-400" />
          <span>Grad-CAM:</span>
          <span className="text-cyan-400 font-semibold">Active</span>
        </div>
        <span className="text-navy-700">|</span>
        <div className="flex items-center gap-1.5 px-2 py-0.5 text-slate-300">
          <span className="w-2 h-2 rounded-full bg-purple-400" />
          <span>RAG:</span>
          <span className="text-purple-400 font-semibold">184 Docs</span>
        </div>
        <span className="text-navy-700">|</span>
        <div className="flex items-center gap-1.5 px-2 py-0.5 text-slate-300">
          <span className="w-2 h-2 rounded-full bg-blue-400" />
          <span>LLM:</span>
          <span className="text-blue-400 font-semibold">Guarded</span>
        </div>
      </div>

      {/* Right: Backend indicator, Demo Toggle & Clinician Profile */}
      <div className="flex items-center gap-3">
        {/* Backend Connectivity Status */}
        <div
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-mono border ${
            systemStatus?.backend_connected
              ? 'bg-emerald-950/40 border-emerald-500/30 text-emerald-300'
              : 'bg-navy-900 border-navy-700 text-slate-400'
          }`}
          title={systemStatus?.backend_connected ? 'Connected to local FastAPI backend on port 8000' : 'Backend offline — Running in pre-calibrated benchmark mode'}
        >
          {systemStatus?.backend_connected ? (
            <>
              <Wifi className="w-3.5 h-3.5 text-emerald-400" />
              <span>FastAPI Connected</span>
            </>
          ) : (
            <>
              <WifiOff className="w-3.5 h-3.5 text-slate-400" />
              <span>Benchmark Mode</span>
            </>
          )}
        </div>

        {/* Demo Mode Toggle */}
        <button
          onClick={() => setDemoMode(!demoMode)}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium font-mono border transition-all ${
            demoMode
              ? 'bg-amber-950/50 border-amber-500/50 text-amber-300 shadow-[0_0_12px_rgba(245,158,11,0.2)]'
              : 'bg-navy-900 border-navy-700 text-slate-400 hover:text-slate-200'
          }`}
        >
          <FlaskConical className={`w-3.5 h-3.5 ${demoMode ? 'text-amber-400' : 'text-slate-400'}`} />
          <span>DEMO MODE</span>
          <span className={`w-2 h-2 rounded-full ${demoMode ? 'bg-amber-400' : 'bg-slate-600'}`} />
        </button>

        {/* Clinician / Researcher Avatar */}
        <div className="flex items-center gap-2 pl-2 border-l border-navy-800">
          <div className="w-8 h-8 rounded-lg bg-navy-800 border border-navy-700 flex items-center justify-center text-cyan-400">
            <User className="w-4 h-4" />
          </div>
          <div className="hidden xl:block text-left">
            <div className="text-xs font-medium text-slate-200">Researcher / Clinician</div>
            <div className="text-[10px] text-slate-400 font-mono">AIML-B11 Lead</div>
          </div>
        </div>
      </div>
    </header>
  );
};

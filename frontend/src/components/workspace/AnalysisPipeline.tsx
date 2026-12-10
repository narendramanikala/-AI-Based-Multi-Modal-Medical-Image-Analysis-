import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { PipelineStage } from '../../types/medical';
import {
  Upload,
  Scan,
  Cpu,
  Brain,
  Activity,
  BookOpen,
  FileText,
  CheckCircle2,
  Clock,
  AlertTriangle,
  XCircle,
  ChevronDown,
  ChevronUp,
  Loader2,
  ArrowRight
} from 'lucide-react';

export const AnalysisPipeline: React.FC = () => {
  const { pipelineStages, isAnalyzing, currentCase, setCurrentView } = useApp();
  const [expandedStage, setExpandedStage] = useState<string | null>(null);

  const getIcon = (iconName: string) => {
    switch (iconName) {
      case 'Upload': return Upload;
      case 'Scan': return Scan;
      case 'Cpu': return Cpu;
      case 'Brain': return Brain;
      case 'Activity': return Activity;
      case 'BookOpen': return BookOpen;
      case 'FileText': return FileText;
      default: return Activity;
    }
  };

  const getStatusBadge = (status: PipelineStage['status']) => {
    switch (status) {
      case 'completed':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-mono text-emerald-400 bg-emerald-950/60 border border-emerald-500/30 px-2 py-0.5 rounded-full">
            <CheckCircle2 className="w-3 h-3 text-emerald-400" /> Completed
          </span>
        );
      case 'processing':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-mono text-cyan-400 bg-cyan-950/60 border border-cyan-500/30 px-2 py-0.5 rounded-full animate-pulse">
            <Loader2 className="w-3 h-3 animate-spin text-cyan-400" /> Computing
          </span>
        );
      case 'warning':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-mono text-amber-400 bg-amber-950/60 border border-amber-500/30 px-2 py-0.5 rounded-full">
            <AlertTriangle className="w-3 h-3" /> Flagged
          </span>
        );
      case 'failed':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-mono text-red-400 bg-red-950/60 border border-red-500/30 px-2 py-0.5 rounded-full">
            <XCircle className="w-3 h-3" /> Error
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-mono text-slate-500 bg-navy-950 border border-navy-800 px-2 py-0.5 rounded-full">
            <Clock className="w-3 h-3" /> Queued
          </span>
        );
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-base font-bold font-tech text-slate-100 flex items-center gap-2">
            <Activity className="w-4 h-4 text-cyan-400" />
            Live Analytical Pipeline Execution
          </h3>
          <p className="text-xs text-slate-400 mt-0.5 font-sans">
            Real-time tracking of neural network forward passes, gradient attribution, and retrieval.
          </p>
        </div>
        {currentCase?.prediction && !isAnalyzing && (
          <button
            onClick={() => setCurrentView('results')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 text-xs font-mono font-semibold border border-cyan-500/40 transition-all shadow-[0_0_15px_rgba(6,182,212,0.15)]"
          >
            <span>Inspect Results</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Vertical Pipeline Stage Cards */}
      <div className="space-y-2.5">
        {pipelineStages.map((stage, idx) => {
          const Icon = getIcon(stage.iconName);
          const isExpanded = expandedStage === stage.id;
          const isCurrentProcessing = stage.status === 'processing';

          return (
            <div
              key={stage.id}
              className={`rounded-2xl border transition-all overflow-hidden ${
                isCurrentProcessing
                  ? 'bg-navy-900 border-cyan-500/50 shadow-[0_0_15px_rgba(6,182,212,0.2)]'
                  : stage.status === 'completed'
                  ? 'bg-navy-900/60 border-navy-800 hover:border-navy-700'
                  : 'bg-navy-950/60 border-navy-850 opacity-60'
              }`}
            >
              <div
                onClick={() => setExpandedStage(isExpanded ? null : stage.id)}
                className="p-3.5 flex items-center justify-between cursor-pointer select-none"
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all ${
                      isCurrentProcessing
                        ? 'bg-cyan-500 text-navy-950 shadow-[0_0_15px_rgba(6,182,212,0.4)]'
                        : stage.status === 'completed'
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                        : 'bg-navy-800 text-slate-500 border border-navy-700'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>

                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-tech text-xs md:text-sm font-bold text-slate-200">
                        {stage.name}
                      </h4>
                      {stage.durationMs && (
                        <span className="text-[10px] font-mono text-cyan-400/80">
                          {stage.durationMs.toFixed(0)} ms
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-400 font-sans">
                      {stage.description}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  {getStatusBadge(stage.status)}
                  <div className="text-slate-500 hover:text-slate-300 p-1">
                    {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </div>
                </div>
              </div>

              {/* Expandable Technical Details Drawer */}
              {isExpanded && (
                <div className="px-4 py-3 bg-navy-950/80 border-t border-navy-800 text-xs font-mono text-slate-300 space-y-2">
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    TECHNICAL EXECUTION TELEMETRY
                  </div>
                  {stage.details ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                      {Object.entries(stage.details).map(([k, v]) => (
                        <div key={k} className="p-2 rounded-lg bg-navy-900 border border-navy-800">
                          <span className="text-slate-500 block text-[9px] uppercase">{k.replace(/_/g, ' ')}</span>
                          <span className="text-cyan-300 font-medium">{String(v)}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-slate-500 text-[11px]">
                      Awaiting execution data for this pipeline node.
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

import React from 'react';
import { AlertTriangle, ShieldCheck, Info } from 'lucide-react';

interface DisclaimerBannerProps {
  compact?: boolean;
  isDemo?: boolean;
}

export const DisclaimerBanner: React.FC<DisclaimerBannerProps> = ({ compact = false, isDemo = false }) => {
  if (compact) {
    return (
      <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-amber-950/40 border border-amber-500/30 text-amber-200 text-xs font-mono">
        <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
        <span className="truncate">
          <strong>AI-Assisted Research Prototype:</strong> Not a definitive medical diagnosis. Requires certified clinician verification.
        </span>
        {isDemo && (
          <span className="ml-auto shrink-0 px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold text-[10px] tracking-wider border border-amber-500/40">
            DEMO RESULT
          </span>
        )}
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden rounded-xl border border-amber-500/30 bg-gradient-to-r from-amber-950/40 via-navy-900 to-amber-950/20 p-4 shadow-lg backdrop-blur-sm">
      <div className="flex items-start gap-3.5">
        <div className="p-2 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-400 shrink-0 mt-0.5">
          <AlertTriangle className="w-5 h-5" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <h4 className="text-sm font-semibold text-amber-300 tracking-wide uppercase font-tech flex items-center gap-2">
              Clinical Decision-Support Notice (FDA SaMD Tier II Protocol)
            </h4>
            {isDemo && (
              <span className="px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 font-mono text-[10px] font-bold border border-cyan-500/40">
                BENCHMARK DEMO RUN
              </span>
            )}
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            This platform is an <strong>AI-assisted academic research prototype</strong> engineered by VVIT CSE/AIML (Batch B11).
            All classifications, Grad-CAM attention regions, and generated clinical summaries reflect probabilistic model inferences.
            <strong> Under no circumstances does this output constitute an independent medical diagnosis.</strong> Primary radiological evaluation and clinical decision-making must be rendered by a licensed physician or radiologist.
          </p>
        </div>
      </div>
    </div>
  );
};

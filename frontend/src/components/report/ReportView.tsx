import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { DisclaimerBanner } from '../common/DisclaimerBanner';
import { ReportModal } from './ReportModal';
import {
  FileText,
  Printer,
  Download,
  Eye,
  CheckCircle2,
  Calendar,
  Layers,
  Brain,
  ShieldCheck,
  Share2
} from 'lucide-react';

export const ReportView: React.FC = () => {
  const { currentCase, setCurrentView } = useApp();
  const [modalOpen, setModalOpen] = useState<boolean>(true);

  if (!currentCase || !currentCase.prediction) {
    return (
      <div className="p-12 text-center rounded-3xl bg-navy-900/40 border border-navy-800 space-y-4">
        <FileText className="w-8 h-8 text-cyan-400 mx-auto" />
        <h3 className="font-tech text-base font-bold text-slate-200">
          No Completed Analysis to Generate Report
        </h3>
        <p className="text-xs text-slate-400 max-w-sm mx-auto">
          Run an inference pass on a medical scan in the Diagnostic Workspace first.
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

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12">
      <DisclaimerBanner isDemo={currentCase.is_demo} />

      <div className="p-6 rounded-3xl bg-navy-900/80 border border-navy-800 flex items-center justify-between">
        <div>
          <span className="text-xs font-mono text-cyan-400 uppercase tracking-wider block mb-1">
            Clinical Documentation Engine
          </span>
          <h2 className="text-xl md:text-2xl font-bold font-tech text-slate-100">
            Structured Decision-Support Report: {currentCase.case_id}
          </h2>
        </div>

        <button
          onClick={() => setModalOpen(true)}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-cyan-500 text-navy-950 font-bold font-mono text-xs shadow-[0_0_15px_rgba(6,182,212,0.3)]"
        >
          <Eye className="w-4 h-4" />
          <span>Launch Full Interactive Report</span>
        </button>
      </div>

      <div className="p-8 rounded-3xl bg-navy-900/60 border border-navy-800 text-center space-y-4">
        <FileText className="w-12 h-12 text-cyan-400 mx-auto" />
        <h3 className="font-tech text-lg font-bold text-slate-100">
          Ready for Export & Clinical Verification
        </h3>
        <p className="text-xs text-slate-400 max-w-md mx-auto font-sans leading-relaxed">
          Report includes patient de-identified demographics, model confidence ({((currentCase.prediction?.confidence || 0) * 100).toFixed(1)}%), Grad-CAM spatial coordinates, {currentCase.evidence?.length || 0} cited PubMed references, and the formal VVIT institutional audit watermark.
        </p>
        <div className="flex justify-center gap-3 pt-2">
          <button
            onClick={() => setModalOpen(true)}
            className="px-5 py-2.5 rounded-xl bg-cyan-500 text-navy-950 font-bold text-xs font-mono"
          >
            Preview Document
          </button>
        </div>
      </div>

      <ReportModal isOpen={modalOpen} onClose={() => setModalOpen(false)} />
    </div>
  );
};

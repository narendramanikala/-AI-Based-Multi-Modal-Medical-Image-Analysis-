import React from 'react';
import { DisclaimerBanner } from '../common/DisclaimerBanner';
import {
  GraduationCap,
  Building,
  Users,
  Award,
  Layers,
  Brain,
  ShieldCheck,
  ExternalLink,
  BookOpen
} from 'lucide-react';

export const AboutView: React.FC = () => {
  return (
    <div className="space-y-8 max-w-5xl mx-auto pb-16">
      <DisclaimerBanner />

      {/* Main Institution & Project Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-navy-800 bg-gradient-to-br from-navy-900 via-navy-950 to-navy-950 p-8 md:p-12 shadow-2xl">
        <div className="absolute top-0 right-0 w-80 h-80 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-xs font-mono">
            <GraduationCap className="w-4 h-4 text-cyan-400" />
            MAJOR ACADEMIC RESEARCH PROJECT (2026)
          </div>

          <h1 className="text-2xl md:text-4xl font-extrabold font-tech text-white leading-tight">
            AI-Based Multi-Modal Medical Image Analysis and Explainable Disease Diagnosis
          </h1>

          <div className="p-4 rounded-2xl bg-navy-950/80 border border-navy-800 space-y-1 font-sans">
            <div className="text-sm font-bold font-tech text-cyan-300">
              VASIREDDY VENKATADRI INSTITUTE OF TECHNOLOGY (VVIT)
            </div>
            <div className="text-xs text-slate-300">
              Department of Computer Science and Engineering • Artificial Intelligence & Machine Learning
            </div>
            <div className="text-xs font-mono text-slate-400 pt-1">
              Project Batch: <strong className="text-slate-200">AIML – B11</strong>
            </div>
          </div>
        </div>
      </div>

      {/* Academic Project Scope & Pillars */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-6 rounded-3xl bg-navy-900/70 border border-navy-800 space-y-3">
          <div className="p-3 rounded-2xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/30 w-fit">
            <Layers className="w-5 h-5" />
          </div>
          <h3 className="font-tech text-base font-bold text-slate-100">
            Multi-Modal Fusion
          </h3>
          <p className="text-xs text-slate-400 leading-relaxed font-sans">
            Unified deep learning framework capable of routing and analyzing Thoracic X-Rays (Pneumonia, COVID-19, TB), CT, and Brain MRI (Intracranial Neoplasms) in a single clinical portal.
          </p>
        </div>

        <div className="p-6 rounded-3xl bg-navy-900/70 border border-navy-800 space-y-3">
          <div className="p-3 rounded-2xl bg-purple-500/10 text-purple-400 border border-purple-500/30 w-fit">
            <Brain className="w-5 h-5" />
          </div>
          <h3 className="font-tech text-base font-bold text-slate-100">
            Explainable AI (Grad-CAM)
          </h3>
          <p className="text-xs text-slate-400 leading-relaxed font-sans">
            Mathematical gradient backpropagation to deepest convolutional layers, providing transparent pixel attribution heatmaps to eliminate deep learning "black box" hazards.
          </p>
        </div>

        <div className="p-6 rounded-3xl bg-navy-900/70 border border-navy-800 space-y-3">
          <div className="p-3 rounded-2xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 w-fit">
            <BookOpen className="w-5 h-5" />
          </div>
          <h3 className="font-tech text-base font-bold text-slate-100">
            RAG & Guarded Reasoning
          </h3>
          <p className="text-xs text-slate-400 leading-relaxed font-sans">
            Semantic vector embeddings map model outputs directly to peer-reviewed guidelines (ATS, WHO, JAMA), synthesizing guarded clinical decision-support summaries with zero hallucination.
          </p>
        </div>
      </div>

      {/* Project Team & Institutional Information */}
      <div className="p-6 rounded-3xl bg-navy-900/70 border border-navy-800 space-y-4">
        <h3 className="font-tech text-base font-bold text-slate-100 flex items-center gap-2">
          <Users className="w-4 h-4 text-cyan-400" />
          Project Team & Academic Supervision
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono">
          <div className="p-4 rounded-2xl bg-navy-950 border border-navy-800 space-y-2">
            <span className="text-[10px] text-cyan-400 font-bold uppercase block">DEPARTMENT & BATCH</span>
            <div className="text-slate-200 font-semibold">Department of CSE (AI & ML)</div>
            <div className="text-slate-400">Batch Code: AIML – B11</div>
            <div className="text-slate-400">Vasireddy Venkatadri Institute of Technology, Nambur, Guntur</div>
          </div>

          <div className="p-4 rounded-2xl bg-navy-950 border border-navy-800 space-y-2">
            <span className="text-[10px] text-purple-400 font-bold uppercase block">RESEARCH DOMAIN</span>
            <div className="text-slate-200 font-semibold">Medical Image Computing & Explainable AI (XAI)</div>
            <div className="text-slate-400">Framework: PyTorch, FastAPI, React, TypeScript, Tailwind</div>
            <div className="text-slate-400">Target Standard: FDA SaMD Tier II Decision-Support</div>
          </div>
        </div>
      </div>
    </div>
  );
};

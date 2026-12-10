import React from 'react';
import { useApp, ViewType } from '../../context/AppContext';
import {
  Compass,
  UploadCloud,
  CheckCircle2,
  Activity,
  Layers,
  BookOpen,
  FileText,
  History,
  GitCompare,
  Cpu,
  Database,
  Settings,
  GraduationCap,
  Sparkles
} from 'lucide-react';

interface NavItem {
  id: ViewType;
  label: string;
  icon: React.ElementType;
  badge?: string;
  category?: string;
}

export const Sidebar: React.FC = () => {
  const { currentView, setCurrentView, currentCase } = useApp();

  const navItems: NavItem[] = [
    { id: 'overview', label: 'Research Overview', icon: Compass, category: 'PORTAL' },
    { id: 'workspace', label: 'Diagnostic Workspace', icon: UploadCloud, category: 'DIAGNOSTIC PIPELINE' },
    { id: 'results', label: 'Analysis Results', icon: CheckCircle2, badge: currentCase?.prediction ? 'Active' : undefined },
    { id: 'gradcam', label: 'Grad-CAM Explainability', icon: Activity, badge: currentCase?.gradcam ? 'Layer 4' : undefined },
    { id: 'multimodal', label: 'Multimodal Viewer', icon: Layers },
    { id: 'evidence', label: 'RAG Medical Evidence', icon: BookOpen, badge: currentCase?.evidence ? `${currentCase.evidence.length}` : undefined },
    { id: 'summary', label: 'LLM Clinical Summary', icon: FileText },
    { id: 'history', label: 'Analysis History', icon: History, category: 'CLINICAL ARCHIVE' },
    { id: 'compare', label: 'Scan Comparison', icon: GitCompare },
    { id: 'models', label: 'Model Center', icon: Cpu, category: 'SYSTEM & RESEARCH' },
    { id: 'datasets', label: 'Datasets & Benchmarks', icon: Database },
    { id: 'settings', label: 'System Settings', icon: Settings },
    { id: 'about', label: 'About VVIT Project', icon: GraduationCap }
  ];

  return (
    <aside className="w-64 bg-navy-950 border-r border-navy-800 flex flex-col shrink-0 select-none">
      {/* Navigation List */}
      <div className="flex-1 py-4 px-3 space-y-6 overflow-y-auto">
        {['PORTAL', 'DIAGNOSTIC PIPELINE', 'CLINICAL ARCHIVE', 'SYSTEM & RESEARCH'].map((cat) => {
          const items = navItems.filter((i) => i.category === cat || (!i.category && cat === 'DIAGNOSTIC PIPELINE' && ['results', 'gradcam', 'multimodal', 'evidence', 'summary'].includes(i.id)));
          return (
            <div key={cat} className="space-y-1">
              <div className="px-3 pb-1 text-[10px] font-mono font-semibold tracking-wider text-slate-500 uppercase">
                {cat}
              </div>
              {items.map((item) => {
                const Icon = item.icon;
                const isActive = currentView === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setCurrentView(item.id)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition-all group ${
                      isActive
                        ? 'bg-cyan-500/10 text-cyan-300 border border-cyan-500/30 shadow-[0_0_15px_rgba(6,182,212,0.15)]'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-navy-900 border border-transparent'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Icon className={`w-4 h-4 shrink-0 transition-colors ${isActive ? 'text-cyan-electric' : 'text-slate-500 group-hover:text-slate-300'}`} />
                      <span className="truncate">{item.label}</span>
                    </div>
                    {item.badge && (
                      <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded-full ${
                        isActive ? 'bg-cyan-500/20 text-cyan-200' : 'bg-navy-800 text-slate-400'
                      }`}>
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          );
        })}
      </div>

      {/* Institutional Footer Card */}
      <div className="p-3 border-t border-navy-800 bg-navy-900/40 m-2 rounded-xl">
        <div className="flex items-center gap-2 mb-1.5">
          <div className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
          <span className="text-[11px] font-mono font-semibold text-slate-300">ACADEMIC RESEARCH</span>
        </div>
        <div className="text-[10px] text-slate-400 leading-tight">
          Vasireddy Venkatadri Institute of Technology
        </div>
        <div className="text-[9px] text-slate-500 font-mono mt-0.5">
          Dept. CSE/AIML • Batch B11
        </div>
      </div>
    </aside>
  );
};

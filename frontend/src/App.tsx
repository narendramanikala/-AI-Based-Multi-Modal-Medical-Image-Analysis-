import React from 'react';
import { useApp } from './context/AppContext';
import { TopBar } from './components/common/TopBar';
import { Sidebar } from './components/common/Sidebar';
import { LandingView } from './components/landing/LandingView';
import { WorkspaceView } from './components/workspace/WorkspaceView';
import { ResultsView } from './components/results/ResultsView';
import { GradCAMViewer } from './components/explainability/GradCAMViewer';
import { MultimodalViewer } from './components/viewers/MultimodalViewer';
import { RAGEvidenceView } from './components/evidence/RAGEvidenceView';
import { ClinicalSummaryView } from './components/clinical/ClinicalSummaryView';
import { HistoryView } from './components/history/HistoryView';
import { ComparisonView } from './components/history/ComparisonView';
import { ModelCenterView } from './components/models/ModelCenterView';
import { ResearchView } from './components/research/ResearchView';
import { SettingsView } from './components/settings/SettingsView';
import { AboutView } from './components/about/AboutView';

export const MainContent: React.FC = () => {
  const { currentView } = useApp();

  switch (currentView) {
    case 'overview':
      return <LandingView />;
    case 'workspace':
      return <WorkspaceView />;
    case 'results':
      return <ResultsView />;
    case 'gradcam':
      return <GradCAMViewer />;
    case 'multimodal':
      return <MultimodalViewer />;
    case 'evidence':
      return <RAGEvidenceView />;
    case 'summary':
      return <ClinicalSummaryView />;
    case 'history':
      return <HistoryView />;
    case 'compare':
      return <ComparisonView />;
    case 'models':
      return <ModelCenterView />;
    case 'datasets':
      return <ResearchView />;
    case 'settings':
      return <SettingsView />;
    case 'about':
      return <AboutView />;
    default:
      return <LandingView />;
  }
};

export const App: React.FC = () => {
  return (
    <div className="flex flex-col min-h-screen bg-navy-950 text-slate-100 font-sans selection:bg-cyan-500/30 selection:text-cyan-200">
      {/* Top Header Bar */}
      <TopBar />

      <div className="flex flex-1 overflow-hidden">
        {/* Left Sidebar Navigation */}
        <Sidebar />

        {/* Main Content Viewport */}
        <main className="flex-1 overflow-y-auto p-6 md:p-8 bg-gradient-to-b from-navy-950 via-navy-900/30 to-navy-950">
          <MainContent />
        </main>
      </div>
    </div>
  );
};

export default App;

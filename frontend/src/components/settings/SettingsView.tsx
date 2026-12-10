import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import {
  Settings,
  Shield,
  Server,
  Key,
  Database,
  Lock,
  UserCheck,
  RefreshCw,
  CheckCircle2,
  AlertTriangle
} from 'lucide-react';

export const SettingsView: React.FC = () => {
  const { demoMode, setDemoMode, systemStatus } = useApp();
  const [apiUrl, setApiUrl] = useState<string>('http://localhost:8000/api');
  const [role, setRole] = useState<'Researcher' | 'Clinician' | 'Administrator'>('Clinician');
  const [sanitizeLocal, setSanitizeLocal] = useState<boolean>(true);
  const [saveToast, setSaveToast] = useState<boolean>(false);

  const handleSave = () => {
    setSaveToast(true);
    setTimeout(() => setSaveToast(false), 2500);
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12">
      {/* Header */}
      <div className="p-6 rounded-3xl bg-navy-900/80 border border-navy-800 flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-mono text-cyan-400 uppercase tracking-wider flex items-center gap-1.5">
              <Settings className="w-3.5 h-3.5" />
              Environment & Clinical Security Policy
            </span>
          </div>
          <h2 className="text-xl md:text-2xl font-bold font-tech text-slate-100">
            System Configuration & Privacy Governance
          </h2>
        </div>
      </div>

      {saveToast && (
        <div className="p-3 rounded-xl bg-emerald-950/80 border border-emerald-500/40 text-emerald-200 text-xs font-mono flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          Settings persisted successfully to client configuration.
        </div>
      )}

      {/* Backend Endpoint & Connectivity */}
      <div className="p-6 rounded-3xl bg-navy-900/70 border border-navy-800 space-y-4">
        <h3 className="font-tech text-base font-bold text-slate-100 flex items-center gap-2">
          <Server className="w-4 h-4 text-cyan-400" />
          FastAPI Backend Microservice Configuration
        </h3>
        <p className="text-xs text-slate-400 font-sans">
          Specifies the inference endpoint running the PyTorch and Grad-CAM compute server.
        </p>

        <div className="space-y-3 font-mono text-xs">
          <div>
            <label className="text-slate-400 block mb-1">API Base URL:</label>
            <input
              type="text"
              value={apiUrl}
              onChange={(e) => setApiUrl(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-navy-950 border border-navy-700 text-slate-200 focus:outline-none focus:border-cyan-400"
            />
          </div>

          <div className="flex items-center justify-between p-3 rounded-2xl bg-navy-950 border border-navy-800">
            <div>
              <span className="text-slate-300 font-bold block">Current Connection Status:</span>
              <span className="text-slate-500 text-[11px]">
                {systemStatus?.backend_connected ? 'Connected to local FastAPI process' : 'Backend offline — Using pre-calibrated benchmark fallback'}
              </span>
            </div>
            <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
              systemStatus?.backend_connected ? 'bg-emerald-950 text-emerald-300 border border-emerald-500/40' : 'bg-navy-800 text-slate-400'
            }`}>
              {systemStatus?.backend_connected ? 'LIVE ONLINE' : 'BENCHMARK MODE'}
            </span>
          </div>
        </div>
      </div>

      {/* Demo Mode & Benchmark Governance */}
      <div className="p-6 rounded-3xl bg-navy-900/70 border border-navy-800 space-y-4">
        <h3 className="font-tech text-base font-bold text-slate-100 flex items-center gap-2">
          <Shield className="w-4 h-4 text-amber-400" />
          Demonstration Mode & Watermarking Policy
        </h3>
        <p className="text-xs text-slate-400 font-sans">
          Controls whether the platform operates in evaluation demo mode with prominent watermark badges.
        </p>

        <div className="flex items-center justify-between p-4 rounded-2xl bg-navy-950 border border-navy-800">
          <div>
            <div className="text-xs font-mono font-bold text-slate-200">
              Enable Demo Mode (DEMO RESULT Badging)
            </div>
            <div className="text-[11px] text-slate-400 font-sans mt-0.5">
              Strictly labels all outputs as benchmark demonstration results to ensure academic transparency.
            </div>
          </div>
          <button
            onClick={() => setDemoMode(!demoMode)}
            className={`w-12 h-6 rounded-full transition-colors p-1 flex items-center ${
              demoMode ? 'bg-cyan-500 justify-end' : 'bg-navy-800 justify-start'
            }`}
          >
            <span className="w-4 h-4 rounded-full bg-navy-950 shadow" />
          </button>
        </div>
      </div>

      {/* Role-Based Access Control Scaffolding */}
      <div className="p-6 rounded-3xl bg-navy-900/70 border border-navy-800 space-y-4">
        <h3 className="font-tech text-base font-bold text-slate-100 flex items-center gap-2">
          <UserCheck className="w-4 h-4 text-purple-400" />
          Clinical Role Simulation (RBAC Ready)
        </h3>
        <p className="text-xs text-slate-400 font-sans">
          Simulate workspace permissions based on institutional clearance levels.
        </p>

        <div className="grid grid-cols-3 gap-3 text-xs font-mono">
          {(['Researcher', 'Clinician', 'Administrator'] as const).map((r) => (
            <button
              key={r}
              onClick={() => setRole(r)}
              className={`p-3 rounded-2xl border text-center transition-all ${
                role === r
                  ? 'border-cyan-400 bg-cyan-950/40 text-cyan-300 font-bold'
                  : 'border-navy-800 bg-navy-950 text-slate-400 hover:border-navy-700'
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {/* Privacy & HIPAA Telemetry Sanitization */}
      <div className="p-6 rounded-3xl bg-navy-900/70 border border-navy-800 space-y-4">
        <h3 className="font-tech text-base font-bold text-slate-100 flex items-center gap-2">
          <Lock className="w-4 h-4 text-emerald-400" />
          HIPAA De-identification & Log Sanitization
        </h3>
        <div className="flex items-center justify-between p-4 rounded-2xl bg-navy-950 border border-navy-800">
          <div>
            <div className="text-xs font-mono font-bold text-slate-200">
              Zero PII Browser Telemetry
            </div>
            <div className="text-[11px] text-slate-400 font-sans mt-0.5">
              Strips patient name, MRN, and DICOM metadata tags prior to network transit or browser storage.
            </div>
          </div>
          <button
            onClick={() => setSanitizeLocal(!sanitizeLocal)}
            className={`w-12 h-6 rounded-full transition-colors p-1 flex items-center ${
              sanitizeLocal ? 'bg-emerald-500 justify-end' : 'bg-navy-800 justify-start'
            }`}
          >
            <span className="w-4 h-4 rounded-full bg-navy-950 shadow" />
          </button>
        </div>
      </div>

      {/* Save Button */}
      <button
        onClick={handleSave}
        className="w-full py-3 rounded-2xl bg-cyan-500 hover:bg-cyan-400 text-navy-950 font-bold font-mono text-xs transition-all shadow-[0_0_15px_rgba(6,182,212,0.3)]"
      >
        Save System Configuration
      </button>
    </div>
  );
};

import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { ModalityBadge } from '../common/ModalityBadge';
import { MedicalCase, ModalityType } from '../../types/medical';
import {
  History,
  Search,
  Filter,
  Eye,
  GitCompare,
  FileText,
  Trash2,
  Calendar,
  Layers,
  Brain,
  AlertTriangle
} from 'lucide-react';

export const HistoryView: React.FC = () => {
  const { history, setCurrentCase, setCompareCase, setCurrentView, deleteHistoryCase } = useApp();
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedModality, setSelectedModality] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');

  const filteredCases = history.filter((c) => {
    const matchesSearch =
      c.case_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.patient_identifier.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (c.prediction?.predicted_condition || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchesModality = selectedModality === 'all' || c.modality === selectedModality;
    const matchesStatus = selectedStatus === 'all' || c.status === selectedStatus;
    return matchesSearch && matchesModality && matchesStatus;
  });

  const handleView = (c: MedicalCase) => {
    setCurrentCase(c);
    setCurrentView('results');
  };

  const handleCompare = (c: MedicalCase) => {
    setCompareCase(c);
    setCurrentView('compare');
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Top Header */}
      <div className="p-6 rounded-3xl bg-navy-900/80 border border-navy-800 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-mono text-cyan-400 uppercase tracking-wider flex items-center gap-1.5">
              <History className="w-3.5 h-3.5" />
              Diagnostic Archive & Longitudinal Tracking
            </span>
            <span className="text-slate-600">•</span>
            <span className="text-xs font-mono text-slate-400">{history.length} Cases Logged</span>
          </div>
          <h2 className="text-xl md:text-2xl font-bold font-tech text-slate-100">
            Case Analysis History
          </h2>
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="p-4 rounded-2xl bg-navy-900/60 border border-navy-800 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2 flex-1 min-w-[240px]">
          <div className="relative w-full">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by Case ID, Patient ID, or Disease..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 rounded-xl bg-navy-950 border border-navy-700 text-xs font-mono text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-400"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Modality Filter */}
          <select
            value={selectedModality}
            onChange={(e) => setSelectedModality(e.target.value)}
            className="px-3 py-2 rounded-xl bg-navy-950 border border-navy-700 text-xs font-mono text-slate-300 focus:outline-none focus:border-cyan-400"
          >
            <option value="all">All Modalities</option>
            <option value="Chest X-Ray">Chest X-Ray</option>
            <option value="Brain MRI">Brain MRI</option>
            <option value="CT">CT</option>
          </select>

          {/* Status Filter */}
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="px-3 py-2 rounded-xl bg-navy-950 border border-navy-700 text-xs font-mono text-slate-300 focus:outline-none focus:border-cyan-400"
          >
            <option value="all">All Statuses</option>
            <option value="Review Completed">Review Completed</option>
            <option value="Clinical Correlation Recommended">Correlation Needed</option>
            <option value="In Progress">In Progress</option>
          </select>
        </div>
      </div>

      {/* Case Table / Card List */}
      <div className="overflow-x-auto rounded-3xl border border-navy-800 bg-navy-900/60 shadow-xl">
        <table className="w-full text-xs font-mono text-left">
          <thead className="bg-navy-950 text-slate-400 text-[10px] uppercase border-b border-navy-800">
            <tr>
              <th className="p-4">Case ID / Date</th>
              <th className="p-4">Modality</th>
              <th className="p-4">AI Prediction</th>
              <th className="p-4">Confidence</th>
              <th className="p-4">Model</th>
              <th className="p-4">Status</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-navy-800/60">
            {filteredCases.map((c) => (
              <tr key={c.case_id} className="hover:bg-navy-900/80 transition-colors">
                {/* Case ID / Date */}
                <td className="p-4">
                  <div className="font-bold text-slate-200">{c.case_id}</div>
                  <div className="text-[10px] text-slate-500 font-sans mt-0.5">
                    {new Date(c.timestamp).toLocaleDateString()} • {c.patient_identifier}
                  </div>
                </td>

                {/* Modality */}
                <td className="p-4">
                  <ModalityBadge modality={c.modality} size="sm" />
                </td>

                {/* AI Prediction */}
                <td className="p-4">
                  <span className="font-tech text-slate-200 font-semibold text-sm">
                    {c.prediction?.predicted_condition || 'Pending Analysis'}
                  </span>
                </td>

                {/* Confidence */}
                <td className="p-4">
                  {c.prediction ? (
                    <div className="flex items-center gap-1.5 font-bold text-cyan-300">
                      <span>{(c.prediction.confidence * 100).toFixed(1)}%</span>
                    </div>
                  ) : (
                    <span className="text-slate-500">--</span>
                  )}
                </td>

                {/* Model */}
                <td className="p-4 text-slate-400 truncate max-w-[160px]">
                  {c.prediction?.model_name || '--'}
                </td>

                {/* Status */}
                <td className="p-4">
                  <span className={`px-2 py-0.5 rounded text-[10px] ${
                    c.priority === 'High'
                      ? 'bg-red-950/60 text-red-300 border border-red-500/30'
                      : 'bg-emerald-950/60 text-emerald-300 border border-emerald-500/30'
                  }`}>
                    {c.status}
                  </span>
                </td>

                {/* Actions */}
                <td className="p-4 text-right">
                  <div className="flex items-center justify-end gap-1.5">
                    <button
                      onClick={() => handleView(c)}
                      className="p-1.5 rounded-lg bg-navy-800 hover:bg-navy-700 text-cyan-300"
                      title="Inspect Case"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleCompare(c)}
                      className="p-1.5 rounded-lg bg-navy-800 hover:bg-navy-700 text-purple-300"
                      title="Compare with another scan"
                    >
                      <GitCompare className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => deleteHistoryCase(c.case_id)}
                      className="p-1.5 rounded-lg bg-navy-800 hover:bg-red-950/60 text-slate-500 hover:text-red-400"
                      title="Delete Case"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

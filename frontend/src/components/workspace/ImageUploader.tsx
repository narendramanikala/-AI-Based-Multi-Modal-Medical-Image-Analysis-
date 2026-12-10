import React, { useMemo, useRef, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { ModalityBadge } from '../common/ModalityBadge';
import {
  UploadCloud,
  FileImage,
  RefreshCw,
  Trash2,
  Brain,
  Layers,
  Sparkles,
  CheckCircle,
  FileCheck
} from 'lucide-react';

export const ImageUploader: React.FC = () => {
  const {
    currentCase,
    patientContext,
    stagedFile,
    setStagedFile,
    setStagedSample,
    demoSamples,
    loadSampleItem,
    resetAnalysis,
    isAnalyzing
  } = useApp();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragActive, setDragActive] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const filteredSamples = useMemo(() => {
    const task = patientContext.target_task;
    const byMod = (mod: string) => {
      if (task === 'brain_mri') return mod === 'Brain MRI';
      if (task === 'chest_xray') return mod === 'Chest X-Ray';
      if (task === 'ct_reference') return mod === 'CT';
      return true;
    };
    const matching = demoSamples.filter((s) => byMod(s.modality));
    return Array.from(new Map(matching.map((s) => [`${s.modality}:${s.label}`, s])).values());
  }, [demoSamples, patientContext.target_task]);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const processFile = (file: File) => {
    setErrorMsg(null);
    const validExtensions = ['.png', '.jpg', '.jpeg', '.dcm', '.dicom', '.webp'];
    const hasValidExt = validExtensions.some((ext) => file.name.toLowerCase().endsWith(ext));
    if (!hasValidExt) {
      setErrorMsg('Invalid file type. Supported formats: PNG, JPG, JPEG, DICOM (.dcm), WebP.');
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      setErrorMsg('File exceeds 25 MB limit. Please select a downsampled or standard radiological slice.');
      return;
    }
    setStagedSample(null);
    setStagedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const activePreview = stagedFile
    ? previewUrl || (currentCase?.image_name === stagedFile.name ? currentCase.image_url : null)
    : currentCase?.image_url || null;

  return (
    <div className="space-y-5">
      {/* Held-Out Evaluation Sample Quick Selectors filtered to selected disease test */}
      <div className="p-4 rounded-2xl bg-navy-900/60 border border-navy-800 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-cyan-400" />
            <span className="text-xs font-mono font-semibold text-slate-200">
              OR SELECT A CONNECTED HELD-OUT TEST SCAN ({filteredSamples.length} classes shown for selected test):
            </span>
          </div>
          <span className="text-[10px] font-mono text-slate-400">
            Strictly from test splits (`frontend/public/samples/`)
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {filteredSamples.map((sample) => (
            <button
              key={sample.id}
              type="button"
              onClick={async () => {
                setPreviewUrl(sample.file);
                await loadSampleItem(sample, false);
              }}
              disabled={isAnalyzing}
              title={`${sample.source} (${sample.license})`}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-mono transition-all disabled:opacity-50 ${
                stagedFile?.name && sample.original_filename?.includes(stagedFile.name)
                  ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                  : 'bg-navy-950 hover:bg-navy-800 border-navy-700 hover:border-cyan-500/40 text-slate-200'
              }`}
            >
              {sample.modality === 'Brain MRI' ? (
                <Brain className="w-3.5 h-3.5 text-purple-400" />
              ) : (
                <Layers className="w-3.5 h-3.5 text-cyan-400" />
              )}
              <span>{sample.modality}: {sample.label}</span>
            </button>
          ))}
        </div>
      </div>

      {errorMsg && (
        <div className="p-3 rounded-xl bg-red-950/60 border border-red-500/40 text-red-200 text-xs font-mono">
          {errorMsg}
        </div>
      )}

      {/* Upload Dropzone & Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7">
          <div
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
            onClick={() => !isAnalyzing && fileInputRef.current?.click()}
            className={`relative h-full min-h-[260px] rounded-3xl border-2 border-dashed p-8 flex flex-col items-center justify-center text-center cursor-pointer transition-all duration-300 ${
              dragActive
                ? 'border-cyan-electric bg-cyan-950/20 scale-[1.01]'
                : 'border-navy-700 bg-navy-900/40 hover:border-cyan-500/50 hover:bg-navy-900/70'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              className="hidden"
              accept=".png,.jpg,.jpeg,.dcm,.dicom,.webp"
              onChange={handleFileInput}
              disabled={isAnalyzing}
            />

            <div className="p-4 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 mb-3">
              <UploadCloud className="w-7 h-7" />
            </div>

            <h3 className="text-base font-bold font-tech text-slate-100 mb-1">
              {stagedFile ? `Scan Ready: ${stagedFile.name}` : 'Upload Patient Medical Scan'}
            </h3>
            <p className="text-xs text-slate-400 max-w-md mb-4">
              Drag &amp; drop a Brain MRI, Chest X-Ray, or CT DICOM slice (`.png`, `.jpg`, `.dcm`).
              {stagedFile ? ' Click below when ready to process with patient details.' : ''}
            </p>

            <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] font-mono text-slate-400">
              <span className="px-2.5 py-1 rounded-lg bg-navy-950 border border-navy-800 flex items-center gap-1">
                <FileCheck className="w-3 h-3 text-emerald-400" /> DICOM / PNG / JPG
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-navy-950 border border-navy-800 flex items-center gap-1">
                <CheckCircle className="w-3 h-3 text-cyan-400" /> Staged Until You Click Analyze
              </span>
            </div>
          </div>
        </div>

        {/* Scan Preview Card */}
        <div className="lg:col-span-5 flex flex-col">
          <div className="p-5 rounded-3xl bg-navy-900/70 border border-navy-800 flex-1 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <FileImage className="w-4 h-4 text-cyan-400" />
                  <h4 className="text-xs font-mono font-bold text-slate-300 uppercase tracking-wider">
                    Staged Scan Preview
                  </h4>
                </div>
                {currentCase?.modality && !stagedFile && (
                  <ModalityBadge modality={currentCase.modality} size="sm" />
                )}
              </div>

              <div className="relative aspect-square max-h-[240px] w-full rounded-2xl bg-black border border-navy-800 overflow-hidden flex items-center justify-center">
                {activePreview ? (
                  <img
                    src={activePreview}
                    alt="Staged Medical Scan"
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <div className="text-center p-6 text-slate-500 font-mono text-xs">
                    No scan staged yet.<br />Upload a scan or pick a held-out sample.
                  </div>
                )}
              </div>
            </div>

            <div className="mt-3 pt-3 border-t border-navy-800 flex items-center justify-between text-[11px] font-mono">
              <span className="text-slate-400 truncate max-w-[200px]">
                {stagedFile ? stagedFile.name : currentCase?.image_name || '--'}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isAnalyzing}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-navy-800 hover:bg-navy-700 text-slate-200 border border-navy-700 disabled:opacity-50"
                >
                  <RefreshCw className="w-3 h-3 text-cyan-400" />
                  <span>Change</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStagedFile(null);
                    setStagedSample(null);
                    setPreviewUrl(null);
                    resetAnalysis();
                  }}
                  disabled={isAnalyzing}
                  className="p-1.5 rounded-lg bg-navy-800 hover:bg-red-950/40 text-slate-400 hover:text-red-300 border border-navy-700 disabled:opacity-50"
                  title="Clear"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

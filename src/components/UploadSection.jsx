import React, { useState, useRef } from 'react';
import { 
  UploadCloud, 
  FileText, 
  CheckCircle2, 
  AlertCircle, 
  ArrowRight, 
  ShieldCheck,
  Zap,
  HardDrive,
  FolderArchive,
  Scissors,
  Sparkles,
  Package,
  BookOpen,
  Layers,
  Trash2
} from 'lucide-react';
import { uploadPdfFile, uploadGangPdfFiles, analyzePdfJob } from '../services/api';
import ProductAndSheetModal from './ProductAndSheetModal';

export default function UploadSection({ 
  onUploadSuccess, 
  onOpenHistory, 
  onOpenKeylineStudio,
  onOpenGangModal = null
}) {
  const [file, setFile] = useState(null);
  const [selectedFiles, setSelectedFiles] = useState([]); // Array of File objects (supports 2-4 files)
  const [uploading, setUploading] = useState(false);
  const [uploadProgressText, setUploadProgressText] = useState('Fast Ingesting Source PDF...');
  const [error, setError] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef(null);

  // ─── Post-Upload Product & Sheet Wizard Modal State ─────────────────────
  const [isSetupModalOpen, setIsSetupModalOpen] = useState(false);
  const [uploadedJob, setUploadedJob] = useState(null);
  const [uploadedAnalysis, setUploadedAnalysis] = useState(null);

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const processIncomingFiles = (incomingList) => {
    const pdfs = Array.from(incomingList || []).filter(
      f => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf')
    );

    if (pdfs.length === 0) {
      setError('Please drop or select valid PDF file(s) (.pdf)');
      return;
    }

    setError(null);
    setSelectedFiles(pdfs);
    setFile(pdfs[0]);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processIncomingFiles(e.dataTransfer.files);
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      processIncomingFiles(e.target.files);
    }
  };

  const handleRemoveFile = (indexToRemove, e) => {
    e.stopPropagation();
    const updated = selectedFiles.filter((_, idx) => idx !== indexToRemove);
    setSelectedFiles(updated);
    setFile(updated.length > 0 ? updated[0] : null);
  };

  const handleUpload = async () => {
    if (!file && selectedFiles.length === 0) return;
    setUploading(true);
    setError(null);

    const isGangBatch = selectedFiles.length > 1;

    try {
      if (isGangBatch) {
        // Multi-file gang run: upload & merge 2-4 files into a single composite job
        setUploadProgressText(`Uploading & merging ${selectedFiles.length} PDF artworks into Gang Run...`);
        const res = await uploadGangPdfFiles(selectedFiles);

        if (res.success && res.job) {
          setUploadedJob(res.job);
          setUploadedAnalysis(res.analysis || res.job.analysis);

          if (onOpenGangModal) {
            onOpenGangModal({
              job: res.job,
              analysis: res.analysis || res.job.analysis,
              gangFiles: res.gangFiles || []
            });
          } else {
            onUploadSuccess(res.job, selectedFiles[0], { multiPageGang: true });
          }
        } else {
          throw new Error(res.message || 'Multi-file gang run upload failed.');
        }
      } else {
        // Single PDF upload workflow
        setUploadProgressText('Uploading & Ingesting PDF file...');
        const res = await uploadPdfFile(selectedFiles[0] || file);
        if (res.success && res.job) {
          setUploadedJob(res.job);

          setUploadProgressText('Inspecting finished dimensions & boxes...');
          let analysisData = null;
          try {
            const analysisRes = await analyzePdfJob(res.job.jobId);
            if (analysisRes?.success && analysisRes?.job?.analysis) {
              analysisData = analysisRes.job.analysis;
              setUploadedAnalysis(analysisData);
            }
          } catch {
            // Graceful fallback
          }

          setIsSetupModalOpen(true);
        } else {
          throw new Error(res.message || 'Upload failed');
        }
      }
    } catch (err) {
      setError(err.message || 'Failed to upload PDF file to backend.');
    } finally {
      setUploading(false);
    }
  };

  // Called when user selects Book Cover or Box & clicks "Proceed to Imposition"
  const handleProceedFromSetup = (setupOptions) => {
    setIsSetupModalOpen(false);
    if (uploadedJob && file) {
      onUploadSuccess(uploadedJob, file, setupOptions);
    }
  };

  const formatBytes = (bytes) => {
    if (!bytes || bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="w-full max-w-4xl mx-auto py-8 px-4">
      <div className="text-center mb-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-950/60 border border-cyan-800/50 text-cyan-300 text-xs font-mono font-medium mb-3">
          <Zap className="w-3.5 h-3.5" /> PHASE 1: PRODUCTION PDF INGESTION & GANG RUN
        </div>
        <h2 className="text-2xl font-bold text-white tracking-tight m-0">
          Upload Artwork & Dielines (Single or Multi-File Gang)
        </h2>
        <p className="text-sm text-slate-400 mt-2 max-w-xl mx-auto">
          Upload 1 PDF or select 2–4 different box artworks to automatically combine them into a high-utility Gang Run press sheet with 3.0 mm spacing.
        </p>
      </div>

      {/* Upload Box Container */}
      <div
        onDragEnter={handleDrag}
        onDragOver={handleDrag}
        onDragLeave={handleDrag}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`relative cursor-pointer rounded-2xl border-2 border-dashed p-8 text-center transition-all ${
          dragActive
            ? 'border-cyan-400 bg-cyan-950/40 shadow-xl shadow-cyan-500/20 glass-glow-cyan'
            : selectedFiles.length > 0
            ? 'border-emerald-500/60 bg-emerald-950/30'
            : 'border-white/10 hover:border-cyan-400/60 glass-panel hover:bg-slate-800/50'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="application/pdf"
          multiple
          onChange={handleFileChange}
          className="hidden"
        />

        <div className="w-16 h-16 rounded-2xl bg-[#1A2538] border border-[#2B3B57] flex items-center justify-center mx-auto mb-4 text-cyan-400 shadow-inner">
          {selectedFiles.length > 1 ? (
            <Layers className="w-8 h-8 text-emerald-400" />
          ) : (
            <UploadCloud className="w-8 h-8" />
          )}
        </div>

        {selectedFiles.length === 0 ? (
          <>
            <p className="text-base font-semibold text-slate-200 m-0">
              Drag & drop your PDF file(s) here, or <span className="text-cyan-400 underline">browse</span>
            </p>
            <p className="text-xs text-slate-400 mt-2">
              Supports single PDF or <strong>select 2–4 files at once</strong> for instant Gang Run Imposition
            </p>
          </>
        ) : selectedFiles.length === 1 ? (
          <div className="flex flex-col items-center">
            <div className="flex items-center gap-3 bg-[#1A2436] border border-[#2B3B56] px-4 py-3 rounded-xl max-w-md w-full mb-2 text-left">
              <FileText className="w-8 h-8 text-cyan-400 shrink-0" />
              <div className="flex-1 overflow-hidden">
                <p className="text-sm font-bold text-white truncate m-0">{selectedFiles[0].name}</p>
                <p className="text-xs text-slate-400 m-0 font-mono">{formatBytes(selectedFiles[0].size)}</p>
              </div>
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
            </div>
            <p className="text-xs text-cyan-300 font-medium">
              Click to replace or add more files for Gang Run
            </p>
          </div>
        ) : (
          <div className="flex flex-col items-center w-full max-w-lg mx-auto">
            <div className="flex items-center gap-2 mb-3 bg-emerald-500/20 border border-emerald-500/40 px-3 py-1 rounded-full text-xs font-mono text-emerald-300 font-bold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>MULTI-FILE GANG RUN DETECTED ({selectedFiles.length} FILES)</span>
            </div>

            <div className="space-y-2 w-full max-h-[160px] overflow-y-auto pr-1 text-left">
              {selectedFiles.map((f, idx) => (
                <div
                  key={`${f.name}-${idx}`}
                  className="flex items-center justify-between gap-2 bg-[#1A2436] border border-emerald-500/30 px-3 py-2 rounded-lg text-xs font-mono"
                >
                  <div className="flex items-center gap-2 overflow-hidden">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
                    <span className="text-slate-200 font-bold truncate max-w-[280px]" title={f.name}>
                      {f.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-slate-400 text-[10px]">{formatBytes(f.size)}</span>
                    <button
                      type="button"
                      onClick={(e) => handleRemoveFile(idx, e)}
                      className="text-slate-500 hover:text-rose-400 p-0.5 rounded cursor-pointer transition-all"
                      title="Remove file"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <p className="text-[11px] text-cyan-300 mt-3 font-medium">
              Click area to select different files or proceed below to merge & optimize sheet layout
            </p>
          </div>
        )}
      </div>

      {/* Error Banner */}
      {error && (
        <div className="mt-4 p-3 rounded-xl bg-rose-950/50 border border-rose-800/60 text-rose-300 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Action Buttons */}
      <div className="mt-6 flex justify-center gap-3">
        <button
          disabled={selectedFiles.length === 0 || uploading}
          onClick={handleUpload}
          className={`flex items-center gap-2 px-8 py-3.5 rounded-xl font-bold text-sm tracking-wide transition-all shadow-lg cursor-pointer ${
            selectedFiles.length === 0 || uploading
              ? 'bg-[#1C2638] text-slate-500 cursor-not-allowed border border-[#2A3952]'
              : selectedFiles.length > 1
              ? 'bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 hover:from-emerald-500 hover:to-cyan-500 text-white shadow-emerald-500/25 hover:scale-[1.02]'
              : 'bg-gradient-to-r from-cyan-500 via-blue-600 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-white shadow-cyan-500/25 hover:scale-[1.02]'
          }`}
        >
          {uploading ? (
            <>
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              <span>{uploadProgressText}</span>
            </>
          ) : selectedFiles.length > 1 ? (
            <>
              <Sparkles className="w-4 h-4 text-emerald-200" />
              <span>Upload & Optimize Gang Run ({selectedFiles.length} Artworks)</span>
              <ArrowRight className="w-4 h-4" />
            </>
          ) : (
            <>
              Start Prepress Setup & Optimizer <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>

        {onOpenHistory && (
          <button
            type="button"
            onClick={onOpenHistory}
            className="flex items-center gap-2 px-5 py-3 rounded-xl font-semibold text-xs tracking-wide glass-card hover:bg-slate-800 text-slate-300 hover:text-white transition-all cursor-pointer"
          >
            <FolderArchive className="w-4 h-4 text-cyan-400" />
            <span>Browse Archives</span>
          </button>
        )}
      </div>

      {/* Standalone Keyline Designer Callout */}
      {onOpenKeylineStudio && (
        <div className="mt-8 p-4 rounded-2xl bg-gradient-to-r from-fuchsia-950/40 via-purple-950/30 to-slate-900 border border-fuchsia-500/30 flex flex-col sm:flex-row items-center justify-between gap-4 text-left shadow-xl">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-fuchsia-500 to-pink-600 flex items-center justify-center text-white shadow-lg shadow-fuchsia-500/30 shrink-0">
              <Scissors className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white m-0 flex items-center gap-2">
                Need to Design a Keyline / Dieline First?
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-fuchsia-900/60 text-fuchsia-300 border border-fuchsia-600/40">
                  Independent CAD Canvas
                </span>
              </h3>
              <p className="text-xs text-slate-400 m-0 mt-0.5">
                Launch the Keyline Designer to draft die cut keylines with flaps, notches, creases, and export CAD files.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenKeylineStudio}
            className="px-4 py-2 rounded-xl bg-fuchsia-600/20 hover:bg-fuchsia-600/40 border border-fuchsia-500/50 text-fuchsia-200 text-xs font-bold transition-all whitespace-nowrap cursor-pointer shadow-sm"
          >
            Open Keyline Designer 📐
          </button>
        </div>
      )}

      {/* Post-Upload Product & Sheet Selection Modal */}
      {isSetupModalOpen && uploadedJob && file && (
        <ProductAndSheetModal
          isOpen={isSetupModalOpen}
          onClose={() => setIsSetupModalOpen(false)}
          file={file}
          job={uploadedJob}
          analysisData={uploadedAnalysis}
          onProceed={handleProceedFromSetup}
          onOpenGangModal={onOpenGangModal}
        />
      )}
    </div>
  );
}

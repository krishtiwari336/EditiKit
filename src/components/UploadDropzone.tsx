import { useRef, useState } from 'react';
import type { ChangeEvent, DragEvent } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Crown,
  Download,
  FileText,
  Loader2,
  RefreshCw,
  Trash2,
  Upload,
} from 'lucide-react';
import type { ResearchPaper, SubscriptionState } from '../types/paper';
import { FREE_PAGE_LIMIT } from '../types/paper';

interface UploadDropzoneProps {
  activePaper: ResearchPaper | null;
  subscription: SubscriptionState;
  isUploading: boolean;
  uploadError: string | null;
  onFileSelected: (file: File) => void;
  onLoadSample: (variant: 'short' | 'long') => void;
  onRemoveActive: () => void;
  onStartAnalyze: () => void;
  onOpenPreview: () => void;
  onOpenUpgrade: (reason?: string) => void;
  inputId?: string;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function UploadDropzone({
  activePaper,
  subscription,
  isUploading,
  uploadError,
  onFileSelected,
  onLoadSample,
  onRemoveActive,
  onStartAnalyze,
  onOpenPreview,
  onOpenUpgrade,
  inputId = 'editikit-file-input',
}: UploadDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const isPremium = subscription.plan === 'premium-demo';
  const exceedsFreeLimit =
    activePaper !== null && activePaper.pageCount > FREE_PAGE_LIMIT && !isPremium;

  const triggerPicker = () => {
    inputRef.current?.click();
  };

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onFileSelected(file);
    }
    e.target.value = '';
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      onFileSelected(file);
    }
  };

  return (
    <div className="w-full">
      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept=".docx,.pdf,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        onChange={handleInputChange}
        className="sr-only"
      />

      {!activePaper ? (
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`relative rounded-2xl border-2 border-dashed transition-all duration-200 p-8 sm:p-12 text-center bg-white ${
            isDragging
              ? 'border-[#2476A8] bg-[#EAF6FF] scale-[1.005]'
              : 'border-[#9BD4F7] hover:border-[#2476A8]/70 shadow-sm'
          }`}
        >
          <div className="mx-auto w-16 h-16 rounded-2xl bg-[#EAF6FF] flex items-center justify-center mb-5 text-[#2476A8]">
            {isUploading ? (
              <Loader2 className="w-8 h-8 animate-spin" />
            ) : (
              <Upload className="w-8 h-8" />
            )}
          </div>

          {isUploading ? (
            <div className="space-y-2 max-w-md mx-auto">
              <h2 className="text-xl font-bold text-[#183247]">
                Reading your research paper...
              </h2>
              <p className="text-sm text-[#4E6A80]">
                Checking page count, sections, tables, figures, equations, and references safely in memory.
              </p>
            </div>
          ) : (
            <>
              <h2 className="text-xl sm:text-2xl font-bold text-[#183247] mb-2">
                Drop your research paper here
              </h2>
              <p className="text-sm sm:text-base text-[#4E6A80] max-w-lg mx-auto mb-6">
                Images, diagrams, charts, equations, and tables are kept safe — nothing is silently deleted.
              </p>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mb-5">
                <button
                  type="button"
                  onClick={triggerPicker}
                  className="inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-xl bg-[#2476A8] text-white font-semibold text-base hover:bg-[#1B5D87] active:scale-[0.99] transition-all duration-150 shadow-sm cursor-pointer whitespace-nowrap"
                >
                  <Upload className="w-5 h-5" />
                  <span>Upload My Paper</span>
                </button>
              </div>

              <p className="text-xs sm:text-sm text-[#4E6A80] tabular-nums">
                Supported formats: <strong className="font-semibold text-[#183247]">DOCX</strong> and{' '}
                <strong className="font-semibold text-[#183247]">PDF</strong> · Up to 15 MB · Free up to{' '}
                {FREE_PAGE_LIMIT} pages
              </p>

              <div className="mt-7 pt-5 border-t border-[#E6F2FC] flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs sm:text-sm">
                <span className="text-[#4E6A80]">Want to try it right now?</span>
                <button
                  type="button"
                  onClick={() => onLoadSample('short')}
                  className="text-[#2476A8] font-semibold hover:underline cursor-pointer whitespace-nowrap"
                >
                  Try sample paper (3 pages)
                </button>
                <span className="text-[#BFE7FF]" aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => onLoadSample('long')}
                  className="text-[#2476A8] font-medium hover:underline cursor-pointer whitespace-nowrap"
                >
                  Try longer sample (7 pages)
                </button>
                <span className="text-[#BFE7FF]" aria-hidden="true">·</span>
                <a
                  href="/api/sample-docx"
                  className="inline-flex items-center gap-1 text-[#4E6A80] hover:text-[#183247] hover:underline whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download sample DOCX</span>
                </a>
              </div>
            </>
          )}
        </div>
      ) : (
        <div className="editikit-card rounded-2xl p-6 sm:p-8 text-left">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-5">
            <div className="flex items-start gap-4 min-w-0">
              <div className="w-12 h-12 rounded-xl bg-[#EAF6FF] text-[#2476A8] flex items-center justify-center shrink-0">
                <FileText className="w-6 h-6" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-xs font-medium text-[#16A34A] mb-1">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>
                    Uploaded and ready
                    {activePaper.isSample ? ' · Sample manuscript' : ''}
                  </span>
                </div>
                <h2 className="text-lg sm:text-xl font-bold text-[#183247] truncate">
                  {activePaper.fileName}
                </h2>
                <p className="text-sm text-[#4E6A80] mt-1 line-clamp-1">
                  {activePaper.title}
                </p>
                <div className="mt-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm text-[#4E6A80] tabular-nums">
                  <span className="font-medium text-[#183247]">
                    {activePaper.format.toUpperCase()}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{formatBytes(activePaper.fileSizeBytes)}</span>
                  <span aria-hidden="true">·</span>
                  <span
                    className={
                      exceedsFreeLimit ? 'font-semibold text-[#B45309]' : 'font-medium text-[#183247]'
                    }
                  >
                    {activePaper.pageCount} {activePaper.pageCount === 1 ? 'page' : 'pages'}
                    {activePaper.pageCountSource === 'estimated' ? ' (est.)' : ''}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{activePaper.wordCount.toLocaleString()} words</span>
                  <span aria-hidden="true">·</span>
                  <span>{activePaper.sections.length} sections</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {activePaper.figures.length} figs / {activePaper.tables.length} tables
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={triggerPicker}
                disabled={isUploading}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#D6E9F8] bg-white text-xs sm:text-sm font-medium text-[#183247] hover:bg-[#F5FAFF] transition-colors cursor-pointer whitespace-nowrap"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Replace</span>
              </button>
              <button
                type="button"
                onClick={onRemoveActive}
                disabled={isUploading}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#F5D0D0] bg-white text-xs sm:text-sm font-medium text-[#B91C1C] hover:bg-[#FEF2F2] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Trash2 className="w-4 h-4" />
                <span>Remove</span>
              </button>
            </div>
          </div>

          {exceedsFreeLimit && (
            <div className="mt-5 rounded-xl bg-[#FFF8E6] border border-[#FFD166] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <Crown className="w-5 h-5 text-[#9A6700] shrink-0 mt-0.5" />
                <div className="text-sm">
                  <p className="font-semibold text-[#183247]">
                    This paper has {activePaper.pageCount} pages (Free limit: {FREE_PAGE_LIMIT} pages)
                  </p>
                  <p className="text-[#4E6A80] mt-0.5">
                    You can preview the paper right now, or unlock the 7-day Premium Pass (₹100 demo mode) to analyze, edit, and export papers over 5 pages.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  onOpenUpgrade(
                    `Your paper "${activePaper.fileName}" has ${activePaper.pageCount} pages. Unlock papers above 5 pages with the 7-day Premium Pass.`
                  )
                }
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#FFD166] text-[#183247] text-sm font-bold hover:bg-[#F2BC3D] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Crown className="w-4 h-4" />
                <span>Unlock for ₹100 / 7 days</span>
              </button>
            </div>
          )}

          <div className="mt-6 pt-5 border-t border-[#E6F2FC] flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={onOpenPreview}
              className="text-sm font-semibold text-[#2476A8] hover:underline cursor-pointer whitespace-nowrap"
            >
              Preview document & manage figures
            </button>

            <button
              type="button"
              onClick={onStartAnalyze}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#2476A8] text-white text-sm sm:text-base font-semibold hover:bg-[#1B5D87] transition-all duration-150 cursor-pointer whitespace-nowrap shadow-xs"
            >
              <span>
                {activePaper.analysis ? 'Open Analysis & Editor' : 'Step 2: Analyze My Paper'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {uploadError && (
        <div
          role="alert"
          className="mt-4 rounded-xl bg-[#FEF2F2] border border-[#FECACA] px-4 py-3 flex items-start gap-2.5 text-sm text-[#991B1B]"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{uploadError}</span>
        </div>
      )}
    </div>
  );
}

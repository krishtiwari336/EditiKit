import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Columns2,
  Download,
  FileSpreadsheet,
  FileText,
  Loader2,
  ShieldCheck,
} from 'lucide-react';
import type { ResearchPaper } from '../types/paper';
import { downloadComparisonSheet, downloadExportFile } from '../lib/api';

interface ExportPanelProps {
  paper: ResearchPaper;
  onOpenIeeeStudio: () => void;
  onRunIntegrityFirst: () => void;
  onNotify: (msg: string, type: 'success' | 'error') => void;
}

export function ExportPanel({
  paper,
  onOpenIeeeStudio,
  onRunIntegrityFirst,
  onNotify,
}: ExportPanelProps) {
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [showComparePreview, setShowComparePreview] = useState(false);

  const acceptedCount = paper.paragraphs.filter(
    (p) => p.status === 'accepted' || p.status === 'manual'
  ).length;
  const webpCount = paper.figures.filter((f) => f.mimeType === 'image/webp').length;

  const baseName = paper.fileName.replace(/\.(docx|pdf)$/i, '');

  const handleDownload = async (
    key: string,
    endpoint: '/api/papers/export/docx' | '/api/papers/export/pdf' | '/api/papers/export/report',
    fallbackName: string,
    extra?: Record<string, unknown>
  ) => {
    setBusyKey(key);
    try {
      await downloadExportFile(endpoint, paper, fallbackName, extra);
      onNotify(`Downloaded ${fallbackName}`, 'success');
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Download failed. Please try again.',
        'error'
      );
    } finally {
      setBusyKey(null);
    }
  };

  const sectionMap = new Map(paper.sections.map((s) => [s.id, s.heading]));

  return (
    <div className="space-y-6">
      {/* Readiness summary */}
      <div className="editikit-card rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#2476A8] tabular-nums">
            Ready to Export · {acceptedCount} accepted paragraph edit(s) · {paper.figures.length} figure(s) · {paper.tables.length} table(s) · {paper.references.length} reference(s)
          </p>
          <h2 className="text-xl sm:text-2xl font-bold text-[#183247] mt-1">
            Download your improved research paper
          </h2>
          <p className="text-sm text-[#4E6A80] mt-1">
            Choose IEEE two-column formatting, a clean single-column Word draft, a formatted PDF, or your full analysis & preservation report.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenIeeeStudio}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#D6E9F8] bg-[#F5FAFF] text-sm font-semibold text-[#2476A8] hover:bg-[#EAF6FF] cursor-pointer whitespace-nowrap self-start md:self-auto"
        >
          <Columns2 className="w-4 h-4" />
          <span>Preview IEEE Two-Column Layout</span>
        </button>
      </div>

      {/* Reminder if integrity check hasn't run */}
      {!paper.integrity && acceptedCount > 0 && (
        <div className="rounded-xl bg-[#FFF8E6] border border-[#FFD166] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm">
          <span className="inline-flex items-center gap-2 text-[#6D4800]">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>
              Tip: Run the mandatory Content Preservation Check once before final export so you can verify all numbers and sections.
            </span>
          </span>
          <button
            type="button"
            onClick={onRunIntegrityFirst}
            className="text-xs font-bold text-[#183247] underline whitespace-nowrap cursor-pointer"
          >
            Run Integrity Check
          </button>
        </div>
      )}

      {/* Export Option Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* 1. IEEE Two-Column DOCX */}
        <div className="editikit-card rounded-2xl p-6 flex flex-col justify-between gap-5">
          <div className="flex items-start gap-4">
            <div className="w-11 h-11 rounded-xl bg-[#EAF6FF] text-[#2476A8] flex items-center justify-center shrink-0">
              <FileText className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#183247]">
                Improved DOCX (IEEE Two-Column)
              </h3>
              <p className="text-xs sm:text-sm text-[#4E6A80] mt-1 leading-relaxed">
                Editable Microsoft Word file using Times New Roman, centered title block, continuous two-column body, Roman headings, embedded PNG/JPG figures, keep-together tables, and [1] references.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={busyKey !== null}
              onClick={() =>
                handleDownload(
                  'docx-ieee',
                  '/api/papers/export/docx',
                  `${baseName}_IEEE_Formatted.docx`,
                  { layout: 'ieee-two-column' }
                )
              }
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#2476A8] text-white text-sm font-semibold hover:bg-[#1B5D87] disabled:opacity-60 cursor-pointer"
            >
              {busyKey === 'docx-ieee' ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              <span>Download IEEE DOCX</span>
            </button>
            <button
              type="button"
              disabled={busyKey !== null}
              onClick={() =>
                handleDownload(
                  'docx-single',
                  '/api/papers/export/docx',
                  `${baseName}_Edited.docx`,
                  { layout: 'single-column' }
                )
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-[#D6E9F8] bg-white text-xs sm:text-sm font-medium text-[#183247] hover:bg-[#F5FAFF] disabled:opacity-60 cursor-pointer"
            >
              {busyKey === 'docx-single' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              <span>Single-Column DOCX</span>
            </button>
          </div>
        </div>

        {/* 2. IEEE Formatted PDF */}
        <div className="editikit-card rounded-2xl p-6 flex flex-col justify-between gap-5">
          <div className="flex items-start gap-4">
            <div className="w-11 h-11 rounded-xl bg-[#FFF6DC] text-[#8C5E00] flex items-center justify-center shrink-0">
              <Columns2 className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#183247]">
                Formatted PDF (IEEE Two-Column)
              </h3>
              <p className="text-xs sm:text-sm text-[#4E6A80] mt-1 leading-relaxed">
                Print-ready two-column PDF generated with your active edits, {paper.ieeeSettings.paperSize === 'letter' ? 'US Letter' : 'A4'} margins, orphan-heading guards, embedded PNG/JPG figures, and page numbers.
              </p>
            </div>
          </div>
          <div>
            <button
              type="button"
              disabled={busyKey !== null}
              onClick={() =>
                handleDownload(
                  'pdf-ieee',
                  '/api/papers/export/pdf',
                  `${baseName}_IEEE_Formatted.pdf`
                )
              }
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FFD166] text-[#183247] text-sm font-bold hover:bg-[#F2BC3D] disabled:opacity-60 cursor-pointer"
            >
              {busyKey === 'pdf-ieee' ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              <span>Download Formatted PDF</span>
            </button>
          </div>
        </div>

        {/* 3. Analysis & Integrity Report PDF */}
        <div className="editikit-card rounded-2xl p-6 flex flex-col justify-between gap-5">
          <div className="flex items-start gap-4">
            <div className="w-11 h-11 rounded-xl bg-[#ECFDF3] text-[#16A34A] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#183247]">
                Analysis & Preservation Report (PDF)
              </h3>
              <p className="text-xs sm:text-sm text-[#4E6A80] mt-1 leading-relaxed">
                Summary PDF containing your readiness scores, writing & formatting observations, AI-like style indicators disclaimer, and Content Preservation Report.
              </p>
            </div>
          </div>
          <div>
            <button
              type="button"
              disabled={busyKey !== null}
              onClick={() =>
                handleDownload(
                  'report-pdf',
                  '/api/papers/export/report',
                  `${baseName}_EDITIKIT_Report.pdf`
                )
              }
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#D6E9F8] bg-white text-sm font-semibold text-[#183247] hover:bg-[#F5FAFF] disabled:opacity-60 cursor-pointer"
            >
              {busyKey === 'report-pdf' ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              <span>Download Report PDF</span>
            </button>
          </div>
        </div>

        {/* 4. Compare Original vs Edited */}
        <div className="editikit-card rounded-2xl p-6 flex flex-col justify-between gap-5">
          <div className="flex items-start gap-4">
            <div className="w-11 h-11 rounded-xl bg-[#EAF6FF] text-[#2476A8] flex items-center justify-center shrink-0">
              <FileSpreadsheet className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#183247]">
                Original vs. Edited Comparison
              </h3>
              <p className="text-xs sm:text-sm text-[#4E6A80] mt-1 leading-relaxed">
                Inspect every paragraph side by side or download a transparent record of changes for your supervisor, co-authors, or personal archive.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setShowComparePreview((v) => !v)}
              className="px-4 py-2.5 rounded-xl border border-[#D6E9F8] bg-[#F5FAFF] text-sm font-semibold text-[#2476A8] hover:bg-[#EAF6FF] cursor-pointer"
            >
              {showComparePreview ? 'Hide Comparison' : 'Compare Side by Side'}
            </button>
            <button
              type="button"
              onClick={() => {
                downloadComparisonSheet(paper);
                onNotify('Downloaded side-by-side comparison sheet.', 'success');
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-[#D6E9F8] bg-white text-xs sm:text-sm font-medium text-[#183247] hover:bg-[#F5FAFF] cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download .TXT</span>
            </button>
          </div>
        </div>
      </div>

      {/* Inline comparison viewer */}
      {showComparePreview && (
        <div className="editikit-card rounded-2xl overflow-hidden">
          <div className="px-6 py-4 bg-[#F8FCFF] border-b border-[#E6F2FC] flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#183247]">
              Full Side-by-Side Comparison ({paper.paragraphs.length} paragraphs)
            </h3>
            <span className="text-xs text-[#4E6A80] tabular-nums">
              {acceptedCount} modified
            </span>
          </div>
          <div className="divide-y divide-[#E6F2FC] max-h-[520px] overflow-y-auto">
            {paper.paragraphs.map((p, idx) => {
              const active =
                p.status === 'accepted' || p.status === 'manual'
                  ? p.editedText
                  : p.originalText;
              const modified = active.trim() !== p.originalText.trim();
              return (
                <div
                  key={p.id}
                  className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[#E6F2FC] text-xs sm:text-sm"
                >
                  <div className="p-4">
                    <p className="text-[11px] font-semibold text-[#7D97AB] mb-1">
                      P{idx + 1} · {sectionMap.get(p.sectionId) ?? 'Body'} · Original
                    </p>
                    <p className="text-[#4E6A80] leading-relaxed">{p.originalText}</p>
                  </div>
                  <div className={`p-4 ${modified ? 'bg-[#F6FDF8]' : ''}`}>
                    <p className="text-[11px] font-semibold text-[#2476A8] mb-1 flex items-center gap-1.5">
                      <span>Exported text</span>
                      {modified && (
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A]" />
                      )}
                    </p>
                    <p className="text-[#183247] leading-relaxed">{active}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Element preservation warning notice */}
      <div className="rounded-2xl bg-[#FFFDF6] border border-[#F2E2B1] p-5 space-y-2 text-xs sm:text-sm text-[#4E6A80]">
        <p className="font-bold text-[#183247] flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-[#B45309] shrink-0" />
          <span>Important preservation & template notice</span>
        </p>
        <ul className="list-disc pl-5 space-y-1">
          {webpCount > 0 && (
            <li className="text-[#B45309]">
              {webpCount} attached image(s) are in WebP format and cannot be embedded directly into DOCX/PDF binaries—re-upload as PNG or JPEG to include them.
            </li>
          )}
          {paper.extractionWarnings.map((w, i) => (
            <li key={i}>{w}</li>
          ))}
          <li>
            Complex native Word SmartArt, macros, LaTeX-only math symbols, or vector equations should always be double-checked inside Microsoft Word before submission.
          </li>
          <li>
            EDITIKIT is not officially affiliated with or certified by IEEE. Always verify final margins, headers, copyright notices, and reference punctuation against your target IEEE conference or journal template.
          </li>
        </ul>
      </div>
    </div>
  );
}

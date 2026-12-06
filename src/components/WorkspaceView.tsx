import {
  AlertTriangle,
  ArrowRight,
  Columns2,
  Download,
  Eye,
  FileSearch,
  PenLine,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import type {
  PaperParagraph,
  ResearchPaper,
  SubscriptionState,
  WorkspaceTab,
} from '../types/paper';
import { FREE_PAGE_LIMIT } from '../types/paper';
import { FigureTableManager } from './FigureTableManager';
import { AnalyzerPanel } from './AnalyzerPanel';
import { EditorPanel } from './EditorPanel';
import { IntegrityPanel } from './IntegrityPanel';
import { ExportPanel } from './ExportPanel';

interface WorkspaceViewProps {
  paper: ResearchPaper | null;
  activeTab: WorkspaceTab;
  subscription: SubscriptionState;
  isAnalyzing: boolean;
  isGeneratingEdits: boolean;
  isCheckingIntegrity: boolean;
  truncatedForFree: boolean;
  errorBanner: string | null;
  onDismissError: () => void;
  onChangeTab: (tab: WorkspaceTab) => void;
  onUpdatePaper: (updated: ResearchPaper) => void;
  onRunAnalysis: () => void;
  onGenerateEdits: () => void;
  onUpdateParagraph: (id: string, patch: Partial<PaperParagraph>) => void;
  onAcceptAll: () => void;
  onResetAll: () => void;
  onRunIntegrity: (deepSemantic: boolean) => void;
  onOpenIeee: () => void;
  onGoHomeUpload: () => void;
  onOpenUpgrade: (reason?: string) => void;
  onNotify: (msg: string, type: 'success' | 'error') => void;
}

const TABS: Array<{ id: WorkspaceTab; label: string; icon: typeof Eye }> = [
  { id: 'preview', label: 'Preview & Visuals', icon: Eye },
  { id: 'analyze', label: '1. Analyze', icon: FileSearch },
  { id: 'edit', label: '2. Academic Editor', icon: PenLine },
  { id: 'integrity', label: '3. Integrity Check', icon: ShieldCheck },
  { id: 'export', label: '4. Export', icon: Download },
];

export function WorkspaceView({
  paper,
  activeTab,
  subscription,
  isAnalyzing,
  isGeneratingEdits,
  isCheckingIntegrity,
  truncatedForFree,
  errorBanner,
  onDismissError,
  onChangeTab,
  onUpdatePaper,
  onRunAnalysis,
  onGenerateEdits,
  onUpdateParagraph,
  onAcceptAll,
  onResetAll,
  onRunIntegrity,
  onOpenIeee,
  onGoHomeUpload,
  onOpenUpgrade,
  onNotify,
}: WorkspaceViewProps) {
  if (!paper) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="editikit-card rounded-2xl p-12 text-center space-y-4">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-[#EAF6FF] text-[#2476A8] flex items-center justify-center">
            <Upload className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-bold text-[#183247]">
            Upload a paper to get started
          </h1>
          <p className="text-sm text-[#4E6A80] max-w-md mx-auto">
            Head to the Home screen to drop your DOCX or PDF manuscript (or load one of our realistic sample papers in one click).
          </p>
          <button
            type="button"
            onClick={onGoHomeUpload}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#2476A8] text-white text-sm font-semibold hover:bg-[#1B5D87] cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            <span>Go to Upload</span>
          </button>
        </div>
      </div>
    );
  }

  const isPremium = subscription.plan === 'premium-demo';
  const lockedByPageLimit = paper.pageCount > FREE_PAGE_LIMIT && !isPremium;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7 space-y-6">
      {/* Compact active paper header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="text-xs text-[#4E6A80] flex flex-wrap items-center gap-x-2 gap-y-0.5 tabular-nums">
            <span className="font-semibold text-[#2476A8]">
              {paper.format.toUpperCase()}
            </span>
            <span aria-hidden="true">·</span>
            <span>{paper.fileName}</span>
            <span aria-hidden="true">·</span>
            <span>{paper.pageCount} pages</span>
            <span aria-hidden="true">·</span>
            <span>{paper.wordCount.toLocaleString()} words</span>
            {paper.analysis && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-[#183247]">
                  Score {paper.analysis.scores.overall}/100
                </span>
              </>
            )}
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#183247] truncate mt-1">
            {paper.title}
          </h1>
        </div>

        <button
          type="button"
          onClick={onOpenIeee}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#D6E9F8] bg-white text-sm font-semibold text-[#2476A8] hover:bg-[#EAF6FF] transition-colors cursor-pointer whitespace-nowrap self-start lg:self-auto shrink-0"
        >
          <Columns2 className="w-4 h-4" />
          <span>IEEE Formatter</span>
        </button>
      </div>

      {/* Step Navigation Tabs */}
      <div
        className="flex items-center gap-1 p-1.5 rounded-2xl bg-[#E7F3FC] overflow-x-auto"
        role="tablist"
        aria-label="Workspace steps"
      >
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChangeTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-white text-[#183247] shadow-xs'
                  : 'text-[#4E6A80] hover:text-[#183247]'
              }`}
            >
              <Icon className={`w-4 h-4 ${active ? 'text-[#2476A8]' : ''}`} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Error banner */}
      {errorBanner && (
        <div
          role="alert"
          className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] px-4 py-3 flex items-start justify-between gap-3 text-sm text-[#991B1B]"
        >
          <span className="flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorBanner}</span>
          </span>
          <button
            type="button"
            onClick={onDismissError}
            className="text-xs font-semibold underline shrink-0 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* >5-page free limit banner */}
      {lockedByPageLimit && (
        <div className="rounded-2xl bg-[#FFF8E6] border border-[#FFD166] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-sm text-[#183247]">
            <strong>{paper.pageCount}-page paper:</strong> The Free plan covers papers up to {FREE_PAGE_LIMIT} pages. Activate the 7-day Premium Pass (₹100 demo mode) to run AI analysis and full editing.
          </p>
          <button
            type="button"
            onClick={() =>
              onOpenUpgrade(
                `Your paper "${paper.fileName}" has ${paper.pageCount} pages. Unlock papers above 5 pages with the 7-day Demo Premium Pass.`
              )
            }
            className="px-4 py-2 rounded-xl bg-[#FFD166] text-[#183247] text-xs sm:text-sm font-bold hover:bg-[#F2BC3D] cursor-pointer whitespace-nowrap shrink-0"
          >
            Unlock for ₹100 / 7 days
          </button>
        </div>
      )}

      {/* Active tab content */}
      {activeTab === 'preview' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Document text preview */}
          <div className="editikit-card rounded-2xl p-6 lg:col-span-2 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E6F2FC]">
              <div>
                <h2 className="text-lg font-bold text-[#183247]">
                  Document Preview
                </h2>
                <p className="text-xs text-[#4E6A80]">
                  Verify extracted sections and text before running analysis.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onChangeTab('analyze');
                  if (!paper.analysis) onRunAnalysis();
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2476A8] text-white text-xs sm:text-sm font-semibold hover:bg-[#1B5D87] cursor-pointer whitespace-nowrap"
              >
                <span>Analyze Paper</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            {paper.extractionWarnings.length > 0 && (
              <div className="rounded-xl bg-[#FFF8E6] border border-[#FDE68A] p-4 space-y-1 text-xs text-[#6D4800]">
                {paper.extractionWarnings.map((w, idx) => (
                  <p key={idx}>{w}</p>
                ))}
              </div>
            )}

            <div className="space-y-6 max-h-[680px] overflow-y-auto pr-1">
              <header className="space-y-1">
                <h3 className="text-xl font-bold text-[#183247]">{paper.title}</h3>
                <p className="text-sm text-[#4E6A80]">{paper.authors}</p>
                {paper.affiliation && (
                  <p className="text-xs text-[#7D97AB]">{paper.affiliation}</p>
                )}
              </header>

              {paper.sections.map((sec) => {
                if (sec.kind === 'keywords' || sec.kind === 'references') return null;
                const secParas = paper.paragraphs.filter((p) => p.sectionId === sec.id);
                if (secParas.length === 0) return null;
                return (
                  <section key={sec.id} className="space-y-2.5">
                    <h4 className="text-sm font-bold text-[#2476A8]">
                      {sec.heading}
                    </h4>
                    {secParas.map((p) => (
                      <p
                        key={p.id}
                        className="text-sm leading-relaxed text-[#183247]"
                      >
                        {p.status === 'accepted' || p.status === 'manual'
                          ? p.editedText
                          : p.originalText}
                      </p>
                    ))}
                  </section>
                );
              })}

              {paper.references.length > 0 && (
                <section className="space-y-2 pt-4 border-t border-[#E6F2FC]">
                  <h4 className="text-sm font-bold text-[#2476A8]">
                    References ({paper.references.length})
                  </h4>
                  <ol className="space-y-1.5 text-xs text-[#4E6A80] tabular-nums">
                    {paper.references.map((ref, idx) => (
                      <li key={idx}>
                        <span className="font-mono text-[#183247] mr-1.5">
                          [{idx + 1}]
                        </span>
                        {ref}
                      </li>
                    ))}
                  </ol>
                </section>
              )}
            </div>
          </div>

          {/* Right sidebar: Figure, Table & Equation Manager */}
          <div className="editikit-card rounded-2xl p-6">
            <FigureTableManager paper={paper} onUpdatePaper={onUpdatePaper} />
          </div>
        </div>
      )}

      {activeTab === 'analyze' && (
        <AnalyzerPanel
          paper={paper}
          isAnalyzing={isAnalyzing}
          onRunAnalysis={onRunAnalysis}
          onGoToEditor={() => onChangeTab('edit')}
        />
      )}

      {activeTab === 'edit' && (
        <EditorPanel
          paper={paper}
          isGeneratingEdits={isGeneratingEdits}
          truncatedForFree={truncatedForFree}
          onGenerateEdits={onGenerateEdits}
          onUpdateParagraph={onUpdateParagraph}
          onAcceptAll={onAcceptAll}
          onResetAll={onResetAll}
          onGoToIntegrity={() => {
            onChangeTab('integrity');
            onRunIntegrity(false);
          }}
          onOpenUpgrade={onOpenUpgrade}
        />
      )}

      {activeTab === 'integrity' && (
        <IntegrityPanel
          paper={paper}
          isChecking={isCheckingIntegrity}
          onRunCheck={onRunIntegrity}
          onGoToExport={() => onChangeTab('export')}
          onBackToEdit={() => onChangeTab('edit')}
        />
      )}

      {activeTab === 'export' && (
        <ExportPanel
          paper={paper}
          onOpenIeeeStudio={onOpenIeee}
          onRunIntegrityFirst={() => {
            onChangeTab('integrity');
            onRunIntegrity(false);
          }}
          onNotify={onNotify}
        />
      )}
    </div>
  );
}

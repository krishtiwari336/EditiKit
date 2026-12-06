import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  HelpCircle,
  X,
} from 'lucide-react';
import type {
  NavSection,
  PaperParagraph,
  ResearchPaper,
  SubscriptionState,
  WorkspaceTab,
} from './types/paper';
import { FREE_PAGE_LIMIT } from './types/paper';
import {
  activateDemoPremium,
  clearAllPapersLocal,
  deactivateDemoPremium,
  deletePaperLocal,
  loadAllPapers,
  loadSubscription,
  savePaperLocal,
} from './lib/storage';
import {
  ApiError,
  analyzePaperApi,
  fetchSamplePaper,
  generateEditsApi,
  runIntegrityCheckApi,
  uploadAndParsePaper,
} from './lib/api';
import { Navbar } from './components/Navbar';
import { HomeView } from './components/HomeView';
import { MyPapersView } from './components/MyPapersView';
import { WorkspaceView } from './components/WorkspaceView';
import { IeeeStudioView } from './components/IeeeStudioView';
import { PricingView } from './components/PricingView';
import { HelpView } from './components/HelpView';
import { UpgradeModal } from './components/UpgradeModal';
import { EditikitLogo } from './components/EditikitLogo';

interface ToastMessage {
  id: number;
  text: string;
  type: 'success' | 'error';
}

export default function App() {
  const [activeNav, setActiveNav] = useState<NavSection>('home');
  const [workspaceTab, setWorkspaceTab] = useState<WorkspaceTab>('preview');

  const [papers, setPapers] = useState<ResearchPaper[]>([]);
  const [activePaperId, setActivePaperId] = useState<string | null>(null);
  const [subscription, setSubscription] = useState<SubscriptionState>(() =>
    loadSubscription()
  );

  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isGeneratingEdits, setIsGeneratingEdits] = useState(false);
  const [isCheckingIntegrity, setIsCheckingIntegrity] = useState(false);
  const [truncatedForFree, setTruncatedForFree] = useState(false);
  const [workspaceError, setWorkspaceError] = useState<string | null>(null);

  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const [upgradeReason, setUpgradeReason] = useState<string | undefined>(undefined);
  const [quickHelpOpen, setQuickHelpOpen] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const activePaper = papers.find((p) => p.id === activePaperId) ?? null;
  const isPremiumDemo = subscription.plan === 'premium-demo';

  const notify = useCallback((text: string, type: 'success' | 'error' = 'success') => {
    const id = Date.now();
    setToast({ id, text, type });
    setTimeout(() => {
      setToast((curr) => (curr && curr.id === id ? null : curr));
    }, 4000);
  }, []);

  // Load saved papers from local IndexedDB once on mount
  useEffect(() => {
    loadAllPapers().then((saved) => {
      setPapers(saved);
      if (saved.length > 0) {
        setActivePaperId(saved[0].id);
      }
    });
  }, []);

  const persistPaper = useCallback((updated: ResearchPaper) => {
    const stamped: ResearchPaper = {
      ...updated,
      updatedAt: new Date().toISOString(),
    };
    setPapers((prev) => {
      const exists = prev.some((p) => p.id === stamped.id);
      if (!exists) return [stamped, ...prev];
      return prev.map((p) => (p.id === stamped.id ? stamped : p));
    });
    savePaperLocal(stamped);
  }, []);

  const openUpgrade = useCallback((reason?: string) => {
    setUpgradeReason(reason);
    setUpgradeOpen(true);
  }, []);

  const handleFileSelected = async (file: File) => {
    setUploadError(null);
    const lower = file.name.toLowerCase();
    if (!lower.endsWith('.docx') && !lower.endsWith('.pdf')) {
      setUploadError(
        'Please upload a DOCX or PDF file. Other file types are not supported.'
      );
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setUploadError(
        'This file is larger than 15 MB. Please compress large images inside the document and try again.'
      );
      return;
    }

    setIsUploading(true);
    try {
      const parsed = await uploadAndParsePaper(file);
      persistPaper(parsed);
      setActivePaperId(parsed.id);
      setTruncatedForFree(false);
      setWorkspaceError(null);
      notify(`Uploaded "${parsed.fileName}" (${parsed.pageCount} pages).`, 'success');

      if (parsed.pageCount > FREE_PAGE_LIMIT && !isPremiumDemo) {
        openUpgrade(
          `"${parsed.fileName}" has ${parsed.pageCount} pages. Free plan covers up to ${FREE_PAGE_LIMIT} pages. Activate the 7-day Demo Premium Pass (₹100) before analyzing.`
        );
      }
    } catch (err) {
      setUploadError(
        err instanceof Error
          ? err.message
          : 'Could not read this file. Please try another DOCX or PDF.'
      );
    } finally {
      setIsUploading(false);
    }
  };

  const handleLoadSample = async (variant: 'short' | 'long') => {
    setUploadError(null);
    setIsUploading(true);
    try {
      const sample = await fetchSamplePaper(variant);
      persistPaper(sample);
      setActivePaperId(sample.id);
      setTruncatedForFree(false);
      setWorkspaceError(null);
      notify(
        `Loaded ${variant === 'long' ? '7-page' : '3-page'} sample manuscript.`,
        'success'
      );
      if (sample.pageCount > FREE_PAGE_LIMIT && !isPremiumDemo) {
        openUpgrade(
          `This sample manuscript has ${sample.pageCount} pages (above the ${FREE_PAGE_LIMIT}-page Free plan limit). Try activating the 7-day Demo Premium Pass to process it!`
        );
      }
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Could not load sample paper.'
      );
    } finally {
      setIsUploading(false);
    }
  };

  const handleDeletePaper = async (id: string) => {
    await deletePaperLocal(id);
    setPapers((prev) => {
      const next = prev.filter((p) => p.id !== id);
      if (activePaperId === id) {
        setActivePaperId(next[0]?.id ?? null);
      }
      return next;
    });
    notify('Paper removed from your browser storage.', 'success');
  };

  const handleClearAll = async () => {
    await clearAllPapersLocal();
    setPapers([]);
    setActivePaperId(null);
    notify('All locally saved papers have been deleted.', 'success');
  };

  const handleRunAnalysis = async (target?: ResearchPaper) => {
    const paper = target ?? activePaper;
    if (!paper) return;

    if (paper.pageCount > FREE_PAGE_LIMIT && !isPremiumDemo) {
      openUpgrade(
        `"${paper.fileName}" has ${paper.pageCount} pages. Activate the 7-day Demo Premium Pass (₹100) to analyze papers over 5 pages.`
      );
      return;
    }

    setWorkspaceError(null);
    setIsAnalyzing(true);
    setActiveNav('workspace');
    setWorkspaceTab('analyze');

    try {
      const { analysis, ieeeChecks } = await analyzePaperApi(paper, isPremiumDemo);
      const updated: ResearchPaper = {
        ...paper,
        stage: paper.stage === 'uploaded' ? 'analyzed' : paper.stage,
        analysis,
        ieeeChecks,
      };
      persistPaper(updated);
      notify('Paper analysis complete! Review your report below.', 'success');
    } catch (err) {
      if (err instanceof ApiError && err.code === 'PREMIUM_REQUIRED') {
        openUpgrade(err.message);
      } else {
        setWorkspaceError(
          err instanceof Error
            ? err.message
            : 'Unable to analyze this paper right now. Please try again.'
        );
      }
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleGenerateEdits = async () => {
    if (!activePaper) return;

    if (activePaper.pageCount > FREE_PAGE_LIMIT && !isPremiumDemo) {
      openUpgrade(
        `"${activePaper.fileName}" has ${activePaper.pageCount} pages. Activate the 7-day Demo Premium Pass (₹100) to edit papers over 5 pages.`
      );
      return;
    }

    setWorkspaceError(null);
    setIsGeneratingEdits(true);
    try {
      const res = await generateEditsApi(activePaper, isPremiumDemo);
      const suggestionMap = new Map(res.suggestions.map((s) => [s.id, s]));
      const nextParas: PaperParagraph[] = activePaper.paragraphs.map((p) => {
        const s = suggestionMap.get(p.id);
        if (!s) return p;
        const actuallyChanged =
          s.editedText.trim() && s.editedText.trim() !== p.originalText.trim();
        return {
          ...p,
          editedText: actuallyChanged ? s.editedText.trim() : p.originalText,
          status: actuallyChanged ? 'suggested' : 'original',
          changeSummary: s.changeSummary,
          changeCategories: s.changeCategories,
          preservationNote: s.preservationNote,
        };
      });
      setTruncatedForFree(res.truncatedForFree);
      persistPaper({
        ...activePaper,
        stage: 'edited',
        paragraphs: nextParas,
        integrity: undefined, // Reset prior audit since suggestions updated
      });
      notify(
        `Prepared editing suggestions for ${res.processedCount} paragraph(s). Review side by side!`,
        'success'
      );
    } catch (err) {
      if (err instanceof ApiError && err.code === 'PREMIUM_REQUIRED') {
        openUpgrade(err.message);
      } else {
        setWorkspaceError(
          err instanceof Error
            ? err.message
            : 'Could not generate language suggestions right now.'
        );
      }
    } finally {
      setIsGeneratingEdits(false);
    }
  };

  const handleUpdateParagraph = (id: string, patch: Partial<PaperParagraph>) => {
    if (!activePaper) return;
    const nextParas = activePaper.paragraphs.map((p) =>
      p.id === id ? { ...p, ...patch } : p
    );
    persistPaper({
      ...activePaper,
      stage: 'edited',
      paragraphs: nextParas,
      integrity: undefined,
    });
  };

  const handleAcceptAll = () => {
    if (!activePaper) return;
    const nextParas = activePaper.paragraphs.map((p) =>
      p.status === 'suggested' ? { ...p, status: 'accepted' as const } : p
    );
    persistPaper({
      ...activePaper,
      stage: 'edited',
      paragraphs: nextParas,
      integrity: undefined,
    });
    notify('Accepted all pending suggestions. Remember to run the Integrity Check!', 'success');
  };

  const handleResetAll = () => {
    if (!activePaper) return;
    const nextParas = activePaper.paragraphs.map((p) => ({
      ...p,
      editedText: p.originalText,
      status: 'original' as const,
      changeSummary: undefined,
      changeCategories: undefined,
      preservationNote: undefined,
    }));
    persistPaper({
      ...activePaper,
      paragraphs: nextParas,
      integrity: undefined,
    });
    notify('Restored all paragraphs to your original uploaded wording.', 'success');
  };

  const handleRunIntegrity = async (deepSemantic = false) => {
    if (!activePaper) return;
    setWorkspaceError(null);
    setIsCheckingIntegrity(true);
    try {
      const integrity = await runIntegrityCheckApi(activePaper, deepSemantic);
      persistPaper({
        ...activePaper,
        stage: integrity.overallStatus === 'verified' ? 'ready' : activePaper.stage,
        integrity,
      });
      notify(
        deepSemantic
          ? 'Deep meaning & conclusion preservation check complete.'
          : 'Content Preservation Report updated.',
        'success'
      );
    } catch (err) {
      setWorkspaceError(
        err instanceof Error ? err.message : 'Integrity check could not complete.'
      );
    } finally {
      setIsCheckingIntegrity(false);
    }
  };

  const handleQuickUploadClick = () => {
    setActiveNav('home');
    setTimeout(() => {
      const el = document.getElementById('upload-area');
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      const fileInput = document.getElementById('editikit-file-input') as HTMLInputElement | null;
      if (!activePaper && fileInput) {
        fileInput.click();
      }
    }, 80);
  };

  const handleActivateDemo = () => {
    const next = activateDemoPremium();
    setSubscription(next);
    notify('7-Day Demo Premium Pass activated (₹0 charged — demo mode).', 'success');
  };

  const handleDeactivateDemo = () => {
    const next = deactivateDemoPremium();
    setSubscription(next);
    notify('Switched back to the Free plan.', 'success');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F5FAFF] text-[#183247]">
      <Navbar
        activeNav={activeNav}
        onNavigate={(sec) => {
          setActiveNav(sec);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onQuickUploadClick={handleQuickUploadClick}
      />

      <main className="flex-1">
        {activeNav === 'home' && (
          <HomeView
            activePaper={activePaper}
            subscription={subscription}
            isUploading={isUploading}
            uploadError={uploadError}
            onFileSelected={handleFileSelected}
            onLoadSample={handleLoadSample}
            onRemoveActive={() => {
              if (activePaper) handleDeletePaper(activePaper.id);
            }}
            onStartAnalyze={() => {
              if (!activePaper) return;
              if (activePaper.analysis) {
                setActiveNav('workspace');
                setWorkspaceTab('analyze');
              } else {
                handleRunAnalysis(activePaper);
              }
            }}
            onOpenPreview={() => {
              setActiveNav('workspace');
              setWorkspaceTab('preview');
            }}
            onNavigate={(sec) => setActiveNav(sec)}
            onOpenUpgrade={openUpgrade}
          />
        )}

        {activeNav === 'papers' && (
          <MyPapersView
            papers={papers}
            activePaperId={activePaperId}
            onSelectPaper={(paper, destination) => {
              setActivePaperId(paper.id);
              setWorkspaceError(null);
              setActiveNav(destination);
              if (destination === 'workspace') {
                setWorkspaceTab(paper.analysis ? 'analyze' : 'preview');
              }
            }}
            onDeletePaper={handleDeletePaper}
            onClearAll={handleClearAll}
            onUploadNew={() => {
              setActivePaperId(null);
              setActiveNav('home');
            }}
          />
        )}

        {activeNav === 'workspace' && (
          <WorkspaceView
            paper={activePaper}
            activeTab={workspaceTab}
            subscription={subscription}
            isAnalyzing={isAnalyzing}
            isGeneratingEdits={isGeneratingEdits}
            isCheckingIntegrity={isCheckingIntegrity}
            truncatedForFree={truncatedForFree}
            errorBanner={workspaceError}
            onDismissError={() => setWorkspaceError(null)}
            onChangeTab={(tab) => {
              setWorkspaceTab(tab);
              if (tab === 'integrity' && activePaper && !activePaper.integrity) {
                handleRunIntegrity(false);
              }
            }}
            onUpdatePaper={persistPaper}
            onRunAnalysis={() => handleRunAnalysis()}
            onGenerateEdits={handleGenerateEdits}
            onUpdateParagraph={handleUpdateParagraph}
            onAcceptAll={handleAcceptAll}
            onResetAll={handleResetAll}
            onRunIntegrity={handleRunIntegrity}
            onOpenIeee={() => setActiveNav('ieee')}
            onGoHomeUpload={() => setActiveNav('home')}
            onOpenUpgrade={openUpgrade}
            onNotify={notify}
          />
        )}

        {activeNav === 'ieee' && (
          <IeeeStudioView
            paper={activePaper}
            onUpdatePaper={persistPaper}
            onGoHomeUpload={() => setActiveNav('home')}
            onNotify={notify}
          />
        )}

        {activeNav === 'pricing' && (
          <PricingView
            subscription={subscription}
            onOpenUpgrade={openUpgrade}
            onDeactivateDemo={handleDeactivateDemo}
          />
        )}

        {activeNav === 'help' && (
          <HelpView onGoHome={() => setActiveNav('home')} />
        )}
      </main>

      {/* Quiet, clean Footer */}
      <footer className="bg-white border-t border-[#D6E9F8] mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <EditikitLogo size="sm" />
            <p className="text-xs text-[#4E6A80]">
              Research Refined. Meaning Preserved. · Not officially affiliated with IEEE.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#4E6A80]">
            <button
              type="button"
              onClick={() => setActiveNav('help')}
              className="hover:text-[#183247] cursor-pointer"
            >
              Academic Integrity
            </button>
            <button
              type="button"
              onClick={() => setActiveNav('help')}
              className="hover:text-[#183247] cursor-pointer"
            >
              Privacy & Storage
            </button>
            <button
              type="button"
              onClick={() => setActiveNav('pricing')}
              className="hover:text-[#183247] cursor-pointer"
            >
              Pricing (₹100 / 7 days)
            </button>
            <span className="text-[#7D97AB]">© {new Date().getFullYear()} EDITIKIT</span>
          </div>
        </div>
      </footer>

      {/* Small floating Help button for beginners */}
      <div className="fixed bottom-5 right-5 z-30">
        {quickHelpOpen && (
          <div className="mb-3 w-72 rounded-2xl bg-white border border-[#D6E9F8] shadow-xl p-4 text-xs space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-bold text-[#183247] text-sm">Need a hand?</span>
              <button
                type="button"
                onClick={() => setQuickHelpOpen(false)}
                className="text-[#4E6A80] hover:text-[#183247] cursor-pointer"
                aria-label="Close quick help"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-[#4E6A80] leading-relaxed">
              Follow the 4 simple steps: <strong>Upload</strong> your DOCX or PDF → <strong>Analyze</strong> → <strong>Review & Accept</strong> edits side by side → check <strong>Integrity</strong> & <strong>Export</strong>.
            </p>
            <p className="text-[#4E6A80] leading-relaxed">
              Your original numbers, findings, and figures stay preserved.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuickHelpOpen(false);
                setActiveNav('help');
              }}
              className="w-full py-2 rounded-xl bg-[#EAF6FF] text-[#2476A8] font-semibold hover:bg-[#D5EEFF] cursor-pointer"
            >
              Open Full Help & FAQ
            </button>
          </div>
        )}
        <button
          type="button"
          onClick={() => setQuickHelpOpen((v) => !v)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-full bg-white border border-[#BFE7FF] text-[#2476A8] text-xs font-bold shadow-md hover:bg-[#EAF6FF] transition-colors cursor-pointer"
          aria-label="Quick help"
        >
          <HelpCircle className="w-4 h-4" />
          <span>Help</span>
        </button>
      </div>

      {/* Toast feedback */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 left-1/2 -translate-x-1/2 z-50 max-w-md w-[calc(100%-2rem)] rounded-xl px-4 py-3 shadow-lg border flex items-center justify-between gap-3 text-sm font-medium ${
            toast.type === 'success'
              ? 'bg-[#183247] text-white border-[#2476A8]'
              : 'bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]'
          }`}
        >
          <span className="flex items-center gap-2">
            {toast.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-[#FFD166] shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-[#DC2626] shrink-0" />
            )}
            <span>{toast.text}</span>
          </span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="opacity-70 hover:opacity-100 cursor-pointer shrink-0"
            aria-label="Dismiss message"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Premium 7-Day Demo Upgrade Modal */}
      <UpgradeModal
        open={upgradeOpen}
        reason={upgradeReason}
        subscription={subscription}
        onClose={() => setUpgradeOpen(false)}
        onActivateDemo={handleActivateDemo}
        onDeactivateDemo={handleDeactivateDemo}
      />
    </div>
  );
}

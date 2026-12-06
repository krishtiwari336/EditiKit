import { useMemo, useState } from 'react';
import { diffWords } from 'diff';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCheck,
  Edit3,
  Loader2,
  PenLine,
  RotateCcw,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { PaperParagraph, ResearchPaper } from '../types/paper';

interface EditorPanelProps {
  paper: ResearchPaper;
  isGeneratingEdits: boolean;
  truncatedForFree: boolean;
  onGenerateEdits: () => void;
  onUpdateParagraph: (id: string, patch: Partial<PaperParagraph>) => void;
  onAcceptAll: () => void;
  onResetAll: () => void;
  onGoToIntegrity: () => void;
  onOpenUpgrade: (reason?: string) => void;
}

function extractNumbersList(text: string): string[] {
  const noCites = text.replace(/\[\d+(?:\s*[,–\-]\s*\d+)*\]/g, ' ');
  return (
    noCites.match(
      /(?<![A-Za-z_])[-+]?\d{1,3}(?:,\d{3})*(?:\.\d+)?%?(?![A-Za-z_])/g
    ) ?? []
  )
    .map((n) => n.replace(/,/g, ''))
    .sort();
}

function numbersMatch(a: string, b: string): boolean {
  const la = extractNumbersList(a);
  const lb = extractNumbersList(b);
  if (la.length !== lb.length) return false;
  return la.every((v, i) => v === lb[i]);
}

function DiffText({
  original,
  edited,
  side,
}: {
  original: string;
  edited: string;
  side: 'original' | 'edited';
}) {
  const parts = useMemo(() => diffWords(original, edited), [original, edited]);

  return (
    <p className="text-sm leading-relaxed text-[#183247] whitespace-pre-wrap">
      {parts.map((part, idx) => {
        if (side === 'original') {
          if (part.added) return null;
          if (part.removed) {
            return (
              <mark
                key={idx}
                className="bg-[#FEE2E2] text-[#991B1B] line-through decoration-[#DC2626]/60 rounded px-0.5"
              >
                {part.value}
              </mark>
            );
          }
          return <span key={idx}>{part.value}</span>;
        }
        if (part.removed) return null;
        if (part.added) {
          return (
            <mark
              key={idx}
              className="bg-[#DCFCE7] text-[#14532D] rounded px-0.5 font-medium"
            >
              {part.value}
            </mark>
          );
        }
        return <span key={idx}>{part.value}</span>;
      })}
    </p>
  );
}

export function EditorPanel({
  paper,
  isGeneratingEdits,
  truncatedForFree,
  onGenerateEdits,
  onUpdateParagraph,
  onAcceptAll,
  onResetAll,
  onGoToIntegrity,
  onOpenUpgrade,
}: EditorPanelProps) {
  const [showDiff, setShowDiff] = useState(true);
  const [statusFilter, setStatusFilter] = useState<
    'all' | 'suggested' | 'accepted' | 'rejected'
  >('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftText, setDraftText] = useState('');

  const sectionMap = useMemo(
    () => new Map(paper.sections.map((s) => [s.id, s.heading])),
    [paper.sections]
  );

  const hasAnySuggestions = paper.paragraphs.some(
    (p) => p.status !== 'original' || p.editedText !== p.originalText
  );

  const counts = useMemo(() => {
    let suggested = 0;
    let accepted = 0;
    let rejected = 0;
    for (const p of paper.paragraphs) {
      if (p.status === 'suggested') suggested++;
      else if (p.status === 'accepted' || p.status === 'manual') accepted++;
      else if (p.status === 'rejected') rejected++;
    }
    return { suggested, accepted, rejected };
  }, [paper.paragraphs]);

  const visibleParagraphs = useMemo(() => {
    return paper.paragraphs.filter((p) => {
      if (statusFilter === 'all') return true;
      if (statusFilter === 'suggested') return p.status === 'suggested';
      if (statusFilter === 'accepted')
        return p.status === 'accepted' || p.status === 'manual';
      if (statusFilter === 'rejected') return p.status === 'rejected';
      return true;
    });
  }, [paper.paragraphs, statusFilter]);

  if (isGeneratingEdits) {
    return (
      <div className="editikit-card rounded-2xl p-12 text-center space-y-4">
        <div className="mx-auto w-14 h-14 rounded-2xl bg-[#FFF6DC] text-[#8C5E00] flex items-center justify-center">
          <Loader2 className="w-7 h-7 animate-spin" />
        </div>
        <h2 className="text-xl font-bold text-[#183247]">
          Preparing clarity suggestions...
        </h2>
        <p className="text-sm text-[#4E6A80] max-w-md mx-auto">
          Polishing grammar, flow, and academic tone while locking every number, equation, technical term, citation, and research conclusion in place.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Strict preservation promise */}
      <div className="rounded-2xl bg-[#EAF6FF] border border-[#BFE7FF] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-[#2476A8] shrink-0 mt-0.5" />
          <div className="text-sm">
            <p className="font-bold text-[#183247]">
              Strict meaning-preservation rules are active
            </p>
            <p className="text-[#4E6A80] mt-0.5">
              Suggestions improve clarity, grammar, and tone only. Numbers, equations, citations, research findings, and explanation depth are preserved. You decide which edits to accept.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onGenerateEdits}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#2476A8] text-white text-sm font-semibold hover:bg-[#1B5D87] cursor-pointer whitespace-nowrap"
          >
            <PenLine className="w-4 h-4" />
            <span>
              {hasAnySuggestions ? 'Regenerate Suggestions' : 'Generate Editing Suggestions'}
            </span>
          </button>
          {hasAnySuggestions && (
            <button
              type="button"
              onClick={onGoToIntegrity}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#FFD166] text-[#183247] text-sm font-bold hover:bg-[#F2BC3D] cursor-pointer whitespace-nowrap"
            >
              <span>Check Integrity</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {truncatedForFree && (
        <div className="rounded-xl bg-[#FFF8E6] border border-[#FFD166] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm">
          <span className="text-[#6D4800]">
            Free plan edited the first 12 paragraphs. Activate the 7-day Premium Pass (₹100 demo) to edit all {paper.paragraphs.length} paragraphs in one pass.
          </span>
          <button
            type="button"
            onClick={() =>
              onOpenUpgrade('Unlock batch language editing for every paragraph in your manuscript.')
            }
            className="text-xs font-bold text-[#183247] bg-[#FFD166] hover:bg-[#F2BC3D] px-3 py-1.5 rounded-lg whitespace-nowrap cursor-pointer"
          >
            Unlock Full Editing
          </button>
        </div>
      )}

      {/* Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="inline-flex items-center p-1 rounded-xl bg-[#EAF4FC] self-start">
          {(
            [
              { id: 'all', label: `All (${paper.paragraphs.length})` },
              { id: 'suggested', label: `Pending (${counts.suggested})` },
              { id: 'accepted', label: `Accepted (${counts.accepted})` },
              { id: 'rejected', label: `Kept Original (${counts.rejected})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer tabular-nums ${
                statusFilter === tab.id
                  ? 'bg-white text-[#183247] shadow-xs'
                  : 'text-[#4E6A80] hover:text-[#183247]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center p-1 rounded-xl bg-[#EAF4FC]">
            <button
              type="button"
              onClick={() => setShowDiff(true)}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                showDiff ? 'bg-white text-[#183247] shadow-xs' : 'text-[#4E6A80]'
              }`}
            >
              Highlight Changes
            </button>
            <button
              type="button"
              onClick={() => setShowDiff(false)}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                !showDiff ? 'bg-white text-[#183247] shadow-xs' : 'text-[#4E6A80]'
              }`}
            >
              Clean View
            </button>
          </div>

          {counts.suggested > 0 && (
            <button
              type="button"
              onClick={onAcceptAll}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#ECFDF3] border border-[#BBF7D0] text-[#15803D] text-xs font-semibold hover:bg-[#DCFCE7] cursor-pointer whitespace-nowrap"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              <span>Accept All ({counts.suggested})</span>
            </button>
          )}

          {hasAnySuggestions && (
            <button
              type="button"
              onClick={onResetAll}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#D6E9F8] bg-white text-[#4E6A80] text-xs font-medium hover:text-[#183247] cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset All</span>
            </button>
          )}
        </div>
      </div>

      {/* Empty suggestion state prompt */}
      {!hasAnySuggestions && (
        <div className="editikit-card rounded-2xl p-8 text-center space-y-3">
          <h3 className="text-lg font-bold text-[#183247]">
            No edits generated yet
          </h3>
          <p className="text-sm text-[#4E6A80] max-w-md mx-auto">
            Click <strong>Generate Editing Suggestions</strong> above to polish every paragraph, or click <strong>Edit manually</strong> on any paragraph below.
          </p>
        </div>
      )}

      {/* Side-by-Side Paragraph Comparison Cards */}
      <div className="space-y-4">
        {visibleParagraphs.map((p, idx) => {
          const secName = sectionMap.get(p.sectionId) ?? 'Body';
          const isEditingManual = editingId === p.id;
          const isChanged = p.editedText.trim() !== p.originalText.trim();
          const numsSafe = numbersMatch(p.originalText, p.editedText);
          const origWords = p.originalText.trim().split(/\s+/).filter(Boolean).length;
          const editWords = p.editedText.trim().split(/\s+/).filter(Boolean).length;

          const statusText =
            p.status === 'accepted'
              ? { label: 'Accepted', cls: 'text-[#15803D]' }
              : p.status === 'manual'
              ? { label: 'Manually edited', cls: 'text-[#2476A8]' }
              : p.status === 'rejected'
              ? { label: 'Kept original', cls: 'text-[#4E6A80]' }
              : p.status === 'suggested'
              ? { label: 'Waiting for your review', cls: 'text-[#B45309]' }
              : { label: 'Original', cls: 'text-[#7D97AB]' };

          return (
            <section
              key={p.id}
              className="editikit-card rounded-2xl overflow-hidden"
            >
              {/* Card top metadata bar */}
              <div className="px-5 py-3 bg-[#F8FCFF] border-b border-[#E6F2FC] flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 tabular-nums">
                  <span className="font-bold text-[#183247]">
                    Paragraph {paper.paragraphs.indexOf(p) + 1 || idx + 1}
                  </span>
                  <span className="text-[#BFE7FF]" aria-hidden="true">·</span>
                  <span className="text-[#2476A8] font-medium">{secName}</span>
                  <span className="text-[#BFE7FF]" aria-hidden="true">·</span>
                  <span className={`font-semibold ${statusText.cls}`}>
                    {statusText.label}
                  </span>
                  {p.changeCategories && p.changeCategories.length > 0 && (
                    <>
                      <span className="text-[#BFE7FF]" aria-hidden="true">·</span>
                      <span className="text-[#4E6A80]">
                        {p.changeCategories.slice(0, 3).join(', ')}
                      </span>
                    </>
                  )}
                </div>

                <div className="flex items-center gap-2 tabular-nums">
                  {isChanged &&
                    (numsSafe ? (
                      <span className="inline-flex items-center gap-1 text-[#15803D] font-medium">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>Numbers preserved</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[#B45309] font-semibold">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>Check number difference</span>
                      </span>
                    ))}
                  <span className="text-[#7D97AB]">
                    {origWords} → {editWords} words
                  </span>
                </div>
              </div>

              {/* Side-by-side content */}
              <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-[#E6F2FC]">
                <div className="p-5">
                  <p className="text-[11px] font-semibold text-[#7D97AB] mb-2">
                    Original text
                  </p>
                  {showDiff && isChanged ? (
                    <DiffText
                      original={p.originalText}
                      edited={p.editedText}
                      side="original"
                    />
                  ) : (
                    <p className="text-sm leading-relaxed text-[#4E6A80] whitespace-pre-wrap">
                      {p.originalText}
                    </p>
                  )}
                </div>

                <div
                  className={`p-5 ${
                    p.status === 'accepted' || p.status === 'manual'
                      ? 'bg-[#F6FDF8]'
                      : p.status === 'rejected'
                      ? 'bg-[#FAFCFE] opacity-75'
                      : 'bg-white'
                  }`}
                >
                  <p className="text-[11px] font-semibold text-[#2476A8] mb-2">
                    {p.status === 'manual' ? 'Your edited text' : 'Improved suggestion'}
                  </p>

                  {isEditingManual ? (
                    <div className="space-y-2.5">
                      <textarea
                        rows={5}
                        value={draftText}
                        onChange={(e) => setDraftText(e.target.value)}
                        className="w-full rounded-xl border border-[#2476A8] bg-white p-3 text-sm leading-relaxed text-[#183247] focus:outline-none"
                      />
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="px-3 py-1.5 rounded-lg border border-[#D6E9F8] text-xs font-medium text-[#4E6A80] cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onUpdateParagraph(p.id, {
                              editedText: draftText.trim() || p.originalText,
                              status:
                                draftText.trim() === p.originalText.trim()
                                  ? 'original'
                                  : 'manual',
                              changeSummary: 'Edited directly by the author.',
                            });
                            setEditingId(null);
                          }}
                          className="px-3.5 py-1.5 rounded-lg bg-[#2476A8] text-white text-xs font-semibold cursor-pointer"
                        >
                          Save My Edit
                        </button>
                      </div>
                    </div>
                  ) : showDiff && isChanged ? (
                    <DiffText
                      original={p.originalText}
                      edited={p.editedText}
                      side="edited"
                    />
                  ) : (
                    <p className="text-sm leading-relaxed text-[#183247] whitespace-pre-wrap">
                      {p.editedText}
                    </p>
                  )}
                </div>
              </div>

              {/* Action Footer */}
              <div className="px-5 py-3 bg-[#FAFDFF] border-t border-[#E6F2FC] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-xs text-[#4E6A80]">
                  {p.changeSummary ? (
                    <>
                      <strong className="text-[#183247]">Why: </strong>
                      {p.changeSummary}
                    </>
                  ) : (
                    'No AI edit suggested yet for this paragraph.'
                  )}
                </p>

                <div className="flex items-center gap-2 shrink-0">
                  {isChanged && p.status !== 'accepted' && (
                    <button
                      type="button"
                      onClick={() => onUpdateParagraph(p.id, { status: 'accepted' })}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#16A34A] text-white text-xs font-semibold hover:bg-[#15803D] cursor-pointer whitespace-nowrap"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Accept</span>
                    </button>
                  )}
                  {isChanged && p.status !== 'rejected' && (
                    <button
                      type="button"
                      onClick={() => onUpdateParagraph(p.id, { status: 'rejected' })}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#D6E9F8] bg-white text-[#4E6A80] text-xs font-semibold hover:text-[#183247] hover:bg-[#F5FAFF] cursor-pointer whitespace-nowrap"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Keep Original</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(p.id);
                      setDraftText(
                        p.status === 'rejected' ? p.originalText : p.editedText
                      );
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#D6E9F8] bg-white text-[#2476A8] text-xs font-semibold hover:bg-[#EAF6FF] cursor-pointer whitespace-nowrap"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                </div>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}

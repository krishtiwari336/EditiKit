import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Columns2,
  FileText,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import type { PaperStage, ResearchPaper } from '../types/paper';

interface MyPapersViewProps {
  papers: ResearchPaper[];
  activePaperId: string | null;
  onSelectPaper: (paper: ResearchPaper, destination: 'workspace' | 'ieee') => void;
  onDeletePaper: (id: string) => void;
  onClearAll: () => void;
  onUploadNew: () => void;
}

const STAGE_LABEL: Record<PaperStage, string> = {
  uploaded: 'Uploaded',
  analyzed: 'Analyzed',
  edited: 'Edited',
  formatted: 'IEEE Checked',
  ready: 'Ready to Export',
};

const STAGE_TEXT_COLOR: Record<PaperStage, string> = {
  uploaded: 'text-[#4E6A80]',
  analyzed: 'text-[#2476A8]',
  edited: 'text-[#9A6700]',
  formatted: 'text-[#2476A8]',
  ready: 'text-[#16A34A]',
};

export function MyPapersView({
  papers,
  activePaperId,
  onSelectPaper,
  onDeletePaper,
  onClearAll,
  onUploadNew,
}: MyPapersViewProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'analyzed' | 'uploaded'>('all');
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return papers.filter((p) => {
      if (filter === 'analyzed' && !p.analysis) return false;
      if (filter === 'uploaded' && p.analysis) return false;
      if (!q) return true;
      return (
        p.fileName.toLowerCase().includes(q) ||
        p.title.toLowerCase().includes(q) ||
        p.authors.toLowerCase().includes(q)
      );
    });
  }, [papers, query, filter]);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#183247]">
            My Papers
          </h1>
          <p className="text-sm text-[#4E6A80] mt-1">
            Stored privately inside your browser on this device. Open any manuscript to continue editing or remove it anytime.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {papers.length > 0 &&
            (confirmClearAll ? (
              <div className="flex items-center gap-2 text-xs sm:text-sm">
                <span className="text-[#991B1B] font-medium">Delete all?</span>
                <button
                  type="button"
                  onClick={() => {
                    onClearAll();
                    setConfirmClearAll(false);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#DC2626] text-white font-semibold hover:bg-[#B91C1C] cursor-pointer"
                >
                  Yes, clear
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClearAll(false)}
                  className="px-3 py-1.5 rounded-lg border border-[#D6E9F8] bg-white text-[#183247] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClearAll(true)}
                className="px-3.5 py-2 rounded-xl border border-[#D6E9F8] bg-white text-sm font-medium text-[#4E6A80] hover:text-[#B91C1C] hover:border-[#FECACA] transition-colors cursor-pointer whitespace-nowrap"
              >
                Clear All
              </button>
            ))}

          <button
            type="button"
            onClick={onUploadNew}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#2476A8] text-white text-sm font-semibold hover:bg-[#1B5D87] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Upload className="w-4 h-4" />
            <span>Upload Paper</span>
          </button>
        </div>
      </div>

      {papers.length === 0 ? (
        <div className="editikit-card rounded-2xl p-12 text-center">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-[#EAF6FF] text-[#2476A8] flex items-center justify-center mb-4">
            <FileText className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-bold text-[#183247]">No papers saved yet</h2>
          <p className="text-sm text-[#4E6A80] max-w-md mx-auto mt-2 mb-6">
            Upload your first DOCX or PDF research paper (or open a sample manuscript from Home) and it will appear right here automatically.
          </p>
          <button
            type="button"
            onClick={onUploadNew}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#2476A8] text-white text-sm font-semibold hover:bg-[#1B5D87] cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            <span>Upload First Paper</span>
          </button>
        </div>
      ) : (
        <>
          {/* Search and Filter bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-[#4E6A80] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by file name, title, or author..."
                className="w-full pl-10 pr-4 py-2 rounded-xl bg-white border border-[#D6E9F8] text-sm text-[#183247] placeholder:text-[#7D97AB] focus:border-[#2476A8] focus:outline-none"
              />
            </div>

            <div
              className="inline-flex items-center p-1 rounded-xl bg-[#EAF4FC] self-start sm:self-auto"
              role="group"
              aria-label="Filter papers"
            >
              {(
                [
                  { id: 'all', label: `All (${papers.length})` },
                  {
                    id: 'analyzed',
                    label: `Analyzed (${papers.filter((p) => p.analysis).length})`,
                  },
                  {
                    id: 'uploaded',
                    label: `Not Analyzed (${papers.filter((p) => !p.analysis).length})`,
                  },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer tabular-nums ${
                    filter === tab.id
                      ? 'bg-white text-[#183247] shadow-xs'
                      : 'text-[#4E6A80] hover:text-[#183247]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="editikit-card rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E6F2FC] bg-[#F8FCFF] text-xs font-semibold text-[#4E6A80]">
                    <th className="py-3.5 px-5">Manuscript</th>
                    <th className="py-3.5 px-4 text-right whitespace-nowrap">Pages</th>
                    <th className="py-3.5 px-4 text-right whitespace-nowrap">Words</th>
                    <th className="py-3.5 px-4 whitespace-nowrap">Status</th>
                    <th className="py-3.5 px-4 text-right whitespace-nowrap">Score</th>
                    <th className="py-3.5 px-5 text-right whitespace-nowrap">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6F2FC] text-sm">
                  {filtered.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-[#4E6A80]">
                        No papers match your search filter.
                      </td>
                    </tr>
                  ) : (
                    filtered.map((paper) => {
                      const isCurrent = paper.id === activePaperId;
                      return (
                        <tr
                          key={paper.id}
                          className={`transition-colors ${
                            isCurrent ? 'bg-[#F0F8FF]' : 'hover:bg-[#F9FCFF]'
                          }`}
                        >
                          <td className="py-4 px-5 max-w-sm">
                            <div className="font-semibold text-[#183247] truncate">
                              {paper.title}
                            </div>
                            <div className="text-xs text-[#4E6A80] mt-0.5 truncate">
                              {paper.fileName} · {paper.format.toUpperCase()} ·{' '}
                              {paper.figures.length} figs · {paper.tables.length} tables
                              {paper.isSample ? ' · Sample' : ''}
                            </div>
                          </td>
                          <td className="py-4 px-4 text-right tabular-nums text-[#183247] whitespace-nowrap">
                            {paper.pageCount}
                          </td>
                          <td className="py-4 px-4 text-right tabular-nums text-[#4E6A80] whitespace-nowrap">
                            {paper.wordCount.toLocaleString()}
                          </td>
                          <td className="py-4 px-4 whitespace-nowrap">
                            <span
                              className={`text-xs font-semibold ${STAGE_TEXT_COLOR[paper.stage]}`}
                            >
                              {STAGE_LABEL[paper.stage]}
                            </span>
                            <div className="text-[11px] text-[#7D97AB] tabular-nums">
                              {new Date(paper.updatedAt).toLocaleDateString()}
                            </div>
                          </td>
                          <td className="py-4 px-4 text-right tabular-nums whitespace-nowrap">
                            {paper.analysis ? (
                              <span className="font-bold text-[#183247]">
                                {paper.analysis.scores.overall}
                                <span className="text-xs font-normal text-[#7D97AB]">/100</span>
                              </span>
                            ) : (
                              <span className="text-xs text-[#7D97AB]">—</span>
                            )}
                          </td>
                          <td className="py-4 px-5 text-right whitespace-nowrap">
                            {confirmDeleteId === paper.id ? (
                              <span className="inline-flex items-center gap-1.5 text-xs">
                                <button
                                  type="button"
                                  onClick={() => {
                                    onDeletePaper(paper.id);
                                    setConfirmDeleteId(null);
                                  }}
                                  className="px-2.5 py-1 rounded-lg bg-[#DC2626] text-white font-semibold cursor-pointer"
                                >
                                  Delete
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="px-2.5 py-1 rounded-lg border border-[#D6E9F8] text-[#183247] cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => onSelectPaper(paper, 'workspace')}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#EAF6FF] text-[#2476A8] text-xs font-semibold hover:bg-[#D5EEFF] transition-colors cursor-pointer"
                                >
                                  <span>Open</span>
                                  <ArrowRight className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onSelectPaper(paper, 'ieee')}
                                  className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-[#D6E9F8] text-[#4E6A80] hover:text-[#2476A8] hover:bg-[#F5FAFF] cursor-pointer"
                                  title="Open IEEE Formatter"
                                  aria-label={`Open IEEE formatter for ${paper.fileName}`}
                                >
                                  <Columns2 className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(paper.id)}
                                  className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-transparent text-[#7D97AB] hover:text-[#DC2626] hover:bg-[#FEF2F2] cursor-pointer"
                                  title="Delete paper"
                                  aria-label={`Delete ${paper.fileName}`}
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

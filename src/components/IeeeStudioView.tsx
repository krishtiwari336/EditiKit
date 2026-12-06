import { useEffect, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Columns2,
  Download,
  ImagePlus,
  Info,
  ListChecks,
  Loader2,
  SlidersHorizontal,
  Upload,
  Wand2,
} from 'lucide-react';
import type { IeeeCheckItem, IeeeFormatSettings, ResearchPaper } from '../types/paper';
import { DEFAULT_IEEE_SETTINGS } from '../types/paper';
import { downloadExportFile, runIeeeCheckApi } from '../lib/api';
import { FigureTableManager } from './FigureTableManager';

interface IeeeStudioViewProps {
  paper: ResearchPaper | null;
  onUpdatePaper: (updated: ResearchPaper) => void;
  onGoHomeUpload: () => void;
  onNotify: (msg: string, type: 'success' | 'error') => void;
}

function getActiveText(p: ResearchPaper['paragraphs'][number]): string {
  return p.status === 'accepted' || p.status === 'manual' ? p.editedText : p.originalText;
}

export function IeeeStudioView({
  paper,
  onUpdatePaper,
  onGoHomeUpload,
  onNotify,
}: IeeeStudioViewProps) {
  const [rightMode, setRightMode] = useState<'preview' | 'checklist' | 'visuals'>('preview');
  const [checks, setChecks] = useState<IeeeCheckItem[]>(paper?.ieeeChecks ?? []);
  const [keywordsInput, setKeywordsInput] = useState(
    paper ? paper.keywords.join(', ') : ''
  );
  const [downloading, setDownloading] = useState<'docx' | 'pdf' | null>(null);

  useEffect(() => {
    if (!paper) return;
    setKeywordsInput(paper.keywords.join(', '));
  }, [paper?.id]);

  // Refresh real IEEE structural & visual-layout checks whenever settings/content update
  useEffect(() => {
    if (!paper) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const latest = await runIeeeCheckApi(paper);
        if (!cancelled) setChecks(latest);
      } catch {
        // retain prior checks silently if transient
      }
    }, 180);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [
    paper?.id,
    paper?.title,
    paper?.authors,
    paper?.affiliation,
    paper?.abstractText,
    paper?.keywords.length,
    paper?.figures.length,
    paper?.tables.length,
    paper?.references.length,
    paper?.ieeeSettings,
  ]);

  if (!paper) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="editikit-card rounded-2xl p-12 text-center space-y-4">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-[#EAF6FF] text-[#2476A8] flex items-center justify-center">
            <Columns2 className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-bold text-[#183247]">
            IEEE Formatting Assistant
          </h1>
          <p className="text-sm text-[#4E6A80] max-w-md mx-auto">
            Upload a DOCX or PDF paper (or load a sample paper on Home) to preview live two-column IEEE formatting, check layout rules, attach figures, and export.
          </p>
          <button
            type="button"
            onClick={onGoHomeUpload}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#2476A8] text-white text-sm font-semibold hover:bg-[#1B5D87] cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            <span>Upload a Paper</span>
          </button>
        </div>
      </div>
    );
  }

  const s = paper.ieeeSettings;

  const updateSettings = (patch: Partial<IeeeFormatSettings>) => {
    onUpdatePaper({
      ...paper,
      stage: paper.stage === 'uploaded' ? 'formatted' : paper.stage,
      ieeeSettings: { ...s, ...patch },
    });
  };

  const applyAllRecommended = () => {
    updateSettings({
      ...DEFAULT_IEEE_SETTINGS,
      template: s.template,
      paperSize: s.paperSize,
    });
    onNotify('Applied recommended IEEE two-column formatting and layout guards.', 'success');
  };

  const handleAutoFix = (ruleId: string) => {
    if (ruleId === 'ieee-columns') updateSettings({ twoColumn: true });
    else if (ruleId === 'ieee-headings') updateSettings({ romanHeadings: true });
    else if (ruleId === 'ieee-typography') updateSettings({ fontSizePt: 10 });
    else if (ruleId === 'ieee-captions') updateSettings({ standardCaptions: true });
    else if (ruleId === 'ieee-references') updateSettings({ hangingReferences: true });
    else if (ruleId === 'layout-split-tables') updateSettings({ avoidSplitTables: true });
    else if (ruleId === 'layout-caption-attach') updateSettings({ keepCaptionsAttached: true });
    else if (ruleId === 'layout-blank-spaces') updateSettings({ balanceFinalColumns: true });
    else if (ruleId === 'layout-orphan-headings') updateSettings({ preventOrphanHeadings: true });
  };

  const handleExport = async (kind: 'docx' | 'pdf') => {
    setDownloading(kind);
    const base = paper.fileName.replace(/\.(docx|pdf)$/i, '');
    try {
      if (kind === 'docx') {
        await downloadExportFile(
          '/api/papers/export/docx',
          paper,
          `${base}_IEEE_Formatted.docx`,
          { layout: s.twoColumn ? 'ieee-two-column' : 'single-column' }
        );
        onNotify('Downloaded IEEE-formatted DOCX.', 'success');
      } else {
        await downloadExportFile(
          '/api/papers/export/pdf',
          paper,
          `${base}_IEEE_Formatted.pdf`
        );
        onNotify('Downloaded IEEE-formatted PDF.', 'success');
      }
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Export failed.', 'error');
    } finally {
      setDownloading(null);
    }
  };

  const goodCount = checks.filter((c) => c.status === 'good').length;
  const cautionCount = checks.filter((c) => c.status === 'caution').length;
  const issueCount = checks.filter((c) => c.status === 'issue').length;

  const structureChecks = checks.filter((c) => c.group === 'structure');
  const layoutChecks = checks.filter((c) => c.group === 'visual-layout');

  const abstractPara = paper.paragraphs.find((p) => {
    const sec = paper.sections.find((x) => x.id === p.sectionId);
    return sec?.kind === 'abstract';
  });
  const activeAbstract = abstractPara ? getActiveText(abstractPara) : paper.abstractText;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#2476A8] tabular-nums">
            IEEE Formatting Assistant · {goodCount}/{checks.length || 15} checks passing
            {cautionCount > 0 ? ` · ${cautionCount} caution` : ''}
            {issueCount > 0 ? ` · ${issueCount} to fix` : ''}
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#183247] mt-1">
            Format your paper in IEEE style
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            disabled={downloading !== null}
            onClick={() => handleExport('docx')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#2476A8] text-white text-sm font-semibold hover:bg-[#1B5D87] disabled:opacity-60 cursor-pointer whitespace-nowrap"
          >
            {downloading === 'docx' ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Download className="w-4 h-4" />
            )}
            <span>Export IEEE DOCX</span>
          </button>
          <button
            type="button"
            disabled={downloading !== null}
            onClick={() => handleExport('pdf')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FFD166] text-[#183247] text-sm font-bold hover:bg-[#F2BC3D] disabled:opacity-60 cursor-pointer whitespace-nowrap"
          >
            {downloading === 'pdf' ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Download className="w-4 h-4" />
            )}
            <span>Export IEEE PDF</span>
          </button>
        </div>
      </div>

      {/* Honest IEEE affiliation disclaimer */}
      <div className="rounded-xl bg-[#EAF6FF] border border-[#BFE7FF] px-4 py-3 flex items-start gap-2.5 text-xs sm:text-sm text-[#183247]">
        <Info className="w-4 h-4 text-[#2476A8] shrink-0 mt-0.5" />
        <span>
          <strong>Template notice:</strong> Formatting rules follow official IEEE author instructions as a guide, but EDITIKIT is not certified by or affiliated with IEEE. Please verify final layout, headers, and copyright footers against your target IEEE conference or journal template.
        </span>
      </div>

      {/* Two-column Studio Layout */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Controls Sidebar */}
        <aside className="xl:col-span-4 space-y-5">
          {/* Paper Header Details */}
          <div className="editikit-card rounded-2xl p-5 space-y-3.5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#183247]">
                Title & Author Block
              </h2>
              <span className="text-[11px] text-[#7D97AB]">Updates live</span>
            </div>

            <label className="block text-xs">
              <span className="text-[#4E6A80] font-medium">Paper Title (Title Case)</span>
              <input
                type="text"
                value={paper.title}
                onChange={(e) => onUpdatePaper({ ...paper, title: e.target.value })}
                className="mt-1 w-full px-3 py-2 rounded-xl border border-[#D6E9F8] text-sm text-[#183247] focus:border-[#2476A8] focus:outline-none"
              />
            </label>

            <label className="block text-xs">
              <span className="text-[#4E6A80] font-medium">Author Name(s)</span>
              <input
                type="text"
                value={paper.authors}
                onChange={(e) => onUpdatePaper({ ...paper, authors: e.target.value })}
                className="mt-1 w-full px-3 py-2 rounded-xl border border-[#D6E9F8] text-sm text-[#183247] focus:border-[#2476A8] focus:outline-none"
              />
            </label>

            <label className="block text-xs">
              <span className="text-[#4E6A80] font-medium">Department, Institution, City, Country</span>
              <input
                type="text"
                value={paper.affiliation}
                onChange={(e) => onUpdatePaper({ ...paper, affiliation: e.target.value })}
                className="mt-1 w-full px-3 py-2 rounded-xl border border-[#D6E9F8] text-sm text-[#183247] focus:border-[#2476A8] focus:outline-none"
              />
            </label>

            <label className="block text-xs">
              <span className="text-[#4E6A80] font-medium">Contact Email</span>
              <input
                type="email"
                value={paper.authorEmail}
                onChange={(e) => onUpdatePaper({ ...paper, authorEmail: e.target.value })}
                placeholder="author@university.edu"
                className="mt-1 w-full px-3 py-2 rounded-xl border border-[#D6E9F8] text-sm text-[#183247] focus:border-[#2476A8] focus:outline-none"
              />
            </label>

            <label className="block text-xs">
              <span className="text-[#4E6A80] font-medium">Index Terms / Keywords (comma-separated)</span>
              <input
                type="text"
                value={keywordsInput}
                onChange={(e) => {
                  const val = e.target.value;
                  setKeywordsInput(val);
                  const list = val
                    .split(',')
                    .map((k) => k.trim())
                    .filter(Boolean)
                    .slice(0, 12);
                  onUpdatePaper({ ...paper, keywords: list });
                }}
                placeholder="Edge computing, Machine learning, Sensor fusion"
                className="mt-1 w-full px-3 py-2 rounded-xl border border-[#D6E9F8] text-sm text-[#183247] focus:border-[#2476A8] focus:outline-none"
              />
            </label>
          </div>

          {/* Formatting & Layout Guards */}
          <div className="editikit-card rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-[#183247] flex items-center gap-1.5">
                <SlidersHorizontal className="w-4 h-4 text-[#2476A8]" />
                <span>IEEE Style Options</span>
              </h2>
              <button
                type="button"
                onClick={applyAllRecommended}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#2476A8] hover:underline cursor-pointer"
              >
                <Wand2 className="w-3.5 h-3.5" />
                <span>Auto-apply all</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <label className="block">
                <span className="text-[#4E6A80] font-medium">Template</span>
                <select
                  value={s.template}
                  onChange={(e) =>
                    updateSettings({
                      template: e.target.value as IeeeFormatSettings['template'],
                    })
                  }
                  className="mt-1 w-full px-2.5 py-2 rounded-xl border border-[#D6E9F8] bg-white text-[#183247]"
                >
                  <option value="ieee-conference">IEEE Conference</option>
                  <option value="ieee-journal">IEEE Journal</option>
                </select>
              </label>

              <label className="block">
                <span className="text-[#4E6A80] font-medium">Page Size</span>
                <select
                  value={s.paperSize}
                  onChange={(e) =>
                    updateSettings({
                      paperSize: e.target.value as IeeeFormatSettings['paperSize'],
                    })
                  }
                  className="mt-1 w-full px-2.5 py-2 rounded-xl border border-[#D6E9F8] bg-white text-[#183247]"
                >
                  <option value="letter">US Letter</option>
                  <option value="a4">A4</option>
                </select>
              </label>
            </div>

            <div className="divide-y divide-[#EEF6FD] text-xs sm:text-sm">
              {(
                [
                  { key: 'twoColumn', label: 'Two-column IEEE layout' },
                  { key: 'romanHeadings', label: 'Roman numeral headings (I., II.)' },
                  { key: 'standardCaptions', label: 'IEEE captions (Fig. 1. / TABLE I)' },
                  { key: 'hangingReferences', label: 'Hanging-indent [1] references' },
                  { key: 'preventOrphanHeadings', label: 'Prevent orphan column headings' },
                  { key: 'keepCaptionsAttached', label: 'Keep captions attached to visuals' },
                  { key: 'avoidSplitTables', label: 'Keep table rows from splitting' },
                  { key: 'balanceFinalColumns', label: 'Balance final-page columns' },
                ] as const
              ).map((item) => (
                <label
                  key={item.key}
                  className="py-2.5 flex items-center justify-between gap-3 cursor-pointer select-none"
                >
                  <span className="text-[#183247]">{item.label}</span>
                  <input
                    type="checkbox"
                    checked={Boolean(s[item.key])}
                    onChange={(e) =>
                      updateSettings({ [item.key]: e.target.checked })
                    }
                    className="h-4 w-4 rounded accent-[#2476A8]"
                  />
                </label>
              ))}
            </div>
          </div>
        </aside>

        {/* Right Main View: Live Preview / Checklist / Visuals */}
        <div className="xl:col-span-8 space-y-4">
          <div className="inline-flex items-center p-1 rounded-xl bg-[#E7F3FC]">
            <button
              type="button"
              onClick={() => setRightMode('preview')}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold cursor-pointer whitespace-nowrap ${
                rightMode === 'preview'
                  ? 'bg-white text-[#183247] shadow-xs'
                  : 'text-[#4E6A80] hover:text-[#183247]'
              }`}
            >
              <Columns2 className="w-4 h-4 text-[#2476A8]" />
              <span>Live IEEE Preview</span>
            </button>
            <button
              type="button"
              onClick={() => setRightMode('checklist')}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold cursor-pointer whitespace-nowrap tabular-nums ${
                rightMode === 'checklist'
                  ? 'bg-white text-[#183247] shadow-xs'
                  : 'text-[#4E6A80] hover:text-[#183247]'
              }`}
            >
              <ListChecks className="w-4 h-4 text-[#2476A8]" />
              <span>Checklist ({goodCount}/{checks.length || 15})</span>
            </button>
            <button
              type="button"
              onClick={() => setRightMode('visuals')}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold cursor-pointer whitespace-nowrap tabular-nums ${
                rightMode === 'visuals'
                  ? 'bg-white text-[#183247] shadow-xs'
                  : 'text-[#4E6A80] hover:text-[#183247]'
              }`}
            >
              <ImagePlus className="w-4 h-4 text-[#2476A8]" />
              <span>Figures & Tables ({paper.figures.length + paper.tables.length})</span>
            </button>
          </div>

          {rightMode === 'preview' && (
            <div className="rounded-2xl bg-[#E3EFFA] p-4 sm:p-8 overflow-x-auto border border-[#CFE4F6]">
              <article className="editikit-ieee-sheet mx-auto max-w-[780px] min-h-[960px] p-8 sm:p-12 rounded-sm">
                {/* Title & Authors (Full Width) */}
                <header className="text-center mb-6">
                  <h2
                    className="text-[22px] sm:text-[26px] leading-tight font-normal text-black tracking-normal"
                    style={{ fontFamily: '"Times New Roman", Times, Georgia, serif' }}
                  >
                    {paper.title}
                  </h2>
                  <p className="mt-3 text-[12px] text-black">{paper.authors}</p>
                  {paper.affiliation && (
                    <p className="text-[10.5px] italic text-neutral-800 mt-0.5">
                      {paper.affiliation}
                    </p>
                  )}
                  {paper.authorEmail && (
                    <p className="text-[10px] text-neutral-800 mt-0.5">
                      {paper.authorEmail}
                    </p>
                  )}
                </header>

                {/* Two-Column IEEE Body */}
                <div
                  className={
                    s.twoColumn
                      ? 'editikit-ieee-columns text-[11px] leading-[1.38]'
                      : 'text-[12px] leading-[1.55] space-y-2'
                  }
                >
                  {activeAbstract && (
                    <p className="text-justify mb-2.5 text-[10px] font-bold">
                      <em className="italic">Abstract—</em>
                      {activeAbstract}
                    </p>
                  )}

                  {paper.keywords.length > 0 && (
                    <p className="text-justify mb-4 text-[10px] font-bold">
                      <em className="italic">Index Terms—</em>
                      {paper.keywords.join(', ')}.
                    </p>
                  )}

                  {paper.sections.map((sec) => {
                    if (
                      sec.kind === 'abstract' ||
                      sec.kind === 'keywords' ||
                      sec.kind === 'references'
                    ) {
                      return null;
                    }
                    const headingText = s.romanHeadings ? sec.ieeeHeading : sec.heading;
                    const secParas = paper.paragraphs.filter(
                      (p) => p.sectionId === sec.id
                    );
                    const secTables = paper.tables.filter(
                      (t) => t.sectionId === sec.id
                    );
                    const secFigs = paper.figures.filter(
                      (f) => f.sectionId === sec.id
                    );
                    const secEqs = paper.equations.filter(
                      (e) => e.sectionId === sec.id && e.source === 'extracted'
                    );

                    return (
                      <div key={sec.id} className="mb-3">
                        <h3
                          className={`break-after-avoid mt-3 mb-1.5 text-[11px] text-black ${
                            sec.level === 1
                              ? 'text-center font-bold tracking-wide'
                              : 'text-left italic font-normal'
                          }`}
                          style={{ fontFamily: '"Times New Roman", Times, Georgia, serif' }}
                        >
                          {headingText}
                        </h3>

                        {secParas.map((p) => (
                          <p
                            key={p.id}
                            className="text-justify indent-4 mb-1.5 text-black"
                          >
                            {getActiveText(p)}
                          </p>
                        ))}

                        {secEqs.map((eq) => (
                          <div
                            key={eq.id}
                            className="my-2 flex items-center justify-between text-[10.5px] italic px-2"
                          >
                            <span className="mx-auto">{eq.expression}</span>
                            <span className="not-italic">({eq.number})</span>
                          </div>
                        ))}

                        {/* Tables (Caption ABOVE) */}
                        {secTables.map((tbl) => (
                          <figure
                            key={tbl.id}
                            className="my-3 break-inside-avoid"
                            style={
                              tbl.placement === 'full-width' && s.twoColumn
                                ? { columnSpan: 'all' }
                                : undefined
                            }
                          >
                            <figcaption className="text-center text-[9px] mb-1 leading-tight">
                              <div className="font-bold">
                                {s.standardCaptions
                                  ? tbl.label.toUpperCase()
                                  : tbl.label}
                              </div>
                              <div>
                                {s.standardCaptions
                                  ? tbl.caption.toUpperCase()
                                  : tbl.caption}
                              </div>
                            </figcaption>
                            <table className="w-full text-[8.5px] border-t border-b border-black border-collapse">
                              <thead>
                                <tr className="border-b border-black">
                                  {tbl.headers.map((h, i) => (
                                    <th
                                      key={i}
                                      className="py-1 px-1.5 font-bold text-left"
                                    >
                                      {h}
                                    </th>
                                  ))}
                                </tr>
                              </thead>
                              <tbody>
                                {tbl.rows.map((row, rIdx) => (
                                  <tr key={rIdx}>
                                    {row.map((cell, cIdx) => (
                                      <td key={cIdx} className="py-0.5 px-1.5">
                                        {cell}
                                      </td>
                                    ))}
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </figure>
                        ))}

                        {/* Figures (Caption BELOW) */}
                        {secFigs.map((fig) => (
                          <figure
                            key={fig.id}
                            className="my-3 break-inside-avoid text-center"
                            style={
                              fig.placement === 'full-width' && s.twoColumn
                                ? { columnSpan: 'all' }
                                : undefined
                            }
                          >
                            <img
                              src={fig.dataUrl}
                              alt={`${fig.label}. ${fig.caption}`}
                              referrerPolicy="no-referrer"
                              className="mx-auto max-h-52 object-contain"
                            />
                            <figcaption className="mt-1 text-[9px] text-neutral-900">
                              {fig.label}. {fig.caption}
                            </figcaption>
                          </figure>
                        ))}
                      </div>
                    );
                  })}

                  {/* References */}
                  {paper.references.length > 0 && (
                    <div className="mt-4">
                      <h3
                        className="text-center font-bold text-[10.5px] tracking-wide mb-1.5 break-after-avoid"
                        style={{ fontFamily: '"Times New Roman", Times, Georgia, serif' }}
                      >
                        REFERENCES
                      </h3>
                      <ol className="space-y-1 text-[9px] leading-[1.3] text-justify">
                        {paper.references.map((ref, idx) => (
                          <li
                            key={idx}
                            className={s.hangingReferences ? 'pl-5 -indent-5' : ''}
                          >
                            <span className="mr-1">[{idx + 1}]</span>
                            {ref}
                          </li>
                        ))}
                      </ol>
                    </div>
                  )}
                </div>
              </article>
            </div>
          )}

          {rightMode === 'checklist' && (
            <div className="space-y-5">
              {[
                {
                  title: 'IEEE Structure & Formatting Checks (9 rules)',
                  subtitle: 'Based on IEEE conference & journal author guidelines.',
                  list: structureChecks,
                },
                {
                  title: 'Visual Layout & Column Checks (6 rules)',
                  subtitle: 'Guards against split tables, detached captions, orphan headings, and blank gaps.',
                  list: layoutChecks,
                },
              ].map((group) => (
                <div key={group.title} className="editikit-card rounded-2xl overflow-hidden">
                  <div className="px-6 py-4 bg-[#F8FCFF] border-b border-[#E6F2FC]">
                    <h3 className="text-sm sm:text-base font-bold text-[#183247]">
                      {group.title}
                    </h3>
                    <p className="text-xs text-[#4E6A80]">{group.subtitle}</p>
                  </div>
                  <div className="divide-y divide-[#E6F2FC]">
                    {group.list.map((item) => {
                      const isGood = item.status === 'good';
                      const isCaution = item.status === 'caution';
                      return (
                        <div
                          key={item.id}
                          className="p-5 flex items-start justify-between gap-4"
                        >
                          <div className="flex items-start gap-3">
                            {isGood ? (
                              <CheckCircle2 className="w-5 h-5 text-[#16A34A] shrink-0 mt-0.5" />
                            ) : isCaution ? (
                              <AlertTriangle className="w-5 h-5 text-[#D97706] shrink-0 mt-0.5" />
                            ) : (
                              <AlertCircle className="w-5 h-5 text-[#DC2626] shrink-0 mt-0.5" />
                            )}
                            <div>
                              <p className="text-sm font-bold text-[#183247]">
                                {item.rule}
                              </p>
                              <p className="text-xs sm:text-sm text-[#4E6A80] mt-0.5">
                                {item.detail}
                              </p>
                              {!isGood && (
                                <p className="text-xs text-[#2476A8] mt-1">
                                  <strong>Recommendation:</strong> {item.recommendation}
                                </p>
                              )}
                            </div>
                          </div>
                          {item.autoFixable && !isGood && (
                            <button
                              type="button"
                              onClick={() => handleAutoFix(item.id)}
                              className="px-3 py-1.5 rounded-lg bg-[#EAF6FF] text-[#2476A8] text-xs font-semibold hover:bg-[#D5EEFF] whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              Auto-fix
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          {rightMode === 'visuals' && (
            <div className="editikit-card rounded-2xl p-6">
              <FigureTableManager paper={paper} onUpdatePaper={onUpdatePaper} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

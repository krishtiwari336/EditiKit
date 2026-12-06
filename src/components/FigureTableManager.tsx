import { useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import {
  AlertTriangle,
  ImagePlus,
  Plus,
  Sigma,
  Table2,
  Trash2,
} from 'lucide-react';
import type {
  PaperFigure,
  PaperTable,
  ResearchPaper,
} from '../types/paper';

interface FigureTableManagerProps {
  paper: ResearchPaper;
  onUpdatePaper: (updated: ResearchPaper) => void;
}

const MAX_CLIENT_IMG_BYTES = 3 * 1024 * 1024;
const ALLOWED_MIME = new Set(['image/png', 'image/jpeg', 'image/webp']);

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

function toRoman(n: number): string {
  return ROMAN[n - 1] ?? String(n);
}

export function FigureTableManager({ paper, onUpdatePaper }: FigureTableManagerProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [imgError, setImgError] = useState<string | null>(null);
  const [newTableOpen, setNewTableOpen] = useState(false);
  const [tableCaption, setTableCaption] = useState('');
  const [tableHeadersText, setTableHeadersText] = useState('Method, Accuracy (%), Latency (ms)');
  const [tableRowsText, setTableRowsText] = useState(
    'Baseline, 84.5, 19.2\nProposed Model, 91.4, 11.8'
  );
  const [tableSectionId, setTableSectionId] = useState(
    paper.sections.find((s) => s.kind === 'body')?.id ?? paper.sections[0]?.id ?? ''
  );

  const bodySections = paper.sections.filter(
    (s) => s.kind !== 'references' && s.kind !== 'keywords'
  );

  const defaultSectionId =
    bodySections.find((s) => s.kind === 'body')?.id ?? paper.sections[0]?.id ?? '';

  const handleImageUpload = (e: ChangeEvent<HTMLInputElement>) => {
    setImgError(null);
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!ALLOWED_MIME.has(file.type)) {
      setImgError(
        'Please upload a PNG, JPEG, or WebP image (diagrams, charts, flowcharts, or screenshots). SVG files are blocked for security.'
      );
      return;
    }
    if (file.size > MAX_CLIENT_IMG_BYTES) {
      setImgError('This image is larger than 3 MB. Please use a compressed PNG or JPEG.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl.startsWith(`data:${file.type};base64,`)) {
        setImgError('Could not safely read this image file.');
        return;
      }
      const nextNum = paper.figures.length + 1;
      const newFig: PaperFigure = {
        id: `fig-${Date.now().toString(36)}`,
        label: `Fig. ${nextNum}`,
        caption: file.name.replace(/\.(png|jpe?g|webp)$/i, '').replace(/[_-]+/g, ' '),
        dataUrl,
        mimeType: file.type as PaperFigure['mimeType'],
        sectionId: defaultSectionId,
        placement: 'top',
        source: 'user-uploaded',
        fileName: file.name,
      };
      onUpdatePaper({
        ...paper,
        figures: [...paper.figures, newFig],
      });
    };
    reader.onerror = () => setImgError('Failed to read the selected image.');
    reader.readAsDataURL(file);
  };

  const updateFigure = (id: string, patch: Partial<PaperFigure>) => {
    onUpdatePaper({
      ...paper,
      figures: paper.figures.map((f) => (f.id === id ? { ...f, ...patch } : f)),
    });
  };

  const removeFigure = (id: string) => {
    const remaining = paper.figures
      .filter((f) => f.id !== id)
      .map((f, idx) => ({ ...f, label: `Fig. ${idx + 1}` }));
    onUpdatePaper({ ...paper, figures: remaining });
  };

  const handleAddTable = () => {
    const headers = tableHeadersText
      .split(',')
      .map((h) => h.trim())
      .filter(Boolean);
    if (headers.length < 2) return;
    const rows = tableRowsText
      .split(/\r?\n/)
      .map((line) => line.split(',').map((c) => c.trim()))
      .filter((r) => r.some((c) => c.length > 0))
      .map((r) => {
        const copy = [...r];
        while (copy.length < headers.length) copy.push('');
        return copy.slice(0, headers.length);
      });

    const nextNum = paper.tables.length + 1;
    const tbl: PaperTable = {
      id: `tbl-${Date.now().toString(36)}`,
      label: `TABLE ${toRoman(nextNum)}`,
      caption: tableCaption.trim() || `Experimental Comparison Summary ${nextNum}`,
      headers,
      rows: rows.length > 0 ? rows : [headers.map(() => '—')],
      sectionId: tableSectionId || defaultSectionId,
      placement: headers.length >= 5 ? 'full-width' : 'top',
      source: 'user-added',
    };

    onUpdatePaper({
      ...paper,
      tables: [...paper.tables, tbl],
    });
    setTableCaption('');
    setNewTableOpen(false);
  };

  const updateTable = (id: string, patch: Partial<PaperTable>) => {
    onUpdatePaper({
      ...paper,
      tables: paper.tables.map((t) => (t.id === id ? { ...t, ...patch } : t)),
    });
  };

  const removeTable = (id: string) => {
    const remaining = paper.tables
      .filter((t) => t.id !== id)
      .map((t, idx) => ({ ...t, label: `TABLE ${toRoman(idx + 1)}` }));
    onUpdatePaper({ ...paper, tables: remaining });
  };

  return (
    <div className="space-y-8">
      {/* Figures Section */}
      <div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-base font-bold text-[#183247]">
              Figures, Diagrams & Screenshots ({paper.figures.length})
            </h3>
            <p className="text-xs sm:text-sm text-[#4E6A80]">
              Your original images stay untouched at full resolution. EDITIKIT never replaces your figure with an invented image.
            </p>
          </div>
          <div>
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleImageUpload}
              className="sr-only"
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#EAF6FF] text-[#2476A8] text-xs sm:text-sm font-semibold hover:bg-[#D5EEFF] transition-colors cursor-pointer whitespace-nowrap"
            >
              <ImagePlus className="w-4 h-4" />
              <span>Insert Figure / Diagram</span>
            </button>
          </div>
        </div>

        {imgError && (
          <div className="mb-4 rounded-xl bg-[#FEF2F2] border border-[#FECACA] px-4 py-2.5 text-xs sm:text-sm text-[#991B1B]">
            {imgError}
          </div>
        )}

        {paper.figures.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#BFE7FF] bg-[#F8FCFF] p-6 text-center text-sm text-[#4E6A80]">
            No embedded figures loaded yet. Upload research diagrams, flowcharts, graphs, or screenshots (PNG/JPEG recommended for DOCX & PDF export).
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {paper.figures.map((fig) => (
              <div
                key={fig.id}
                className="rounded-xl border border-[#D6E9F8] bg-white p-4 flex flex-col gap-3"
              >
                <div className="w-full h-44 rounded-lg bg-[#F5FAFF] overflow-hidden flex items-center justify-center p-2">
                  <img
                    src={fig.dataUrl}
                    alt={`${fig.label}: ${fig.caption}`}
                    referrerPolicy="no-referrer"
                    className="max-h-full max-w-full object-contain rounded"
                  />
                </div>
                <div className="flex items-center justify-between text-xs text-[#4E6A80]">
                  <span className="font-bold text-[#183247]">
                    {fig.label} · {fig.source === 'extracted' ? 'Extracted from file' : 'Uploaded'}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeFigure(fig.id)}
                    className="inline-flex items-center gap-1 text-[#B91C1C] hover:underline cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove</span>
                  </button>
                </div>

                {fig.mimeType === 'image/webp' && (
                  <p className="text-[11px] text-[#B45309] flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    <span>WebP displays here; use PNG or JPG to embed directly inside DOCX/PDF exports.</span>
                  </p>
                )}

                <label className="block text-xs">
                  <span className="text-[#4E6A80] font-medium">IEEE Caption (placed below figure)</span>
                  <input
                    type="text"
                    value={fig.caption}
                    onChange={(e) => updateFigure(fig.id, { caption: e.target.value })}
                    className="mt-1 w-full px-3 py-1.5 rounded-lg border border-[#D6E9F8] text-sm text-[#183247] focus:border-[#2476A8] focus:outline-none"
                  />
                </label>

                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <label className="block">
                    <span className="text-[#4E6A80] font-medium">Attach to Section</span>
                    <select
                      value={fig.sectionId}
                      onChange={(e) => updateFigure(fig.id, { sectionId: e.target.value })}
                      className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-[#D6E9F8] bg-white text-[#183247]"
                    >
                      {bodySections.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.heading}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block">
                    <span className="text-[#4E6A80] font-medium">Column Placement</span>
                    <select
                      value={fig.placement}
                      onChange={(e) =>
                        updateFigure(fig.id, {
                          placement: e.target.value as PaperFigure['placement'],
                        })
                      }
                      className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-[#D6E9F8] bg-white text-[#183247]"
                    >
                      <option value="top">Top of column</option>
                      <option value="bottom">Bottom of column</option>
                      <option value="inline">Inline near text</option>
                      <option value="full-width">Full-width span</option>
                    </select>
                  </label>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Tables Section */}
      <div className="pt-6 border-t border-[#E6F2FC]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-base font-bold text-[#183247]">
              Tables ({paper.tables.length})
            </h3>
            <p className="text-xs sm:text-sm text-[#4E6A80]">
              IEEE table captions appear centered above the table in Roman numerals (TABLE I, TABLE II).
            </p>
          </div>
          <button
            type="button"
            onClick={() => setNewTableOpen((v) => !v)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#FFF6DC] text-[#6D4800] text-xs sm:text-sm font-semibold hover:bg-[#FFEAA8] transition-colors cursor-pointer whitespace-nowrap self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            <span>{newTableOpen ? 'Cancel' : 'Add Table'}</span>
          </button>
        </div>

        {newTableOpen && (
          <div className="mb-4 rounded-xl border border-[#FFD166] bg-[#FFFDF5] p-4 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block text-xs">
                <span className="font-semibold text-[#183247]">Table Title / Caption</span>
                <input
                  type="text"
                  value={tableCaption}
                  onChange={(e) => setTableCaption(e.target.value)}
                  placeholder="e.g., Comparison of Classification Accuracy"
                  className="mt-1 w-full px-3 py-1.5 rounded-lg border border-[#D6E9F8] bg-white text-sm text-[#183247]"
                />
              </label>
              <label className="block text-xs">
                <span className="font-semibold text-[#183247]">Target Section</span>
                <select
                  value={tableSectionId}
                  onChange={(e) => setTableSectionId(e.target.value)}
                  className="mt-1 w-full px-3 py-1.5 rounded-lg border border-[#D6E9F8] bg-white text-sm text-[#183247]"
                >
                  {bodySections.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.heading}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <label className="block text-xs">
              <span className="font-semibold text-[#183247]">Column Headers (comma-separated)</span>
              <input
                type="text"
                value={tableHeadersText}
                onChange={(e) => setTableHeadersText(e.target.value)}
                className="mt-1 w-full px-3 py-1.5 rounded-lg border border-[#D6E9F8] bg-white text-sm font-mono text-[#183247]"
              />
            </label>
            <label className="block text-xs">
              <span className="font-semibold text-[#183247]">Rows (one row per line, comma-separated)</span>
              <textarea
                rows={3}
                value={tableRowsText}
                onChange={(e) => setTableRowsText(e.target.value)}
                className="mt-1 w-full px-3 py-1.5 rounded-lg border border-[#D6E9F8] bg-white text-sm font-mono text-[#183247]"
              />
            </label>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleAddTable}
                className="px-4 py-2 rounded-xl bg-[#2476A8] text-white text-xs sm:text-sm font-semibold hover:bg-[#1B5D87] cursor-pointer"
              >
                Insert Table into Paper
              </button>
            </div>
          </div>
        )}

        {paper.tables.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#BFE7FF] bg-[#F8FCFF] p-5 text-center text-sm text-[#4E6A80]">
            No structured tables attached yet.
          </div>
        ) : (
          <div className="space-y-4">
            {paper.tables.map((tbl) => {
              const isWide = tbl.headers.length >= 5 && tbl.placement !== 'full-width';
              return (
                <div
                  key={tbl.id}
                  className="rounded-xl border border-[#D6E9F8] bg-white p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-bold text-[#183247]">
                      <Table2 className="w-4 h-4 text-[#2476A8]" />
                      <span>
                        {tbl.label} · {tbl.headers.length} columns · {tbl.rows.length} rows
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => removeTable(tbl.id)}
                      className="text-[#B91C1C] hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>
                  </div>

                  {isWide && (
                    <div className="text-xs text-[#B45309] bg-[#FFF8E6] rounded-lg px-3 py-2 flex items-center justify-between gap-2">
                      <span>
                        Layout tip: {tbl.headers.length} columns may feel cramped in one IEEE column.
                      </span>
                      <button
                        type="button"
                        onClick={() => updateTable(tbl.id, { placement: 'full-width' })}
                        className="font-semibold underline whitespace-nowrap cursor-pointer"
                      >
                        Switch to Full-Width
                      </button>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                    <label className="sm:col-span-1 block">
                      <span className="text-[#4E6A80] font-medium">Caption</span>
                      <input
                        type="text"
                        value={tbl.caption}
                        onChange={(e) => updateTable(tbl.id, { caption: e.target.value })}
                        className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-[#D6E9F8] text-[#183247]"
                      />
                    </label>
                    <label className="block">
                      <span className="text-[#4E6A80] font-medium">Section</span>
                      <select
                        value={tbl.sectionId}
                        onChange={(e) => updateTable(tbl.id, { sectionId: e.target.value })}
                        className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-[#D6E9F8] bg-white text-[#183247]"
                      >
                        {bodySections.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.heading}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="block">
                      <span className="text-[#4E6A80] font-medium">Width / Placement</span>
                      <select
                        value={tbl.placement}
                        onChange={(e) =>
                          updateTable(tbl.id, {
                            placement: e.target.value as PaperTable['placement'],
                          })
                        }
                        className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-[#D6E9F8] bg-white text-[#183247]"
                      >
                        <option value="top">Single column · Top</option>
                        <option value="bottom">Single column · Bottom</option>
                        <option value="full-width">Full-width span (2 cols)</option>
                      </select>
                    </label>
                  </div>

                  <div className="overflow-x-auto border-t border-b border-[#183247]/20">
                    <table className="w-full text-xs text-left tabular-nums">
                      <thead>
                        <tr className="border-b border-[#D6E9F8] bg-[#F8FCFF]">
                          {tbl.headers.map((h, i) => (
                            <th key={i} className="py-2 px-3 font-semibold text-[#183247]">
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EEF6FD]">
                        {tbl.rows.map((r, rIdx) => (
                          <tr key={rIdx}>
                            {r.map((cell, cIdx) => (
                              <td key={cIdx} className="py-1.5 px-3 text-[#4E6A80]">
                                {cell}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Tracked Equations */}
      {paper.equations.length > 0 && (
        <div className="pt-6 border-t border-[#E6F2FC]">
          <h3 className="text-base font-bold text-[#183247] flex items-center gap-2 mb-3">
            <Sigma className="w-4 h-4 text-[#2476A8]" />
            <span>Tracked Equations ({paper.equations.length})</span>
          </h3>
          <div className="space-y-2">
            {paper.equations.map((eq) => (
              <div
                key={eq.id}
                className="flex items-center justify-between gap-4 px-4 py-2.5 rounded-xl bg-[#F5FAFF] border border-[#DCEEFB] text-sm"
              >
                <code className="font-mono text-[#183247] break-all">{eq.expression}</code>
                <span className="font-mono text-xs text-[#4E6A80] shrink-0 tabular-nums">
                  ({eq.number})
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

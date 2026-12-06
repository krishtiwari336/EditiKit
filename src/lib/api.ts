import type {
  AnalysisReport,
  IeeeCheckItem,
  IntegrityReport,
  ResearchPaper,
} from '../types/paper';

export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

async function parseJsonOrThrow<T>(res: Response): Promise<T> {
  let payload: Record<string, unknown> = {};
  try {
    payload = (await res.json()) as Record<string, unknown>;
  } catch {
    // non-json error
  }
  if (!res.ok) {
    const msg =
      typeof payload.error === 'string'
        ? payload.error
        : `Request failed (${res.status}). Please try again.`;
    const code = typeof payload.code === 'string' ? payload.code : undefined;
    throw new ApiError(msg, res.status, code);
  }
  return payload as T;
}

export async function uploadAndParsePaper(file: File): Promise<ResearchPaper> {
  const formData = new FormData();
  formData.append('file', file);
  const res = await fetch('/api/papers/parse', {
    method: 'POST',
    body: formData,
  });
  const data = await parseJsonOrThrow<{ paper: ResearchPaper }>(res);
  return data.paper;
}

export async function fetchSamplePaper(variant: 'short' | 'long'): Promise<ResearchPaper> {
  const res = await fetch(`/api/sample/${variant}`);
  const data = await parseJsonOrThrow<{ paper: ResearchPaper }>(res);
  return data.paper;
}

export async function analyzePaperApi(
  paper: ResearchPaper,
  isPremiumDemo: boolean
): Promise<{ analysis: AnalysisReport; ieeeChecks: IeeeCheckItem[] }> {
  const res = await fetch('/api/papers/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ paper, isPremiumDemo }),
  });
  return parseJsonOrThrow(res);
}

export interface EditSuggestionDto {
  id: string;
  editedText: string;
  changeSummary: string;
  changeCategories: string[];
  preservationNote: string;
}

export async function generateEditsApi(
  paper: ResearchPaper,
  isPremiumDemo: boolean,
  paragraphIds?: string[]
): Promise<{
  suggestions: EditSuggestionDto[];
  truncatedForFree: boolean;
  processedCount: number;
  totalCount: number;
}> {
  const res = await fetch('/api/papers/edit', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ paper, isPremiumDemo, paragraphIds }),
  });
  return parseJsonOrThrow(res);
}

export async function runIeeeCheckApi(paper: ResearchPaper): Promise<IeeeCheckItem[]> {
  const res = await fetch('/api/papers/ieee-check', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ paper }),
  });
  const data = await parseJsonOrThrow<{ ieeeChecks: IeeeCheckItem[] }>(res);
  return data.ieeeChecks;
}

export async function runIntegrityCheckApi(
  paper: ResearchPaper,
  deepSemantic = false
): Promise<IntegrityReport> {
  const res = await fetch('/api/papers/integrity-check', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ paper, deepSemantic }),
  });
  const data = await parseJsonOrThrow<{ integrity: IntegrityReport }>(res);
  return data.integrity;
}

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export async function downloadExportFile(
  endpoint: '/api/papers/export/docx' | '/api/papers/export/pdf' | '/api/papers/export/report',
  paper: ResearchPaper,
  fallbackName: string,
  extra?: Record<string, unknown>
): Promise<void> {
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ paper, ...extra }),
  });
  if (!res.ok) {
    let msg = 'Could not generate download file.';
    try {
      const json = (await res.json()) as { error?: string };
      if (json.error) msg = json.error;
    } catch {
      // ignore
    }
    throw new ApiError(msg, res.status);
  }
  const blob = await res.blob();
  const cd = res.headers.get('Content-Disposition') ?? '';
  const match = cd.match(/filename="([^"]+)"/);
  triggerBlobDownload(blob, match ? match[1] : fallbackName);
}

export function downloadComparisonSheet(paper: ResearchPaper): void {
  const sectionMap = new Map(paper.sections.map((s) => [s.id, s.heading]));
  const lines: string[] = [
    '====================================================================',
    'EDITIKIT — ORIGINAL VS. EDITED COMPARISON SHEET',
    'Research Refined. Meaning Preserved.',
    '====================================================================',
    `Title: ${paper.title}`,
    `Authors: ${paper.authors}`,
    `File: ${paper.fileName} (${paper.pageCount} pages)`,
    `Generated: ${new Date().toLocaleString()}`,
    '',
  ];

  paper.paragraphs.forEach((p, idx) => {
    const sec = sectionMap.get(p.sectionId) ?? 'Body';
    const active = p.status === 'accepted' || p.status === 'manual' ? p.editedText : p.originalText;
    const statusLabel =
      p.status === 'accepted'
        ? 'ACCEPTED EDIT'
        : p.status === 'manual'
        ? 'MANUALLY EDITED'
        : p.status === 'rejected'
        ? 'KEPT ORIGINAL (REJECTED)'
        : p.status === 'suggested'
        ? 'PENDING REVIEW (ORIGINAL ACTIVE)'
        : 'UNCHANGED';

    lines.push(`--- Paragraph ${idx + 1} [${sec}] · ${statusLabel} ---`);
    lines.push('ORIGINAL:');
    lines.push(p.originalText);
    lines.push('');
    lines.push('ACTIVE / EDITED:');
    lines.push(active);
    if (p.changeSummary) {
      lines.push(`Note: ${p.changeSummary}`);
    }
    lines.push('');
  });

  const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
  const base = paper.fileName.replace(/\.(docx|pdf)$/i, '');
  triggerBlobDownload(blob, `${base}_Comparison.txt`);
}

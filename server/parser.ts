import crypto from 'node:crypto';
import mammoth from 'mammoth';
import JSZip from 'jszip';
import { extractText, getDocumentProxy } from 'unpdf';
import type {
  PaperEquation,
  PaperFigure,
  PaperFormat,
  PaperParagraph,
  PaperSection,
  PaperTable,
  ResearchPaper,
} from '../src/types/paper.ts';
import { DEFAULT_IEEE_SETTINGS } from '../src/types/paper.ts';

const MAX_IMAGE_BYTES = 3 * 1024 * 1024; // 3 MB per extracted image
const MAX_EXTRACTED_IMAGES = 16;

const ROMAN_NUMERALS = [
  'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X',
  'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX',
];

export function toRoman(num: number): string {
  if (num >= 1 && num <= ROMAN_NUMERALS.length) {
    return ROMAN_NUMERALS[num - 1];
  }
  return String(num);
}

export function validateMagicBytes(buffer: Buffer, format: PaperFormat): boolean {
  if (buffer.length < 5) return false;
  if (format === 'pdf') {
    return buffer.subarray(0, 5).toString('ascii') === '%PDF-';
  }
  // DOCX is a ZIP container: PK\x03\x04
  return (
    buffer[0] === 0x50 &&
    buffer[1] === 0x4b &&
    (buffer[2] === 0x03 || buffer[2] === 0x05) &&
    (buffer[3] === 0x04 || buffer[3] === 0x06)
  );
}

export function sanitizeFileName(name: string): string {
  const base = name.split(/[/\\]/).pop() ?? 'paper';
  const cleaned = base.replace(/[^a-zA-Z0-9._ -]/g, '_').trim();
  return cleaned.slice(0, 120) || 'research_paper';
}

function countWords(text: string): number {
  const tokens = text.trim().split(/\s+/).filter(Boolean);
  return tokens.length;
}

function classifyHeading(heading: string): PaperSection['kind'] {
  const lower = heading.toLowerCase().trim();
  if (/^abstract\b/.test(lower)) return 'abstract';
  if (/^(index terms|keywords|key words)\b/.test(lower)) return 'keywords';
  if (/^(references|bibliography|works cited)\b/.test(lower)) return 'references';
  if (/^(conclusion|conclusions|summary and conclusion|concluding remarks)\b/.test(lower)) return 'conclusion';
  if (/^(acknowledg(e)?ment|acknowledg(e)?ments|funding)\b/.test(lower)) return 'acknowledgment';
  return 'body';
}

function stripLeadingNumbering(heading: string): string {
  return heading
    .replace(/^(?:[IVXLC]+|\d+(?:\.\d+)*|[A-Z])[\.\)\-:]\s+/i, '')
    .trim();
}

export function formatIeeeHeading(heading: string, romanIndex: number, kind: PaperSection['kind']): string {
  const clean = stripLeadingNumbering(heading) || heading.trim();
  if (kind === 'abstract') return 'Abstract';
  if (kind === 'keywords') return 'Index Terms';
  if (kind === 'references') return 'REFERENCES';
  if (kind === 'acknowledgment') return 'ACKNOWLEDGMENT';
  return `${toRoman(romanIndex)}. ${clean.toUpperCase()}`;
}

function looksLikeHeading(line: string): { isHeading: boolean; level: 1 | 2 } {
  const trimmed = line.trim();
  if (!trimmed || trimmed.length > 95 || trimmed.length < 3) {
    return { isHeading: false, level: 1 };
  }
  if (/[.!?;,]$/.test(trimmed) && !/^(abstract|keywords|index terms)[.:]$/i.test(trimmed)) {
    return { isHeading: false, level: 1 };
  }
  // Known standard academic headings
  if (
    /^(abstract|index terms|keywords|introduction|background|related work|literature review|methodology|materials and methods|methods|proposed system|system architecture|proposed method|experimental setup|experiments|implementation|results|results and discussion|discussion|evaluation|limitations|future work|conclusion|conclusions|acknowledgments?|references|bibliography)$/i.test(
      trimmed.replace(/[:.]$/, '')
    )
  ) {
    return { isHeading: true, level: 1 };
  }
  // Numbered Roman heading: "I. INTRODUCTION" or "II. Related Work"
  if (/^[IVX]+\.\s+[A-Za-z][A-Za-z0-9 &,\-/()]{2,70}$/.test(trimmed)) {
    return { isHeading: true, level: 1 };
  }
  // Numbered Arabic heading: "1. Introduction" or "1 Introduction"
  if (/^\d{1,2}\.?\s+[A-Z][A-Za-z0-9 &,\-/()]{2,70}$/.test(trimmed) && countWords(trimmed) <= 10) {
    return { isHeading: true, level: 1 };
  }
  // Subheading: "2.1 Dataset" or "A. Preprocessing"
  if (/^(?:\d{1,2}\.\d{1,2}\.?|[A-Z]\.)\s+[A-Za-z][A-Za-z0-9 &,\-/()]{2,70}$/.test(trimmed) && countWords(trimmed) <= 10) {
    return { isHeading: true, level: 2 };
  }
  // All-caps short heading
  if (
    trimmed === trimmed.toUpperCase() &&
    /[A-Z]{3,}/.test(trimmed) &&
    countWords(trimmed) <= 7 &&
    !/^(FIG|TABLE|EQ)\b/.test(trimmed) &&
    !/^\[\d+\]/.test(trimmed)
  ) {
    return { isHeading: true, level: 1 };
  }
  return { isHeading: false, level: 1 };
}

function detectEquationsInText(
  paragraphs: PaperParagraph[],
  existingEquations: PaperEquation[]
): PaperEquation[] {
  const equations = [...existingEquations];
  let eqNum = equations.length + 1;
  const seen = new Set(equations.map((e) => e.expression.trim()));

  for (const p of paragraphs) {
    const text = p.originalText.trim();
    // Standalone equation line like "E = mc^2 (1)" or "y_i = \sum w_i x_i + b"
    const hasMathOperator = /[=≈≤≥∑∫√±×÷∂∇αβγδεθλμσπω]/.test(text);
    const hasEquationTag = /\(\d{1,2}\)\s*$/.test(text);
    if (hasMathOperator && (hasEquationTag || (text.length < 110 && /[a-zA-Z]\s*=\s*[^=]/.test(text) && countWords(text) <= 16))) {
      const cleaned = text.replace(/\(\d{1,2}\)\s*$/, '').trim();
      if (cleaned.length >= 5 && !seen.has(cleaned)) {
        seen.add(cleaned);
        equations.push({
          id: `eq-${crypto.randomUUID().slice(0, 8)}`,
          number: eqNum++,
          expression: cleaned,
          sectionId: p.sectionId,
          source: 'inline-detected',
        });
      }
    }
  }
  return equations;
}

function decodeXmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/\s+/g, ' ')
    .trim();
}

function extractXmlTables(documentXml: string, defaultSectionId: string): PaperTable[] {
  const tables: PaperTable[] = [];
  const tableMatches = documentXml.match(/<w:tbl\b[\s\S]*?<\/w:tbl>/g) ?? [];
  let idx = 1;

  for (const tblXml of tableMatches) {
    const rowMatches = tblXml.match(/<w:tr\b[\s\S]*?<\/w:tr>/g) ?? [];
    const matrix: string[][] = [];
    for (const rowXml of rowMatches) {
      const cellMatches = rowXml.match(/<w:tc\b[\s\S]*?<\/w:tc>/g) ?? [];
      const rowCells = cellMatches.map((cellXml) => {
        const textRuns = cellXml.match(/<w:t\b[^>]*>([\s\S]*?)<\/w:t>/g) ?? [];
        const joined = textRuns
          .map((t) => t.replace(/<w:t\b[^>]*>|<\/w:t>/g, ''))
          .join(' ');
        return decodeXmlEntities(joined);
      });
      if (rowCells.some((c) => c.length > 0)) {
        matrix.push(rowCells);
      }
    }
    if (matrix.length >= 2) {
      const colCount = Math.max(...matrix.map((r) => r.length));
      const normalized = matrix.map((r) => {
        const copy = [...r];
        while (copy.length < colCount) copy.push('');
        return copy.slice(0, 10);
      });
      tables.push({
        id: `tbl-${crypto.randomUUID().slice(0, 8)}`,
        label: `TABLE ${toRoman(idx)}`,
        caption: `Extracted Table ${idx} — verify title against original manuscript.`,
        headers: normalized[0],
        rows: normalized.slice(1, 30),
        sectionId: defaultSectionId,
        placement: colCount >= 5 ? 'full-width' : 'top',
        source: 'extracted',
      });
      idx++;
    }
  }
  return tables;
}

function extractXmlEquations(documentXml: string, defaultSectionId: string): PaperEquation[] {
  const equations: PaperEquation[] = [];
  const mathMatches = documentXml.match(/<m:oMath\b[\s\S]*?<\/m:oMath>/g) ?? [];
  let idx = 1;

  for (const mXml of mathMatches.slice(0, 30)) {
    const textRuns = mXml.match(/<m:t\b[^>]*>([\s\S]*?)<\/m:t>/g) ?? [];
    const expr = decodeXmlEntities(
      textRuns.map((t) => t.replace(/<m:t\b[^>]*>|<\/m:t>/g, '')).join('')
    );
    if (expr.length >= 2) {
      equations.push({
        id: `eq-${crypto.randomUUID().slice(0, 8)}`,
        number: idx++,
        expression: expr,
        sectionId: defaultSectionId,
        source: 'extracted',
      });
    }
  }
  return equations;
}

function parseRawBlocksIntoPaper(args: {
  blocks: Array<{ text: string; isHeadingHint?: boolean; levelHint?: 1 | 2 }>;
  fileName: string;
  format: PaperFormat;
  fileSizeBytes: number;
  pageCount: number;
  pageCountSource: ResearchPaper['pageCountSource'];
  extractedFigures: PaperFigure[];
  extractedTables: PaperTable[];
  extractedEquations: PaperEquation[];
  warnings: string[];
}): ResearchPaper {
  const { blocks, fileName, format, fileSizeBytes, pageCount, pageCountSource } = args;
  const cleanedBlocks = blocks
    .map((b) => ({ ...b, text: b.text.replace(/\s+/g, ' ').trim() }))
    .filter((b) => b.text.length > 0);

  // Heuristic header extraction (Title, Authors, Affiliation, Email) before first body heading/abstract
  let title = fileName.replace(/\.(docx|pdf)$/i, '').replace(/[_-]+/g, ' ').trim();
  let authors = '';
  let affiliation = '';
  let authorEmail = '';
  let cursor = 0;

  if (cleanedBlocks.length > 0 && cleanedBlocks[0].text.length <= 200) {
    const firstCheck = looksLikeHeading(cleanedBlocks[0].text);
    const firstKind = classifyHeading(cleanedBlocks[0].text);
    if (firstKind === 'body' && !/^abstract\b/i.test(cleanedBlocks[0].text)) {
      title = cleanedBlocks[0].text;
      cursor = 1;
      // Inspect next up to 4 short lines for author / affiliation / email
      const authorLines: string[] = [];
      const affilLines: string[] = [];
      while (cursor < Math.min(cleanedBlocks.length, 6)) {
        const line = cleanedBlocks[cursor].text;
        const emailMatch = line.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/);
        if (/^abstract\b/i.test(line) || (looksLikeHeading(line).isHeading && cursor >= 1 && !firstCheck.isHeading && /^(I\.|1\.|introduction)/i.test(line))) {
          break;
        }
        if (line.length > 180) break;
        if (emailMatch) {
          authorEmail = authorEmail ? `${authorEmail}, ${emailMatch[0]}` : emailMatch[0];
          const remaining = line.replace(emailMatch[0], '').replace(/[,;|\s]+$/, '').trim();
          if (remaining && !affilLines.includes(remaining)) affilLines.push(remaining);
        } else if (/(university|institute|college|department|school of|laboratory|lab|corp|inc\.|center|centre|india|usa|uk)/i.test(line)) {
          affilLines.push(line);
        } else if (authorLines.length < 2 && countWords(line) <= 18) {
          authorLines.push(line);
        } else {
          break;
        }
        cursor++;
      }
      authors = authorLines.join(', ');
      affiliation = affilLines.join(' · ');
    }
  }

  const sections: PaperSection[] = [];
  const paragraphs: PaperParagraph[] = [];
  const references: string[] = [];
  let abstractText = '';
  let keywords: string[] = [];
  const figureCaptionsFound: string[] = [];
  const tableCaptionsFound: string[] = [];

  let romanCounter = 1;
  let currentSection: PaperSection | null = null;

  const ensureBodySection = () => {
    if (!currentSection) {
      const id = `sec-${crypto.randomUUID().slice(0, 8)}`;
      currentSection = {
        id,
        order: sections.length + 1,
        heading: 'Introduction',
        ieeeHeading: formatIeeeHeading('Introduction', romanCounter++, 'body'),
        level: 1,
        kind: 'body',
      };
      sections.push(currentSection);
    }
    return currentSection;
  };

  for (let i = cursor; i < cleanedBlocks.length; i++) {
    const block = cleanedBlocks[i];
    const text = block.text;

    // Inline "Abstract— ..." format used in IEEE papers
    const inlineAbstract = text.match(/^abstract\s*[—–:\-]\s*(.+)$/i);
    if (inlineAbstract && !abstractText) {
      abstractText = inlineAbstract[1].trim();
      const absSec: PaperSection = {
        id: `sec-${crypto.randomUUID().slice(0, 8)}`,
        order: sections.length + 1,
        heading: 'Abstract',
        ieeeHeading: 'Abstract',
        level: 1,
        kind: 'abstract',
      };
      sections.push(absSec);
      currentSection = absSec;
      paragraphs.push({
        id: `p-${crypto.randomUUID().slice(0, 8)}`,
        sectionId: absSec.id,
        originalText: abstractText,
        editedText: abstractText,
        status: 'original',
      });
      continue;
    }

    // Inline "Index Terms— ..." or "Keywords: ..."
    const inlineKw = text.match(/^(?:index terms|keywords|key words)\s*[—–:\-]\s*(.+)$/i);
    if (inlineKw && keywords.length === 0) {
      keywords = inlineKw[1]
        .replace(/\.$/, '')
        .split(/[,;•·]/)
        .map((k) => k.trim())
        .filter(Boolean)
        .slice(0, 12);
      continue;
    }

    // Capture figure / table caption lines to enrich extracted visuals
    if (/^(?:fig\.?|figure)\s*\d+[.:—–\-]?\s+/i.test(text) && text.length < 240) {
      figureCaptionsFound.push(text);
    }
    if (/^table\s+(?:[IVX]+|\d+)[.:—–\-]?\s+/i.test(text) && text.length < 240) {
      tableCaptionsFound.push(text);
    }

    const headingCheck = block.isHeadingHint
      ? { isHeading: true, level: block.levelHint ?? 1 }
      : looksLikeHeading(text);

    if (headingCheck.isHeading) {
      const kind = classifyHeading(text);
      const id = `sec-${crypto.randomUUID().slice(0, 8)}`;
      const isLevel1Body = headingCheck.level === 1 && (kind === 'body' || kind === 'conclusion');
      const ieeeHeading = isLevel1Body
        ? formatIeeeHeading(text, romanCounter++, kind)
        : headingCheck.level === 2
        ? text
        : formatIeeeHeading(text, romanCounter, kind);

      currentSection = {
        id,
        order: sections.length + 1,
        heading: stripLeadingNumbering(text) || text,
        ieeeHeading,
        level: headingCheck.level,
        kind,
      };
      sections.push(currentSection);
      continue;
    }

    const active = ensureBodySection();

    if (active.kind === 'keywords') {
      const parsed = text
        .replace(/\.$/, '')
        .split(/[,;•·]/)
        .map((k) => k.trim())
        .filter(Boolean);
      keywords.push(...parsed.slice(0, 12 - keywords.length));
      continue;
    }

    if (active.kind === 'references') {
      // Split if multiple [1] ... [2] ... landed in one PDF block
      const splitRefs = text.split(/(?=\[\d{1,3}\]\s)/).map((r) => r.trim()).filter(Boolean);
      for (const r of splitRefs) {
        if (r.length > 10) {
          references.push(r.replace(/^\[\d{1,3}\]\s*/, '').trim());
        }
      }
      continue;
    }

    if (active.kind === 'abstract') {
      abstractText = abstractText ? `${abstractText} ${text}` : text;
    }

    paragraphs.push({
      id: `p-${crypto.randomUUID().slice(0, 8)}`,
      sectionId: active.id,
      originalText: text,
      editedText: text,
      status: 'original',
    });
  }

  // Fallback if document had raw text without standard sections
  if (sections.length === 0) {
    const id = `sec-${crypto.randomUUID().slice(0, 8)}`;
    sections.push({
      id,
      order: 1,
      heading: 'Main Manuscript',
      ieeeHeading: 'I. MAIN MANUSCRIPT',
      level: 1,
      kind: 'body',
    });
  }

  const firstBodySecId =
    sections.find((s) => s.kind === 'body')?.id ?? sections[0].id;

  // Assign nicer captions to extracted figures & tables when detected in manuscript
  const figures = args.extractedFigures.map((fig, idx) => {
    const matched = figureCaptionsFound[idx];
    const cleanCaption = matched
      ? matched.replace(/^(?:fig\.?|figure)\s*\d+[.:—–\-]?\s*/i, '').trim()
      : fig.caption;
    return {
      ...fig,
      sectionId: firstBodySecId,
      caption: cleanCaption || fig.caption,
    };
  });

  const tables = args.extractedTables.map((tbl, idx) => {
    const matched = tableCaptionsFound[idx];
    const cleanCaption = matched
      ? matched.replace(/^table\s+(?:[IVX]+|\d+)[.:—–\-]?\s*/i, '').trim()
      : tbl.caption;
    return {
      ...tbl,
      sectionId: firstBodySecId,
      caption: cleanCaption || tbl.caption,
    };
  });

  const equations = detectEquationsInText(
    paragraphs,
    args.extractedEquations.map((eq) => ({ ...eq, sectionId: firstBodySecId }))
  );

  // If PDF had figure/table captions but no inline raster extraction, gently notify the user
  if (format === 'pdf' && (figureCaptionsFound.length > 0 || tableCaptionsFound.length > 0) && figures.length === 0) {
    args.warnings.push(
      `Detected ${figureCaptionsFound.length} figure caption(s) and ${tableCaptionsFound.length} table caption(s) in your PDF. PDF text parsing preserves captions and text; you can attach original diagram/image files in the Figure & Table Manager to include full-resolution visuals in exported DOCX/PDF files.`
    );
  }

  const allText = [
    title,
    abstractText,
    ...paragraphs.map((p) => p.originalText),
    ...references,
  ].join(' ');
  const wordCount = countWords(allText);

  const now = new Date().toISOString();

  return {
    id: `paper-${crypto.randomUUID()}`,
    fileName: sanitizeFileName(fileName),
    format,
    fileSizeBytes,
    uploadedAt: now,
    updatedAt: now,
    pageCount: Math.max(1, pageCount),
    pageCountSource,
    wordCount,
    stage: 'uploaded',
    title,
    authors: authors || 'Author Name(s)',
    affiliation: affiliation || 'Department, Institution, City, Country',
    authorEmail,
    abstractText,
    keywords,
    sections,
    paragraphs,
    figures,
    tables,
    equations,
    references,
    extractionWarnings: args.warnings,
    ieeeSettings: { ...DEFAULT_IEEE_SETTINGS },
  };
}

export async function parseDocxBuffer(
  buffer: Buffer,
  fileName: string
): Promise<ResearchPaper> {
  const warnings: string[] = [];
  const extractedFigures: PaperFigure[] = [];
  let extractedTables: PaperTable[] = [];
  let extractedEquations: PaperEquation[] = [];
  let pageCount = 0;
  let pageCountSource: ResearchPaper['pageCountSource'] = 'estimated';

  try {
    const zip = await JSZip.loadAsync(buffer);

    // 1. Try reading Word's saved page count from docProps/app.xml
    const appXmlFile = zip.file('docProps/app.xml');
    if (appXmlFile) {
      const appXml = await appXmlFile.async('string');
      const pagesMatch = appXml.match(/<Pages>(\d+)<\/Pages>/i);
      if (pagesMatch) {
        const parsed = Number(pagesMatch[1]);
        if (Number.isFinite(parsed) && parsed > 0 && parsed < 500) {
          pageCount = parsed;
          pageCountSource = 'docx-metadata';
        }
      }
    }

    // 2. Inspect word/document.xml for tables, native equations, and SmartArt/OLE notices
    const docXmlFile = zip.file('word/document.xml');
    if (docXmlFile) {
      const docXml = await docXmlFile.async('string');
      extractedTables = extractXmlTables(docXml, 'pending');
      extractedEquations = extractXmlEquations(docXml, 'pending');
      if (/<dgm:|smartArt/i.test(docXml)) {
        warnings.push(
          'Your DOCX appears to contain SmartArt diagrams. Word SmartArt cannot be converted directly into editable objects—please upload high-resolution PNG/JPG versions in the Figure Manager before exporting.'
        );
      }
      if (/<w:object\b/i.test(docXml)) {
        warnings.push(
          'Embedded OLE objects were detected in your DOCX. Verify all equations and embedded charts in the exported document.'
        );
      }
      if (extractedEquations.length > 0) {
        warnings.push(
          `Extracted ${extractedEquations.length} Word equation(s) as plain-text math notation. Complex fractions or matrices should be verified in your final Word/IEEE template.`
        );
      }
    }

    // 3. Extract embedded PNG/JPG/WEBP images from word/media/ (never SVG for security!)
    const mediaEntries = Object.keys(zip.files)
      .filter((k) => k.startsWith('word/media/') && !zip.files[k].dir)
      .sort();

    let figIndex = 1;
    let skippedUnsupported = 0;
    for (const entryPath of mediaEntries) {
      if (extractedFigures.length >= MAX_EXTRACTED_IMAGES) {
        warnings.push(
          `Only the first ${MAX_EXTRACTED_IMAGES} embedded images were loaded into the editor preview for performance.`
        );
        break;
      }
      const lower = entryPath.toLowerCase();
      let mimeType: PaperFigure['mimeType'] | null = null;
      if (lower.endsWith('.png')) mimeType = 'image/png';
      else if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) mimeType = 'image/jpeg';
      else if (lower.endsWith('.webp')) mimeType = 'image/webp';
      else {
        skippedUnsupported++;
        continue;
      }

      const imgBuf = await zip.files[entryPath].async('nodebuffer');
      if (imgBuf.length === 0 || imgBuf.length > MAX_IMAGE_BYTES) {
        warnings.push(
          `Skipped embedded image "${entryPath.split('/').pop()}" because it exceeds the 3 MB per-image preview limit.`
        );
        continue;
      }
      extractedFigures.push({
        id: `fig-${crypto.randomUUID().slice(0, 8)}`,
        label: `Fig. ${figIndex}`,
        caption: `Extracted figure ${figIndex} (${entryPath.split('/').pop()})`,
        dataUrl: `data:${mimeType};base64,${imgBuf.toString('base64')}`,
        mimeType,
        sectionId: 'pending',
        placement: 'top',
        source: 'extracted',
        fileName: entryPath.split('/').pop(),
      });
      figIndex++;
    }
    if (skippedUnsupported > 0) {
      warnings.push(
        `${skippedUnsupported} vector/EMF/WMF graphic(s) inside your DOCX could not be rasterized automatically. Please export them as PNG or JPG and attach them in the Figure & Table Manager.`
      );
    }
  } catch {
    warnings.push('Some advanced DOCX metadata could not be inspected; text extraction continued normally.');
  }

  // Extract clean text blocks using mammoth
  const htmlResult = await mammoth.convertToHtml(
    { buffer },
    {
      convertImage: mammoth.images.imgElement(async () => ({ src: '' })),
    }
  );

  // Strip HTML tags safely on the server strictly to preserve heading/paragraph structure
  // (No HTML is ever rendered in the browser!)
  const blocks: Array<{ text: string; isHeadingHint?: boolean; levelHint?: 1 | 2 }> = [];
  const rawHtml = htmlResult.value
    // Remove table markup from prose blocks since tables are extracted cleanly above
    .replace(/<table\b[\s\S]*?<\/table>/gi, ' ');

  const blockRegex = /<(h1|h2|h3|h4|p|li)\b[^>]*>([\s\S]*?)<\/\1>/gi;
  let match: RegExpExecArray | null;
  while ((match = blockRegex.exec(rawHtml)) !== null) {
    const tag = match[1].toLowerCase();
    const innerText = decodeXmlEntities(match[2].replace(/<[^>]+>/g, ' '));
    if (!innerText) continue;
    if (tag === 'h1' || tag === 'h2') {
      blocks.push({ text: innerText, isHeadingHint: true, levelHint: 1 });
    } else if (tag === 'h3' || tag === 'h4') {
      blocks.push({ text: innerText, isHeadingHint: true, levelHint: 2 });
    } else {
      blocks.push({ text: innerText });
    }
  }

  // Fallback to raw text if HTML tag scan yielded very little
  if (blocks.length === 0) {
    const rawResult = await mammoth.extractRawText({ buffer });
    for (const line of rawResult.value.split(/\r?\n/)) {
      if (line.trim()) blocks.push({ text: line.trim() });
    }
  }

  if (blocks.length === 0) {
    throw new Error('This DOCX file appears to contain no readable text. Please check the file and try again.');
  }

  const totalWords = blocks.reduce((acc, b) => acc + countWords(b.text), 0);
  if (pageCount === 0) {
    // Academic single-column Word ~420 words/page, IEEE two-column ~700 words/page; conservative 450 words/page
    pageCount = Math.max(1, Math.ceil((totalWords + extractedFigures.length * 120 + extractedTables.length * 100) / 450));
    pageCountSource = 'estimated';
  }

  return parseRawBlocksIntoPaper({
    blocks,
    fileName,
    format: 'docx',
    fileSizeBytes: buffer.length,
    pageCount,
    pageCountSource,
    extractedFigures,
    extractedTables,
    extractedEquations,
    warnings,
  });
}

export async function parsePdfBuffer(
  buffer: Buffer,
  fileName: string
): Promise<ResearchPaper> {
  const warnings: string[] = [];
  const uint8 = new Uint8Array(buffer.buffer, buffer.byteOffset, buffer.byteLength);

  let totalPages = 1;
  let pagesText: string[] = [];

  try {
    const pdf = await getDocumentProxy(uint8);
    totalPages = pdf.numPages || 1;
    const result = await extractText(pdf, { mergePages: false });
    if (Array.isArray(result.text)) {
      pagesText = result.text;
    } else if (typeof result.text === 'string') {
      pagesText = [result.text];
    }
  } catch {
    throw new Error(
      'Unable to read this PDF file. It may be password-protected or corrupted. Please try uploading an unlocked PDF or DOCX file.'
    );
  }

  const blocks: Array<{ text: string }> = [];
  for (const pageStr of pagesText) {
    // Split on double line breaks or reconstruct logical paragraphs from line lengths
    const rawLines = pageStr.split(/\r?\n/).map((l) => l.trim());
    let bufferLine = '';
    for (const line of rawLines) {
      if (!line) {
        if (bufferLine) {
          blocks.push({ text: bufferLine });
          bufferLine = '';
        }
        continue;
      }
      // Drop standalone page numbers
      if (/^\d{1,3}$/.test(line)) continue;

      if (looksLikeHeading(line).isHeading) {
        if (bufferLine) {
          blocks.push({ text: bufferLine });
          bufferLine = '';
        }
        blocks.push({ text: line });
        continue;
      }

      if (bufferLine.endsWith('-')) {
        bufferLine = bufferLine.slice(0, -1) + line;
      } else if (bufferLine) {
        const endsSentence = /[.!?:]$/.test(bufferLine);
        if (endsSentence && bufferLine.length > 160 && /^[A-Z\[]/.test(line)) {
          blocks.push({ text: bufferLine });
          bufferLine = line;
        } else {
          bufferLine = `${bufferLine} ${line}`;
        }
      } else {
        bufferLine = line;
      }
    }
    if (bufferLine) {
      blocks.push({ text: bufferLine });
    }
  }

  const totalWords = blocks.reduce((acc, b) => acc + countWords(b.text), 0);
  if (totalWords < 15) {
    throw new Error(
      'Very little selectable text was found in this PDF (it may be a scanned image). Please upload a text-based PDF or a DOCX file.'
    );
  }

  warnings.push(
    'PDF layout note: Text and structure were extracted directly from your PDF. Embedded charts, diagrams, or complex formatted tables inside PDFs can be attached in the Figure & Table Manager to ensure full-resolution output during export.'
  );

  return parseRawBlocksIntoPaper({
    blocks,
    fileName,
    format: 'pdf',
    fileSizeBytes: buffer.length,
    pageCount: totalPages,
    pageCountSource: 'exact-pdf',
    extractedFigures: [],
    extractedTables: [],
    extractedEquations: [],
    warnings,
  });
}

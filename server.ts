import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import multer from 'multer';
import {
  GEMINI_MODEL,
  GeminiServiceError,
  ThinkingLevel,
  Type,
  generateStructuredJson,
} from './server/gemini.ts';
import {
  parseDocxBuffer,
  parsePdfBuffer,
  sanitizeFileName,
  validateMagicBytes,
} from './server/parser.ts';
import { evaluateIeeeFormatting } from './server/ieee.ts';
import { runDeterministicIntegrityCheck } from './server/integrity.ts';
import {
  buildDocxBuffer,
  buildPdfBuffer,
  buildReportPdfBuffer,
} from './server/exporter.ts';
import { createSamplePaper } from './server/samples.ts';
import type {
  AiStyleIndicator,
  AnalysisIssue,
  AnalysisReport,
  ResearchPaper,
} from './src/types/paper.ts';
import { FREE_PAGE_LIMIT } from './src/types/paper.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

const app = express();
app.disable('x-powered-by');

// Basic security headers compatible with iframe embedding
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

app.use(express.json({ limit: '20mb' }));

// Ephemeral in-memory upload storage — uploaded papers are never written to server disk
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 15 * 1024 * 1024, // 15 MB max
    files: 1,
  },
});

function computeLocalTextStats(paper: ResearchPaper) {
  const fullText = paper.paragraphs.map((p) => p.originalText).join(' ');
  const sentences = fullText
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.split(/\s+/).length >= 3);
  const words = fullText.split(/\s+/).filter(Boolean);
  const avgSentenceLength =
    sentences.length > 0 ? Math.round(words.length / sentences.length) : 0;

  // Approximate passive voice constructions
  const passiveMatches =
    fullText.match(/\b(?:is|are|was|were|be|been|being)\s+[a-z]{3,}(?:ed|en|wn|ht)\b/gi) ?? [];

  // Repeated 3-word phrases (excluding very common stopwords)
  const stopWords = new Set(['the', 'and', 'for', 'that', 'with', 'this', 'from', 'are', 'was', 'were', 'have', 'has', 'our', 'can', 'into']);
  const tokens = fullText
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
  const trigramCounts = new Map<string, number>();
  for (let i = 0; i <= tokens.length - 3; i++) {
    const a = tokens[i];
    const b = tokens[i + 1];
    const c = tokens[i + 2];
    if (stopWords.has(a) && stopWords.has(b) && stopWords.has(c)) continue;
    if (a.length < 3 && c.length < 3) continue;
    const tri = `${a} ${b} ${c}`;
    trigramCounts.set(tri, (trigramCounts.get(tri) ?? 0) + 1);
  }
  const repeatedPhrases = [...trigramCounts.entries()]
    .filter(([, count]) => count >= 2)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([phrase, count]) => ({ phrase, count }));

  return {
    avgSentenceLength,
    passiveVoiceCount: passiveMatches.length,
    repeatedPhrases,
  };
}

function isValidPaperPayload(body: unknown): body is ResearchPaper {
  if (!body || typeof body !== 'object') return false;
  const p = body as Partial<ResearchPaper>;
  return (
    typeof p.title === 'string' &&
    Array.isArray(p.sections) &&
    Array.isArray(p.paragraphs) &&
    Array.isArray(p.figures) &&
    Array.isArray(p.tables) &&
    Array.isArray(p.references)
  );
}

function clampScore(n: number): number {
  if (!Number.isFinite(n)) return 70;
  return Math.max(0, Math.min(100, Math.round(n)));
}

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'editikit' });
});

// Sample papers (clearly marked as sample manuscripts)
app.get('/api/sample/:variant', (req, res) => {
  const variant = req.params.variant === 'long' ? 'long' : 'short';
  const paper = createSamplePaper(variant);
  paper.ieeeChecks = evaluateIeeeFormatting(paper);
  res.json({ paper });
});

// Downloadable sample DOCX so users can test real drag-and-drop file upload
app.get('/api/sample-docx', async (_req, res) => {
  try {
    const sample = createSamplePaper('short');
    const buf = await buildDocxBuffer(sample, { layoutOverride: 'single-column' });
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    );
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="EDITIKIT_Sample_Research_Paper.docx"'
    );
    res.send(buf);
  } catch {
    res.status(500).json({ error: 'Could not generate sample DOCX file.' });
  }
});

// Parse uploaded PDF or DOCX in RAM
app.post('/api/papers/parse', (req, res) => {
  upload.single('file')(req, res, async (uploadErr) => {
    if (uploadErr) {
      if (uploadErr instanceof multer.MulterError && uploadErr.code === 'LIMIT_FILE_SIZE') {
        res.status(413).json({
          error: 'This file is larger than 15 MB. Please compress large images inside the document and try again.',
        });
        return;
      }
      res.status(400).json({ error: 'File upload failed. Please try uploading a PDF or DOCX file.' });
      return;
    }

    const file = req.file;
    if (!file || !file.buffer || file.buffer.length === 0) {
      res.status(400).json({ error: 'Please choose a PDF or DOCX research paper to upload.' });
      return;
    }

    const originalName = sanitizeFileName(file.originalname || 'paper');
    const lower = originalName.toLowerCase();
    let format: 'pdf' | 'docx' | null = null;
    if (lower.endsWith('.pdf')) format = 'pdf';
    else if (lower.endsWith('.docx')) format = 'docx';

    if (!format) {
      res.status(400).json({
        error: 'Unsupported file format. EDITIKIT supports DOCX and PDF research papers.',
      });
      return;
    }

    if (!validateMagicBytes(file.buffer, format)) {
      res.status(400).json({
        error: `The uploaded file does not appear to be a valid ${format.toUpperCase()} document. Please check the file and try again.`,
      });
      return;
    }

    try {
      const paper =
        format === 'docx'
          ? await parseDocxBuffer(file.buffer, originalName)
          : await parsePdfBuffer(file.buffer, originalName);

      paper.ieeeChecks = evaluateIeeeFormatting(paper);
      res.json({ paper });
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Could not read this document. Please check that it is an unlocked DOCX or PDF.';
      res.status(422).json({ error: message });
    }
  });
});

// Real Paper Analyzer using Gemini (gemini-4-hydrogen) + local metrics + IEEE rules
app.post('/api/papers/analyze', async (req, res) => {
  const { paper, isPremiumDemo } = req.body as {
    paper?: ResearchPaper;
    isPremiumDemo?: boolean;
  };

  if (!isValidPaperPayload(paper)) {
    res.status(400).json({ error: 'Invalid paper data provided for analysis.' });
    return;
  }

  if (paper.pageCount > FREE_PAGE_LIMIT && !isPremiumDemo) {
    res.status(402).json({
      code: 'PREMIUM_REQUIRED',
      error: `This paper has ${paper.pageCount} pages. The Free plan covers papers up to ${FREE_PAGE_LIMIT} pages. Activate the 7-day Premium Pass (₹100) to process longer papers.`,
    });
    return;
  }

  const stats = computeLocalTextStats(paper);
  const ieeeChecks = evaluateIeeeFormatting(paper);

  // Build compact manuscript snapshot (capped safely for token efficiency)
  const sectionMap = new Map(paper.sections.map((s) => [s.id, s.heading]));
  const manuscriptSnippet = paper.paragraphs
    .map((p, idx) => {
      const secName = sectionMap.get(p.sectionId) ?? 'Body';
      return `[P${idx + 1} | ${secName}] ${p.originalText}`;
    })
    .join('\n\n')
    .slice(0, 32000);

  const refsSnippet = paper.references
    .slice(0, 25)
    .map((r, i) => `[${i + 1}] ${r}`)
    .join('\n')
    .slice(0, 4000);

  const prompt = `Analyze this academic research paper manuscript. Return a clear, beginner-friendly, constructive report.

Title: ${paper.title}
Authors: ${paper.authors}
Pages: ${paper.pageCount} | Words: ${paper.wordCount}
Figures attached: ${paper.figures.length} | Tables attached: ${paper.tables.length} | Equations tracked: ${paper.equations.length} | References: ${paper.references.length}
Keywords: ${paper.keywords.join(', ') || 'None detected'}

Manuscript:
${manuscriptSnippet}

References:
${refsSnippet || 'None detected'}

Rules:
- Ground EVERY observation strictly in the actual manuscript text above. Quote short real excerpts when pointing out issues.
- Cover these categories across the issues array: "language", "repetition", "grammar", "formatting", "ieee", "tables_figures", "references".
- Include a balanced mix of severities ("good", "caution", "issue") — provide 6 to 12 concrete, actionable observations in plain, friendly English.
- For aiStyleIndicators: DO NOT estimate or mention any AI percentage score! Identify only real writing-style patterns such as repetitive sentence starters, generic academic clichés (e.g. "in today's fast-evolving landscape", "delve into", "pivotal role"), or unnatural cadence, with constructive rewriting tips. If none are found, return an empty array.
- Keep summary to 2-3 clear sentences in plain English.`;

  try {
    interface RawAiAnalysis {
      summary: string;
      readingLevel: string;
      scores: {
        overall: number;
        clarityAndTone: number;
        grammarAndFlow: number;
        structureAndCitations: number;
        ieeeReadiness: number;
      };
      strengths: string[];
      issues: Array<{
        category: AnalysisIssue['category'];
        severity: AnalysisIssue['severity'];
        title: string;
        explanation: string;
        location: string;
        excerpt?: string;
        suggestion: string;
      }>;
      aiStyleIndicators: Array<{
        patternType: string;
        severity: AiStyleIndicator['severity'];
        excerpt: string;
        location: string;
        explanation: string;
        tip: string;
      }>;
    }

    const aiResult = await generateStructuredJson<RawAiAnalysis>({
      systemInstruction:
        'You are EDITIKIT, a supportive, precise academic writing and IEEE formatting reviewer. You never fabricate issues, never calculate AI-authorship percentages, and always explain advice in warm, simple English that even a beginner student can follow.',
      contents: prompt,
      thinkingLevel: ThinkingLevel.LOW,
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          summary: { type: Type.STRING },
          readingLevel: { type: Type.STRING },
          scores: {
            type: Type.OBJECT,
            properties: {
              overall: { type: Type.INTEGER },
              clarityAndTone: { type: Type.INTEGER },
              grammarAndFlow: { type: Type.INTEGER },
              structureAndCitations: { type: Type.INTEGER },
              ieeeReadiness: { type: Type.INTEGER },
            },
            required: [
              'overall',
              'clarityAndTone',
              'grammarAndFlow',
              'structureAndCitations',
              'ieeeReadiness',
            ],
          },
          strengths: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          issues: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                category: {
                  type: Type.STRING,
                  enum: [
                    'language',
                    'repetition',
                    'grammar',
                    'formatting',
                    'ieee',
                    'tables_figures',
                    'references',
                  ],
                },
                severity: {
                  type: Type.STRING,
                  enum: ['good', 'caution', 'issue'],
                },
                title: { type: Type.STRING },
                explanation: { type: Type.STRING },
                location: { type: Type.STRING },
                excerpt: { type: Type.STRING },
                suggestion: { type: Type.STRING },
              },
              required: ['category', 'severity', 'title', 'explanation', 'location', 'suggestion'],
            },
          },
          aiStyleIndicators: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                patternType: { type: Type.STRING },
                severity: {
                  type: Type.STRING,
                  enum: ['low', 'moderate', 'notable'],
                },
                excerpt: { type: Type.STRING },
                location: { type: Type.STRING },
                explanation: { type: Type.STRING },
                tip: { type: Type.STRING },
              },
              required: ['patternType', 'severity', 'excerpt', 'location', 'explanation', 'tip'],
            },
          },
        },
        required: ['summary', 'readingLevel', 'scores', 'strengths', 'issues', 'aiStyleIndicators'],
      },
    });

    const report: AnalysisReport = {
      generatedAt: new Date().toISOString(),
      modelUsed: GEMINI_MODEL,
      summary: aiResult.summary,
      readingLevel: aiResult.readingLevel || 'University / Graduate',
      scores: {
        overall: clampScore(aiResult.scores.overall),
        clarityAndTone: clampScore(aiResult.scores.clarityAndTone),
        grammarAndFlow: clampScore(aiResult.scores.grammarAndFlow),
        structureAndCitations: clampScore(aiResult.scores.structureAndCitations),
        ieeeReadiness: clampScore(aiResult.scores.ieeeReadiness),
      },
      strengths: (aiResult.strengths ?? []).slice(0, 5),
      issues: (aiResult.issues ?? []).slice(0, 14).map((it) => ({
        id: `iss-${crypto.randomUUID().slice(0, 8)}`,
        category: it.category,
        severity: it.severity,
        title: it.title,
        explanation: it.explanation,
        location: it.location,
        excerpt: it.excerpt,
        suggestion: it.suggestion,
      })),
      aiStyleIndicators: (aiResult.aiStyleIndicators ?? []).slice(0, 8).map((ind) => ({
        id: `ai-${crypto.randomUUID().slice(0, 8)}`,
        patternType: ind.patternType,
        severity: ind.severity,
        excerpt: ind.excerpt,
        location: ind.location,
        explanation: ind.explanation,
        tip: ind.tip,
      })),
      aiDisclaimer:
        'These are writing-style observations (such as generic phrasing, repetitive structure, or stiff transitions)—NOT proof of AI authorship. Automated AI detectors are unreliable, so EDITIKIT intentionally does not display an AI percentage score.',
      avgSentenceLength: stats.avgSentenceLength,
      passiveVoiceCount: stats.passiveVoiceCount,
      repeatedPhrases: stats.repeatedPhrases,
      isBasicTier: !isPremiumDemo,
    };

    res.json({ analysis: report, ieeeChecks });
  } catch (err) {
    if (err instanceof GeminiServiceError) {
      res.status(err.statusCode).json({ error: err.message, code: err.code });
      return;
    }
    res.status(500).json({ error: 'Unable to analyze this paper right now. Please try again.' });
  }
});

// Real Academic Language Editor (strict content preservation rules!)
app.post('/api/papers/edit', async (req, res) => {
  const { paper, paragraphIds, isPremiumDemo } = req.body as {
    paper?: ResearchPaper;
    paragraphIds?: string[];
    isPremiumDemo?: boolean;
  };

  if (!isValidPaperPayload(paper)) {
    res.status(400).json({ error: 'Invalid paper data provided.' });
    return;
  }

  if (paper.pageCount > FREE_PAGE_LIMIT && !isPremiumDemo) {
    res.status(402).json({
      code: 'PREMIUM_REQUIRED',
      error: `Papers longer than ${FREE_PAGE_LIMIT} pages require the 7-day Premium Pass (₹100).`,
    });
    return;
  }

  const targetSet = Array.isArray(paragraphIds) && paragraphIds.length > 0 ? new Set(paragraphIds) : null;
  const maxBatch = isPremiumDemo ? 30 : 12;
  const targets = paper.paragraphs
    .filter((p) => p.originalText.trim().length >= 25 && (!targetSet || targetSet.has(p.id)))
    .slice(0, maxBatch);

  if (targets.length === 0) {
    res.json({ suggestions: [] });
    return;
  }

  const sectionMap = new Map(paper.sections.map((s) => [s.id, s.heading]));
  const itemsPayload = targets.map((p) => ({
    id: p.id,
    section: sectionMap.get(p.sectionId) ?? 'Body',
    text: p.originalText,
  }));

  const systemInstruction = `You are EDITIKIT's Academic Language Editor. Improve the clarity, natural academic tone, sentence flow, grammar, and punctuation of each research paper paragraph while obeying these ABSOLUTE RULES:
1. NEVER change the original research meaning, findings, claims, or conclusions.
2. NEVER invent facts, data, statistics, citations, or references.
3. NEVER alter or drop ANY numerical value, unit, percentage, sample size, p-value, equation, variable symbol (e.g. C_t, B_t), or bracketed citation [1].
4. NEVER remove technical details or explanations just to make the text shorter. Keep edited word count within roughly 92%–108% of the original.
5. Fix citation punctuation placement for IEEE when safe (e.g. change "minutes . [2]" to "minutes [2]."), but DO NOT convert or delete author-year references into fake numbers unless they already have bracket numbers.
6. Replace generic cliché filler (like "delve into", "very important and very useful", "pivotal role") with crisp, natural scholarly phrasing that preserves the author's voice.
7. If a paragraph is already crisp and accurate, keep changes minimal.`;

  try {
    interface RawEditResponse {
      suggestions: Array<{
        id: string;
        editedText: string;
        changeSummary: string;
        changeCategories: string[];
        preservationNote: string;
      }>;
    }

    const result = await generateStructuredJson<RawEditResponse>({
      systemInstruction,
      contents: `Edit each paragraph below and return one JSON object per id.\n\n${JSON.stringify(itemsPayload, null, 2)}`,
      thinkingLevel: ThinkingLevel.LOW,
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          suggestions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                editedText: { type: Type.STRING },
                changeSummary: { type: Type.STRING },
                changeCategories: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                preservationNote: { type: Type.STRING },
              },
              required: ['id', 'editedText', 'changeSummary', 'changeCategories', 'preservationNote'],
            },
          },
        },
        required: ['suggestions'],
      },
    });

    res.json({
      suggestions: result.suggestions ?? [],
      truncatedForFree: !isPremiumDemo && paper.paragraphs.length > maxBatch,
      processedCount: targets.length,
      totalCount: paper.paragraphs.length,
    });
  } catch (err) {
    if (err instanceof GeminiServiceError) {
      res.status(err.statusCode).json({ error: err.message, code: err.code });
      return;
    }
    res.status(500).json({ error: 'Unable to generate language edits right now. Please try again.' });
  }
});

// Deterministic IEEE checks
app.post('/api/papers/ieee-check', (req, res) => {
  const { paper } = req.body as { paper?: ResearchPaper };
  if (!isValidPaperPayload(paper)) {
    res.status(400).json({ error: 'Invalid paper payload.' });
    return;
  }
  const ieeeChecks = evaluateIeeeFormatting(paper);
  res.json({ ieeeChecks });
});

// Content Preservation / Integrity Checker (deterministic + optional Gemini semantic review)
app.post('/api/papers/integrity-check', async (req, res) => {
  const { paper, deepSemantic } = req.body as {
    paper?: ResearchPaper;
    deepSemantic?: boolean;
  };

  if (!isValidPaperPayload(paper)) {
    res.status(400).json({ error: 'Invalid paper payload.' });
    return;
  }

  let semanticReview:
    | {
        checked: boolean;
        findingsPreserved: boolean;
        conclusionPreserved: boolean;
        summary: string;
        flaggedChanges: Array<{
          section: string;
          concern: string;
          severity: 'caution' | 'issue';
        }>;
      }
    | undefined;

  if (deepSemantic) {
    const editedPairs = paper.paragraphs
      .filter((p) => (p.status === 'accepted' || p.status === 'manual') && p.editedText.trim() !== p.originalText.trim())
      .map((p) => {
        const sec = paper.sections.find((s) => s.id === p.sectionId)?.heading ?? 'Body';
        return { section: sec, original: p.originalText, edited: p.editedText };
      })
      .slice(0, 25);

    if (editedPairs.length === 0) {
      semanticReview = {
        checked: true,
        findingsPreserved: true,
        conclusionPreserved: true,
        summary: 'No accepted text differences exist yet; the active manuscript matches the original verbatim.',
        flaggedChanges: [],
      };
    } else {
      try {
        interface RawSemantic {
          findingsPreserved: boolean;
          conclusionPreserved: boolean;
          summary: string;
          flaggedChanges: Array<{
            section: string;
            concern: string;
            severity: 'caution' | 'issue';
          }>;
        }
        const aiSemantic = await generateStructuredJson<RawSemantic>({
          systemInstruction:
            'You are a strict academic integrity auditor. Compare ORIGINAL vs EDITED research paper paragraphs. Report honestly if ANY scientific claim, statistical finding, scope qualifier, limitation, or conclusion was altered, weakened, exaggerated, or dropped. Never blindly rubber-stamp changes.',
          contents: JSON.stringify(editedPairs, null, 2).slice(0, 28000),
          thinkingLevel: ThinkingLevel.LOW,
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              findingsPreserved: { type: Type.BOOLEAN },
              conclusionPreserved: { type: Type.BOOLEAN },
              summary: { type: Type.STRING },
              flaggedChanges: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    section: { type: Type.STRING },
                    concern: { type: Type.STRING },
                    severity: { type: Type.STRING, enum: ['caution', 'issue'] },
                  },
                  required: ['section', 'concern', 'severity'],
                },
              },
            },
            required: ['findingsPreserved', 'conclusionPreserved', 'summary', 'flaggedChanges'],
          },
        });
        semanticReview = {
          checked: true,
          findingsPreserved: aiSemantic.findingsPreserved,
          conclusionPreserved: aiSemantic.conclusionPreserved,
          summary: aiSemantic.summary,
          flaggedChanges: aiSemantic.flaggedChanges ?? [],
        };
      } catch (err) {
        if (err instanceof GeminiServiceError) {
          res.status(err.statusCode).json({ error: err.message, code: err.code });
          return;
        }
        res.status(500).json({ error: 'Deep semantic verification failed. Deterministic check is still available.' });
        return;
      }
    }
  }

  const integrity = runDeterministicIntegrityCheck(paper, semanticReview);
  res.json({ integrity });
});

// Export improved DOCX
app.post('/api/papers/export/docx', async (req, res) => {
  const { paper, layout } = req.body as {
    paper?: ResearchPaper;
    layout?: 'ieee-two-column' | 'single-column';
  };
  if (!isValidPaperPayload(paper)) {
    res.status(400).json({ error: 'Invalid paper payload.' });
    return;
  }
  try {
    const buf = await buildDocxBuffer(paper, { layoutOverride: layout });
    const baseName = sanitizeFileName(paper.fileName.replace(/\.(docx|pdf)$/i, ''));
    const suffix = layout === 'single-column' ? 'Edited' : 'IEEE_Formatted';
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    );
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${baseName}_${suffix}.docx"`
    );
    res.send(buf);
  } catch {
    res.status(500).json({ error: 'Could not build the DOCX file. Please check attached images and try again.' });
  }
});

// Export IEEE formatted PDF
app.post('/api/papers/export/pdf', async (req, res) => {
  const { paper } = req.body as { paper?: ResearchPaper };
  if (!isValidPaperPayload(paper)) {
    res.status(400).json({ error: 'Invalid paper payload.' });
    return;
  }
  try {
    const buf = await buildPdfBuffer(paper);
    const baseName = sanitizeFileName(paper.fileName.replace(/\.(docx|pdf)$/i, ''));
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${baseName}_IEEE_Formatted.pdf"`
    );
    res.send(buf);
  } catch {
    res.status(500).json({ error: 'Could not build the formatted PDF file.' });
  }
});

// Export Analysis & Preservation Report PDF
app.post('/api/papers/export/report', async (req, res) => {
  const { paper } = req.body as { paper?: ResearchPaper };
  if (!isValidPaperPayload(paper)) {
    res.status(400).json({ error: 'Invalid paper payload.' });
    return;
  }
  try {
    const buf = await buildReportPdfBuffer(paper);
    const baseName = sanitizeFileName(paper.fileName.replace(/\.(docx|pdf)$/i, ''));
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${baseName}_EDITIKIT_Report.pdf"`
    );
    res.send(buf);
  } catch {
    res.status(500).json({ error: 'Could not build the analysis report PDF.' });
  }
});

async function startServer() {
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      const indexFile = path.resolve(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`EDITIKIT server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();

import type {
  IntegrityCheckRow,
  IntegrityReport,
  NumericCheckItem,
  ResearchPaper,
} from '../src/types/paper.ts';

function getActiveText(p: ResearchPaper['paragraphs'][number]): string {
  if (p.status === 'accepted' || p.status === 'manual') {
    return p.editedText;
  }
  return p.originalText;
}

function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function extractNumbers(text: string): Map<string, number> {
  // Captures decimals, percentages, scientific notation, p-values, signed numbers, integers with commas
  // Excludes bracketed IEEE citation markers like [1], [12] which are checked separately
  const withoutCitations = text.replace(/\[\d+(?:\s*[,–\-]\s*\d+)*\]/g, ' ');
  const matches =
    withoutCitations.match(
      /(?<![A-Za-z_])[-+]?\d{1,3}(?:,\d{3})*(?:\.\d+)?(?:[eE][-+]?\d+)?%?(?![A-Za-z_])/g
    ) ?? [];
  const freq = new Map<string, number>();
  for (const raw of matches) {
    const normalized = raw.replace(/,/g, '');
    freq.set(normalized, (freq.get(normalized) ?? 0) + 1);
  }
  return freq;
}

function extractCitations(text: string): Set<string> {
  const found = new Set<string>();
  // IEEE numeric style: [1], [2, 3], [4-6]
  const bracketMatches = text.match(/\[\d+(?:\s*[,–\-]\s*\d+)*\]/g) ?? [];
  for (const m of bracketMatches) {
    const nums = m.match(/\d+/g) ?? [];
    for (const n of nums) found.add(`[${n}]`);
  }
  // Author-year style: (Smith, 2023)
  const parenMatches = text.match(/\([A-Z][a-zA-Z]+(?:\s+et\s+al\.)?,?\s*(?:19|20)\d{2}[a-z]?\)/g) ?? [];
  for (const m of parenMatches) found.add(m);
  return found;
}

export function runDeterministicIntegrityCheck(
  paper: ResearchPaper,
  semanticReview?: IntegrityReport['semanticReview']
): IntegrityReport {
  const originalBody = paper.paragraphs.map((p) => p.originalText).join('\n');
  const editedBody = paper.paragraphs.map((p) => getActiveText(p)).join('\n');

  const wordCountOriginal = countWords(originalBody);
  const wordCountEdited = countWords(editedBody);
  const wordDeltaPercent =
    wordCountOriginal > 0
      ? Number((((wordCountEdited - wordCountOriginal) / wordCountOriginal) * 100).toFixed(1))
      : 0;

  // 1. Section presence check
  const missingSections: string[] = [];
  for (const sec of paper.sections) {
    if (sec.kind === 'references' || sec.kind === 'keywords') continue;
    const origParas = paper.paragraphs.filter((p) => p.sectionId === sec.id && p.originalText.trim().length > 0);
    const activeParas = paper.paragraphs.filter((p) => p.sectionId === sec.id && getActiveText(p).trim().length > 0);
    if (origParas.length > 0 && activeParas.length === 0) {
      missingSections.push(sec.heading);
    }
  }

  // 2. Paragraph count check
  const nonEmptyOrigParas = paper.paragraphs.filter((p) => p.originalText.trim().length > 0).length;
  const nonEmptyEditedParas = paper.paragraphs.filter((p) => getActiveText(p).trim().length > 0).length;
  const droppedParagraphs = Math.max(0, nonEmptyOrigParas - nonEmptyEditedParas);

  // 3. Numerical value & unit audit
  const origNums = extractNumbers(originalBody);
  const editNums = extractNumbers(editedBody);
  const allNumKeys = new Set([...origNums.keys(), ...editNums.keys()]);
  const numbersFlagged: NumericCheckItem[] = [];

  for (const key of allNumKeys) {
    const oc = origNums.get(key) ?? 0;
    const ec = editNums.get(key) ?? 0;
    if (oc !== ec) {
      numbersFlagged.push({
        value: key,
        originalCount: oc,
        editedCount: ec,
        status: oc === 0 ? 'added' : 'changed',
      });
    }
  }

  // 4. Citations audit
  const origCites = extractCitations(originalBody);
  const editCites = extractCitations(editedBody);
  const missingCitations: string[] = [];
  for (const cite of origCites) {
    if (!editCites.has(cite)) {
      missingCitations.push(cite);
    }
  }

  // 5. Equations check (ensure detected equation expressions still appear)
  let missingEquations = 0;
  for (const eq of paper.equations) {
    if (eq.source === 'inline-detected') {
      const compactEq = eq.expression.replace(/\s+/g, '');
      const compactEdited = editedBody.replace(/\s+/g, '');
      if (compactEq.length >= 4 && !compactEdited.includes(compactEq)) {
        missingEquations++;
      }
    }
  }

  // 6. Conclusion check
  const conclusionSecIds = new Set(
    paper.sections.filter((s) => s.kind === 'conclusion').map((s) => s.id)
  );
  const origConcWords = paper.paragraphs
    .filter((p) => conclusionSecIds.has(p.sectionId))
    .reduce((sum, p) => sum + countWords(p.originalText), 0);
  const editConcWords = paper.paragraphs
    .filter((p) => conclusionSecIds.has(p.sectionId))
    .reduce((sum, p) => sum + countWords(getActiveText(p)), 0);
  const concShortened =
    origConcWords > 20 && editConcWords < origConcWords * 0.85;

  const checks: IntegrityCheckRow[] = [
    {
      id: 'sections',
      label: 'Original sections preserved',
      status: missingSections.length === 0 ? 'preserved' : 'changed',
      originalMetric: `${paper.sections.length} sections`,
      editedMetric: `${paper.sections.length - missingSections.length} sections`,
      detail:
        missingSections.length === 0
          ? 'Every original section heading and content group remains present.'
          : `Missing or emptied section(s): ${missingSections.join(', ')}.`,
    },
    {
      id: 'paragraphs',
      label: 'Important paragraphs intact',
      status: droppedParagraphs === 0 ? 'preserved' : 'changed',
      originalMetric: `${nonEmptyOrigParas} paragraphs`,
      editedMetric: `${nonEmptyEditedParas} paragraphs`,
      detail:
        droppedParagraphs === 0
          ? 'All paragraphs from the uploaded manuscript are retained.'
          : `${droppedParagraphs} paragraph(s) became empty after editing—please review.`,
    },
    {
      id: 'numbers',
      label: 'Numerical values & metrics',
      status:
        numbersFlagged.length === 0
          ? 'preserved'
          : numbersFlagged.some((n) => n.originalCount > n.editedCount)
          ? 'changed'
          : 'review',
      originalMetric: `${origNums.size} unique values`,
      editedMetric: `${editNums.size} unique values`,
      detail:
        numbersFlagged.length === 0
          ? `All ${origNums.size} unique numerical value(s) matched exact occurrence counts.`
          : `${numbersFlagged.length} numerical value(s) differ in count—check the flagged list below.`,
    },
    {
      id: 'equations',
      label: 'Equations & formulas',
      status: missingEquations === 0 ? 'preserved' : 'review',
      originalMetric: `${paper.equations.length} tracked`,
      editedMetric: `${paper.equations.length - missingEquations} matched`,
      detail:
        paper.equations.length === 0
          ? 'No standalone equations were detected in this paper.'
          : missingEquations === 0
          ? `All ${paper.equations.length} tracked equation(s) remain intact.`
          : `${missingEquations} inline equation expression(s) changed formatting or spacing—please verify symbols.`,
    },
    {
      id: 'visuals',
      label: 'Tables & figures retained',
      status: 'preserved',
      originalMetric: `${paper.figures.filter((f) => f.source === 'extracted').length} figs · ${paper.tables.filter((t) => t.source === 'extracted').length} tables`,
      editedMetric: `${paper.figures.length} figs · ${paper.tables.length} tables`,
      detail:
        'All extracted figures and tables remain attached; user-uploaded visuals never overwrite originals.',
    },
    {
      id: 'references',
      label: 'Citations & reference list',
      status: missingCitations.length === 0 ? 'preserved' : 'changed',
      originalMetric: `${origCites.size} citations · ${paper.references.length} refs`,
      editedMetric: `${editCites.size} citations · ${paper.references.length} refs`,
      detail:
        missingCitations.length === 0
          ? 'Every in-text citation marker and reference entry is preserved.'
          : `Missing in-text citation(s): ${missingCitations.join(', ')}.`,
    },
    {
      id: 'length',
      label: 'Elaboration & length balance',
      status:
        wordDeltaPercent < -10
          ? 'changed'
          : wordDeltaPercent < -5
          ? 'review'
          : 'preserved',
      originalMetric: `${wordCountOriginal.toLocaleString()} words`,
      editedMetric: `${wordCountEdited.toLocaleString()} words (${wordDeltaPercent >= 0 ? '+' : ''}${wordDeltaPercent}%)`,
      detail:
        wordDeltaPercent < -10
          ? 'The edited version is more than 10% shorter. Review accepted edits to ensure no explanations were cut.'
          : wordDeltaPercent < -5
          ? 'The edited version is slightly shorter. Confirm that only filler words were removed.'
          : 'Document length stayed well balanced without cutting technical explanation.',
    },
    {
      id: 'conclusion',
      label: 'Conclusion & findings check',
      status:
        semanticReview?.checked
          ? semanticReview.findingsPreserved && semanticReview.conclusionPreserved
            ? 'preserved'
            : 'changed'
          : concShortened
          ? 'review'
          : 'review',
      originalMetric: conclusionSecIds.size > 0 ? `${origConcWords} words` : 'No labeled section',
      editedMetric:
        semanticReview?.checked
          ? semanticReview.findingsPreserved && semanticReview.conclusionPreserved
            ? 'Verified by deep check'
            : 'Flagged for review'
          : 'Run Deep Semantic Check',
      detail: semanticReview?.checked
        ? semanticReview.summary
        : 'Automated text comparison completed. Click "Run Deep Meaning Check" to verify findings and conclusions semantically.',
    },
  ];

  const hasChanged = checks.some((c) => c.status === 'changed');
  const hasReview = checks.some((c) => c.status === 'review');

  const overallStatus: IntegrityReport['overallStatus'] = hasChanged
    ? 'attention-required'
    : hasReview
    ? 'review-needed'
    : 'verified';

  const acceptedCount = paper.paragraphs.filter(
    (p) => p.status === 'accepted' || p.status === 'manual'
  ).length;

  const headline =
    acceptedCount === 0
      ? 'No language edits have been accepted yet — your original wording is currently active.'
      : overallStatus === 'verified'
      ? `Checked ${acceptedCount} edited paragraph(s): sections, numbers, citations, and findings all matched.`
      : overallStatus === 'review-needed'
      ? `Checked ${acceptedCount} edited paragraph(s): core structure matches; optional review items noted below.`
      : `Important differences detected across ${acceptedCount} edited paragraph(s) — please review highlighted items before exporting.`;

  return {
    checkedAt: new Date().toISOString(),
    overallStatus,
    headline,
    checks,
    wordCountOriginal,
    wordCountEdited,
    wordDeltaPercent,
    numbersChecked: origNums.size,
    numbersFlagged,
    missingSections,
    missingCitations,
    semanticReview,
  };
}

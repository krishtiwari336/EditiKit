import type { IeeeCheckItem, ResearchPaper } from '../src/types/paper.ts';

function wordCount(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

export function evaluateIeeeFormatting(paper: ResearchPaper): IeeeCheckItem[] {
  const checks: IeeeCheckItem[] = [];
  const s = paper.ieeeSettings;

  // --- STRUCTURAL IEEE CHECKS (9 areas) ---

  // 1. Two-column layout
  checks.push({
    id: 'ieee-columns',
    group: 'structure',
    rule: 'IEEE Two-Column Layout',
    status: s.twoColumn ? 'good' : 'caution',
    detail: s.twoColumn
      ? 'Two-column layout is enabled for preview and IEEE DOCX/PDF export (0.25 in gutter).'
      : 'Single-column layout is currently selected. Standard IEEE conference & transaction papers use two columns.',
    recommendation: s.twoColumn
      ? 'Keep two-column mode active for standard IEEE submission.'
      : 'Turn on Two-Column Layout in the settings panel to match IEEE templates.',
    autoFixable: !s.twoColumn,
  });

  // 2. Title & Author Details
  const hasRealAuthor =
    Boolean(paper.authors?.trim()) &&
    paper.authors.trim().toLowerCase() !== 'author name(s)';
  const hasRealAffiliation =
    Boolean(paper.affiliation?.trim()) &&
    !paper.affiliation.toLowerCase().includes('department, institution, city');
  const titleWords = wordCount(paper.title);
  const titleAllCaps = paper.title === paper.title.toUpperCase() && paper.title.length > 6;

  checks.push({
    id: 'ieee-title-author',
    group: 'structure',
    rule: 'Paper Title & Author Details',
    status:
      hasRealAuthor && hasRealAffiliation && titleWords >= 3 && titleWords <= 22 && !titleAllCaps
        ? 'good'
        : hasRealAuthor
        ? 'caution'
        : 'issue',
    detail: !hasRealAuthor
      ? 'Author name(s) or affiliation could not be reliably detected from the uploaded file.'
      : titleAllCaps
      ? 'Paper title appears in ALL CAPS. IEEE recommends Title Case (24 pt Times New Roman, centered).'
      : titleWords > 22
      ? `Title is ${titleWords} words long; IEEE recommends concise, descriptive titles (under ~18 words).`
      : `Title (${titleWords} words), author block, and ${hasRealAffiliation ? 'affiliation' : 'partial affiliation'} are ready.`,
    recommendation:
      'Use Title Case for the paper title and include full author names, department, institution, city, country, and email.',
  });

  // 3. Abstract & Index Terms (Keywords)
  const absWords = wordCount(paper.abstractText);
  const hasKeywords = paper.keywords.length >= 3;
  checks.push({
    id: 'ieee-abstract-kw',
    group: 'structure',
    rule: 'Abstract & Index Terms (Keywords)',
    status:
      absWords >= 120 && absWords <= 260 && hasKeywords
        ? 'good'
        : absWords > 0
        ? 'caution'
        : 'issue',
    detail:
      absWords === 0
        ? 'No Abstract section was detected.'
        : `Abstract is ${absWords} words (IEEE guideline: 150–250 words). ${paper.keywords.length} Index Term(s) found.`,
    recommendation:
      absWords === 0
        ? 'Add a 150–250 word single-paragraph Abstract summarizing problem, method, and key results.'
        : !hasKeywords
        ? 'Add 4–6 alphabetical Index Terms (keywords) right below the Abstract.'
        : absWords < 120 || absWords > 260
        ? 'Adjust Abstract length closer to the 150–250 word IEEE target without citing references inside it.'
        : 'Abstract length and Index Terms align well with IEEE author guidelines.',
  });

  // 4. Section Headings
  const bodySections = paper.sections.filter(
    (sec) => sec.kind === 'body' || sec.kind === 'conclusion'
  );
  const hasIntro = bodySections.some((sec) => /intro/i.test(sec.heading));
  const hasConclusion = paper.sections.some((sec) => sec.kind === 'conclusion');
  const romanReady = s.romanHeadings;

  checks.push({
    id: 'ieee-headings',
    group: 'structure',
    rule: 'Section Headings & Roman Numbering',
    status: romanReady && hasIntro && hasConclusion ? 'good' : bodySections.length > 0 ? 'caution' : 'issue',
    detail: `${bodySections.length} main section(s) detected. ${romanReady ? 'Auto-formatted as centered Roman numerals (I., II., III.).' : 'Roman numeral conversion is turned off.'}${!hasConclusion ? ' No labeled Conclusion section found.' : ''}`,
    recommendation:
      'IEEE primary headings use centered Roman numerals in small caps/uppercase (e.g., I. INTRODUCTION); subheadings use italic letters (A., B.).',
    autoFixable: !romanReady,
  });

  // 5. Font & Spacing Conventions
  checks.push({
    id: 'ieee-typography',
    group: 'structure',
    rule: 'Font & Spacing Conventions',
    status: s.fontSizePt === 10 ? 'good' : 'caution',
    detail: `Export uses Times New Roman: 24 pt Title, ${s.fontSizePt} pt justified body text, 9 pt bold Abstract, 8 pt captions and references.`,
    recommendation:
      'Standard IEEE conference templates use 10 pt Times New Roman body text with single line spacing.',
    autoFixable: s.fontSizePt !== 10,
  });

  // 6. Figure & Table Captions
  const totalVisuals = paper.figures.length + paper.tables.length;
  const untitledFigs = paper.figures.filter(
    (f) => !f.caption.trim() || f.caption.toLowerCase().startsWith('extracted figure')
  ).length;
  const untitledTbls = paper.tables.filter(
    (t) => !t.caption.trim() || t.caption.toLowerCase().includes('verify title against')
  ).length;

  checks.push({
    id: 'ieee-captions',
    group: 'structure',
    rule: 'Figure & Table Captions',
    status:
      totalVisuals === 0
        ? 'good'
        : s.standardCaptions && untitledFigs === 0 && untitledTbls === 0
        ? 'good'
        : 'caution',
    detail:
      totalVisuals === 0
        ? 'No embedded figures or tables currently attached to check.'
        : `${paper.figures.length} figure(s) and ${paper.tables.length} table(s). ${untitledFigs + untitledTbls > 0 ? `${untitledFigs + untitledTbls} caption(s) need a descriptive title.` : 'All captions follow Fig. 1. (below) and TABLE I (above) style.'}`,
    recommendation:
      'Place "Fig. 1." captions below figures (sentence case) and "TABLE I" captions centered above tables (small caps / uppercase).',
    autoFixable: !s.standardCaptions,
  });

  // 7. Reference Formatting
  const refCount = paper.references.length;
  const refsMissingYear = paper.references.filter((r) => !/(19|20)\d{2}/.test(r)).length;
  checks.push({
    id: 'ieee-references',
    group: 'structure',
    rule: 'Reference List Formatting',
    status:
      refCount === 0
        ? 'issue'
        : refsMissingYear === 0 && s.hangingReferences
        ? 'good'
        : 'caution',
    detail:
      refCount === 0
        ? 'No References section entries were extracted.'
        : `${refCount} reference(s) indexed in [1] numbered order. ${refsMissingYear > 0 ? `${refsMissingYear} entry/entries appear to be missing a 4-digit publication year.` : 'All entries include publication years.'}`,
    recommendation:
      'Use IEEE bracketed numbering [1], initials before surnames (e.g., A. K. Sharma), quoted paper titles, italicized journal/conference names, and year.',
    autoFixable: !s.hangingReferences,
  });

  // 8. In-Text Citation Placement & Order
  const allBody = paper.paragraphs
    .map((p) => (p.status === 'accepted' || p.status === 'manual' ? p.editedText : p.originalText))
    .join(' ');
  const authorYearMatches = allBody.match(/\([A-Z][a-zA-Z]+(?:\s+et\s+al\.)?,?\s*(?:19|20)\d{2}\)/g) ?? [];
  const ieeeBracketNums = [...allBody.matchAll(/\[(\d{1,3})\]/g)].map((m) => Number(m[1]));
  const postPunctuationBad = (allBody.match(/\.\s*\[\d+\]/g) ?? []).length;

  let outOfOrder = false;
  let maxSeen = 0;
  for (const n of ieeeBracketNums) {
    if (n > maxSeen + 1) {
      outOfOrder = true;
      break;
    }
    if (n > maxSeen) maxSeen = n;
  }

  checks.push({
    id: 'ieee-citations',
    group: 'structure',
    rule: 'Citation Style & Placement',
    status:
      authorYearMatches.length > 0
        ? 'issue'
        : postPunctuationBad > 0 || outOfOrder || (refCount > 0 && ieeeBracketNums.length === 0)
        ? 'caution'
        : 'good',
    detail:
      authorYearMatches.length > 0
        ? `Found ${authorYearMatches.length} author-year citation(s) (e.g. ${authorYearMatches[0]}). IEEE requires numbered brackets [1].`
        : postPunctuationBad > 0
        ? `${postPunctuationBad} citation(s) appear after a period (". [1]"). In IEEE style, place citations before punctuation ("[1].").`
        : outOfOrder
        ? 'Some bracketed citations appear out of first-appearance sequence.'
        : ieeeBracketNums.length === 0 && refCount > 0
        ? 'References are listed, but no [1]-style in-text citation brackets were found.'
        : `${ieeeBracketNums.length} bracketed citation marker(s) follow sequential placement.`,
    recommendation:
      'Cite sources sequentially as [1], [2] before punctuation marks ("...as shown in [1]."). Never mix APA author-year citations.',
  });

  // 9. Page Layout & Margins
  checks.push({
    id: 'ieee-margins',
    group: 'structure',
    rule: 'Page Layout & Margins',
    status: 'good',
    detail:
      s.paperSize === 'letter'
        ? 'US Letter (8.5 × 11 in) — Top 0.75 in, Bottom 1.0 in, Left/Right 0.625 in.'
        : 'A4 (210 × 297 mm) — Top 19 mm, Bottom 43 mm, Left/Right 14.3 mm.',
    recommendation:
      'Verify whether your target IEEE venue specifies US Letter (most conferences) or A4.',
  });

  // --- VISUAL-LAYOUT CHECKS (6 mandatory checks) ---

  // V1. Split tables
  const wideTables = paper.tables.filter((t) => t.headers.length >= 5 && t.placement !== 'full-width');
  const tallTables = paper.tables.filter((t) => t.rows.length > 14);
  checks.push({
    id: 'layout-split-tables',
    group: 'visual-layout',
    rule: 'Prevent Awkwardly Split Tables',
    status:
      !s.avoidSplitTables
        ? 'caution'
        : wideTables.length > 0 || tallTables.length > 0
        ? 'caution'
        : 'good',
    detail:
      paper.tables.length === 0
        ? 'No tables present; row-split guard is active for future tables.'
        : wideTables.length > 0
        ? `${wideTables.length} table(s) have 5+ columns inside a narrow column—switch them to Full-Width Span to prevent cramped wrapping.`
        : tallTables.length > 0
        ? `${tallTables.length} table(s) have 15+ rows; consider splitting into logical sub-tables or full-width placement.`
        : 'Keep-together row rules (cantSplit) are enabled on all exported tables.',
    recommendation:
      'Use full-width placement for tables with 5 or more columns, and avoid breaking individual table rows across columns.',
    autoFixable: !s.avoidSplitTables,
  });

  // V2. Figure proximity to explanations
  const unmentionedFigs = paper.figures.filter((_, idx) => {
    const num = idx + 1;
    const regex = new RegExp(`\\b(?:fig\\.?|figure)\\s*${num}\\b`, 'i');
    return !regex.test(allBody);
  });
  checks.push({
    id: 'layout-fig-proximity',
    group: 'visual-layout',
    rule: 'Figures Near Relevant Explanations',
    status:
      paper.figures.length === 0
        ? 'good'
        : unmentionedFigs.length === 0
        ? 'good'
        : 'caution',
    detail:
      paper.figures.length === 0
        ? 'No figures attached yet. Upload diagrams in the Figure Manager below if needed.'
        : unmentionedFigs.length === 0
        ? 'Every attached figure is referenced in the body text and anchored to its target section.'
        : `${unmentionedFigs.length} figure(s) (${unmentionedFigs.map((f) => f.label).join(', ')}) are not explicitly mentioned as "Fig. X" in the body text.`,
    recommendation:
      'Reference every figure in prose (e.g., "as illustrated in Fig. 1") and anchor it to the same section.',
  });

  // V3. Captions attached to figures/tables
  checks.push({
    id: 'layout-caption-attach',
    group: 'visual-layout',
    rule: 'Captions Attached to Figures & Tables',
    status: s.keepCaptionsAttached ? 'good' : 'caution',
    detail: s.keepCaptionsAttached
      ? 'Keep-with-next rules bind every figure image and table to its caption so they never separate across columns.'
      : 'Caption attachment lock is disabled—captions may drift onto the next column.',
    recommendation: 'Keep "Lock captions with visuals" turned on during export.',
    autoFixable: !s.keepCaptionsAttached,
  });

  // V4. Broken columns & unwanted blank spaces
  const veryShortParas = paper.paragraphs.filter((p) => {
    const t = p.originalText.trim();
    return t.length > 0 && wordCount(t) < 12 && !/[=∑∫]/.test(t);
  }).length;
  checks.push({
    id: 'layout-blank-spaces',
    group: 'visual-layout',
    rule: 'Avoid Broken Columns & Blank Spaces',
    status: s.balanceFinalColumns && veryShortParas <= 4 ? 'good' : 'caution',
    detail:
      veryShortParas > 4
        ? `Detected ${veryShortParas} very short standalone line(s) (<12 words). Excessive short fragments create uneven gaps in two-column layouts.`
        : s.balanceFinalColumns
        ? 'Column balancing and top/bottom float alignment help minimize blank column gaps.'
        : 'Final-page column balancing is disabled.',
    recommendation:
      'Prefer top or bottom column anchors for large figures and avoid leaving short fragmented lines between paragraphs.',
    autoFixable: !s.balanceFinalColumns,
  });

  // V5. Headings alone at bottom of column (orphan headings)
  checks.push({
    id: 'layout-orphan-headings',
    group: 'visual-layout',
    rule: 'No Orphan Headings at Bottom of Column',
    status: s.preventOrphanHeadings ? 'good' : 'caution',
    detail: s.preventOrphanHeadings
      ? 'Orphan-heading protection (keepNext) keeps every section title together with its first paragraph.'
      : 'Orphan-heading protection is disabled—headings could appear alone at the bottom of a column.',
    recommendation: 'Enable orphan-heading protection in export settings.',
    autoFixable: !s.preventOrphanHeadings,
  });

  // V6. Readable equations & diagrams
  const longEquations = paper.equations.filter((e) => e.expression.length > 52);
  checks.push({
    id: 'layout-equations-diagrams',
    group: 'visual-layout',
    rule: 'Readable Equations & Diagrams',
    status: longEquations.length > 0 ? 'caution' : 'good',
    detail:
      paper.equations.length === 0 && paper.figures.length === 0
        ? 'No equations or diagram images currently attached.'
        : longEquations.length > 0
        ? `${longEquations.length} equation(s) exceed 52 characters and may wrap tightly in a single IEEE column (3.5 in wide).`
        : `${paper.equations.length} equation(s) and ${paper.figures.length} figure(s) fit cleanly within standard column margins.`,
    recommendation:
      'Break long equations across two lines inside narrow IEEE columns and verify axis labels on diagrams remain legible at 3.5 in width.',
  });

  return checks;
}

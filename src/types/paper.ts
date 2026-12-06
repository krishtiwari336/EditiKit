export type PaperFormat = 'docx' | 'pdf';

export type PaperStage =
  | 'uploaded'
  | 'analyzed'
  | 'edited'
  | 'formatted'
  | 'ready';

export interface PaperParagraph {
  id: string;
  sectionId: string;
  originalText: string;
  editedText: string;
  status: 'original' | 'suggested' | 'accepted' | 'rejected' | 'manual';
  changeSummary?: string;
  changeCategories?: string[];
  preservationNote?: string;
}

export interface PaperSection {
  id: string;
  order: number;
  heading: string;
  ieeeHeading: string;
  level: 1 | 2;
  kind: 'abstract' | 'keywords' | 'body' | 'conclusion' | 'references' | 'acknowledgment';
}

export interface PaperFigure {
  id: string;
  label: string; // e.g. "Fig. 1"
  caption: string;
  dataUrl: string; // Validated image/png, image/jpeg, or image/webp base64 data URL
  mimeType: 'image/png' | 'image/jpeg' | 'image/webp';
  sectionId: string;
  placement: 'top' | 'bottom' | 'inline' | 'full-width';
  widthHint?: number;
  heightHint?: number;
  source: 'extracted' | 'user-uploaded';
  fileName?: string;
}

export interface PaperTable {
  id: string;
  label: string; // e.g. "TABLE I"
  caption: string;
  headers: string[];
  rows: string[][];
  sectionId: string;
  placement: 'top' | 'bottom' | 'inline' | 'full-width';
  source: 'extracted' | 'user-added';
}

export interface PaperEquation {
  id: string;
  number: number;
  expression: string;
  sectionId: string;
  source: 'extracted' | 'inline-detected';
}

export type IssueSeverity = 'good' | 'caution' | 'issue';

export type IssueCategory =
  | 'language'
  | 'repetition'
  | 'grammar'
  | 'formatting'
  | 'ieee'
  | 'tables_figures'
  | 'references';

export interface AnalysisIssue {
  id: string;
  category: IssueCategory;
  severity: IssueSeverity;
  title: string;
  explanation: string;
  location: string;
  excerpt?: string;
  suggestion: string;
}

export interface AiStyleIndicator {
  id: string;
  patternType: string;
  severity: 'low' | 'moderate' | 'notable';
  excerpt: string;
  location: string;
  explanation: string;
  tip: string;
}

export interface AnalysisScores {
  overall: number;
  clarityAndTone: number;
  grammarAndFlow: number;
  structureAndCitations: number;
  ieeeReadiness: number;
}

export interface AnalysisReport {
  generatedAt: string;
  modelUsed: string;
  summary: string;
  scores: AnalysisScores;
  strengths: string[];
  issues: AnalysisIssue[];
  aiStyleIndicators: AiStyleIndicator[];
  aiDisclaimer: string;
  readingLevel: string;
  avgSentenceLength: number;
  passiveVoiceCount: number;
  repeatedPhrases: Array<{ phrase: string; count: number }>;
  isBasicTier: boolean;
}

export interface IeeeFormatSettings {
  template: 'ieee-conference' | 'ieee-journal';
  twoColumn: boolean;
  romanHeadings: boolean;
  standardCaptions: boolean;
  hangingReferences: boolean;
  preventOrphanHeadings: boolean;
  keepCaptionsAttached: boolean;
  avoidSplitTables: boolean;
  balanceFinalColumns: boolean;
  fontSizePt: 10 | 9;
  paperSize: 'letter' | 'a4';
}

export interface IeeeCheckItem {
  id: string;
  group: 'structure' | 'visual-layout';
  rule: string;
  status: IssueSeverity;
  detail: string;
  recommendation: string;
  autoFixable?: boolean;
}

export interface NumericCheckItem {
  value: string;
  originalCount: number;
  editedCount: number;
  status: 'preserved' | 'changed' | 'added';
}

export interface IntegrityCheckRow {
  id: string;
  label: string;
  status: 'preserved' | 'review' | 'changed';
  originalMetric: string;
  editedMetric: string;
  detail: string;
}

export interface IntegrityReport {
  checkedAt: string;
  overallStatus: 'verified' | 'review-needed' | 'attention-required';
  headline: string;
  checks: IntegrityCheckRow[];
  wordCountOriginal: number;
  wordCountEdited: number;
  wordDeltaPercent: number;
  numbersChecked: number;
  numbersFlagged: NumericCheckItem[];
  missingSections: string[];
  missingCitations: string[];
  semanticReview?: {
    checked: boolean;
    findingsPreserved: boolean;
    conclusionPreserved: boolean;
    summary: string;
    flaggedChanges: Array<{
      section: string;
      concern: string;
      severity: 'caution' | 'issue';
    }>;
  };
}

export interface ResearchPaper {
  id: string;
  fileName: string;
  format: PaperFormat;
  fileSizeBytes: number;
  uploadedAt: string;
  updatedAt: string;
  pageCount: number;
  pageCountSource: 'exact-pdf' | 'docx-metadata' | 'estimated';
  wordCount: number;
  stage: PaperStage;
  isSample?: boolean;
  title: string;
  authors: string;
  affiliation: string;
  authorEmail: string;
  abstractText: string;
  keywords: string[];
  sections: PaperSection[];
  paragraphs: PaperParagraph[];
  figures: PaperFigure[];
  tables: PaperTable[];
  equations: PaperEquation[];
  references: string[];
  extractionWarnings: string[];
  analysis?: AnalysisReport;
  ieeeSettings: IeeeFormatSettings;
  ieeeChecks?: IeeeCheckItem[];
  integrity?: IntegrityReport;
}

export interface SubscriptionState {
  plan: 'free' | 'premium-demo';
  activatedAt?: string;
  expiresAt?: string;
  demoReferenceId?: string;
}

export type NavSection =
  | 'home'
  | 'papers'
  | 'workspace'
  | 'ieee'
  | 'pricing'
  | 'help';

export type WorkspaceTab =
  | 'preview'
  | 'analyze'
  | 'edit'
  | 'integrity'
  | 'export';

export const FREE_PAGE_LIMIT = 5;

export const DEFAULT_IEEE_SETTINGS: IeeeFormatSettings = {
  template: 'ieee-conference',
  twoColumn: true,
  romanHeadings: true,
  standardCaptions: true,
  hangingReferences: true,
  preventOrphanHeadings: true,
  keepCaptionsAttached: true,
  avoidSplitTables: true,
  balanceFinalColumns: true,
  fontSizePt: 10,
  paperSize: 'letter',
};

import { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FileSearch,
  Info,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { IssueCategory, IssueSeverity, ResearchPaper } from '../types/paper';

interface AnalyzerPanelProps {
  paper: ResearchPaper;
  isAnalyzing: boolean;
  onRunAnalysis: () => void;
  onGoToEditor: () => void;
}

const CATEGORY_LABELS: Record<'all' | IssueCategory, string> = {
  all: 'All',
  language: 'Clarity & Tone',
  repetition: 'Repetition',
  grammar: 'Grammar',
  formatting: 'Formatting',
  ieee: 'IEEE Style',
  tables_figures: 'Tables & Figures',
  references: 'References',
};

function severityMeta(sev: IssueSeverity) {
  if (sev === 'good') {
    return {
      label: 'Good',
      color: '#16A34A',
      bg: 'bg-[#ECFDF3]',
      text: 'text-[#15803D]',
      border: 'border-[#BBF7D0]',
      Icon: CheckCircle2,
    };
  }
  if (sev === 'caution') {
    return {
      label: 'Needs Attention',
      color: '#D97706',
      bg: 'bg-[#FFF8E6]',
      text: 'text-[#B45309]',
      border: 'border-[#FDE68A]',
      Icon: AlertTriangle,
    };
  }
  return {
    label: 'Issue to Fix',
    color: '#DC2626',
    bg: 'bg-[#FEF2F2]',
    text: 'text-[#B91C1C]',
    border: 'border-[#FECACA]',
    Icon: AlertCircle,
  };
}

function scoreBarColor(score: number): string {
  if (score >= 80) return '#16A34A';
  if (score >= 60) return '#2476A8';
  return '#D97706';
}

export function AnalyzerPanel({
  paper,
  isAnalyzing,
  onRunAnalysis,
  onGoToEditor,
}: AnalyzerPanelProps) {
  const [categoryFilter, setCategoryFilter] = useState<'all' | IssueCategory>('all');
  const [severityFilter, setSeverityFilter] = useState<'all' | IssueSeverity>('all');

  const report = paper.analysis;

  const filteredIssues = useMemo(() => {
    if (!report) return [];
    return report.issues.filter((i) => {
      if (categoryFilter !== 'all' && i.category !== categoryFilter) return false;
      if (severityFilter !== 'all' && i.severity !== severityFilter) return false;
      return true;
    });
  }, [report, categoryFilter, severityFilter]);

  if (isAnalyzing) {
    return (
      <div className="editikit-card rounded-2xl p-12 text-center space-y-4">
        <div className="mx-auto w-14 h-14 rounded-2xl bg-[#EAF6FF] text-[#2476A8] flex items-center justify-center">
          <Loader2 className="w-7 h-7 animate-spin" />
        </div>
        <h2 className="text-xl font-bold text-[#183247]">
          Analyzing your research paper...
        </h2>
        <p className="text-sm text-[#4E6A80] max-w-md mx-auto">
          Reading every section for clarity, grammar, repetition, citations, IEEE style conventions, and writing-style patterns. This usually takes 5–12 seconds.
        </p>
        <div className="max-w-sm mx-auto h-2 rounded-full bg-[#EAF4FC] overflow-hidden">
          <div className="h-full w-2/3 rounded-full bg-[#2476A8] animate-pulse" />
        </div>
      </div>
    );
  }

  if (!report) {
    return (
      <div className="editikit-card rounded-2xl p-10 sm:p-14 text-center space-y-5">
        <div className="mx-auto w-14 h-14 rounded-2xl bg-[#EAF6FF] text-[#2476A8] flex items-center justify-center">
          <FileSearch className="w-7 h-7" />
        </div>
        <div className="max-w-lg mx-auto space-y-2">
          <h2 className="text-2xl font-bold text-[#183247]">
            Ready to analyze “{paper.fileName}”
          </h2>
          <p className="text-sm text-[#4E6A80] leading-relaxed">
            Before changing a single word, EDITIKIT scans your paper and builds a clear visual report covering academic clarity, repetition, grammar, references, figure/table placement, and IEEE readiness.
          </p>
        </div>
        <button
          type="button"
          onClick={onRunAnalysis}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#2476A8] text-white text-sm sm:text-base font-semibold hover:bg-[#1B5D87] transition-colors cursor-pointer shadow-xs"
        >
          <FileSearch className="w-4 h-4" />
          <span>Run Paper Analysis</span>
        </button>
      </div>
    );
  }

  const goodCount = report.issues.filter((i) => i.severity === 'good').length;
  const cautionCount = report.issues.filter((i) => i.severity === 'caution').length;
  const issueCount = report.issues.filter((i) => i.severity === 'issue').length;

  const scoreChartData = [
    { name: 'Clarity & Tone', score: report.scores.clarityAndTone, fill: '#2476A8' },
    { name: 'Grammar & Flow', score: report.scores.grammarAndFlow, fill: '#3B94C9' },
    { name: 'Structure & Cites', score: report.scores.structureAndCitations, fill: '#57B0E0' },
    { name: 'IEEE Readiness', score: report.scores.ieeeReadiness, fill: '#F2BC3D' },
  ];

  const severityChartData = [
    { name: 'Good', count: goodCount, fill: '#16A34A' },
    { name: 'Caution', count: cautionCount, fill: '#F2BC3D' },
    { name: 'Needs Fix', count: issueCount, fill: '#DC2626' },
  ];

  const scoreCards = [
    { label: 'Overall Score', value: report.scores.overall, sub: 'Combined readiness' },
    { label: 'Clarity & Tone', value: report.scores.clarityAndTone, sub: 'Academic phrasing' },
    { label: 'Grammar & Flow', value: report.scores.grammarAndFlow, sub: 'Sentence structure' },
    { label: 'Structure & Cites', value: report.scores.structureAndCitations, sub: 'Sections & refs' },
    { label: 'IEEE Readiness', value: report.scores.ieeeReadiness, sub: 'Template alignment' },
  ];

  return (
    <div className="space-y-8">
      {/* Executive Summary Banner */}
      <div className="editikit-card rounded-2xl p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2 max-w-3xl">
          <div className="text-xs font-semibold text-[#2476A8] tabular-nums">
            Analysis Report · Updated {new Date(report.generatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} · Reading level: {report.readingLevel}
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-[#183247]">
            Here is what we found in your paper
          </h2>
          <p className="text-sm sm:text-base text-[#4E6A80] leading-relaxed">
            {report.summary}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onRunAnalysis}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-[#D6E9F8] bg-white text-sm font-medium text-[#183247] hover:bg-[#F5FAFF] cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Re-analyze</span>
          </button>
          <button
            type="button"
            onClick={onGoToEditor}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#2476A8] text-white text-sm font-semibold hover:bg-[#1B5D87] cursor-pointer whitespace-nowrap"
          >
            <span>Next: Improve Writing</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 5 Score Cards with Progress Bars */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {scoreCards.map((card, idx) => (
          <div
            key={card.label}
            className={`editikit-card rounded-2xl p-4 sm:p-5 ${
              idx === 0 ? 'col-span-2 sm:col-span-1 bg-gradient-to-br from-[#EAF6FF] to-white' : ''
            }`}
          >
            <p className="text-xs font-semibold text-[#4E6A80]">{card.label}</p>
            <div className="mt-2 flex items-baseline gap-1 tabular-nums">
              <span className="text-3xl font-extrabold text-[#183247]">
                {card.value}
              </span>
              <span className="text-xs text-[#7D97AB]">/100</span>
            </div>
            <div className="mt-3 h-2 w-full rounded-full bg-[#E6F2FC] overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${card.value}%`,
                  backgroundColor: scoreBarColor(card.value),
                }}
              />
            </div>
            <p className="mt-2 text-[11px] text-[#7D97AB]">{card.sub}</p>
          </div>
        ))}
      </div>

      {/* Visual Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="editikit-card rounded-2xl p-6 lg:col-span-2">
          <h3 className="text-base font-bold text-[#183247] mb-1">
            Score Breakdown by Area
          </h3>
          <p className="text-xs text-[#4E6A80] mb-4">
            Higher scores mean cleaner phrasing and closer alignment with standard academic expectations.
          </p>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={scoreChartData}
                layout="vertical"
                margin={{ top: 4, right: 24, left: 8, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E6F2FC" horizontal={false} />
                <XAxis
                  type="number"
                  domain={[0, 100]}
                  tick={{ fill: '#4E6A80', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={118}
                  tick={{ fill: '#183247', fontSize: 12, fontWeight: 500 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(v) => [`${String(v)} / 100`, 'Score']}
                  contentStyle={{
                    borderRadius: 12,
                    borderColor: '#D6E9F8',
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="score" radius={[0, 8, 8, 0]} barSize={22}>
                  {scoreChartData.map((entry) => (
                    <Cell key={entry.name} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="editikit-card rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <h3 className="text-base font-bold text-[#183247] mb-1">
              Observation Summary
            </h3>
            <p className="text-xs text-[#4E6A80] mb-4">
              {report.issues.length} total items reviewed across your manuscript.
            </p>
            <div className="h-40 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={severityChartData}
                  margin={{ top: 6, right: 8, left: -18, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E6F2FC" vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fill: '#183247', fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fill: '#4E6A80', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(v) => [`${String(v)} items`, 'Count']}
                    contentStyle={{
                      borderRadius: 12,
                      borderColor: '#D6E9F8',
                      fontSize: 12,
                    }}
                  />
                  <Bar dataKey="count" radius={[8, 8, 0, 0]} barSize={36}>
                    {severityChartData.map((d) => (
                      <Cell key={d.name} fill={d.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="pt-4 mt-4 border-t border-[#E6F2FC] grid grid-cols-3 gap-2 text-center tabular-nums">
            <div>
              <div className="text-lg font-extrabold text-[#16A34A]">{goodCount}</div>
              <div className="text-[11px] text-[#4E6A80]">Good</div>
            </div>
            <div>
              <div className="text-lg font-extrabold text-[#B45309]">{cautionCount}</div>
              <div className="text-[11px] text-[#4E6A80]">Caution</div>
            </div>
            <div>
              <div className="text-lg font-extrabold text-[#DC2626]">{issueCount}</div>
              <div className="text-[11px] text-[#4E6A80]">Needs Fix</div>
            </div>
          </div>
        </div>
      </div>

      {/* Strengths + Writing Stats */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="editikit-card rounded-2xl p-6 lg:col-span-2">
          <h3 className="text-base font-bold text-[#183247] mb-3">
            What is already working well
          </h3>
          <ul className="space-y-2.5 text-sm text-[#183247]">
            {report.strengths.map((s, idx) => (
              <li key={idx} className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0 mt-1" />
                <span>{s}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="editikit-card rounded-2xl p-6 space-y-3">
          <h3 className="text-base font-bold text-[#183247]">
            Quick Writing Stats
          </h3>
          <dl className="divide-y divide-[#E6F2FC] text-sm tabular-nums">
            <div className="py-2 flex justify-between">
              <dt className="text-[#4E6A80]">Avg. sentence length</dt>
              <dd className="font-semibold text-[#183247]">
                {report.avgSentenceLength} words
              </dd>
            </div>
            <div className="py-2 flex justify-between">
              <dt className="text-[#4E6A80]">Passive-voice phrases</dt>
              <dd className="font-semibold text-[#183247]">
                {report.passiveVoiceCount}
              </dd>
            </div>
            <div className="py-2">
              <dt className="text-[#4E6A80] mb-1">Most repeated 3-word phrases</dt>
              {report.repeatedPhrases.length === 0 ? (
                <dd className="text-xs text-[#7D97AB]">None repeated frequently</dd>
              ) : (
                <dd className="text-xs text-[#183247] space-y-1">
                  {report.repeatedPhrases.slice(0, 4).map((rp) => (
                    <div key={rp.phrase} className="flex justify-between">
                      <span className="truncate pr-2">“{rp.phrase}”</span>
                      <span className="text-[#4E6A80] font-mono">{rp.count}×</span>
                    </div>
                  ))}
                </dd>
              )}
            </div>
          </dl>
        </div>
      </div>

      {/* Detailed Findings List */}
      <div className="editikit-card rounded-2xl p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-[#E6F2FC]">
          <div>
            <h3 className="text-lg font-bold text-[#183247]">
              Detected Observations ({filteredIssues.length})
            </h3>
            <p className="text-xs sm:text-sm text-[#4E6A80]">
              Click a filter below to focus on specific areas like grammar, repetition, references, or IEEE rules.
            </p>
          </div>

          <div className="inline-flex items-center p-1 rounded-xl bg-[#EAF4FC] self-start md:self-auto">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'issue', label: `Fix (${issueCount})` },
                { id: 'caution', label: `Caution (${cautionCount})` },
                { id: 'good', label: `Good (${goodCount})` },
              ] as const
            ).map((btn) => (
              <button
                key={btn.id}
                type="button"
                onClick={() => setSeverityFilter(btn.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer tabular-nums ${
                  severityFilter === btn.id
                    ? 'bg-white text-[#183247] shadow-xs'
                    : 'text-[#4E6A80] hover:text-[#183247]'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>
        </div>

        {/* Category segmented buttons */}
        <div className="flex flex-wrap gap-1.5 py-4 border-b border-[#E6F2FC]">
          {(Object.keys(CATEGORY_LABELS) as Array<'all' | IssueCategory>).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                categoryFilter === cat
                  ? 'bg-[#2476A8] text-white'
                  : 'bg-[#F5FAFF] text-[#4E6A80] hover:text-[#183247] hover:bg-[#E6F2FC]'
              }`}
            >
              {CATEGORY_LABELS[cat]}
            </button>
          ))}
        </div>

        <div className="divide-y divide-[#E6F2FC]">
          {filteredIssues.length === 0 ? (
            <p className="py-10 text-center text-sm text-[#4E6A80]">
              No items in this category match the current severity filter.
            </p>
          ) : (
            filteredIssues.map((issue) => {
              const meta = severityMeta(issue.severity);
              const Icon = meta.Icon;
              return (
                <article key={issue.id} className="py-5 first:pt-4 last:pb-1">
                  <div className="flex items-start gap-3.5">
                    <div
                      className={`w-8 h-8 rounded-lg ${meta.bg} ${meta.text} flex items-center justify-center shrink-0 mt-0.5`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                        <span className={`font-semibold ${meta.text}`}>{meta.label}</span>
                        <span className="text-[#BFE7FF]" aria-hidden="true">·</span>
                        <span className="text-[#4E6A80]">
                          {CATEGORY_LABELS[issue.category]}
                        </span>
                        <span className="text-[#BFE7FF]" aria-hidden="true">·</span>
                        <span className="text-[#4E6A80]">{issue.location}</span>
                      </div>
                      <h4 className="text-sm sm:text-base font-bold text-[#183247]">
                        {issue.title}
                      </h4>
                      <p className="text-sm text-[#4E6A80] leading-relaxed">
                        {issue.explanation}
                      </p>
                      {issue.excerpt && (
                        <p className="text-xs font-mono text-[#183247] bg-[#F5FAFF] rounded-lg px-3 py-2 border border-[#E6F2FC]">
                          “{issue.excerpt}”
                        </p>
                      )}
                      <p className="text-xs sm:text-sm text-[#183247]">
                        <strong className="font-semibold text-[#2476A8]">Tip: </strong>
                        {issue.suggestion}
                      </p>
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </div>

      {/* AI-like Writing Indicators (NO percentage score!) */}
      <div className="editikit-card rounded-2xl p-6 bg-gradient-to-br from-[#FFFDF6] via-white to-[#F5FAFF]">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-[#E6F2FC]">
          <div>
            <h3 className="text-lg font-bold text-[#183247]">
              AI-like Writing Indicators
            </h3>
            <p className="text-xs sm:text-sm text-[#4E6A80] mt-1">
              Writing-style patterns such as generic academic clichés, repetitive sentence openings, or overly uniform phrasing.
            </p>
          </div>
          <span className="text-xs font-semibold text-[#6D4800] whitespace-nowrap shrink-0">
            Style check only · No % score
          </span>
        </div>

        <div className="mt-4 rounded-xl bg-[#EAF6FF] border border-[#BFE7FF] px-4 py-3 flex items-start gap-2.5 text-xs sm:text-sm text-[#183247]">
          <Info className="w-4 h-4 text-[#2476A8] shrink-0 mt-0.5" />
          <span>{report.aiDisclaimer}</span>
        </div>

        {report.aiStyleIndicators.length === 0 ? (
          <p className="mt-5 text-sm text-[#15803D] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>
              Your phrasing reads naturally with no strong generic cliché patterns detected.
            </span>
          </p>
        ) : (
          <div className="mt-5 divide-y divide-[#E6F2FC]">
            {report.aiStyleIndicators.map((ind) => (
              <div key={ind.id} className="py-4 first:pt-1 last:pb-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-x-2 text-xs">
                  <span className="font-semibold text-[#9A6700] capitalize">
                    {ind.severity} pattern
                  </span>
                  <span aria-hidden="true" className="text-[#BFE7FF]">·</span>
                  <span className="font-semibold text-[#183247]">{ind.patternType}</span>
                  <span aria-hidden="true" className="text-[#BFE7FF]">·</span>
                  <span className="text-[#4E6A80]">{ind.location}</span>
                </div>
                <p className="text-xs font-mono text-[#183247] bg-[#FFF8E6] rounded-lg px-3 py-2 border border-[#FDE68A]">
                  “{ind.excerpt}”
                </p>
                <p className="text-sm text-[#4E6A80]">{ind.explanation}</p>
                <p className="text-xs sm:text-sm text-[#183247]">
                  <strong className="text-[#2476A8]">More natural option: </strong>
                  {ind.tip}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

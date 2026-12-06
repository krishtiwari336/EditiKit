import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ResearchPaper } from '../types/paper';

interface IntegrityPanelProps {
  paper: ResearchPaper;
  isChecking: boolean;
  onRunCheck: (deepSemantic: boolean) => void;
  onGoToExport: () => void;
  onBackToEdit: () => void;
}

export function IntegrityPanel({
  paper,
  isChecking,
  onRunCheck,
  onGoToExport,
  onBackToEdit,
}: IntegrityPanelProps) {
  const report = paper.integrity;

  if (isChecking && !report) {
    return (
      <div className="editikit-card rounded-2xl p-12 text-center space-y-4">
        <div className="mx-auto w-14 h-14 rounded-2xl bg-[#EAF6FF] text-[#2476A8] flex items-center justify-center">
          <Loader2 className="w-7 h-7 animate-spin" />
        </div>
        <h2 className="text-xl font-bold text-[#183247]">
          Checking content preservation...
        </h2>
        <p className="text-sm text-[#4E6A80] max-w-md mx-auto">
          Comparing original and edited sections, paragraphs, numerical values, equations, tables, figures, and citations.
        </p>
      </div>
    );
  }

  if (!report) {
    return (
      <div className="editikit-card rounded-2xl p-10 text-center space-y-4">
        <div className="mx-auto w-14 h-14 rounded-2xl bg-[#EAF6FF] text-[#2476A8] flex items-center justify-center">
          <ShieldCheck className="w-7 h-7" />
        </div>
        <h2 className="text-xl font-bold text-[#183247]">
          Run Content Preservation Check
        </h2>
        <p className="text-sm text-[#4E6A80] max-w-lg mx-auto">
          EDITIKIT never blindly claims your paper is unchanged. Run this mandatory audit to compare every section, number, equation, table, figure, and reference against your original draft.
        </p>
        <button
          type="button"
          onClick={() => onRunCheck(false)}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#2476A8] text-white text-sm font-semibold hover:bg-[#1B5D87] cursor-pointer"
        >
          <ShieldCheck className="w-4 h-4" />
          <span>Run Preservation Audit</span>
        </button>
      </div>
    );
  }

  const bannerStyle =
    report.overallStatus === 'verified'
      ? {
          bg: 'bg-[#ECFDF3] border-[#BBF7D0]',
          iconColor: 'text-[#16A34A]',
          title: 'Content Preservation Report · Verified',
          Icon: CheckCircle2,
        }
      : report.overallStatus === 'review-needed'
      ? {
          bg: 'bg-[#FFF8E6] border-[#FDE68A]',
          iconColor: 'text-[#B45309]',
          title: 'Content Preservation Report · Review Recommended',
          Icon: AlertTriangle,
        }
      : {
          bg: 'bg-[#FEF2F2] border-[#FECACA]',
          iconColor: 'text-[#DC2626]',
          title: 'Content Preservation Report · Attention Required',
          Icon: AlertCircle,
        };

  const BannerIcon = bannerStyle.Icon;

  const lengthChartData = [
    { label: 'Original Draft', words: report.wordCountOriginal },
    { label: 'Active Edited', words: report.wordCountEdited },
  ];

  return (
    <div className="space-y-6">
      {/* Status Banner */}
      <div
        className={`rounded-2xl border p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5 ${bannerStyle.bg}`}
      >
        <div className="flex items-start gap-3.5 max-w-2xl">
          <BannerIcon className={`w-6 h-6 shrink-0 mt-0.5 ${bannerStyle.iconColor}`} />
          <div>
            <p className={`text-xs font-bold ${bannerStyle.iconColor}`}>
              {bannerStyle.title}
            </p>
            <h2 className="text-lg sm:text-xl font-bold text-[#183247] mt-0.5">
              {report.headline}
            </h2>
            <p className="text-xs text-[#4E6A80] mt-1 tabular-nums">
              Audited {new Date(report.checkedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} · {report.numbersChecked} unique numerical value(s) checked
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            disabled={isChecking}
            onClick={() => onRunCheck(false)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white border border-[#D6E9F8] text-xs sm:text-sm font-medium text-[#183247] hover:bg-[#F5FAFF] disabled:opacity-60 cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className={`w-4 h-4 ${isChecking ? 'animate-spin' : ''}`} />
            <span>Re-check</span>
          </button>
          <button
            type="button"
            disabled={isChecking}
            onClick={() => onRunCheck(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#FFD166] text-[#183247] text-xs sm:text-sm font-bold hover:bg-[#F2BC3D] disabled:opacity-60 cursor-pointer whitespace-nowrap"
          >
            {isChecking ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <ShieldCheck className="w-4 h-4" />
            )}
            <span>Run Deep Meaning Check</span>
          </button>
          <button
            type="button"
            onClick={onGoToExport}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#2476A8] text-white text-xs sm:text-sm font-semibold hover:bg-[#1B5D87] cursor-pointer whitespace-nowrap"
          >
            <span>Proceed to Export</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Audit Table */}
      <div className="editikit-card rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E6F2FC] flex items-center justify-between">
          <h3 className="text-base font-bold text-[#183247]">
            8-Point Content Integrity Verification
          </h3>
          <span className="text-xs text-[#4E6A80]">
            Real automated diff against original upload
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-[#F8FCFF] border-b border-[#E6F2FC] text-xs font-semibold text-[#4E6A80]">
                <th className="py-3 px-6">Check Item</th>
                <th className="py-3 px-4 whitespace-nowrap">Original</th>
                <th className="py-3 px-4 whitespace-nowrap">Edited</th>
                <th className="py-3 px-6 whitespace-nowrap">Result</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6F2FC]">
              {report.checks.map((row) => {
                const isOk = row.status === 'preserved';
                const isRev = row.status === 'review';
                return (
                  <tr key={row.id} className="hover:bg-[#FAFDFF]">
                    <td className="py-4 px-6">
                      <div className="font-semibold text-[#183247]">{row.label}</div>
                      <div className="text-xs text-[#4E6A80] mt-0.5">{row.detail}</div>
                    </td>
                    <td className="py-4 px-4 tabular-nums text-xs sm:text-sm text-[#4E6A80] whitespace-nowrap">
                      {row.originalMetric}
                    </td>
                    <td className="py-4 px-4 tabular-nums text-xs sm:text-sm font-medium text-[#183247] whitespace-nowrap">
                      {row.editedMetric}
                    </td>
                    <td className="py-4 px-6 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                          isOk
                            ? 'text-[#15803D]'
                            : isRev
                            ? 'text-[#B45309]'
                            : 'text-[#B91C1C]'
                        }`}
                      >
                        {isOk ? (
                          <CheckCircle2 className="w-4 h-4" />
                        ) : isRev ? (
                          <AlertTriangle className="w-4 h-4" />
                        ) : (
                          <AlertCircle className="w-4 h-4" />
                        )}
                        <span>
                          {isOk ? 'Preserved' : isRev ? 'Review' : 'Changed'}
                        </span>
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Length Comparison + Flagged Numbers */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="editikit-card rounded-2xl p-6">
          <div className="flex items-baseline justify-between mb-3">
            <h3 className="text-base font-bold text-[#183247]">
              Elaboration & Word Count Balance
            </h3>
            <span className="text-xs font-mono font-semibold text-[#2476A8] tabular-nums">
              {report.wordDeltaPercent >= 0 ? '+' : ''}
              {report.wordDeltaPercent}% change
            </span>
          </div>
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={lengthChartData}
                margin={{ top: 10, right: 16, left: 0, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E6F2FC" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#183247', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#4E6A80', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(v) => [`${Number(v).toLocaleString()} words`, 'Count']}
                  contentStyle={{ borderRadius: 12, borderColor: '#D6E9F8', fontSize: 12 }}
                />
                <Bar dataKey="words" fill="#2476A8" radius={[8, 8, 0, 0]} barSize={56} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="text-xs text-[#4E6A80] mt-2">
            We warn you automatically if the manuscript becomes more than 5–10% shorter so explanations aren’t lost.
          </p>
        </div>

        <div className="editikit-card rounded-2xl p-6">
          <h3 className="text-base font-bold text-[#183247] mb-1">
            Numerical Values & Citations Audit
          </h3>
          <p className="text-xs text-[#4E6A80] mb-4">
            Every percentage, metric, p-value, sample size, and citation marker is cross-checked.
          </p>

          {report.numbersFlagged.length === 0 && report.missingCitations.length === 0 ? (
            <div className="rounded-xl bg-[#ECFDF3] border border-[#BBF7D0] p-4 flex items-start gap-2.5 text-sm text-[#15803D]">
              <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
              <span>
                All <strong>{report.numbersChecked}</strong> unique numerical values and every in-text citation marker match your original manuscript.
              </span>
            </div>
          ) : (
            <div className="space-y-3">
              {report.numbersFlagged.length > 0 && (
                <div className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] p-4 space-y-2">
                  <p className="text-xs font-bold text-[#991B1B]">
                    Flagged numerical values ({report.numbersFlagged.length})
                  </p>
                  <div className="divide-y divide-[#FECACA]/60 text-xs tabular-nums">
                    {report.numbersFlagged.slice(0, 10).map((item) => (
                      <div
                        key={item.value}
                        className="py-1.5 flex items-center justify-between text-[#183247]"
                      >
                        <code className="font-mono font-semibold">{item.value}</code>
                        <span className="text-[#991B1B]">
                          Original: {item.originalCount}× → Edited: {item.editedCount}×
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {report.missingCitations.length > 0 && (
                <div className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] p-4 text-xs text-[#991B1B]">
                  <strong>Missing citations:</strong> {report.missingCitations.join(', ')}
                </div>
              )}

              <button
                type="button"
                onClick={onBackToEdit}
                className="text-xs font-semibold text-[#2476A8] hover:underline cursor-pointer"
              >
                ← Go back to Academic Editor to review flagged edits
              </button>
            </div>
          )}

          {report.semanticReview?.checked && (
            <div className="mt-4 pt-4 border-t border-[#E6F2FC] space-y-2">
              <p className="text-xs font-bold text-[#2476A8]">
                Deep Meaning & Conclusion Check Result
              </p>
              <p className="text-sm text-[#183247]">{report.semanticReview.summary}</p>
              {report.semanticReview.flaggedChanges.length > 0 && (
                <ul className="space-y-1.5 text-xs text-[#B45309] bg-[#FFF8E6] rounded-xl p-3 border border-[#FDE68A]">
                  {report.semanticReview.flaggedChanges.map((fc, i) => (
                    <li key={i}>
                      <strong>{fc.section}:</strong> {fc.concern}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

import { AlertTriangle, Check, Crown, ShieldCheck } from 'lucide-react';
import type { SubscriptionState } from '../types/paper';

interface PricingViewProps {
  subscription: SubscriptionState;
  onOpenUpgrade: (reason?: string) => void;
  onDeactivateDemo: () => void;
}

const COMPARISON_ROWS = [
  {
    feature: 'Maximum paper length',
    free: 'Up to 5 pages',
    premium: 'Unlimited pages (above 5 pages)',
  },
  {
    feature: 'Supported file formats',
    free: 'DOCX & PDF (up to 15 MB)',
    premium: 'DOCX & PDF (up to 15 MB)',
  },
  {
    feature: 'Paper Analyzer report',
    free: 'Basic visual report & scores',
    premium: 'Full multi-page analysis & excerpts',
  },
  {
    feature: 'AI-like Writing Indicators',
    free: 'Style pattern notes (no %)',
    premium: 'Full style pattern notes (no %)',
  },
  {
    feature: 'Academic Language Editor',
    free: 'Up to 12 paragraphs per pass',
    premium: 'All sections & paragraphs',
  },
  {
    feature: 'IEEE Formatting Assistant',
    free: 'Standard checks & preview',
    premium: 'Full 15-point & layout audit',
  },
  {
    feature: 'Content Preservation Report',
    free: 'Deterministic checks',
    premium: 'Full report + Deep Meaning Check',
  },
  {
    feature: 'Export formats',
    free: 'DOCX, PDF & comparison',
    premium: 'Full DOCX, IEEE PDF, Report PDF',
  },
  {
    feature: 'Auto-renewal',
    free: 'Never',
    premium: 'None — simple 7-day pass',
  },
];

export function PricingView({
  subscription,
  onOpenUpgrade,
  onDeactivateDemo,
}: PricingViewProps) {
  const isPremium = subscription.plan === 'premium-demo';

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <div className="text-center max-w-2xl mx-auto">
        <p className="text-sm font-semibold text-[#2476A8] mb-2">
          Simple student-friendly pricing
        </p>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-[#183247] tracking-tight">
          Start free. Upgrade only when your paper is over 5 pages.
        </h1>
        <p className="mt-3 text-sm sm:text-base text-[#4E6A80]">
          No monthly lock-in and no surprise subscriptions. Pay for a focused 7-day pass right before your submission deadline.
        </p>
      </div>

      {/* Prototype Demo Payment Notice */}
      <div className="rounded-2xl bg-[#FFF8E6] border border-[#FFD166] px-5 py-4 flex items-start gap-3 text-sm text-[#6D4800]">
        <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-[#B45309]" />
        <div>
          <p className="font-bold text-[#183247]">
            Demo Payment Mode (Prototype Notice)
          </p>
          <p className="mt-0.5">
            No real payment gateway is connected yet. Clicking “Get 7-Day Pass” opens a clearly labelled simulated demo flow so you can test multi-page papers immediately without entering card, bank, or UPI details.
          </p>
        </div>
      </div>

      {/* Plan Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
        {/* Free Plan */}
        <div className="editikit-card rounded-2xl p-7 flex flex-col justify-between">
          <div>
            <p className="text-xs font-semibold text-[#4E6A80]">
              For short papers & class drafts
            </p>
            <h2 className="text-2xl font-bold text-[#183247] mt-1">Free Plan</h2>
            <div className="mt-4 flex items-baseline gap-1.5 tabular-nums">
              <span className="text-4xl font-extrabold text-[#183247]">₹0</span>
              <span className="text-sm text-[#4E6A80]">forever</span>
            </div>
            <p className="text-sm text-[#4E6A80] mt-3">
              Ideal for lab reports, short conference drafts, and trying EDITIKIT on papers up to 5 pages.
            </p>

            <ul className="mt-6 space-y-3 text-sm text-[#183247]">
              {[
                'Research papers up to 5 pages',
                'Basic paper analysis & visual score cards',
                'AI-like writing style pattern notes',
                'Side-by-side editing (up to 12 paragraphs/pass)',
                'Standard IEEE formatting checks',
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-[#2476A8] shrink-0 mt-1" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-8 pt-5 border-t border-[#E6F2FC]">
            {isPremium ? (
              <button
                type="button"
                onClick={onDeactivateDemo}
                className="w-full py-3 px-4 rounded-xl border border-[#D6E9F8] text-sm font-semibold text-[#4E6A80] hover:text-[#183247] hover:bg-[#F5FAFF] cursor-pointer"
              >
                Switch back to Free Plan
              </button>
            ) : (
              <div className="w-full py-3 px-4 rounded-xl bg-[#EAF6FF] text-center text-sm font-semibold text-[#2476A8]">
                Your current active plan
              </div>
            )}
          </div>
        </div>

        {/* Premium 7-Day Pass */}
        <div className="rounded-2xl border-2 border-[#FFD166] bg-gradient-to-b from-[#FFFBF0] via-white to-[#F5FAFF] p-7 shadow-md flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-bold text-[#6D4800]">
                For full conference, journal & thesis papers
              </p>
              <Crown className="w-5 h-5 text-[#B45309] shrink-0" />
            </div>
            <h2 className="text-2xl font-extrabold text-[#183247] mt-1">
              Premium 7-Day Pass
            </h2>
            <div className="mt-4 flex items-baseline gap-1.5 tabular-nums">
              <span className="text-4xl font-extrabold text-[#183247]">₹100</span>
              <span className="text-sm text-[#4E6A80]">for 7 days · one-time</span>
            </div>
            <p className="text-sm text-[#4E6A80] mt-3">
              Unlock full analysis, advanced editing, content preservation checks, and IEEE exports for papers above 5 pages.
            </p>

            <ul className="mt-6 space-y-3 text-sm text-[#183247]">
              {[
                'Research papers above 5 pages (unlimited pages)',
                'Full paper analysis with detailed issue excerpts',
                'Advanced academic editing across every section',
                'Detailed IEEE 15-point formatting & layout checks',
                'Content Preservation Report + Deep Meaning Check',
                'Full DOCX, IEEE PDF, Comparison & Report exports',
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-[#16A34A] shrink-0 mt-1" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-8 pt-5 border-t border-[#F2E2B1]">
            {isPremium ? (
              <div className="space-y-2 text-center">
                <div className="inline-flex items-center justify-center gap-2 w-full py-3 px-4 rounded-xl bg-[#ECFDF3] border border-[#BBF7D0] text-sm font-bold text-[#15803D]">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Demo Premium Pass Active</span>
                </div>
                <p className="text-xs text-[#4E6A80] tabular-nums">
                  Ref: {subscription.demoReferenceId} · Expires{' '}
                  {subscription.expiresAt
                    ? new Date(subscription.expiresAt).toLocaleDateString()
                    : 'in 7 days'}
                </p>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => onOpenUpgrade()}
                className="w-full inline-flex items-center justify-center gap-2 py-3 px-5 rounded-xl bg-[#2476A8] text-white text-sm sm:text-base font-semibold hover:bg-[#1B5D87] transition-colors cursor-pointer shadow-xs"
              >
                <Crown className="w-4 h-4 text-[#FFD166]" />
                <span>Activate 7-Day Pass (Demo · ₹100)</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Concrete Comparison Table */}
      <div className="editikit-card rounded-2xl overflow-hidden">
        <div className="px-6 py-4 bg-[#F8FCFF] border-b border-[#E6F2FC]">
          <h3 className="text-base font-bold text-[#183247]">
            Side-by-side plan comparison
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#E6F2FC] text-xs font-semibold text-[#4E6A80]">
                <th className="py-3.5 px-6">Feature</th>
                <th className="py-3.5 px-5">Free (₹0)</th>
                <th className="py-3.5 px-6 bg-[#FFFDF5] text-[#183247]">
                  Premium Pass (₹100 / 7 days)
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6F2FC]">
              {COMPARISON_ROWS.map((row) => (
                <tr key={row.feature}>
                  <td className="py-3.5 px-6 font-medium text-[#183247]">
                    {row.feature}
                  </td>
                  <td className="py-3.5 px-5 text-[#4E6A80]">{row.free}</td>
                  <td className="py-3.5 px-6 bg-[#FFFDF5] font-medium text-[#183247]">
                    {row.premium}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

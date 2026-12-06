import { useState } from 'react';
import {
  AlertTriangle,
  Check,
  Crown,
  Loader2,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { SubscriptionState } from '../types/paper';

interface UpgradeModalProps {
  open: boolean;
  reason?: string;
  subscription: SubscriptionState;
  onClose: () => void;
  onActivateDemo: () => void;
  onDeactivateDemo: () => void;
}

const PREMIUM_PERKS = [
  'Upload and process papers above 5 pages',
  'Full AI paper analysis with detailed issue excerpts',
  'Advanced academic language editing across all sections',
  'Complete IEEE two-column formatting checks & layout audit',
  'Content Preservation Report + Deep Meaning Verification',
  'Unlimited DOCX, IEEE PDF, Comparison & Report exports',
];

export function UpgradeModal({
  open,
  reason,
  subscription,
  onClose,
  onActivateDemo,
  onDeactivateDemo,
}: UpgradeModalProps) {
  const [step, setStep] = useState<'offer' | 'confirm' | 'done'>('offer');
  const [processing, setProcessing] = useState(false);
  const [acknowledgedDemo, setAcknowledgedDemo] = useState(false);

  if (!open) return null;

  const isAlreadyActive = subscription.plan === 'premium-demo';

  const handleConfirmDemo = () => {
    setProcessing(true);
    setTimeout(() => {
      onActivateDemo();
      setProcessing(false);
      setStep('done');
    }, 650);
  };

  const handleClose = () => {
    setStep('offer');
    setAcknowledgedDemo(false);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#183247]/45 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="upgrade-modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl bg-white border border-[#D6E9F8] shadow-2xl overflow-hidden">
        {/* Header with soft light-blue & golden-yellow gradient */}
        <div className="editikit-gold-gradient px-6 py-5 border-b border-[#F2E2B1] flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[#FFD166] text-[#183247] flex items-center justify-center shadow-xs shrink-0">
              <Crown className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-semibold text-[#6D4800]">
                EDITIKIT Premium 7-Day Pass · Prototype Demo
              </p>
              <h2
                id="upgrade-modal-title"
                className="text-xl font-extrabold text-[#183247]"
              >
                ₹100 for 7 full days
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="w-9 h-9 rounded-lg flex items-center justify-center text-[#183247]/70 hover:text-[#183247] hover:bg-white/60 cursor-pointer"
            aria-label="Close upgrade dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6">
          {isAlreadyActive && step !== 'done' ? (
            <div className="space-y-4">
              <div className="rounded-xl bg-[#ECFDF3] border border-[#BBF7D0] p-4 flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-[#16A34A] shrink-0 mt-0.5" />
                <div className="text-sm">
                  <p className="font-bold text-[#183247]">
                    Demo Premium Pass is active
                  </p>
                  <p className="text-[#4E6A80] mt-1 tabular-nums">
                    Reference: {subscription.demoReferenceId} · Expires{' '}
                    {subscription.expiresAt
                      ? new Date(subscription.expiresAt).toLocaleDateString()
                      : 'in 7 days'}
                  </p>
                  <p className="text-xs text-[#4E6A80] mt-1">
                    No real payment was collected. This is a prototype preview pass.
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    onDeactivateDemo();
                    handleClose();
                  }}
                  className="px-4 py-2 rounded-xl border border-[#D6E9F8] text-sm font-medium text-[#4E6A80] hover:text-[#183247] cursor-pointer"
                >
                  Switch back to Free Plan
                </button>
                <button
                  type="button"
                  onClick={handleClose}
                  className="px-5 py-2 rounded-xl bg-[#2476A8] text-white text-sm font-semibold hover:bg-[#1B5D87] cursor-pointer"
                >
                  Continue working
                </button>
              </div>
            </div>
          ) : step === 'offer' ? (
            <div className="space-y-5">
              {reason && (
                <p className="text-sm text-[#183247] bg-[#EAF6FF] border border-[#BFE7FF] rounded-xl px-4 py-3">
                  {reason}
                </p>
              )}

              <div>
                <p className="text-sm font-semibold text-[#183247] mb-3">
                  Included in the 7-day pass (no auto-renewal):
                </p>
                <ul className="space-y-2.5">
                  {PREMIUM_PERKS.map((perk) => (
                    <li key={perk} className="flex items-start gap-2.5 text-sm text-[#4E6A80]">
                      <Check className="w-4 h-4 text-[#2476A8] shrink-0 mt-0.5" />
                      <span>{perk}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl bg-[#FFF8E6] border border-[#FFE199] px-4 py-3 flex items-start gap-2.5 text-xs text-[#6D4800]">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  <strong>Demo Payment Flow:</strong> Real payments are not enabled in this prototype. Do not enter real card, bank, or UPI details.
                </span>
              </div>

              <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={handleClose}
                  className="px-4 py-2.5 rounded-xl border border-[#D6E9F8] text-sm font-medium text-[#4E6A80] hover:text-[#183247] cursor-pointer"
                >
                  Stay on Free Plan
                </button>
                <button
                  type="button"
                  onClick={() => setStep('confirm')}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#2476A8] text-white text-sm font-semibold hover:bg-[#1B5D87] cursor-pointer"
                >
                  <Crown className="w-4 h-4 text-[#FFD166]" />
                  <span>Continue to Demo Checkout (₹100)</span>
                </button>
              </div>
            </div>
          ) : step === 'confirm' ? (
            <div className="space-y-5">
              <div className="rounded-xl bg-[#F5FAFF] border border-[#D6E9F8] p-4 space-y-2 text-sm tabular-nums">
                <div className="flex justify-between">
                  <span className="text-[#4E6A80]">Plan</span>
                  <span className="font-semibold text-[#183247]">
                    EDITIKIT Premium 7-Day Pass
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#4E6A80]">Display Price</span>
                  <span className="font-semibold text-[#183247]">₹100 (Simulated)</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-[#DCEEFB]">
                  <span className="text-[#4E6A80]">Amount Actually Charged</span>
                  <span className="font-bold text-[#16A34A]">₹0 — Demo Mode</span>
                </div>
              </div>

              <label className="flex items-start gap-3 text-sm text-[#183247] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={acknowledgedDemo}
                  onChange={(e) => setAcknowledgedDemo(e.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-[#2476A8] accent-[#2476A8]"
                />
                <span>
                  I understand this is a <strong>simulated demo checkout</strong> for previewing Premium features. No payment provider is connected and no money is charged.
                </span>
              </label>

              <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setStep('offer')}
                  disabled={processing}
                  className="px-4 py-2.5 rounded-xl border border-[#D6E9F8] text-sm font-medium text-[#4E6A80] cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDemo}
                  disabled={!acknowledgedDemo || processing}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#FFD166] text-[#183247] text-sm font-bold hover:bg-[#F2BC3D] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                >
                  {processing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Activating demo pass...</span>
                    </>
                  ) : (
                    <span>Activate 7-Day Demo Pass</span>
                  )}
                </button>
              </div>
            </div>
          ) : (
            <div className="text-center py-4 space-y-4">
              <div className="mx-auto w-14 h-14 rounded-2xl bg-[#ECFDF3] text-[#16A34A] flex items-center justify-center">
                <Check className="w-7 h-7" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-[#183247]">
                  Demo Premium Pass Activated
                </h3>
                <p className="text-sm text-[#4E6A80] mt-1 max-w-sm mx-auto">
                  You can now test papers over 5 pages, full-paper editing, and every export option for 7 days (prototype demo — ₹0 charged).
                </p>
              </div>
              <button
                type="button"
                onClick={handleClose}
                className="px-6 py-2.5 rounded-xl bg-[#2476A8] text-white text-sm font-semibold hover:bg-[#1B5D87] cursor-pointer"
              >
                Start Processing My Paper
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

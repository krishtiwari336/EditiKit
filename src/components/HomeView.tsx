import { useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Columns2,
  FileSearch,
  Lock,
  PenLine,
  ShieldCheck,
} from 'lucide-react';
import type { NavSection, ResearchPaper, SubscriptionState } from '../types/paper';
import { UploadDropzone } from './UploadDropzone';

interface HomeViewProps {
  activePaper: ResearchPaper | null;
  subscription: SubscriptionState;
  isUploading: boolean;
  uploadError: string | null;
  onFileSelected: (file: File) => void;
  onLoadSample: (variant: 'short' | 'long') => void;
  onRemoveActive: () => void;
  onStartAnalyze: () => void;
  onOpenPreview: () => void;
  onNavigate: (section: NavSection) => void;
  onOpenUpgrade: (reason?: string) => void;
}

const HOW_IT_WORKS_STEPS = [
  {
    number: '1',
    title: 'Upload Paper',
    description:
      'Drop your DOCX or PDF manuscript. We count pages and keep every figure, table, equation, and citation safe.',
    image: '/src/assets/images/step_upload_paper_1796572628088.jpg',
    alt: 'Illustration of an academic paper uploading into a light blue folder',
  },
  {
    number: '2',
    title: 'Analyze Paper',
    description:
      'Get a friendly visual report showing clarity, repetition, grammar, references, and IEEE layout checks.',
    image: '/src/assets/images/step_analyze_paper_1796572628787.jpg',
    alt: 'Illustration of a magnifying glass examining a research paper with bar chart',
  },
  {
    number: '3',
    title: 'Review Suggestions',
    description:
      'Compare original and improved paragraphs side by side. Accept or reject any suggestion in one click.',
    image: '/src/assets/images/step_refine_writing_1796572631242.jpg',
    alt: 'Illustration of a fountain pen polishing sentences next to a meaning-preservation shield',
  },
  {
    number: '4',
    title: 'Improve & Export',
    description:
      'Verify every number and finding with the Content Preservation Report, then export clean DOCX or IEEE PDF.',
    image: '/src/assets/images/step_export_ieee_1796572632291.jpg',
    alt: 'Illustration of a finished two-column IEEE research paper ready to download',
  },
];

function StepIllustration({
  src,
  alt,
  stepNum,
}: {
  src: string;
  alt: string;
  stepNum: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className="w-full aspect-[4/3] rounded-xl bg-gradient-to-br from-[#EAF6FF] via-[#F5FAFF] to-[#FFF6DC] flex flex-col items-center justify-center text-[#2476A8]">
        <span className="font-display text-3xl font-extrabold tabular-nums">
          0{stepNum}
        </span>
      </div>
    );
  }

  return (
    <div className="w-full aspect-[4/3] rounded-xl overflow-hidden bg-[#F5FAFF]">
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover"
      />
    </div>
  );
}

export function HomeView({
  activePaper,
  subscription,
  isUploading,
  uploadError,
  onFileSelected,
  onLoadSample,
  onRemoveActive,
  onStartAnalyze,
  onOpenPreview,
  onNavigate,
  onOpenUpgrade,
}: HomeViewProps) {
  const activeStepIndex = !activePaper
    ? 0
    : activePaper.stage === 'uploaded'
    ? 1
    : activePaper.stage === 'analyzed'
    ? 2
    : 3;

  const journeyLabels = [
    '1. Upload Paper',
    '2. Analyze Paper',
    '3. Review Suggestions',
    '4. Improve & Export',
  ];

  return (
    <div className="min-h-[calc(100vh-4rem)]">
      {/* Hero + Upload Focal Anchor */}
      <section className="editikit-hero-gradient pt-10 pb-14 sm:pt-14 sm:pb-20 border-b border-[#DCEEFB]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <p className="text-sm font-semibold text-[#2476A8] tracking-wide mb-3">
            Research Refined. Meaning Preserved.
          </p>

          <motion.h1
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="text-3xl sm:text-5xl font-extrabold text-[#183247] tracking-tight leading-[1.12] max-w-3xl mx-auto"
          >
            Let’s make your research paper better!
          </motion.h1>

          <p className="mt-4 text-base sm:text-lg text-[#4E6A80] max-w-2xl mx-auto leading-relaxed">
            Improve clarity, academic tone, and IEEE two-column formatting in plain simple steps — while keeping every number, finding, equation, and idea 100% yours.
          </p>

          {/* Simple 4-step indicator */}
          <ol
            className="mt-8 mb-8 grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-4 max-w-3xl mx-auto text-left sm:text-center"
            aria-label="Four simple steps"
          >
            {journeyLabels.map((label, idx) => {
              const isCurrent = idx === activeStepIndex;
              const isDone = idx < activeStepIndex;
              return (
                <li
                  key={label}
                  className="flex flex-col sm:items-center gap-1.5 px-2 py-1.5"
                >
                  <div
                    className={`h-1.5 w-full rounded-full transition-colors ${
                      isDone
                        ? 'bg-[#2476A8]'
                        : isCurrent
                        ? 'bg-[#FFD166]'
                        : 'bg-[#D6E9F8]'
                    }`}
                  />
                  <span
                    className={`text-xs sm:text-sm whitespace-nowrap truncate ${
                      isCurrent
                        ? 'font-bold text-[#183247]'
                        : isDone
                        ? 'font-semibold text-[#2476A8]'
                        : 'text-[#4E6A80]'
                    }`}
                  >
                    {label}
                  </span>
                </li>
              );
            })}
          </ol>

          {/* Primary Upload Dropzone */}
          <motion.div
            id="upload-area"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-3xl mx-auto"
          >
            <UploadDropzone
              activePaper={activePaper}
              subscription={subscription}
              isUploading={isUploading}
              uploadError={uploadError}
              onFileSelected={onFileSelected}
              onLoadSample={onLoadSample}
              onRemoveActive={onRemoveActive}
              onStartAnalyze={onStartAnalyze}
              onOpenPreview={onOpenPreview}
              onOpenUpgrade={onOpenUpgrade}
            />
          </motion.div>
        </div>
      </section>

      {/* Three Simple Feature Cards */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#183247]">
              Everything you need in three friendly tools
            </h2>
            <p className="text-sm sm:text-base text-[#4E6A80] mt-1.5">
              Built for students, thesis writers, and researchers — no confusing jargon.
            </p>
          </div>
          {subscription.plan === 'premium-demo' ? (
            <button
              type="button"
              onClick={() => onNavigate('pricing')}
              className="text-sm font-semibold text-[#2476A8] hover:underline cursor-pointer whitespace-nowrap"
            >
              7-Day Premium Pass active (Demo)
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('pricing')}
              className="text-sm font-semibold text-[#2476A8] hover:underline cursor-pointer whitespace-nowrap"
            >
              Free up to 5 pages · View pricing
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <button
            type="button"
            onClick={() => onNavigate('workspace')}
            className="editikit-card rounded-2xl p-6 text-left hover:border-[#2476A8]/50 hover:-translate-y-0.5 transition-all duration-150 cursor-pointer flex flex-col justify-between group"
          >
            <div>
              <div className="w-12 h-12 rounded-xl bg-[#EAF6FF] text-[#2476A8] flex items-center justify-center mb-5">
                <FileSearch className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-[#183247] mb-2">
                Paper Analyzer
              </h3>
              <p className="text-sm text-[#4E6A80] leading-relaxed">
                Find writing, repetition, grammar, citation, and formatting issues with clear score cards, charts, and plain-English advice.
              </p>
            </div>
            <span className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-[#2476A8] group-hover:gap-2 transition-all">
              <span>Explore analyzer</span>
              <ArrowRight className="w-4 h-4" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('workspace')}
            className="editikit-card rounded-2xl p-6 text-left hover:border-[#2476A8]/50 hover:-translate-y-0.5 transition-all duration-150 cursor-pointer flex flex-col justify-between group"
          >
            <div>
              <div className="w-12 h-12 rounded-xl bg-[#FFF6DC] text-[#8C5E00] flex items-center justify-center mb-5">
                <PenLine className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-[#183247] mb-2">
                Academic Editor
              </h3>
              <p className="text-sm text-[#4E6A80] leading-relaxed">
                Improve clarity, flow, and scholarly tone while strictly preserving your original meaning, findings, equations, and voice.
              </p>
            </div>
            <span className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-[#2476A8] group-hover:gap-2 transition-all">
              <span>Compare side by side</span>
              <ArrowRight className="w-4 h-4" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('ieee')}
            className="editikit-card rounded-2xl p-6 text-left hover:border-[#2476A8]/50 hover:-translate-y-0.5 transition-all duration-150 cursor-pointer flex flex-col justify-between group"
          >
            <div>
              <div className="w-12 h-12 rounded-xl bg-[#EAF6FF] text-[#2476A8] flex items-center justify-center mb-5">
                <Columns2 className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-[#183247] mb-2">
                IEEE Formatter
              </h3>
              <p className="text-sm text-[#4E6A80] leading-relaxed">
                Improve IEEE-style two-column document formatting, captions, headings, references, and visual column layout checks.
              </p>
            </div>
            <span className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-[#2476A8] group-hover:gap-2 transition-all">
              <span>Open IEEE studio</span>
              <ArrowRight className="w-4 h-4" />
            </span>
          </button>
        </div>
      </section>

      {/* How It Works Section with Generated Illustrations */}
      <section className="bg-white border-y border-[#DCEEFB] py-14 sm:py-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#183247]">
              How it works
            </h2>
            <p className="text-sm sm:text-base text-[#4E6A80] mt-1.5">
              Go from rough draft to clean, submission-ready paper in four guided steps.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {HOW_IT_WORKS_STEPS.map((step) => (
              <div key={step.number} className="flex flex-col">
                <StepIllustration
                  src={step.image}
                  alt={step.alt}
                  stepNum={step.number}
                />
                <div className="mt-4">
                  <p className="text-xs font-semibold text-[#2476A8] tabular-nums mb-1">
                    Step {step.number}
                  </p>
                  <h3 className="text-base font-bold text-[#183247] mb-1.5">
                    {step.title}
                  </h3>
                  <p className="text-sm text-[#4E6A80] leading-relaxed">
                    {step.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Academic Integrity & Privacy Reassurance */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="rounded-2xl bg-gradient-to-r from-[#EAF6FF] via-[#F5FAFF] to-[#FFF8E6] border border-[#D6E9F8] p-6 sm:p-8 grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 rounded-xl bg-white text-[#2476A8] flex items-center justify-center shrink-0 border border-[#D6E9F8]">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#183247]">
                Honest academic responsibility
              </h3>
              <p className="text-sm text-[#4E6A80] mt-1 leading-relaxed">
                EDITIKIT refines writing clarity and formatting layout. We never invent citations, claim plagiarism removal, bypass AI detectors, or guarantee publisher acceptance. You stay the author and verify every edit.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-4">
            <div className="w-10 h-10 rounded-xl bg-white text-[#8C5E00] flex items-center justify-center shrink-0 border border-[#FFE49B]">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#183247]">
                Private handling of your papers
              </h3>
              <p className="text-sm text-[#4E6A80] mt-1 leading-relaxed">
                Uploaded files are parsed only in temporary server memory and never saved to server disk. Your saved paper history lives locally inside your browser, where you can delete any file in one click.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

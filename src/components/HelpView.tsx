import { useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  Lock,
  ShieldCheck,
  Trash2,
} from 'lucide-react';

interface HelpViewProps {
  onGoHome: () => void;
}

const FAQS = [
  {
    q: 'Will EDITIKIT change my research results, numbers, or equations?',
    a: 'No. Our Academic Language Editor is strictly instructed to improve clarity, grammar, flow, and tone without altering your scientific findings, numbers, units, equations, methodology, or citations. After editing, the mandatory Content Preservation Report double-checks every single number, section, paragraph, and citation against your original paper and flags any mismatch for you to review.',
  },
  {
    q: 'Why does EDITIKIT NOT show an “AI percentage score”?',
    a: 'Automated AI detectors frequently produce false positives—especially on careful academic writing and papers by non-native English speakers. Instead of showing an unreliable percentage, EDITIKIT highlights specific writing-style observations (like repetitive sentence starters or generic cliché phrases) and explains how to make them clearer and more natural.',
  },
  {
    q: 'How are my uploaded papers stored, processed, and deleted?',
    a: 'When you upload a DOCX or PDF, our server parses it strictly in temporary RAM (memory) and never writes your file to server disk. To analyze or suggest language edits, text excerpts are sent securely over HTTPS from our backend server to the AI engine with no API key exposed in your browser. Saved drafts in “My Papers” stay locally inside your own browser storage (IndexedDB). You can delete any individual paper or click “Clear All” at any time.',
  },
  {
    q: 'Are my images, diagrams, and tables preserved?',
    a: 'For DOCX uploads, embedded PNG, JPEG, and WebP images and structured tables are extracted automatically. For PDF uploads, text and captions are extracted, and you can attach your original high-resolution PNG/JPEG figures in the Figure & Table Manager. EDITIKIT never replaces your original research figure with an invented image.',
  },
  {
    q: 'Is EDITIKIT officially certified by IEEE?',
    a: 'No. EDITIKIT uses official IEEE author guidelines as formatting references (two-column layout, Times New Roman hierarchy, Roman-numeral headings, Fig. 1. and TABLE I captions, and [1] references), but it is not affiliated with or certified by IEEE. Always do a final check against your target IEEE conference or journal template.',
  },
  {
    q: 'What happens if my paper is longer than 5 pages?',
    a: 'You can still upload and preview it right away. To run AI analysis and full-paper editing on manuscripts above 5 pages, activate the ₹100 7-Day Premium Pass. In this prototype version, checkout runs in clearly labelled Demo Mode with ₹0 actually charged.',
  },
];

export function HelpView({ onGoHome }: HelpViewProps) {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <div>
        <p className="text-sm font-semibold text-[#2476A8] mb-2">Help & Guide</p>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-[#183247] tracking-tight">
          Simple guide to using EDITIKIT
        </h1>
        <p className="mt-2 text-sm sm:text-base text-[#4E6A80]">
          Everything explained in plain, everyday English — no technical background needed.
        </p>
      </div>

      {/* Quick 7-step journey map */}
      <div className="editikit-card rounded-2xl p-6 sm:p-8 space-y-5">
        <div className="flex items-center gap-2.5">
          <BookOpen className="w-5 h-5 text-[#2476A8]" />
          <h2 className="text-lg font-bold text-[#183247]">
            Your step-by-step paper workflow
          </h2>
        </div>

        <ol className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          {[
            { n: '1', t: 'Upload Paper', d: 'Drop your DOCX or PDF file on the Home page (or click “Try sample paper” to practice).' },
            { n: '2', t: 'Preview & Add Visuals', d: 'Check extracted sections and attach any high-resolution diagrams, flowcharts, or tables.' },
            { n: '3', t: 'Analyze Paper', d: 'Run the analyzer to see scores, charts, grammar & repetition notes, and style patterns.' },
            { n: '4', t: 'Improve Writing', d: 'Compare original and edited paragraphs side by side. Accept, reject, or tweak each edit.' },
            { n: '5', t: 'Fix IEEE Formatting', d: 'Open IEEE Formatting to tune title/author info, two-column preview, captions, and layout rules.' },
            { n: '6', t: 'Check Content Integrity', d: 'Run the Content Preservation Report to verify every section, number, equation, and citation.' },
            { n: '7', t: 'Export & Final Review', d: 'Download improved DOCX, formatted IEEE PDF, comparison sheet, and report PDF.' },
          ].map((s) => (
            <li
              key={s.n}
              className="flex items-start gap-3 p-3.5 rounded-xl bg-[#F5FAFF] border border-[#E6F2FC]"
            >
              <span className="w-7 h-7 rounded-lg bg-[#2476A8] text-white font-display font-bold text-xs flex items-center justify-center shrink-0 tabular-nums">
                {s.n}
              </span>
              <div>
                <p className="font-bold text-[#183247]">{s.t}</p>
                <p className="text-xs sm:text-sm text-[#4E6A80] mt-0.5 leading-relaxed">
                  {s.d}
                </p>
              </div>
            </li>
          ))}
        </ol>

        <div>
          <button
            type="button"
            onClick={onGoHome}
            className="px-5 py-2.5 rounded-xl bg-[#2476A8] text-white text-sm font-semibold hover:bg-[#1B5D87] cursor-pointer"
          >
            Back to Upload Dashboard
          </button>
        </div>
      </div>

      {/* Frequently Asked Questions */}
      <div className="editikit-card rounded-2xl overflow-hidden">
        <div className="px-6 py-4 bg-[#F8FCFF] border-b border-[#E6F2FC]">
          <h2 className="text-lg font-bold text-[#183247]">
            Frequently asked questions
          </h2>
        </div>
        <div className="divide-y divide-[#E6F2FC]">
          {FAQS.map((item, idx) => {
            const isOpen = openIdx === idx;
            return (
              <div key={item.q}>
                <button
                  type="button"
                  onClick={() => setOpenIdx(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 hover:bg-[#FAFDFF] cursor-pointer"
                >
                  <span className="text-sm sm:text-base font-semibold text-[#183247]">
                    {item.q}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-[#4E6A80] shrink-0 transition-transform duration-150 ${
                      isOpen ? 'rotate-180 text-[#2476A8]' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-6 pb-5 text-sm text-[#4E6A80] leading-relaxed">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Academic Integrity Notice */}
      <div className="rounded-2xl bg-[#FFFDF5] border border-[#FFE199] p-6 sm:p-7 space-y-3">
        <div className="flex items-center gap-2.5 text-[#183247]">
          <ShieldCheck className="w-5 h-5 text-[#B45309]" />
          <h2 className="text-lg font-bold">
            Originality & Academic Responsibility Notice
          </h2>
        </div>
        <p className="text-sm text-[#4E6A80] leading-relaxed">
          EDITIKIT is built to help authors communicate their genuine research more clearly and format documents neatly. It does <strong>not</strong> promise plagiarism removal, AI-detector bypass, ghostwriting, or guaranteed acceptance by any conference or journal.
        </p>
        <ul className="list-disc pl-5 space-y-1.5 text-sm text-[#4E6A80]">
          <li>Always verify every citation, equation, number, and reference before submitting.</li>
          <li>Acknowledge language-editing or AI assistance wherever required by your university, advisor, conference, or publisher policy (including IEEE author guidelines).</li>
          <li>As the author, you retain full intellectual credit and ethical responsibility for your published work.</li>
        </ul>
      </div>

      {/* Data Handling & Privacy Policy */}
      <div className="rounded-2xl bg-[#EAF6FF] border border-[#BFE7FF] p-6 sm:p-7 space-y-3">
        <div className="flex items-center gap-2.5 text-[#183247]">
          <Lock className="w-5 h-5 text-[#2476A8]" />
          <h2 className="text-lg font-bold">
            How Your Uploaded Papers Are Handled
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs sm:text-sm text-[#183247] pt-1">
          <div className="bg-white/80 rounded-xl p-4 border border-[#CFE4F6]">
            <p className="font-bold text-[#2476A8] mb-1">1. Ephemeral parsing</p>
            <p className="text-[#4E6A80]">
              Files are parsed inside server memory (RAM) with strict format checks and discarded immediately after returning structured data.
            </p>
          </div>
          <div className="bg-white/80 rounded-xl p-4 border border-[#CFE4F6]">
            <p className="font-bold text-[#2476A8] mb-1">2. Local browser library</p>
            <p className="text-[#4E6A80]">
              Your “My Papers” history stays inside your own browser’s local database (IndexedDB), not in a shared public folder.
            </p>
          </div>
          <div className="bg-white/80 rounded-xl p-4 border border-[#CFE4F6]">
            <p className="font-bold text-[#2476A8] mb-1 flex items-center gap-1">
              <Trash2 className="w-3.5 h-3.5" />
              <span>3. Instant deletion</span>
            </p>
            <p className="text-[#4E6A80]">
              Delete any paper individually or wipe your entire local library in one click from the My Papers page.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

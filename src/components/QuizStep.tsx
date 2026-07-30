import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import ProgressBar from './ProgressBar';
import { COPY } from '../data/copy';
import { prefersReducedMotion } from '../lib/motion';

interface QuizOption {
  id: string;
  icon: React.ReactNode;
  title: string;
  description: string;
}

interface QuizStepProps {
  step: number;
  total: number;
  label: string;
  question: string;
  options: QuizOption[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onNext: () => void;
  onBack: () => void;
}

export default function QuizStep({
  step,
  total,
  label,
  question,
  options,
  selectedId,
  onSelect,
  onNext,
  onBack,
}: QuizStepProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const optionsRef = useRef<HTMLDivElement>(null);

  // Animate in on mount
  useEffect(() => {
    if (!containerRef.current || !optionsRef.current || prefersReducedMotion()) return;
    const cards = Array.from(optionsRef.current.children) as HTMLElement[];

    gsap.fromTo(
      containerRef.current,
      { opacity: 0, y: 24, scale: 0.97 },
      { opacity: 1, y: 0, scale: 1, duration: 0.55, ease: 'power2.out' }
    );
    gsap.fromTo(
      cards,
      { opacity: 0, y: 20 },
      { opacity: 1, y: 0, duration: 0.4, stagger: 0.08, ease: 'power2.out', delay: 0.15 }
    );
  }, [step]);

  return (
    <div
      ref={containerRef}
      className="w-full max-w-3xl mono-glass p-7 md:p-10 rounded-3xl border border-white/20 shadow-2xl relative overflow-hidden"
    >
      {/* Subtle glow */}
      <div className="absolute -top-20 -right-20 w-48 h-48 bg-white/5 rounded-full blur-3xl pointer-events-none" />

      <ProgressBar current={step} total={total} onBack={onBack} />

      {/* Step header */}
      <div className="mb-7">
        <span className="code-font text-xs text-mono-subtext uppercase tracking-widest">
          // {label}
        </span>
        <h2 className="text-2xl md:text-3xl font-extrabold text-white mt-1.5 leading-tight">
          {question}
        </h2>
      </div>

      {/* Options grid */}
      <div ref={optionsRef} className="grid md:grid-cols-2 gap-3 mb-8">
        {options.map((opt) => (
          <button
            key={opt.id}
            id={`option-${opt.id}`}
            onClick={() => onSelect(opt.id)}
            className={`quiz-option ${selectedId === opt.id ? 'selected' : ''}`}
            aria-pressed={selectedId === opt.id}
          >
            <div className="flex items-center justify-between mb-3">
              <div className="text-white">{opt.icon}</div>
              <span className={`option-number code-font text-xs text-mono-subtext transition-colors duration-200`}>
                {String(options.indexOf(opt) + 1).padStart(2, '0')}
              </span>
            </div>
            <h3 className="text-base font-bold text-white mb-1">{opt.title}</h3>
            <p className="text-xs text-mono-subtext leading-relaxed">{opt.description}</p>
          </button>
        ))}
      </div>

      {/* Next button */}
      <div className="flex justify-end">
        <button
          id="quiz-next-btn"
          onClick={onNext}
          disabled={!selectedId}
          className="group flex items-center gap-3 px-8 py-3.5 rounded-xl bg-white text-black font-extrabold text-xs tracking-widest transition-all duration-300 disabled:opacity-25 disabled:cursor-not-allowed hover:bg-slate-200 hover:scale-105 hover:shadow-[0_0_25px_rgba(255,255,255,0.25)]"
        >
          {step === total ? COPY.quizControls.finishButton : COPY.quizControls.nextButton}
          <svg
            className="w-4 h-4 transition-transform group-hover:translate-x-1"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M5 12h14M12 5l7 7-7 7" />
          </svg>
        </button>
      </div>
    </div>
  );
}

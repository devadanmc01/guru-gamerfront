import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import ProgressBar from './ProgressBar';
import { COPY } from '../data/copy';
import { EASE, usePrefersReducedMotion } from '../lib/motion';
import { useGsapContext } from '../hooks/useGsapContext';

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
  const reducedMotion = usePrefersReducedMotion();

  // Animate in on mount
  useGsapContext(() => {
    if (!containerRef.current || !optionsRef.current || reducedMotion) return;
    const cards = Array.from(optionsRef.current.children) as HTMLElement[];

    gsap.fromTo(
      containerRef.current,
      { opacity: 0, y: 24, scale: 0.97 },
      { opacity: 1, y: 0, scale: 1, duration: 0.55, ease: EASE.enter },
    );
    gsap.fromTo(
      cards,
      { opacity: 0, y: 20 },
      { opacity: 1, y: 0, duration: 0.4, stagger: 0.08, ease: EASE.enter, delay: 0.15 },
    );
  }, containerRef, [step]);

  // Atajos de teclado: 1-4 selecciona (y autoavanza), 0/Backspace = atrás, Enter = siguiente
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Ignorar si el foco está en un input/textarea/select (defensivo).
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;

      if (e.key >= '1' && e.key <= '9') {
        const idx = Number.parseInt(e.key, 10) - 1;
        if (idx < options.length) {
          e.preventDefault();
          const opt = options[idx];
          if (opt) {
            onSelect(opt.id);
            // Autoavanzar si es una selección completa.
            setTimeout(() => onNext(), 180);
          }
        }
        return;
      }
      if (e.key === 'Enter' && selectedId !== null) {
        e.preventDefault();
        onNext();
        return;
      }
      if (e.key === '0' || e.key === 'Backspace') {
        e.preventDefault();
        onBack();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [options, selectedId, onSelect, onNext, onBack]);

  return (
    <div
      ref={containerRef}
      className="w-full max-w-3xl mono-glass p-7 md:p-10 rounded-3xl border border-white/20 shadow-2xl relative overflow-hidden"
    >
      {/* Subtle glow */}
      <div className="absolute -top-20 -right-20 w-48 h-48 bg-white/5 rounded-full blur-3xl pointer-events-none" aria-hidden="true" />

      <ProgressBar current={step} total={total} label={label} onBack={onBack} />

      {/* Step header */}
      <div className="mb-7">
        <span className="code-font text-xs text-mono-subtext uppercase tracking-widest">
          {'// '}{label}
        </span>
        <h2 className="text-2xl md:text-3xl font-extrabold text-white mt-1.5 leading-tight">
          {question}
        </h2>
      </div>

      {/* Options grid */}
      <div
        ref={optionsRef}
        className="grid md:grid-cols-2 gap-3 mb-8"
        role="radiogroup"
        aria-label={question}
      >
        {options.map((opt) => (
          <button
            key={opt.id}
            id={`option-${opt.id}`}
            onClick={() => onSelect(opt.id)}
            className={`quiz-option ${selectedId === opt.id ? 'selected' : ''}`}
            role="radio"
            aria-checked={selectedId === opt.id}
            aria-describedby={`desc-${opt.id}`}
            aria-label={opt.title}
          >
            <div className="flex items-center justify-between mb-3">
              <div className="option-icon" aria-hidden="true">{opt.icon}</div>
              <span className="option-number code-font text-xs text-mono-subtext transition-colors duration-200" aria-hidden="true">
                {String(options.indexOf(opt) + 1).padStart(2, '0')}
              </span>
            </div>
            <h3 className="text-base font-bold text-white mb-1">{opt.title}</h3>
            <p id={`desc-${opt.id}`} className="text-xs text-mono-subtext leading-relaxed">
              {opt.description}
            </p>
          </button>
        ))}
      </div>

      {/* Footer: hint de atajos + next */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <p className="code-font text-[10px] text-mono-subtext uppercase tracking-widest">
          {COPY.quizControls.shortcutHint}
        </p>
        <button
          id="quiz-next-btn"
          onClick={onNext}
          disabled={!selectedId}
          className="group flex items-center gap-3 px-8 py-3.5 rounded-xl bg-white text-black font-extrabold text-xs tracking-widest transition-all duration-300 disabled:opacity-25 disabled:cursor-not-allowed hover:bg-slate-200 hover:scale-105 hover:shadow-glow"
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

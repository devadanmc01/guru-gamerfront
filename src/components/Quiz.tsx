import {
  createContext,
  use,
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from 'react';
import gsap from 'gsap';
import { COPY } from '../data/copy';
import { EASE, usePrefersReducedMotion } from '../lib/motion';
import ProgressBar from './ProgressBar';
import { QUIZ_STEPS, type QuizStepConfig, type QuizOptionConfig } from './Quiz.steps';

export { QUIZ_STEPS };
export type { QuizStepConfig, QuizOptionConfig };

// ──── Context (state, actions, meta) ─────────────────────────────────────────

export interface QuizContextValue {
  /** Step actual (0-based). */
  currentStep: number;
  /** Total de steps. */
  totalSteps: number;
  /** Config del step actual. */
  config: QuizStepConfig;
  /** ID de la opción seleccionada en el step actual (null si ninguna). */
  selectedId: string | null;
  /** Índice (0-based) de la opción seleccionada; -1 si ninguna. */
  selectedIndex: number;
  /** Actions expuestas por el Provider. */
  actions: {
    select: (optionId: string) => void;
    next: () => void;
    back: () => void;
  };
  /** Meta: referencias y datos derivados. */
  meta: {
    isLastStep: boolean;
  };
}

const QuizContext = createContext<QuizContextValue | null>(null);

export function useQuiz(): QuizContextValue {
  const ctx = use(QuizContext);
  if (!ctx) {
    throw new Error('useQuiz() must be used within <Quiz.Provider>');
  }
  return ctx;
}

// ──── Provider ────────────────────────────────────────────────────────────────

export interface QuizProviderProps {
  /** Step 0-based actual. */
  step: number;
  /** Total de steps. */
  total: number;
  /** ID de la opción actualmente seleccionada. */
  selectedId: string | null;
  /** Actions externas. */
  onSelect: (optionId: string) => void;
  onNext: () => void;
  onBack: () => void;
  children: ReactNode;
}

export function QuizProvider({ step, total, selectedId, onSelect, onNext, onBack, children }: QuizProviderProps) {
  const config = QUIZ_STEPS[step];
  if (!config) {
    throw new Error(`Quiz step ${step} no existe (total: ${total})`);
  }
  const selectedIndex = config.options.findIndex((o) => o.id === selectedId);
  const value = useMemo<QuizContextValue>(
    () => ({
      currentStep: step,
      totalSteps: total,
      config,
      selectedId,
      selectedIndex,
      actions: { select: onSelect, next: onNext, back: onBack },
      meta: { isLastStep: step === total - 1 },
    }),
    [step, total, config, selectedId, selectedIndex, onSelect, onNext, onBack],
  );
  return <QuizContext value={value}>{children}</QuizContext>;
}

/** Margen para ver la opción marcada antes de autoavanzar con 1-9. */
const AUTO_ADVANCE_MS = 180;

// ──── Sub-componentes ──────────────────────────────────────────────────────────

/**
 * Frame: contenedor visual con animaciones de entrada y atajos de teclado.
 * El `key` debe ser el step actual para que React lo remonte y resetee
 * las animaciones en cada cambio.
 */
export function QuizFrame({ children }: { children: ReactNode }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const reducedMotion = usePrefersReducedMotion();
  const { config, selectedId, actions } = useQuiz();

  // Animaciones de entrada con gsap.context() (cleanup automático).
  useEffect(() => {
    const container = containerRef.current;
    if (!container || reducedMotion) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        container,
        { opacity: 0, y: 24, scale: 0.97 },
        { opacity: 1, y: 0, scale: 1, duration: 0.55, ease: EASE.enter },
      );
      gsap.fromTo(
        container.querySelectorAll('[role="radio"]'),
        { opacity: 0 },
        { opacity: 1, duration: 0.4, stagger: 0.08, ease: EASE.enter, delay: 0.15 },
      );
    }, containerRef);
    return () => ctx.revert();
  }, [reducedMotion]);

  // Atajos de teclado: 1-9 selecciona y autoavanza, Enter confirma, 0/Backspace vuelve.
  // Son Effect Events para leer siempre las props del último render: el
  // autoavance es diferido y necesita ver la opción recién seleccionada.
  const advanceTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const advance = useEffectEvent(() => actions.next());
  const onKey = useEffectEvent((e: KeyboardEvent) => {
    // Sin autorrepetición (mantener "1" recorrería todo el quiz) ni atajos del navegador.
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    const target = e.target instanceof Element ? e.target : null;
    if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;

    if (e.key >= '1' && e.key <= '9') {
      const idx = Number.parseInt(e.key, 10) - 1;
      const opt = config.options[idx];
      if (opt) {
        e.preventDefault();
        actions.select(opt.id);
        clearTimeout(advanceTimerRef.current);
        advanceTimerRef.current = setTimeout(() => advance(), AUTO_ADVANCE_MS);
      }
      return;
    }
    if (e.key === 'Enter' && selectedId !== null) {
      // Con el foco en un control manda su acción nativa (p. ej. "Atrás"),
      // salvo en la opción ya marcada, donde Enter confirma el paso.
      const control = target?.closest('button, a');
      if (control && control.getAttribute('aria-checked') !== 'true') return;
      e.preventDefault();
      actions.next();
      return;
    }
    if (e.key === '0' || e.key === 'Backspace') {
      e.preventDefault();
      actions.back();
    }
  });
  useEffect(() => {
    const listener = (e: KeyboardEvent) => onKey(e);
    document.addEventListener('keydown', listener);
    return () => {
      document.removeEventListener('keydown', listener);
      clearTimeout(advanceTimerRef.current);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="w-full max-w-3xl mono-glass p-7 md:p-10 rounded-3xl border border-white/20 shadow-2xl relative overflow-hidden"
    >
      <div className="absolute -top-20 -right-20 w-48 h-48 bg-white/5 rounded-full blur-3xl pointer-events-none" aria-hidden="true" />
      {children}
    </div>
  );
}

/** Header del step: label + pregunta. */
export function QuizHeader() {
  const { config, currentStep } = useQuiz();
  const headingRef = useRef<HTMLHeadingElement>(null);

  // Cada paso remonta el Frame: sin esto el foco se pierde y los lectores de
  // pantalla no anuncian la nueva pregunta.
  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
  }, [currentStep]);

  return (
    <div className="mb-7">
      <span className="code-font text-xs text-mono-subtext uppercase tracking-widest">
        {'// '}{config.label}
      </span>
      <h2
        ref={headingRef}
        tabIndex={-1}
        className="text-2xl md:text-3xl font-extrabold text-white mt-1.5 leading-tight focus:outline-none"
      >
        {config.question}
      </h2>
      <span className="sr-only">Paso {currentStep + 1}</span>
    </div>
  );
}

const ARROW_DELTA: Record<string, number> = {
  ArrowRight: 1,
  ArrowDown: 1,
  ArrowLeft: -1,
  ArrowUp: -1,
};

/** Grid de opciones radio: un solo tab stop y flechas para moverse. */
export function QuizOptions() {
  const { config, selectedId, selectedIndex, actions } = useQuiz();
  const groupRef = useRef<HTMLDivElement>(null);

  const onArrow = (e: ReactKeyboardEvent, idx: number) => {
    const delta = ARROW_DELTA[e.key];
    if (delta === undefined) return;
    e.preventDefault();
    const count = config.options.length;
    const next = (idx + delta + count) % count;
    actions.select(config.options[next]!.id);
    groupRef.current?.querySelectorAll<HTMLElement>('[role="radio"]')[next]?.focus();
  };

  return (
    <div ref={groupRef} className="grid md:grid-cols-2 gap-3 mb-8" role="radiogroup" aria-label={config.question}>
      {config.options.map((opt, idx) => (
        <button
          key={opt.id}
          id={`option-${opt.id}`}
          onClick={() => actions.select(opt.id)}
          onKeyDown={(e) => onArrow(e, idx)}
          tabIndex={idx === Math.max(selectedIndex, 0) ? 0 : -1}
          className={`quiz-option ${selectedId === opt.id ? 'selected' : ''}`}
          role="radio"
          aria-checked={selectedId === opt.id}
          aria-describedby={`desc-${opt.id}`}
          aria-label={opt.title}
        >
          <div className="flex items-center justify-between mb-3">
            <div className="option-icon" aria-hidden="true">{opt.icon}</div>
            <span className="option-number code-font text-xs text-mono-subtext transition-colors duration-200" aria-hidden="true">
              {String(idx + 1).padStart(2, '0')}
            </span>
          </div>
          <h3 className="text-base font-bold text-white mb-1">{opt.title}</h3>
          <p id={`desc-${opt.id}`} className="text-xs text-mono-subtext leading-relaxed">
            {opt.description}
          </p>
        </button>
      ))}
    </div>
  );
}

/** Footer: hint de atajos + botones de navegación. */
export function QuizControls() {
  const { config, selectedId, actions, meta, totalSteps } = useQuiz();
  return (
    <div className="flex items-center justify-between gap-4 flex-wrap">
      <p className="code-font text-[10px] text-mono-subtext uppercase tracking-widest">
        {COPY.quizControls.shortcutHint.replace('{count}', String(config.options.length))}
      </p>
      <div className="flex items-center gap-3">
        <button
          onClick={actions.next}
          disabled={!selectedId}
          id="quiz-next-btn"
          className="group flex items-center gap-3 px-8 py-3.5 rounded-xl bg-white text-black font-extrabold text-xs tracking-widest transition-all duration-300 disabled:opacity-25 disabled:cursor-not-allowed hover:bg-slate-200 hover:scale-105 hover:shadow-glow"
        >
          {meta.isLastStep ? COPY.quizControls.finishButton : COPY.quizControls.nextButton}
          <svg
            aria-hidden="true"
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
      <span className="sr-only">Total: {totalSteps} pasos</span>
    </div>
  );
}

/** ProgressBar envuelto en el Quiz context. */
export function QuizProgress() {
  const { currentStep, totalSteps, config, actions } = useQuiz();
  return (
    <ProgressBar current={currentStep + 1} total={totalSteps} label={config.label} onBack={actions.back} />
  );
}

// ──── Compound export ─────────────────────────────────────────────────────────

export const Quiz = {
  Provider: QuizProvider,
  Frame: QuizFrame,
  Header: QuizHeader,
  Options: QuizOptions,
  Controls: QuizControls,
  Progress: QuizProgress,
};

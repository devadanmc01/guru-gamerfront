import { COPY } from '../data/copy';

interface ProgressBarProps {
  current: number; // 1-based
  total: number;
  onBack?: () => void;
}

export default function ProgressBar({ current, total, onBack }: ProgressBarProps) {
  return (
    <div className="w-full flex items-center justify-between mb-6">
      <button
        onClick={onBack}
        className="flex items-center gap-2 code-font text-xs text-mono-subtext transition-all duration-200 hover:text-white"
        aria-label="Paso anterior"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M19 12H5M12 5l-7 7 7 7" />
        </svg>
        {COPY.quizControls.backButton}
      </button>

      <div className="flex items-center gap-2">
        {Array.from({ length: total }).map((_, i) => {
          const step = i + 1;
          const isActive = step === current;
          const isDone = step < current;
          return (
            <div
              key={step}
              className={`transition-all duration-500 rounded-full ${
                isActive
                  ? 'w-6 h-2 bg-white'
                  : isDone
                  ? 'w-2 h-2 bg-white/60'
                  : 'w-2 h-2 bg-white/15'
              }`}
              title={`Paso ${step}`}
            />
          );
        })}
      </div>

      <span className="code-font text-xs text-mono-subtext">
        <span className="text-white font-bold">{String(current).padStart(2, '0')}</span>
        <span className="text-white/30">/{String(total).padStart(2, '0')}</span>
      </span>
    </div>
  );
}

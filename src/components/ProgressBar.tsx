import { COPY } from '../data/copy';
import { cn } from '../lib/cn';

interface ProgressBarProps {
  current: number; // 1-based
  total: number;
  label?: string;
  onBack?: () => void;
}

export default function ProgressBar({ current, total, label, onBack }: ProgressBarProps) {
  const valueText = label ? `Paso ${current} de ${total}: ${label}` : `Paso ${current} de ${total}`;
  const backAria = current > 1 ? `Volver al paso ${current - 1}` : 'Volver a la pantalla inicial';

  return (
    <div className="w-full flex items-center justify-between mb-6">
      <button
        onClick={onBack}
        className="flex items-center gap-2 code-font text-xs text-mono-subtext transition-all duration-200 hover:text-white"
        aria-label={backAria}
      >
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M19 12H5M12 5l-7 7 7 7" />
        </svg>
        {COPY.quizControls.backButton}
      </button>

      <div
        className="flex items-center gap-2"
        role="progressbar"
        aria-label="Progreso del cuestionario"
        aria-valuenow={current}
        aria-valuemin={1}
        aria-valuemax={total}
        aria-valuetext={valueText}
      >
        {Array.from({ length: total }).map((_, i) => {
          const step = i + 1;
          const isActive = step === current;
          const isDone = step < current;
          return (
            <div
              key={step}
              className={cn(
                'transition-all duration-500 rounded-full',
                isActive
                  ? 'w-6 h-2 bg-white'
                  : isDone
                    ? 'w-2 h-2 bg-white/60'
                    : 'w-2 h-2 bg-white/15',
              )}
            />
          );
        })}
      </div>

      <span className="code-font text-xs text-mono-subtext" aria-hidden="true">
        <span className="text-white font-bold">{String(current).padStart(2, '0')}</span>
        <span className="text-white/30">/{String(total).padStart(2, '0')}</span>
      </span>
    </div>
  );
}

import { useEffect, useEffectEvent, useRef, useState } from 'react';
import gsap from 'gsap';
import { COPY } from '../data/copy';
import { usePrefersReducedMotion } from '../lib/motion';
import { useGsapContext } from '../hooks/useGsapContext';

interface OracleScreenProps {
  onComplete: () => void;
}

export default function OracleScreen({ onComplete }: OracleScreenProps) {
  const [progress, setProgress] = useState(0);
  const [displayedLines, setDisplayedLines] = useState<string[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);
  const reducedMotion = usePrefersReducedMotion();

  useGsapContext(() => {
    if (containerRef.current && !reducedMotion) {
      gsap.fromTo(
        containerRef.current,
        { opacity: 0, scale: 0.96 },
        { opacity: 1, scale: 1, duration: 0.5, ease: 'power2.out' },
      );
    }
  }, containerRef);

  const complete = useEffectEvent(() => onComplete());

  useEffect(() => {
    const logLines = COPY.oracle.logLines;
    const totalDuration = 2800; // ms
    const steps = logLines.length;
    const interval = totalDuration / steps;

    let currentStep = 0;
    let completeTimer: ReturnType<typeof setTimeout> | undefined;
    const timer = setInterval(() => {
      currentStep++;
      const pct = Math.round((currentStep / steps) * 100);
      setProgress(pct);
      setDisplayedLines((prev) => [...prev, logLines[currentStep - 1]!]);

      if (currentStep >= steps) {
        clearInterval(timer);
        completeTimer = setTimeout(() => complete(), 400);
      }
    }, interval);

    return () => {
      clearInterval(timer);
      clearTimeout(completeTimer);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="w-full max-w-2xl mono-glass p-8 md:p-12 rounded-3xl border border-white/20 shadow-2xl"
      role="status"
      aria-live="polite"
      aria-atomic="false"
      aria-label={COPY.a11y.oracleLiveRegion}
    >
      {/* Header */}
      <div className="flex items-center gap-3 mb-8">
        <div className="relative w-8 h-8" aria-hidden="true">
          <div className="absolute inset-0 rounded-full border border-white/30 animate-spin-slow" />
          <div className="absolute inset-1 rounded-full border border-white/15" />
          <div className="absolute inset-2 rounded-full bg-white/10" />
        </div>
        <div>
          <p className="code-font text-xs text-mono-subtext uppercase tracking-widest">{COPY.oracle.tagline}</p>
          <p className="code-font text-sm text-white font-bold mt-0.5">{COPY.oracle.heading}</p>
        </div>
      </div>

      {/* Log console */}
      <div className="bg-black/40 rounded-xl border border-white/10 p-5 mb-6 h-48 overflow-hidden flex flex-col justify-end gap-1.5" aria-hidden="true">
        {displayedLines.map((line, i) => (
          <p
            key={line}
            className={`code-font text-xs leading-relaxed transition-all duration-300 ${
              i === displayedLines.length - 1
                ? 'text-white'
                : 'text-mono-subtext'
            }`}
          >
            {line}
            {i === displayedLines.length - 1 && (
              <span className="inline-block w-1.5 h-3 bg-white ml-1 animate-pulse" />
            )}
          </p>
        ))}
      </div>

      {/* Progress bar */}
      <div className="space-y-2">
        <div className="flex justify-between items-center code-font text-xs text-mono-subtext">
          <span>{COPY.oracle.progressLabel}</span>
          <span className="text-white font-bold" aria-live="off">{progress}%</span>
        </div>
        <div
          className="h-1 bg-white/10 rounded-full overflow-hidden"
          role="progressbar"
          aria-valuenow={progress}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={COPY.oracle.progressLabel}
        >
          <div
            className="h-full bg-white rounded-full transition-all duration-300 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
    </div>
  );
}

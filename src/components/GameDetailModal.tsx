import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import type { ScoredGame } from '../engine/recommender';
import { COPY } from '../data/copy';
import { prefersReducedMotion } from '../lib/motion';
import { extractIgdbImageUrl } from '../lib/cover';

interface GameDetailModalProps {
  game: ScoredGame;
  onClose: () => void;
  /** Elemento al que devolver el foco cuando se cierra el modal. */
  returnFocusRef?: React.RefObject<HTMLElement | null>;
}

function useCountUp(target: number, duration = 1000): number {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (prefersReducedMotion()) {
      setValue(target);
      return;
    }
    let start: number | null = null;
    let frame: number;
    const step = (timestamp: number) => {
      if (!start) start = timestamp;
      const elapsed = Math.max(0, timestamp - start);
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(eased * target));
      if (progress < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target, duration]);
  return value;
}

export default function GameDetailModal({ game, onClose, returnFocusRef }: GameDetailModalProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const imageUrl = extractIgdbImageUrl(game.coverGradient);
  const match = useCountUp(game.matchPercent);
  const titleId = 'game-detail-title';

  // Enfoca el botón cerrar al abrir y restaura foco al cerrar.
  useEffect(() => {
    closeBtnRef.current?.focus();
    const target = returnFocusRef?.current ?? null;
    return () => {
      target?.focus();
    };
  }, [returnFocusRef]);

  // Cierre con Escape + bloqueo de scroll del body.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose]);

  // Animación de entrada.
  useEffect(() => {
    if (!panelRef.current || prefersReducedMotion()) return;
    gsap.fromTo(
      panelRef.current,
      { opacity: 0, scale: 0.95, y: 8 },
      { opacity: 1, scale: 1, y: 0, duration: 0.2, ease: 'power2.out' },
    );
  }, []);

  const ctaLabel = game.source === 'igdb' ? COPY.results.detail.ctaIgdb : COPY.results.detail.ctaSteam;

  return (
    <div
      role="presentation"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(e) => e.stopPropagation()}
        className="mono-glass relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-white/20 shadow-[0_20px_80px_rgba(0,0,0,0.6)]"
      >
        {/* Cover */}
        <div
          className="relative h-56 sm:h-64 w-full rounded-t-2xl overflow-hidden"
          style={{ background: game.coverGradient }}
        >
          {imageUrl && (
            <img
              src={imageUrl}
              alt=""
              aria-hidden="true"
              loading="lazy"
              decoding="async"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = 'none';
              }}
              className="absolute inset-0 w-full h-full object-cover"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />

          {/* Badges */}
          <div className="absolute top-4 left-4 flex items-center gap-2">
            {game.isWildcard ? (
              <span className="px-2 py-1 rounded-lg bg-white/10 border border-white/30 text-white code-font text-xs tracking-widest">
                {COPY.results.wildcardBadge}
              </span>
            ) : null}
          </div>

          {/* Match */}
          <div className="absolute top-4 right-14 flex items-baseline gap-1">
            <span className="code-font text-4xl font-extrabold text-white drop-shadow-lg">{match}</span>
            <span className="code-font text-base text-white/70">%</span>
          </div>

          {/* Close */}
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label={COPY.results.detail.closeAria}
            className="absolute top-3 right-3 w-9 h-9 rounded-full bg-black/60 hover:bg-black/80 border border-white/20 text-white flex items-center justify-center transition-colors"
          >
            <svg aria-hidden="true" className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Body */}
        <div className="p-6 sm:p-8 space-y-5 bg-black/60">
          <header>
            <h2 id={titleId} className="text-2xl sm:text-3xl font-extrabold text-white leading-tight">
              {game.title}
            </h2>
            <p className="code-font text-xs text-mono-subtext mt-1.5">
              <span>{COPY.results.detail.developerLabel}: {game.developer}</span>
              <span className="mx-2 text-white/30">·</span>
              <span>{COPY.results.detail.yearLabel}: {game.year}</span>
            </p>
          </header>

          <section>
            <p className="text-sm text-white/80 leading-relaxed whitespace-pre-line">
              {game.description}
            </p>
          </section>

          <section>
            <h3 className="code-font text-[10px] tracking-widest text-mono-subtext uppercase mb-2">
              {COPY.results.detail.platformsLabel}
            </h3>
            <div className="flex flex-wrap gap-2">
              {game.platforms.length > 0 ? (
                game.platforms.map((p) => (
                  <span
                    key={p}
                    className="px-2.5 py-1 rounded-md border border-white/20 bg-white/5 code-font text-xs text-white/80"
                  >
                    {p}
                  </span>
                ))
              ) : (
                <span className="code-font text-xs text-mono-subtext">—</span>
              )}
            </div>
          </section>

          <section>
            <h3 className="code-font text-[10px] tracking-widest text-mono-subtext uppercase mb-2">
              {COPY.results.detail.tagsLabel}
            </h3>
            <div className="flex flex-wrap gap-2">
              {game.tags.map((tag) => (
                <span
                  key={tag}
                  className="px-2.5 py-1 rounded-md border border-white/15 bg-white/5 code-font text-xs text-white/80"
                >
                  {tag}
                </span>
              ))}
            </div>
          </section>

          {game.steamUrl && (
            <div className="pt-2">
              <a
                href={game.steamUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-3 px-6 py-3 rounded-xl border border-white/40 bg-white text-black code-font text-xs tracking-widest uppercase font-bold transition-all duration-300 hover:bg-white/90 hover:scale-105"
              >
                <span>{ctaLabel}</span>
                <svg aria-hidden="true" className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M7 17 17 7M9 7h8v8" />
                </svg>
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

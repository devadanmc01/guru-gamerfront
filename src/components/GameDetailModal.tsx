import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import gsap from 'gsap';
import { MATCH_MAX, type MatchFactor, type ScoredGame } from '../engine/recommender';
import type { HideReason } from '../hooks/useHiddenGames';
import { COPY } from '../data/copy';
import { usePrefersReducedMotion } from '../lib/motion';
import { useGsapContext } from '../hooks/useGsapContext';
import { useCountUp } from '../hooks/useCountUp';
import GameCover from './GameCover';

interface GameDetailModalProps {
  game: ScoredGame;
  totalGames: number;
  currentIndex: number;
  onClose: () => void;
  onPrevious?: () => void;
  onNext?: () => void;
  onHide?: (reason: HideReason) => void;
  /** Elemento al que devolver el foco cuando se cierra el modal. */
  returnFocusRef?: React.RefObject<HTMLElement | null>;
}

const FACTORS = Object.keys(MATCH_MAX) as MatchFactor[];

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

export default function GameDetailModal({
  game,
  totalGames,
  currentIndex,
  onClose,
  onPrevious,
  onNext,
  onHide,
  returnFocusRef,
}: GameDetailModalProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const match = useCountUp(game.matchPercent);
  const titleId = 'game-detail-title';
  const descriptionId = 'game-detail-description';
  const hasPrev = currentIndex > 0;
  const hasNext = currentIndex < totalGames - 1;
  const reducedMotion = usePrefersReducedMotion();

  // Enfoca el botón cerrar al abrir y restaura foco al cerrar.
  useEffect(() => {
    closeBtnRef.current?.focus();
    // Se lee al cerrar: si se oculta el juego, su tarjeta ya no existe.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    return () => returnFocusRef?.current?.focus();
  }, [returnFocusRef]);

  // Teclado: Escape cierra, flechas navegan, Tab cicla dentro del modal.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === 'ArrowLeft' && hasPrev && onPrevious) {
        e.preventDefault();
        onPrevious();
        return;
      }
      if (e.key === 'ArrowRight' && hasNext && onNext) {
        e.preventDefault();
        onNext();
        return;
      }
      if (e.key === 'Tab' && panelRef.current) {
        const focusables = Array.from(
          panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
        ).filter((el) => !el.hasAttribute('disabled') && el.offsetParent !== null);
        if (focusables.length === 0) return;
        const first = focusables[0]!;
        const last = focusables[focusables.length - 1]!;
        const active = document.activeElement as HTMLElement | null;
        if (e.shiftKey && (active === first || !panelRef.current.contains(active))) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && (active === last || !panelRef.current.contains(active))) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose, onPrevious, onNext, hasPrev, hasNext]);

  // Animación de entrada.
  useGsapContext(() => {
    if (!panelRef.current || reducedMotion) return;
    gsap.fromTo(
      panelRef.current,
      { opacity: 0, scale: 0.95, y: 8 },
      { opacity: 1, scale: 1, y: 0, duration: 0.2, ease: 'power2.out' },
    );
  }, panelRef);

  // Portal a <body>: dentro de <main> (z-10) el header fijo (z-50) lo taparía.
  return createPortal(
    <div
      role="presentation"
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
      onClick={(e) => {
        // Solo el fondo cierra; los clics que burbujean desde el panel no.
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        className="mono-glass relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-white/20 shadow-modal"
      >
        <GameCover
          coverGradient={game.coverGradient}
          title={game.title}
          className="h-56 sm:h-64 w-full"
          roundedTop
        >
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent pointer-events-none" aria-hidden="true" />

          <div className="absolute top-4 left-4 flex items-center gap-2">
            {game.isWildcard ? (
              <span className="px-2 py-1 rounded-lg bg-white/10 border border-white/30 text-white code-font text-xs tracking-widest">
                {COPY.results.wildcardBadge}
              </span>
            ) : null}
          </div>

          <div className="absolute top-4 right-14 flex items-baseline gap-1">
            <span className="code-font text-4xl font-extrabold text-white drop-shadow-lg">{match}</span>
            <span className="code-font text-base text-white/70">%</span>
          </div>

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
        </GameCover>

        {/* Body */}
        <div className="p-6 sm:p-8 space-y-5 bg-black/60">
          <header>
            <h2 id={titleId} className="text-2xl sm:text-3xl font-extrabold text-white leading-tight">
              {game.title}
            </h2>
            <p className="code-font text-xs text-mono-subtext mt-1.5">
              {game.developer && <span>{COPY.results.detail.developerLabel}: {game.developer}</span>}
              {game.developer && game.year && (
                <span className="mx-2 text-white/30" aria-hidden="true">·</span>
              )}
              {game.year && <span>{COPY.results.detail.yearLabel}: {game.year}</span>}
            </p>
          </header>

          <section>
            <p id={descriptionId} className="text-sm text-white/80 leading-relaxed whitespace-pre-line">
              {game.description}
            </p>
          </section>

          <section>
            <h3 className="code-font text-[10px] tracking-widest text-mono-subtext uppercase mb-2">
              {COPY.results.detail.whyLabel}
            </h3>
            <ul className="space-y-1.5">
              {FACTORS.map((factor) => {
                const points = game.breakdown[factor];
                const max = MATCH_MAX[factor];
                return (
                  <li key={factor} className="flex items-center gap-3 code-font text-xs text-white/80">
                    <span className="w-36 shrink-0">{COPY.results.detail.factors[factor]}</span>
                    <span className="h-1 flex-1 rounded-full bg-white/10 overflow-hidden" aria-hidden="true">
                      <span
                        className="block h-full rounded-full bg-white"
                        style={{ width: `${(points / max) * 100}%` }}
                      />
                    </span>
                    <span className="w-12 text-right text-mono-subtext">{points}/{max}</span>
                  </li>
                );
              })}
            </ul>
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

          {onHide && (
            <div className="flex flex-wrap gap-2">
              {(['played', 'disliked'] as const).map((reason) => (
                <button
                  key={reason}
                  type="button"
                  onClick={() => onHide(reason)}
                  className="px-3 py-2 rounded-lg border border-white/20 bg-white/5 code-font text-xs text-white/80 transition-colors hover:bg-white/10 hover:text-white"
                >
                  {reason === 'played' ? COPY.results.detail.hidePlayed : COPY.results.detail.hideDisliked}
                </button>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 code-font text-[10px] text-mono-subtext/80">
            <span>{COPY.results.detail.navigationHint}</span>
            <kbd className="px-1.5 py-0.5 rounded border border-white/20 bg-white/5 text-white/70">←</kbd>
            <kbd className="px-1.5 py-0.5 rounded border border-white/20 bg-white/5 text-white/70">→</kbd>
            <span>{COPY.results.detail.navigateShort}</span>
            <kbd className="px-1.5 py-0.5 rounded border border-white/20 bg-white/5 text-white/70">Esc</kbd>
            <span>{COPY.results.detail.closeShort}</span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onPrevious}
                disabled={!hasPrev}
                aria-label={COPY.results.detail.previousAria}
                className="w-10 h-10 rounded-full border border-white/20 bg-white/5 text-white flex items-center justify-center transition-colors hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed"
              >
                <svg aria-hidden="true" className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M19 12H5M12 5l-7 7 7 7" />
                </svg>
              </button>
              <span className="code-font text-xs text-mono-subtext" aria-live="polite">
                {currentIndex + 1} / {totalGames}
              </span>
              <button
                type="button"
                onClick={onNext}
                disabled={!hasNext}
                aria-label={COPY.results.detail.nextAria}
                className="w-10 h-10 rounded-full border border-white/20 bg-white/5 text-white flex items-center justify-center transition-colors hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed"
              >
                <svg aria-hidden="true" className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 12h14M12 5l7 7-7 7" />
                </svg>
              </button>
            </div>

            {game.igdbUrl && (
              <a
                href={game.igdbUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="ml-auto code-font text-xs text-mono-subtext underline underline-offset-4 hover:text-white"
              >
                {COPY.results.detail.ctaIgdb}
              </a>
            )}
            {game.store && (
              <a
                href={game.store.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-3 px-6 py-3 rounded-xl border border-white/40 bg-white text-black code-font text-xs tracking-widest uppercase font-bold transition-all duration-300 hover:bg-white/90 hover:scale-105"
              >
                <span>{COPY.results.detail.ctaStore.replace('{store}', game.store.name)}</span>
                <svg aria-hidden="true" className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M7 17 17 7M9 7h8v8" />
                </svg>
              </a>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

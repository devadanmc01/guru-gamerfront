import { useEffect, useLayoutEffect, useRef, useState, memo } from 'react';
import gsap from 'gsap';
import { Flip } from 'gsap/Flip';
import type { ScoredGame } from '../engine/recommender';
import { COPY } from '../data/copy';
import { cn } from '../lib/cn';
import { EASE, usePrefersReducedMotion } from '../lib/motion';
import { useGsapContext } from '../hooks/useGsapContext';
import { useCountUp } from '../hooks/useCountUp';
import GameDetailModal from './GameDetailModal';
import GameCover from './GameCover';

interface GameCardProps {
  game: ScoredGame;
  index: number;
  onOpen: (game: ScoredGame) => void;
}

const GameCard = memo(function GameCard({ game, index, onOpen }: GameCardProps) {
  const count = useCountUp(game.matchPercent, { duration: 1, delay: index * 0.15 + 0.3 });
  const cardRef = useRef<HTMLButtonElement>(null);
  const reducedMotion = usePrefersReducedMotion();

  // Entrance: solo en mount. El reordenamiento del reroll lo maneja Flip.
  useGsapContext(() => {
    if (!cardRef.current || reducedMotion) return;
    gsap.fromTo(
      cardRef.current,
      { opacity: 0, y: 32, scale: 0.95 },
      { opacity: 1, y: 0, scale: 1, duration: 0.55, ease: EASE.enter, delay: index * 0.12 },
    );
  }, cardRef, []);

  const isTop = index === 0;

  return (
    <button
      ref={cardRef}
      type="button"
      onClick={() => onOpen(game)}
      aria-label={COPY.results.openCtaAria.replace('{title}', game.title)}
      className={cn(
        'relative rounded-2xl overflow-hidden border transition-all duration-300 group text-left cursor-pointer',
        'hover:-translate-y-1 hover:shadow-card-hover',
        'focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60',
        isTop
          ? 'border-white/40 shadow-top-match'
          : 'border-white/15 hover:border-white/30',
      )}
    >
      <GameCover
        coverGradient={game.coverGradient}
        title={game.title}
        className="h-52 w-full"
      >
        <div className="absolute top-3 left-3 flex items-center gap-2">
          {isTop && (
            <span className="px-2 py-1 rounded-lg bg-white text-black code-font text-xs font-bold tracking-widest">
              {COPY.results.topMatchBadge}
            </span>
          )}
          {game.isWildcard && (
            <span className="px-2 py-1 rounded-lg bg-white/10 border border-white/30 text-white code-font text-xs tracking-widest">
              {COPY.results.wildcardBadge}
            </span>
          )}
        </div>

        <div className="absolute top-3 right-3 flex items-center gap-1">
          <span className="code-font text-2xl font-bold text-white drop-shadow">{count}</span>
          <span className="code-font text-sm text-white/70">%</span>
        </div>
      </GameCover>

      {/* Content */}
      <div className="p-5 bg-black/40 backdrop-blur-sm">
        <div className="mb-3">
          <h3 className="text-lg font-extrabold text-white leading-tight">{game.title}</h3>
          <p className="code-font text-xs text-mono-subtext mt-0.5">
            {game.developer} • {game.year} • {game.platforms.join(', ')}
          </p>
        </div>

        <p className="text-sm text-mono-subtext leading-relaxed mb-4 line-clamp-3">
          {game.description}
        </p>

        {/* Tags */}
        <div className="flex flex-wrap gap-1.5 mb-4">
          {game.tags.slice(0, 4).map((tag) => (
            <span
              key={tag}
              className="px-2 py-0.5 rounded-md border border-white/15 bg-white/5 code-font text-xs text-mono-subtext"
            >
              {tag}
            </span>
          ))}
          {game.tags.length > 4 && (
            <span className="px-2 py-0.5 code-font text-xs text-mono-subtext">
              +{game.tags.length - 4}
            </span>
          )}
        </div>

        {/* CTA hint */}
        <span className="inline-flex items-center gap-2 text-xs code-font text-white/60 group-hover:text-white transition-colors duration-200">
          <span className="w-3 h-3 rounded-sm bg-white/20 group-hover:bg-white/40 transition-colors" />
          {COPY.results.openCtaHint}
          <svg aria-hidden="true" className="w-3 h-3 -rotate-45" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12h14M12 5l7 7-7 7" />
          </svg>
        </span>
      </div>
    </button>
  );
});

interface ResultsScreenProps {
  games: ScoredGame[];
  sessionSeed: number;
  onReroll: () => void;
  onRestart: () => void;
}

export default function ResultsScreen({ games, sessionSeed, onReroll, onRestart }: ResultsScreenProps) {
  const headerRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const returnFocusRef = useRef<HTMLButtonElement>(null);
  const reducedMotion = usePrefersReducedMotion();
  const flipStateRef = useRef<Flip.FlipState | null>(null);

  useGsapContext(() => {
    if (headerRef.current && !reducedMotion) {
      gsap.fromTo(
        headerRef.current,
        { opacity: 0, y: -16 },
        { opacity: 1, y: 0, duration: 0.6, ease: EASE.enter },
      );
    }
  }, headerRef);

  // Flip: captura el estado tras cada paint para animar el reordenamiento
  // del reroll desde la posición anterior a la nueva.
  useEffect(() => {
    if (!gridRef.current || reducedMotion) return;
    const cards = gridRef.current.querySelectorAll<HTMLElement>('[data-flip-id]');
    if (cards.length === 0) return;
    flipStateRef.current = Flip.getState(cards, { props: 'borderColor,boxShadow' });
  });

  useLayoutEffect(() => {
    if (!flipStateRef.current || reducedMotion) return;
    Flip.from(flipStateRef.current, {
      duration: 0.6,
      ease: EASE.inOut,
      scale: true,
      absolute: true,
    });
    flipStateRef.current = null;
    // reducedMotion se consulta solo para condicionar la animación; incluirlo
    // dispararía el efecto cada vez que cambie, que no es lo deseado.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [games, sessionSeed]);

  const handleOpen = (game: ScoredGame) => {
    returnFocusRef.current = document.activeElement as HTMLButtonElement;
    const idx = games.findIndex((g) => g.id === game.id);
    setSelectedIndex(idx >= 0 ? idx : null);
  };

  const handleClose = () => setSelectedIndex(null);

  const handlePrev = () => {
    setSelectedIndex((i) => (i !== null && i > 0 ? i - 1 : i));
  };

  const handleNext = () => {
    setSelectedIndex((i) => (i !== null && i < games.length - 1 ? i + 1 : i));
  };

  const selectedGame = selectedIndex !== null ? games[selectedIndex] ?? null : null;

  return (
    <div className="w-full max-w-4xl space-y-6" role="status" aria-live="polite" aria-atomic="false">
      {/* Header */}
      <div ref={headerRef} className="text-center space-y-2 animate-float-up">
        <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-white/20 bg-white/5 code-font text-xs tracking-widest uppercase text-mono-subtext">
          <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" aria-hidden="true" />
          {COPY.results.badge}
        </span>
        <h2 className="text-3xl md:text-4xl font-extrabold text-white">
          {COPY.results.headingMain}<span className="text-mono-subtext">{COPY.results.headingHighlight}</span>
        </h2>
        <p className="text-mono-subtext text-sm">
          {COPY.results.subtitlePrefix}{games.length}{COPY.results.subtitleSuffix}
        </p>
      </div>

      {/* Game cards grid */}
      {games.length > 0 ? (
        <div ref={gridRef} className="grid md:grid-cols-2 gap-4">
          {games.map((game, i) => (
            <div
              key={game.id}
              data-flip-id={game.id}
              className="animate-float-up-stagger"
              style={{ animationDelay: `${i * 0.08}s` }}
            >
              <GameCard
                game={game}
                index={i}
                onOpen={handleOpen}
              />
            </div>
          ))}
        </div>
      ) : (
        <div className="mono-glass rounded-2xl border border-white/20 p-10 text-center space-y-4">
          <div className="flex justify-center" aria-hidden="true">
            <svg
              className="w-16 h-16 text-mono-subtext opacity-50"
              viewBox="0 0 64 64"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="32" cy="32" r="20" />
              <path d="M22 32h20M32 22v20" className="opacity-30" />
              <path d="M12 12l8 8M52 12l-8 8M12 52l8-8M52 52l-8-8" className="opacity-50" />
            </svg>
          </div>
          <p className="text-mono-subtext text-sm">{COPY.results.emptyMessage}</p>
          <p className="code-font text-[10px] text-mono-subtext/70 uppercase tracking-widest">
            {COPY.results.emptyHint}
          </p>
        </div>
      )}

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-center gap-3 pt-4">
        <button
          id="reroll-btn"
          onClick={onReroll}
          aria-label={COPY.results.rerollAria}
          className="inline-flex items-center gap-3 px-6 py-3 rounded-xl border border-white/40 bg-white/10 text-white code-font text-xs tracking-widest uppercase transition-all duration-300 hover:bg-white/20 hover:border-white/70 hover:scale-105"
        >
          <svg aria-hidden="true" className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 12a9 9 0 1 1-3-6.7" />
            <path d="M21 4v5h-5" />
          </svg>
          {COPY.results.rerollButton}
        </button>
        <button
          id="restart-btn"
          onClick={onRestart}
          aria-label={COPY.results.restartAria}
          className="inline-flex items-center gap-3 px-8 py-3 rounded-xl border border-white/25 bg-white/5 text-white code-font text-xs tracking-widest uppercase transition-all duration-300 hover:bg-white/10 hover:border-white/50 hover:scale-105"
        >
          <svg aria-hidden="true" className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
            <path d="M3 3v5h5" />
          </svg>
          {COPY.results.restartButton}
        </button>
      </div>

      {selectedGame && selectedIndex !== null && (
        <GameDetailModal
          game={selectedGame}
          totalGames={games.length}
          currentIndex={selectedIndex}
          onClose={handleClose}
          onPrevious={handlePrev}
          onNext={handleNext}
          returnFocusRef={returnFocusRef}
        />
      )}
    </div>
  );
}

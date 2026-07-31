import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import type { ScoredGame } from '../engine/recommender';
import { COPY } from '../data/copy';
import { prefersReducedMotion } from '../lib/motion';

interface GameCardProps {
  game: ScoredGame;
  index: number;
}

function useCountUp(target: number, duration = 1200, delay = 0) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (prefersReducedMotion()) {
      setValue(target);
      return;
    }
    let start: number | null = null;
    let frame: number;
    const step = (timestamp: number) => {
      if (!start) start = timestamp + delay;
      const elapsed = Math.max(0, timestamp - start);
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3); // ease-out cubic
      setValue(Math.round(eased * target));
      if (progress < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target, duration, delay]);
  return value;
}

function GameCard({ game, index }: GameCardProps) {
  const count = useCountUp(game.matchPercent, 1000, index * 150 + 300);
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!cardRef.current || prefersReducedMotion()) return;
    gsap.fromTo(
      cardRef.current,
      { opacity: 0, y: 32, scale: 0.95 },
      { opacity: 1, y: 0, scale: 1, duration: 0.55, ease: 'power2.out', delay: index * 0.12 }
    );
  }, [index]);

  const isTop = index === 0;

  return (
    <div
      ref={cardRef}
      className={`relative rounded-2xl overflow-hidden border transition-all duration-300 group cursor-default hover:-translate-y-1 hover:shadow-[0_12px_40px_rgba(255,255,255,0.08)] ${
        isTop
          ? 'border-white/40 shadow-[0_0_30px_rgba(255,255,255,0.06)]'
          : 'border-white/15'
      }`}
    >
      {/* Cover gradient */}
      <div
        className="h-32 w-full relative"
        style={{ background: game.coverGradient }}
      >
        {/* Top badge */}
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

        {/* Match score */}
        <div className="absolute top-3 right-3 flex items-center gap-1">
          <span className="code-font text-2xl font-bold text-white">{count}</span>
          <span className="code-font text-sm text-white/60">%</span>
        </div>
      </div>

      {/* Content */}
      <div className="p-5 bg-black/40 backdrop-blur-sm">
        <div className="mb-3">
          <h3 className="text-lg font-extrabold text-white leading-tight">{game.title}</h3>
          <p className="code-font text-xs text-mono-subtext mt-0.5">
            {game.developer} • {game.year} • {game.platforms.join(', ')}
          </p>
        </div>

        <p className="text-sm text-mono-subtext leading-relaxed mb-4">{game.description}</p>

        {/* Tags */}
        <div className="flex flex-wrap gap-1.5 mb-4">
          {game.tags.map((tag) => (
            <span
              key={tag}
              className="px-2 py-0.5 rounded-md border border-white/15 bg-white/5 code-font text-xs text-mono-subtext"
            >
              {tag}
            </span>
          ))}
        </div>

        {/* CTA */}
        {game.steamUrl && (
          <a
            href={game.steamUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-xs code-font text-white/60 hover:text-white transition-colors duration-200 group/link"
          >
            <span className="w-3 h-3 rounded-sm bg-white/20 group-hover/link:bg-white/40 transition-colors" />
            {game.source === 'igdb' ? COPY.results.igdbLinkText : COPY.results.steamLinkText}
            <svg className="w-3 h-3 -rotate-45" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12h14M12 5l7 7-7 7" />
            </svg>
          </a>
        )}
      </div>
    </div>
  );
}

interface ResultsScreenProps {
  games: ScoredGame[];
  sessionSeed: number;
  onReroll: () => void;
  onRestart: () => void;
}

export default function ResultsScreen({ games, sessionSeed, onReroll, onRestart }: ResultsScreenProps) {
  const headerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (headerRef.current && !prefersReducedMotion()) {
      gsap.fromTo(
        headerRef.current,
        { opacity: 0, y: -16 },
        { opacity: 1, y: 0, duration: 0.6, ease: 'power2.out' }
      );
    }
  }, []);

  return (
    <div className="w-full max-w-4xl space-y-6" aria-live="polite">
      {/* Header */}
      <div ref={headerRef} className="text-center space-y-2">
        <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-white/20 bg-white/5 code-font text-xs tracking-widest uppercase text-mono-subtext">
          <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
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
        <div className="grid md:grid-cols-2 gap-4">
          {games.map((game, i) => (
            <GameCard key={game.id + '-' + sessionSeed + '-' + i} game={game} index={i} />
          ))}
        </div>
      ) : (
        <div className="mono-glass rounded-2xl border border-white/20 p-10 text-center">
          <p className="text-mono-subtext">{COPY.results.emptyMessage}</p>
        </div>
      )}

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-center gap-3 pt-4">
        <button
          id="reroll-btn"
          onClick={onReroll}
          className="inline-flex items-center gap-3 px-6 py-3 rounded-xl border border-white/40 bg-white/10 text-white code-font text-xs tracking-widest uppercase transition-all duration-300 hover:bg-white/20 hover:border-white/70 hover:scale-105"
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 12a9 9 0 1 1-3-6.7" />
            <path d="M21 4v5h-5" />
          </svg>
          {COPY.results.rerollButton}
        </button>
        <button
          id="restart-btn"
          onClick={onRestart}
          className="inline-flex items-center gap-3 px-8 py-3 rounded-xl border border-white/25 bg-white/5 text-white code-font text-xs tracking-widest uppercase transition-all duration-300 hover:bg-white/10 hover:border-white/50 hover:scale-105"
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
            <path d="M3 3v5h5" />
          </svg>
          {COPY.results.restartButton}
        </button>
      </div>
    </div>
  );
}

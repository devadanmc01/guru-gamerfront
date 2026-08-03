import { useEffect, useState } from 'react';
import { Gamepad2 } from 'lucide-react';
import { extractIgdbImageUrl } from '../lib/cover';

interface GameCoverProps {
  coverGradient: string;
  title: string;
  className?: string;
  roundedTop?: boolean;
  roundedAll?: boolean;
  children?: React.ReactNode;
}

function getInitials(title: string): string {
  const words = title.trim().split(/\s+/).filter(Boolean);
  const letters = words.slice(0, 2).map((w) => w[0] ?? '');
  return (letters.join('') || '?').toUpperCase();
}

export default function GameCover({
  coverGradient,
  title,
  className = 'h-52 w-full',
  roundedTop = false,
  roundedAll = false,
  children,
}: GameCoverProps) {
  const imageUrl = extractIgdbImageUrl(coverGradient);
  const [loaded, setLoaded] = useState(false);
  const [errored, setErrored] = useState(false);

  useEffect(() => {
    setLoaded(false);
    setErrored(false);
  }, [imageUrl]);

  const showImage = Boolean(imageUrl) && !errored;
  const showFallback = !imageUrl || errored;
  const initials = getInitials(title);

  const rounding = roundedAll
    ? 'rounded-2xl'
    : roundedTop
      ? 'rounded-t-2xl'
      : '';

  return (
    <div
      className={`relative overflow-hidden ${rounding} ${className}`}
      style={{ background: coverGradient }}
    >
      {showImage && (
        <img
          src={imageUrl ?? ''}
          alt=""
          aria-hidden="true"
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={() => setLoaded(true)}
          onError={() => setErrored(true)}
          className={`absolute inset-0 w-full h-full object-contain transition-opacity duration-300 ${
            loaded ? 'opacity-100' : 'opacity-0'
          }`}
        />
      )}

      {showFallback && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-white/80">
          <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl border border-white/20 bg-black/30 backdrop-blur-sm flex items-center justify-center">
            <Gamepad2 className="w-6 h-6 sm:w-7 sm:h-7" aria-hidden="true" />
          </div>
          <span className="code-font text-[10px] sm:text-xs tracking-widest text-white/70">
            {initials}
          </span>
        </div>
      )}

      {!showFallback && !loaded && (
        <div className="absolute inset-0 bg-black/30 animate-pulse" aria-hidden="true" />
      )}

      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/20 pointer-events-none" />

      {children}
    </div>
  );
}

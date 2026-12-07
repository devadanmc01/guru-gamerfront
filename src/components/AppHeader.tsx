import { memo } from 'react';
import { COPY } from '../data/copy';
import type { GameSource } from '../engine/recommender';
import { cn } from '../lib/cn';

interface AppHeaderProps {
  /** Fuente de la última recomendación: 'igdb' (backend online) | 'local' (fallback) */
  backendStatus?: GameSource | null;
}

const AppHeader = memo(function AppHeader({ backendStatus = null }: AppHeaderProps) {
  const isLocalMode = backendStatus === 'local';

  return (
    <header className="fixed top-0 left-0 right-0 z-50 px-6 md:px-8 py-4 flex justify-between items-center mono-glass border-b border-white/10">
      <div className="flex items-center gap-3">
        <img
          src="/logo/logo-144.webp"
          width={144}
          height={144}
          alt=""
          aria-hidden="true"
          className="w-12 h-12 object-contain logo-mask"
        />
        <span className="font-extrabold text-xl tracking-wider text-white">
          {COPY.header.brandNameMain}<span className="text-mono-subtext">{COPY.header.brandNameSub}</span>
        </span>
      </div>

      <div className="hidden md:flex items-center gap-5 code-font text-xs text-mono-subtext">
        <span className="flex items-center gap-2">
          <span
            className={cn(
              'w-2 h-2 rounded-full animate-pulse',
              isLocalMode ? 'bg-white/40' : 'bg-white',
            )}
          />
          {isLocalMode ? COPY.header.systemStatusLocal : COPY.header.systemStatus}
        </span>
        <span className="text-white/20" aria-hidden="true">|</span>
        <span>{COPY.header.engineVersion}</span>
      </div>
    </header>
  );
});

export default AppHeader;

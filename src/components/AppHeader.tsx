import { COPY } from '../data/copy';
import type { GameSource } from '../engine/recommender';

interface AppHeaderProps {
  /** Fuente de la última recomendación: 'igdb' (backend online) | 'local' (fallback) */
  backendStatus?: GameSource | null;
}

export default function AppHeader({ backendStatus = null }: AppHeaderProps) {
  const isLocalMode = backendStatus === 'local';

  return (
    <header className="fixed top-0 left-0 right-0 z-50 px-6 md:px-8 py-4 flex justify-between items-center mono-glass border-b border-white/10">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-white/5 border border-white/20 flex items-center justify-center p-1.5">
          <img
            src="/logo/ggsiueta.jpg"
            alt="GuruGamer Logo"
            className="w-full h-full object-contain logo-mask"
          />
        </div>
        <span className="font-extrabold text-xl tracking-wider text-white">
          {COPY.header.brandNameMain}<span className="text-mono-subtext">{COPY.header.brandNameSub}</span>
        </span>
      </div>

      <div className="hidden md:flex items-center gap-5 code-font text-xs text-mono-subtext">
        <span className="flex items-center gap-2">
          <span
            className={`w-2 h-2 rounded-full animate-pulse ${
              isLocalMode ? 'bg-white/40' : 'bg-white'
            }`}
          />
          {isLocalMode ? COPY.header.systemStatusLocal : COPY.header.systemStatus}
        </span>
        <span className="text-white/20">|</span>
        <span>{COPY.header.engineVersion}</span>
      </div>
    </header>
  );
}

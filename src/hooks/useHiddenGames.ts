import { useCallback, useMemo, useState } from 'react';
import { gameKey } from '../engine/recommender';

const STORAGE_KEY = 'gurugamer:hidden';

export type HideReason = 'played' | 'disliked';
type HiddenGames = Record<string, HideReason>;

function load(): HiddenGames {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}');
    return parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as HiddenGames)
      : {};
  } catch {
    return {};
  }
}

function save(hidden: HiddenGames): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(hidden));
  } catch {
    // Sin almacenamiento (modo privado, cuota): vale solo para esta sesión.
  }
}

/** Juegos que el usuario ya jugó o no le interesan. Persisten en el navegador. */
export function useHiddenGames() {
  const [hidden, setHidden] = useState(load);
  const hiddenKeys = useMemo(() => new Set(Object.keys(hidden)), [hidden]);

  const hide = useCallback(
    (title: string, reason: HideReason) => {
      const next = { ...hidden, [gameKey(title)]: reason };
      setHidden(next);
      save(next);
    },
    [hidden],
  );

  const clear = useCallback(() => {
    setHidden({});
    save({});
  }, []);

  return { hiddenKeys, hide, clear };
}

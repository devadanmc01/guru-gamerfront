import { useMemo, useRef } from 'react';
import type { RecommendationResult } from '../engine/recommender';

type Load = () => Promise<RecommendationResult>;

interface Prefetch {
  /** Arranca la carga (idempotente hasta que se resuelva o se limpie). */
  prefetch: (load: Load) => void;
  /** Devuelve la carga en curso, o inicia una nueva. */
  resolve: (load: Load) => Promise<RecommendationResult>;
  reset: () => void;
}

/**
 * Permite cargar las recomendaciones en paralelo a la animación del oráculo
 * y recogerlas cuando termina. La promesa vive en un ref: no re-renderiza.
 */
export function usePrefetchRecommendations(): Prefetch {
  const ref = useRef<Promise<RecommendationResult> | null>(null);

  return useMemo(
    () => ({
      prefetch: (load) => {
        ref.current ??= load();
      },
      resolve: (load) => {
        const promise = ref.current ?? load();
        ref.current = null;
        return promise;
      },
      reset: () => {
        ref.current = null;
      },
    }),
    [],
  );
}

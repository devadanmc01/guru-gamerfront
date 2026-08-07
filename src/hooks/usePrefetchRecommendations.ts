import { useCallback, useRef } from 'react';
import {
  getRecommendations,
  type QuizAnswers,
  type RecommendationResult,
} from '../engine/recommender';

interface UsePrefetchRecommendationsResult {
  /** Comienza el fetch (idempotente mientras no se complete). */
  prefetch: (answers: QuizAnswers, seed: number) => void;
  /** Resuelve la promesa iniciada por `prefetch` (o inicia una nueva). */
  resolve: (answers: QuizAnswers, seed: number) => Promise<RecommendationResult>;
  /** Limpia el estado interno (p. ej. al reiniciar). */
  reset: () => void;
}

/**
 * Encapsula la doble responsabilidad: arrancar el fetch de recomendaciones
 * en paralelo a la animación del oráculo, y resolverlo cuando el oráculo
 * termina. La promesa se guarda en un ref para evitar re-renders.
 */
export function usePrefetchRecommendations(): UsePrefetchRecommendationsResult {
  const ref = useRef<Promise<RecommendationResult> | null>(null);

  const prefetch = useCallback((answers: QuizAnswers, seed: number) => {
    if (ref.current) return;
    ref.current = getRecommendations(answers, seed);
  }, []);

  const resolve = useCallback((answers: QuizAnswers, seed: number) => {
    if (!ref.current) {
      ref.current = getRecommendations(answers, seed);
    }
    const promise = ref.current;
    ref.current = null;
    return promise;
  }, []);

  const reset = useCallback(() => {
    ref.current = null;
  }, []);

  return { prefetch, resolve, reset };
}

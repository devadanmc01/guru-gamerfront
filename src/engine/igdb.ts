// ============================================================================
// CLIENTE DEL CMS (guru-gamer-cms), que consulta IGDB
// ============================================================================
//   GET /api/recommendations?platform=&rhythm=  → { games: IgdbCandidate[] }
//   GET /api/recommendations/details?ids=1,2    → { games: IgdbDetails[] }
//
// En desarrollo, Vite proxifica '/api' → http://localhost:3000. En producción,
// definir VITE_API_BASE_URL con el origen del CMS.
// ============================================================================

import type { QuizAnswers } from './recommender';

const API_BASE: string = import.meta.env.VITE_API_BASE_URL ?? '';
const CANDIDATES_TIMEOUT_MS = 8000;
const DETAILS_TIMEOUT_MS = 6000;

/** Ficha mínima para puntuar. `genres` y `themes` son IDs de IGDB. */
export interface IgdbCandidate {
  id: number;
  name: string;
  slug: string;
  year?: number;
  cover?: string;
  platforms: string[];
  genres: number[];
  themes: number[];
  votes: number;
  /** Duración media de la historia, en horas. */
  hours?: number;
}

export type StoreKey = 'pc' | 'playstation' | 'xbox' | 'nintendo' | 'android' | 'ios';
export type StoreUrls = Partial<Record<StoreKey, string>>;

export interface IgdbDetails {
  id: number;
  /** Sinopsis en español (o en inglés si no se pudo traducir). */
  description?: string;
  developer?: string;
  stores: StoreUrls;
}

async function getGames<T>(path: string, timeoutMs: number): Promise<T[]> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(`${API_BASE}${path}`, { signal: controller.signal });
    if (!response.ok) throw new Error(`${path} respondió ${response.status}`);
    const json = (await response.json()) as { games?: T[] };
    return Array.isArray(json.games) ? json.games : [];
  } finally {
    clearTimeout(timeout);
  }
}

/** Juegos bien valorados para una plataforma y un ritmo. Lanza si el backend falla. */
export function fetchCandidates({
  platform,
  rhythm,
}: Pick<QuizAnswers, 'platform' | 'rhythm'>): Promise<IgdbCandidate[]> {
  return getGames(
    `/api/recommendations?${new URLSearchParams({ platform, rhythm })}`,
    CANDIDATES_TIMEOUT_MS,
  );
}

/** Descripción, desarrollador y tiendas de hasta 4 juegos. Lanza si el backend falla. */
export function fetchDetails(ids: string[]): Promise<IgdbDetails[]> {
  return getGames(`/api/recommendations/details?ids=${ids.join(',')}`, DETAILS_TIMEOUT_MS);
}

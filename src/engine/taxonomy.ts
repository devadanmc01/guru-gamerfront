import type { GameGenre, MoodTag, TimeBracket, Difficulty } from '../data/games';
import type { QuizAnswers } from './recommender';

// ============================================================================
// TAXONOMÍA IGDB ↔ GURUGAMER
// ============================================================================
// IDs oficiales de IGDB v4 (https://api-docs.igdb.com):
// - Géneros: 4 Fighting, 5 Shooter, 7 Music, 8 Platform, 9 Puzzle, 10 Racing,
//   11 RTS, 12 RPG, 13 Simulator, 14 Sport, 15 Strategy, 16 TBS, 24 Tactical,
//   25 Hack & Slash, 26 Quiz, 30 Pinball, 31 Adventure, 32 Indie, 33 Arcade,
//   34 Visual Novel, 35 Card & Board, 36 MOBA
// - Temas: 1 Action, 17 Fantasy, 18 Sci-Fi, 19 Horror, 20 Thriller, 21 Survival,
//   22 Historical, 23 Stealth, 27 Comedy, 28 Business, 31 Drama, 33 Sandbox,
//   35 Kids, 38 Open World, 39 Warfare, 40 Party, 41 4X, 43 Mystery, 44 Romance
// El filtrado por plataforma y ritmo vive en el CMS (src/lib/recommendations.ts).
// ============================================================================

export type PlatformKey = QuizAnswers['platform'];

/** Palabras clave para filtrar la BD local (campo `platforms` de Game). */
export const PLATFORM_TO_LOCAL_KEYWORDS: Record<PlatformKey, string[]> = {
  pc: ['PC'],
  playstation: ['PS4', 'PS5', 'PlayStation'],
  xbox: ['Xbox'],
  nintendo: ['Switch'],
  mobile: ['iOS', 'Android', 'Mobile'],
};

// ──── Género IGDB → género interno (para scoring) ────────────────────────────

export const IGDB_GENRE_TO_INTERNAL: Record<number, GameGenre> = {
  2: 'adventure',
  4: 'fighting',
  5: 'shooter',
  8: 'platformer',
  9: 'puzzle',
  10: 'sports',
  11: 'strategy',
  12: 'rpg',
  13: 'simulation',
  14: 'sports',
  15: 'strategy',
  16: 'strategy',
  24: 'strategy',
  25: 'action',
  26: 'puzzle',
  31: 'adventure',
  32: 'indie',
  33: 'action',
  34: 'narrative',
  35: 'strategy',
  36: 'action',
};

/** Estos géneros internos no existen como género en IGDB: son temas. */
export const IGDB_THEME_TO_GENRE: Record<number, GameGenre> = {
  1: 'action',
  19: 'horror',
  21: 'survival',
  31: 'narrative',
  33: 'open-world',
  38: 'open-world',
  41: 'strategy',
  43: 'narrative',
};

/** Nombres en español de los géneros IGDB, para las etiquetas de las tarjetas. */
export const IGDB_GENRE_LABELS: Record<number, string> = {
  2: 'Point-and-click',
  4: 'Lucha',
  5: 'Shooter',
  7: 'Música',
  8: 'Plataformas',
  9: 'Puzle',
  10: 'Carreras',
  11: 'Estrategia en tiempo real',
  12: 'RPG',
  13: 'Simulación',
  14: 'Deportes',
  15: 'Estrategia',
  16: 'Estrategia por turnos',
  24: 'Táctica',
  25: 'Hack and slash',
  26: 'Trivia',
  30: 'Pinball',
  31: 'Aventura',
  32: 'Indie',
  33: 'Arcade',
  34: 'Novela visual',
  35: 'Cartas y tablero',
  36: 'MOBA',
};

// ──── Tema IGDB → mood interno (para scoring) ────────────────────────────────

export const IGDB_THEME_TO_MOOD: Record<number, MoodTag> = {
  1: 'energetic',
  17: 'escapist',
  18: 'escapist',
  19: 'energetic',
  20: 'curious',
  21: 'energetic',
  22: 'curious',
  23: 'curious',
  27: 'relaxed',
  28: 'relaxed',
  31: 'curious',
  33: 'relaxed',
  35: 'relaxed',
  38: 'escapist',
  39: 'energetic',
  40: 'relaxed',
  41: 'curious',
  43: 'curious',
  44: 'relaxed',
};

// ──── Heurísticas de tiempo y dificultad (por IDs de género IGDB) ───────────

const GENRES_QUICK = new Set([33, 7, 26, 30]);
const GENRES_LONG = new Set([12, 15, 11, 16, 24, 36, 35]);
const GENRES_MID = new Set([31, 8, 13, 25, 5, 4]);

const GENRES_HARDCORE = new Set([25, 24, 11]);
const GENRES_CASUAL = new Set([13, 7, 26, 30, 35]);

// ──── Funciones de mapeo ─────────────────────────────────────────────────────

/** Mapea IDs de géneros y temas IGDB a géneros internos (sin duplicados). */
export function mapIgdbGenres(genreIds: number[], themeIds: number[] = []): GameGenre[] {
  const mapped = [
    ...genreIds.map((id) => IGDB_GENRE_TO_INTERNAL[id]),
    ...themeIds.map((id) => IGDB_THEME_TO_GENRE[id]),
  ].filter((g): g is GameGenre => g !== undefined);
  return [...new Set(mapped)];
}

/** Mapea IDs de temas IGDB a moods internos (sin duplicados). */
export function mapIgdbThemesToMoods(themeIds: number[]): MoodTag[] {
  const mapped = themeIds
    .map((id) => IGDB_THEME_TO_MOOD[id])
    .filter((m): m is MoodTag => m !== undefined);
  return [...new Set(mapped)];
}

/**
 * Estima el bracket de tiempo. Usa la duración real de la historia si se
 * conoce; si no, la deduce de los géneros IGDB. Arcade, música, trivia y
 * pinball son de partida corta salvo que la duración diga lo contrario.
 */
export function estimateTimeBracket(genreIds: number[], hours?: number): TimeBracket {
  const isPickUpAndPlay = genreIds.some((id) => GENRES_QUICK.has(id));
  if (hours !== undefined) {
    if (hours <= 4 || (isPickUpAndPlay && hours <= 12)) return 'quick';
    if (hours <= 12) return 'afternoon';
    return hours <= 40 ? 'marathon' : 'unlimited';
  }
  if (isPickUpAndPlay) return 'quick';
  if (genreIds.some((id) => GENRES_LONG.has(id))) return 'unlimited';
  if (genreIds.some((id) => GENRES_MID.has(id))) return 'marathon';
  return 'afternoon';
}

/** Estima la dificultad según los géneros IGDB del juego. */
export function estimateDifficulty(genreIds: number[]): Difficulty {
  if (genreIds.some((id) => GENRES_HARDCORE.has(id))) return 'hardcore';
  if (genreIds.some((id) => GENRES_CASUAL.has(id))) return 'casual';
  return 'intermediate';
}

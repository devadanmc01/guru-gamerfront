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
// - Plataformas: 6 PC, 48 PS4, 167 PS5, 49 Xbox One, 169 Xbox Series X|S,
//   130 Nintendo Switch, 34 Android, 39 iOS
// ============================================================================

export type PlatformKey = NonNullable<QuizAnswers['platform']>;

// ──── Plataforma → IDs IGDB ─────────────────────────────────────────────────

export const PLATFORM_TO_IGDB_IDS: Record<PlatformKey, number[]> = {
  pc: [6],
  playstation: [167, 48],
  xbox: [169, 49],
  nintendo: [130],
  mobile: [39, 34],
};

/** Palabras clave para filtrar la BD local (campo `platforms` de Game). */
export const PLATFORM_TO_LOCAL_KEYWORDS: Record<PlatformKey, string[]> = {
  pc: ['PC'],
  playstation: ['PS4', 'PS5', 'PlayStation'],
  xbox: ['Xbox'],
  nintendo: ['Switch'],
  mobile: ['iOS', 'Android', 'Mobile'],
};

// ──── Ritmo → géneros/temas IGDB (para la cláusula WHERE) ───────────────────

export interface IgdbRhythmFilter {
  genreIds: number[];
  themeIds: number[];
}

export const RHYTHM_TO_IGDB: Record<QuizAnswers['rhythm'], IgdbRhythmFilter> = {
  narrative: { genreIds: [31, 34, 12, 32], themeIds: [31, 43] },
  action: { genreIds: [5, 8, 25, 4, 33], themeIds: [1] },
  openworld: { genreIds: [31, 12], themeIds: [38, 21, 33] },
  strategy: { genreIds: [15, 11, 16, 24, 9, 35], themeIds: [41] },
};

// ──── Género IGDB → género interno (para scoring) ────────────────────────────

export const IGDB_GENRE_TO_INTERNAL: Record<number, GameGenre> = {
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

/** Mapea IDs de géneros IGDB a géneros internos (sin duplicados). */
export function mapIgdbGenres(genreIds: number[]): GameGenre[] {
  const mapped = genreIds
    .map((id) => IGDB_GENRE_TO_INTERNAL[id])
    .filter((g): g is GameGenre => g !== undefined);
  return [...new Set(mapped)];
}

/** Mapea IDs de temas IGDB a moods internos (sin duplicados). */
export function mapIgdbThemesToMoods(themeIds: number[]): MoodTag[] {
  const mapped = themeIds
    .map((id) => IGDB_THEME_TO_MOOD[id])
    .filter((m): m is MoodTag => m !== undefined);
  return [...new Set(mapped)];
}

/** Estima el bracket de tiempo según los géneros IGDB del juego. */
export function estimateTimeBracket(genreIds: number[]): TimeBracket {
  if (genreIds.some((id) => GENRES_QUICK.has(id))) return 'quick';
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

// ──── Constructor de consultas APICALYPSE ────────────────────────────────────

const IGDB_FIELDS = [
  'name',
  'slug',
  'summary',
  'storyline',
  'rating',
  'total_rating',
  'rating_count',
  'first_release_date',
  'cover.image_id',
  'platforms.id',
  'platforms.name',
  'genres.id',
  'genres.name',
  'themes.id',
  'themes.name',
].join(', ');

const MIN_RATING = 60;
const MIN_RATING_COUNT = 100;
const RESULT_LIMIT = 24;

/**
 * Construye la consulta APICALYPSE para el endpoint de juegos de IGDB
 * a partir de las respuestas del quiz.
 */
export function buildApicalypseQuery(answers: QuizAnswers): string {
  const conditions: string[] = [];

  if (answers.platform) {
    const ids = PLATFORM_TO_IGDB_IDS[answers.platform];
    conditions.push(`platforms = (${ids.join(',')})`);
  }

  const rhythm = RHYTHM_TO_IGDB[answers.rhythm];
  const genreClause = `genres = (${rhythm.genreIds.join(',')})`;
  const rhythmClause =
    rhythm.themeIds.length > 0
      ? `(${genreClause} | themes = (${rhythm.themeIds.join(',')}))`
      : genreClause;
  conditions.push(rhythmClause);

  // Filtro de calidad: solo juegos valorados, con al menos MIN_RATING_COUNT
  // valoraciones y con carátula. El fallback local (GAMES_DB) no aplica este
  // filtro porque la BD curada ya garantiza juegos válidos.
  conditions.push(`rating > ${MIN_RATING}`);
  conditions.push(`rating_count >= ${MIN_RATING_COUNT}`);
  conditions.push('cover != null');

  return [
    `fields ${IGDB_FIELDS};`,
    `where ${conditions.join(' & ')};`,
    'sort total_rating desc;',
    `limit ${RESULT_LIMIT};`,
  ].join('\n');
}

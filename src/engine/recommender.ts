import {
  GAMES_DB,
  type Game,
  type GameGenre,
  type TimeBracket,
  type MoodTag,
  type Difficulty,
} from '../data/games';
import {
  estimateDifficulty,
  estimateTimeBracket,
  IGDB_GENRE_LABELS,
  mapIgdbGenres,
  mapIgdbThemesToMoods,
  PLATFORM_TO_LOCAL_KEYWORDS,
} from './taxonomy';
import { fetchCandidates, fetchDetails, type IgdbCandidate } from './igdb';
import { getStoreLink, type StoreLink } from './stores';
import { logger } from '../lib/logger';

// ──── Tipos públicos ─────────────────────────────────────────────────────────

/** Valores válidos de cada respuesta, en el orden de los pasos del quiz. */
export const QUIZ_VALUES = {
  platform: ['pc', 'playstation', 'xbox', 'nintendo', 'mobile'],
  rhythm: ['narrative', 'action', 'openworld', 'strategy'],
  time: ['quick', 'afternoon', 'marathon', 'unlimited'],
  mood: ['energetic', 'relaxed', 'curious', 'escapist'],
  experience: ['casual', 'intermediate', 'hardcore', 'any'],
} as const;

export type QuizField = keyof typeof QUIZ_VALUES;
export type QuizAnswers = { [F in QuizField]: (typeof QUIZ_VALUES)[F][number] };
export const QUIZ_FIELDS = Object.keys(QUIZ_VALUES) as QuizField[];

export type GameSource = 'igdb' | 'local';

export interface ScoredGame extends Game {
  matchScore: number;
  matchPercent: number;
  isWildcard: boolean;
  source: GameSource;
  /** Popularidad normalizada 0-10 (10 = ultra mainstream). */
  popularity: number;
  /** Puntos obtenidos en cada factor; suman matchScore. */
  breakdown: MatchBreakdown;
  /** Tienda de la plataforma elegida. */
  store: StoreLink | null;
  /** Ficha en IGDB (solo source === 'igdb'). */
  igdbUrl?: string;
}

export type MatchFactor = 'genre' | 'time' | 'mood' | 'difficulty' | 'platform';
export type MatchBreakdown = Record<MatchFactor, number>;

export interface RecommendationResult {
  games: ScoredGame[];
  source: GameSource;
}

// ──── Motor de puntuación vectorial (compartido IGDB y local) ────────────────

const RHYTHM_TO_GENRES: Record<QuizAnswers['rhythm'], GameGenre[]> = {
  narrative: ['narrative', 'adventure', 'rpg', 'indie'],
  action: ['action', 'shooter', 'fighting', 'platformer'],
  openworld: ['open-world', 'survival', 'simulation'],
  strategy: ['strategy', 'puzzle'],
};

const EXPERIENCE_TO_DIFF: Record<QuizAnswers['experience'], Difficulty | null> = {
  casual: 'casual',
  intermediate: 'intermediate',
  hardcore: 'hardcore',
  any: null,
};

export interface ScoreTargets {
  genreTargets: GameGenre[];
  timeTarget: TimeBracket;
  moodTarget: MoodTag;
  diffTarget: Difficulty | null;
  platform: QuizAnswers['platform'];
  platformKeywords: string[];
}

interface ScorableProfile {
  genres: GameGenre[];
  timeRequired: TimeBracket;
  mood: MoodTag[];
  difficulty: Difficulty;
  platforms: string[];
}

// Pesos del algoritmo (total 100)
const GENRE_POINTS = [20, 15] as const; // 1ª y 2ª coincidencia de género
const TIME_EXACT = 20;
const TIME_ADJACENT = 8;
const MOOD_POINTS = 15;
const DIFF_EXACT = 15;
const DIFF_ANY = 8;
const PLATFORM_POINTS = 15;

/** Máximo de cada factor. */
export const MATCH_MAX: MatchBreakdown = {
  genre: GENRE_POINTS[0] + GENRE_POINTS[1],
  time: TIME_EXACT,
  mood: MOOD_POINTS,
  difficulty: DIFF_EXACT,
  platform: PLATFORM_POINTS,
};

const TIME_BRACKETS: TimeBracket[] = ['quick', 'afternoon', 'marathon', 'unlimited'];

export function buildTargets(answers: QuizAnswers): ScoreTargets {
  return {
    genreTargets: RHYTHM_TO_GENRES[answers.rhythm],
    timeTarget: answers.time,
    moodTarget: answers.mood,
    diffTarget: EXPERIENCE_TO_DIFF[answers.experience],
    platform: answers.platform,
    platformKeywords: PLATFORM_TO_LOCAL_KEYWORDS[answers.platform],
  };
}

function matchesPlatform(platforms: string[], keywords: string[]): boolean {
  return platforms.some((p) => keywords.some((k) => p.toLowerCase().includes(k.toLowerCase())));
}

/**
 * Puntuación de afinidad de 0 a 100:
 *  - Género:     35 pts (20 por la 1ª coincidencia, 15 por la 2ª)
 *  - Tiempo:     20 pts (8 si el bracket es adyacente)
 *  - Mood:       15 pts
 *  - Dificultad: 15 pts (8 si el usuario eligió "any" o el juego es "any")
 *  - Plataforma: 15 pts si el juego está disponible en la plataforma elegida
 */
export function computeMatchBreakdown(
  profile: ScorableProfile,
  targets: ScoreTargets,
): MatchBreakdown {
  const genreMatches = profile.genres.filter((g) => targets.genreTargets.includes(g)).length;
  const bracketDistance = Math.abs(
    TIME_BRACKETS.indexOf(profile.timeRequired) - TIME_BRACKETS.indexOf(targets.timeTarget),
  );

  let difficulty = 0;
  if (targets.diffTarget === null || profile.difficulty === 'any') difficulty = DIFF_ANY;
  else if (profile.difficulty === targets.diffTarget) difficulty = DIFF_EXACT;

  return {
    genre: GENRE_POINTS.slice(0, genreMatches).reduce<number>((sum, p) => sum + p, 0),
    time: [TIME_EXACT, TIME_ADJACENT][bracketDistance] ?? 0,
    mood: profile.mood.includes(targets.moodTarget) ? MOOD_POINTS : 0,
    difficulty,
    platform: matchesPlatform(profile.platforms, targets.platformKeywords) ? PLATFORM_POINTS : 0,
  };
}

const sumBreakdown = (b: MatchBreakdown): number =>
  b.genre + b.time + b.mood + b.difficulty + b.platform;

export function computeMatchScore(profile: ScorableProfile, targets: ScoreTargets): number {
  return sumBreakdown(computeMatchBreakdown(profile, targets));
}

// ──── Popularidad: normalización y bonus "joya oculta" ───────────────────────

/**
 * Normaliza el nº de valoraciones de IGDB a escala 0-10 (logarítmica):
 * 0 valoraciones → 0 · 100 → 4 · 10k → 8 · 100k+ → 10
 */
export function normalizeIgdbPopularity(ratingCount: number | undefined): number {
  return Math.min(10, Math.log10((ratingCount ?? 0) + 1) * 2);
}

/**
 * Puntuación usada para ORDENAR: a igualdad de afinidad, las joyas ocultas
 * (baja popularidad) van por delante. Bonus de 0 a 10 pts.
 * Si se pasa `seed`, se aplica un jitter determinista (±JITTER_AMP pts) que
 * reordena empates cercanos y hace variar el top 3 entre sesiones. El
 * matchPercent mostrado al usuario sigue siendo el matchScore puro.
 */
const JITTER_AMP = 8;

function hashId(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) {
    h = (h * 31 + id.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

function jitterFor(seed: number, id: string): number {
  if (seed === 0) return 0;
  return Math.sin(seed * 9301 + hashId(id) * 49297) * JITTER_AMP;
}

const rankScore = (game: ScoredGame, seed: number): number =>
  game.matchScore + (10 - game.popularity) + jitterFor(seed, game.id);

// ──── Selección final: top 3 (joyas ocultas) + comodín (mainstream) ─────────

/** Afinidad mínima para que un juego pueda ser el comodín mainstream. */
const WILDCARD_MIN_MATCH = 40;

/**
 * Ordena por rankScore (afinidad + bonus joya oculta) y devuelve:
 *  - Top 3: las mejores recomendaciones priorizando joyas ocultas.
 *  - Comodín: el juego MÁS mainstream entre el resto con afinidad ≥ 40
 *    (si ninguno la alcanza, el más mainstream disponible).
 * Con 3 o menos candidatos no hay comodín.
 */
export function pickRecommendations(scored: ScoredGame[], seed = 0): ScoredGame[] {
  const ranked = [...scored].sort((a, b) => rankScore(b, seed) - rankScore(a, seed));

  if (ranked.length <= 3) {
    return ranked;
  }

  const top3 = ranked.slice(0, 3);
  const rest = ranked.slice(3);
  const eligible = rest.filter((g) => g.matchScore >= WILDCARD_MIN_MATCH);
  const pool = eligible.length > 0 ? eligible : rest;
  const mostMainstream = pool.reduce((max, g) => (g.popularity > max.popularity ? g : max));

  return [...top3, { ...mostMainstream, isWildcard: true }];
}

// ──── Exclusiones: juegos ya mostrados u ocultados ───────────────────────────

/** Identifica un juego por título, para que valga igual en IGDB y en local. */
export const gameKey = (title: string): string =>
  title
    .normalize('NFD')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, '');

export interface RecommendationOptions {
  seed?: number;
  /** IDs ya mostrados en esta sesión: se evitan mientras queden alternativas. */
  seenIds?: readonly string[];
  /** Claves (gameKey) que el usuario ha ocultado: nunca se recomiendan. */
  hiddenKeys?: ReadonlySet<string>;
}

const ROUND_SIZE = 4;

function recommend(scored: ScoredGame[], options: RecommendationOptions): ScoredGame[] {
  const { seed = 0, seenIds = [], hiddenKeys } = options;
  const visible = scored.filter((g) => !hiddenKeys?.has(gameKey(g.title)));
  const fresh = visible.filter((g) => !seenIds.includes(g.id));
  return pickRecommendations(fresh.length >= ROUND_SIZE ? fresh : visible, seed);
}

// ──── Camino principal: IGDB a través del CMS ────────────────────────────────

const DEFAULT_DESCRIPTION = 'Un título recomendado especialmente para tu perfil.';

function scoreIgdbGame(game: IgdbCandidate, targets: ScoreTargets): ScoredGame {
  const profile: ScorableProfile = {
    genres: mapIgdbGenres(game.genres, game.themes),
    timeRequired: estimateTimeBracket(game.genres, game.hours),
    mood: mapIgdbThemesToMoods(game.themes),
    difficulty: estimateDifficulty(game.genres),
    platforms: game.platforms,
  };
  const breakdown = computeMatchBreakdown(profile, targets);
  const score = sumBreakdown(breakdown);

  let coverGradient = 'linear-gradient(135deg, #0d1117 0%, #161b22 100%)';
  if (game.cover) {
    const imageUrl = `https://images.igdb.com/igdb/image/upload/t_cover_big/${game.cover}.jpg`;
    coverGradient = `linear-gradient(to bottom, rgba(10,12,16,0.3), rgba(10,12,16,0.9)), url(${imageUrl}) center/cover no-repeat`;
  }

  return {
    ...profile,
    id: String(game.id),
    title: game.name,
    developer: '',
    year: game.year,
    description: DEFAULT_DESCRIPTION,
    tags: game.genres.flatMap((id) => IGDB_GENRE_LABELS[id] ?? []).slice(0, 3),
    coverGradient,
    matchScore: score,
    matchPercent: score,
    breakdown,
    isWildcard: false,
    source: 'igdb',
    popularity: normalizeIgdbPopularity(game.votes),
    store: null,
    igdbUrl: `https://www.igdb.com/games/${game.slug}`,
  };
}

/** Completa los juegos elegidos. Si falla, se muestran sin sinopsis ni desarrollador. */
async function addDetails(games: ScoredGame[], targets: ScoreTargets): Promise<ScoredGame[]> {
  if (games.length === 0) return games;
  const details = await fetchDetails(games.map((g) => g.id)).catch((error: unknown) => {
    logger.warn('No se pudieron cargar los detalles.', error);
    return [];
  });
  const byId = new Map(details.map((d) => [String(d.id), d]));

  return games.map((game) => {
    const detail = byId.get(game.id);
    return {
      ...game,
      developer: detail?.developer ?? '',
      description: detail?.description ?? game.description,
      store: getStoreLink(game, targets.platform, detail?.stores),
    };
  });
}

// ──── Fallback: motor local (GAMES_DB) ───────────────────────────────────────

function scoreLocalGames(targets: ScoreTargets): ScoredGame[] {
  // Igual que en IGDB: la plataforma elegida filtra, no solo puntúa.
  return GAMES_DB.filter((game) => matchesPlatform(game.platforms, targets.platformKeywords)).map(
    (game) => {
      const breakdown = computeMatchBreakdown(game, targets);
      const score = sumBreakdown(breakdown);
      return {
        ...game,
        matchScore: score,
        matchPercent: score,
        breakdown,
        isWildcard: false,
        source: 'local',
        store: getStoreLink(game, targets.platform, { pc: game.steamUrl }),
      };
    },
  );
}

// ──── API pública ────────────────────────────────────────────────────────────

/** Candidatos de IGDB ya puntuados; vacío si el backend falla o no hay resultados. */
async function scoreIgdbGames(
  answers: QuizAnswers,
  targets: ScoreTargets,
): Promise<ScoredGame[]> {
  try {
    const candidates = await fetchCandidates(answers);
    if (candidates.length === 0) logger.warn('IGDB devolvió 0 resultados.');
    return candidates.map((game) => scoreIgdbGame(game, targets));
  } catch (error) {
    logger.warn('Backend IGDB no disponible.', error);
    return [];
  }
}

/**
 * Obtiene recomendaciones usando IGDB (vía CMS) como fuente principal.
 * Si el backend falla, supera el timeout o no devuelve resultados,
 * cae al motor local (GAMES_DB).
 */
export async function getRecommendations(
  answers: QuizAnswers,
  options: RecommendationOptions = {},
): Promise<RecommendationResult> {
  const targets = buildTargets(answers);
  const scored = await scoreIgdbGames(answers, targets);

  if (scored.length > 0) {
    return { games: await addDetails(recommend(scored, options), targets), source: 'igdb' };
  }
  return { games: recommend(scoreLocalGames(targets), options), source: 'local' };
}

export interface SharedSelection {
  answers: QuizAnswers;
  ids: string[];
  wildcardId: string | null;
}

/**
 * Reconstruye los juegos exactos de un enlace compartido. Si alguno ya no
 * está disponible, recomienda desde cero con las mismas respuestas.
 */
export async function getSharedRecommendations(
  shared: SharedSelection,
  options: RecommendationOptions = {},
): Promise<RecommendationResult> {
  const { answers, ids, wildcardId } = shared;
  const targets = buildTargets(answers);
  const isIgdb = ids.every((id) => /^[0-9]+$/.test(id));
  const pool = isIgdb ? await scoreIgdbGames(answers, targets) : scoreLocalGames(targets);

  const games = ids.flatMap((id) => {
    const game = pool.find((g) => g.id === id);
    return game ? [{ ...game, isWildcard: id === wildcardId }] : [];
  });
  if (games.length === 0 || games.length < ids.length) return getRecommendations(answers, options);

  return isIgdb
    ? { games: await addDetails(games, targets), source: 'igdb' }
    : { games, source: 'local' };
}

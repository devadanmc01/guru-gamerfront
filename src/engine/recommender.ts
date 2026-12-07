import {
  GAMES_DB,
  type Game,
  type GameGenre,
  type TimeBracket,
  type MoodTag,
  type Difficulty,
} from '../data/games';
import {
  buildApicalypseQuery,
  estimateDifficulty,
  estimateTimeBracket,
  mapIgdbGenres,
  mapIgdbThemesToMoods,
  PLATFORM_TO_LOCAL_KEYWORDS,
} from './taxonomy';
import { queryIgdbGames, type IgdbGame } from './igdb';
import { logger } from '../lib/logger';

// ──── Tipos públicos ─────────────────────────────────────────────────────────

export interface QuizAnswers {
  platform?: 'playstation' | 'xbox' | 'nintendo' | 'pc' | 'mobile';
  rhythm: 'narrative' | 'action' | 'openworld' | 'strategy';
  time: 'quick' | 'afternoon' | 'marathon' | 'unlimited';
  mood: 'energetic' | 'relaxed' | 'curious' | 'escapist';
  experience: 'casual' | 'intermediate' | 'hardcore' | 'any';
}

export type GameSource = 'igdb' | 'local';

export interface ScoredGame extends Game {
  matchScore: number;
  matchPercent: number;
  isWildcard: boolean;
  source: GameSource;
  /** Popularidad normalizada 0-10 (10 = ultra mainstream). */
  popularity: number;
}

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
  /** Palabras clave de la plataforma elegida (vacío si no se eligió). */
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

const TIME_BRACKETS: TimeBracket[] = ['quick', 'afternoon', 'marathon', 'unlimited'];

export function buildTargets(answers: QuizAnswers): ScoreTargets {
  return {
    genreTargets: RHYTHM_TO_GENRES[answers.rhythm],
    timeTarget: answers.time,
    moodTarget: answers.mood,
    diffTarget: EXPERIENCE_TO_DIFF[answers.experience],
    platformKeywords: answers.platform ? PLATFORM_TO_LOCAL_KEYWORDS[answers.platform] : [],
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
export function computeMatchScore(profile: ScorableProfile, targets: ScoreTargets): number {
  let score = 0;

  const genreMatches = profile.genres.filter((g) => targets.genreTargets.includes(g)).length;
  for (let i = 0; i < Math.min(genreMatches, GENRE_POINTS.length); i++) {
    score += GENRE_POINTS[i];
  }

  if (profile.timeRequired === targets.timeTarget) {
    score += TIME_EXACT;
  } else {
    const diff = Math.abs(
      TIME_BRACKETS.indexOf(profile.timeRequired) - TIME_BRACKETS.indexOf(targets.timeTarget),
    );
    if (diff === 1) score += TIME_ADJACENT;
  }

  if (profile.mood.includes(targets.moodTarget)) {
    score += MOOD_POINTS;
  }

  if (targets.diffTarget === null || profile.difficulty === 'any') {
    score += DIFF_ANY;
  } else if (profile.difficulty === targets.diffTarget) {
    score += DIFF_EXACT;
  }

  if (matchesPlatform(profile.platforms, targets.platformKeywords)) {
    score += PLATFORM_POINTS;
  }

  return score;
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

// ──── Camino principal: IGDB a través del CMS ────────────────────────────────

function mapIgdbGameToScored(igdbGame: IgdbGame, targets: ScoreTargets): ScoredGame {
  const genreIds = igdbGame.genres?.map((g) => g.id) ?? [];
  const themeIds = igdbGame.themes?.map((t) => t.id) ?? [];
  const platformNames = (igdbGame.platforms ?? []).map((p) => p.name);

  const profile: ScorableProfile = {
    genres: mapIgdbGenres(genreIds),
    timeRequired: estimateTimeBracket(genreIds),
    mood: mapIgdbThemesToMoods(themeIds),
    difficulty: estimateDifficulty(genreIds),
    platforms: platformNames,
  };

  const score = computeMatchScore(profile, targets);

  let coverGradient = 'linear-gradient(135deg, #0d1117 0%, #161b22 100%)';
  if (igdbGame.cover?.image_id) {
    const imageUrl = `https://images.igdb.com/igdb/image/upload/t_cover_big/${igdbGame.cover.image_id}.jpg`;
    coverGradient = `linear-gradient(to bottom, rgba(10,12,16,0.3), rgba(10,12,16,0.9)), url(${imageUrl}) center/cover no-repeat`;
  }

  return {
    id: String(igdbGame.id),
    title: igdbGame.name ?? 'Juego sin nombre',
    developer: 'IGDB',
    year: igdbGame.first_release_date
      ? new Date(igdbGame.first_release_date * 1000).getFullYear()
      : new Date().getFullYear(),
    genres: profile.genres,
    timeRequired: profile.timeRequired,
    mood: profile.mood,
    difficulty: profile.difficulty,
    description:
      igdbGame.summary ??
      igdbGame.storyline ??
      'Un título recomendado especialmente para tu perfil.',
    tags: (igdbGame.genres ?? []).slice(0, 3).map((g) => g.name),
    platforms: platformNames.slice(0, 4),
    steamUrl: `https://www.igdb.com/games/${igdbGame.slug}`,
    coverGradient,
    matchScore: score,
    matchPercent: score,
    isWildcard: false,
    source: 'igdb',
    popularity: normalizeIgdbPopularity(igdbGame.rating_count),
  };
}

// ──── Fallback: motor local (GAMES_DB) ───────────────────────────────────────

function getLocalRecommendations(targets: ScoreTargets, seed = 0): ScoredGame[] {
  // Igual que la query de IGDB: la plataforma elegida filtra, no solo puntúa.
  const { platformKeywords } = targets;
  const candidates =
    platformKeywords.length > 0
      ? GAMES_DB.filter((game) => matchesPlatform(game.platforms, platformKeywords))
      : GAMES_DB;

  const scored: ScoredGame[] = candidates.map((game) => {
    const score = computeMatchScore(game, targets);
    return {
      ...game,
      matchScore: score,
      matchPercent: score,
      isWildcard: false,
      source: 'local',
    };
  });

  return pickRecommendations(scored, seed);
}

// ──── API pública ────────────────────────────────────────────────────────────

/**
 * Obtiene recomendaciones usando IGDB (vía CMS) como fuente principal.
 * Si el backend falla, supera el timeout o no devuelve resultados,
 * cae al motor local (GAMES_DB).
 */
export async function getRecommendations(
  answers: QuizAnswers,
  seed = 0,
): Promise<RecommendationResult> {
  const targets = buildTargets(answers);

  try {
    const query = buildApicalypseQuery(answers);
    const igdbGames = await queryIgdbGames(query);

    if (igdbGames.length > 0) {
      const scored = igdbGames.map((game) => mapIgdbGameToScored(game, targets));
      return { games: pickRecommendations(scored, seed), source: 'igdb' };
    }

    logger.warn('IGDB devolvió 0 resultados. Usando motor local.');
  } catch (error) {
    logger.warn('Backend IGDB no disponible. Usando motor local.', error);
  }

  return { games: getLocalRecommendations(targets, seed), source: 'local' };
}

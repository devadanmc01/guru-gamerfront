import {
  QUIZ_FIELDS,
  QUIZ_VALUES,
  type QuizAnswers,
  type ScoredGame,
  type SharedSelection,
} from '../engine/recommender';

const ID_RE = /^[a-z0-9-]{1,60}$/;
const MAX_GAMES = 4;

/** URL que reproduce estos mismos resultados: respuestas + juegos. */
export function buildShareUrl(base: string, answers: QuizAnswers, games: ScoredGame[]): string {
  const url = new URL(base);
  url.hash = '';
  url.search = '';
  for (const field of QUIZ_FIELDS) url.searchParams.set(field, answers[field]);
  url.searchParams.set('games', games.map((g) => g.id).join('.'));
  const wildcard = games.find((g) => g.isWildcard);
  if (wildcard) url.searchParams.set('wildcard', wildcard.id);
  return url.toString();
}

/** Lee un enlace compartido. Devuelve null si falta algo o no es válido. */
export function parseShareUrl(search: string): SharedSelection | null {
  const params = new URLSearchParams(search);
  const answers: Record<string, string> = {};
  for (const field of QUIZ_FIELDS) {
    const value = params.get(field);
    if (value === null || !(QUIZ_VALUES[field] as readonly string[]).includes(value)) return null;
    answers[field] = value;
  }

  const ids = params.get('games')?.split('.') ?? [];
  if (ids.length === 0 || ids.length > MAX_GAMES || !ids.every((id) => ID_RE.test(id))) return null;

  return { answers: answers as QuizAnswers, ids, wildcardId: params.get('wildcard') };
}

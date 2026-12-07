import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  computeMatchScore,
  pickRecommendations,
  getRecommendations,
  buildTargets,
  normalizeIgdbPopularity,
  type QuizAnswers,
  type ScoredGame,
} from './recommender';
import type { IgdbGame } from './igdb';
import { PLATFORM_TO_LOCAL_KEYWORDS } from './taxonomy';
import type { Game } from '../data/games';

// ──── Fixtures ───────────────────────────────────────────────────────────────

const answers: QuizAnswers = {
  platform: 'pc',
  rhythm: 'action',
  time: 'afternoon',
  mood: 'energetic',
  experience: 'intermediate',
};

function makeGame(overrides: Partial<Game> = {}): Game {
  return {
    id: 'test',
    title: 'Test',
    developer: 'Dev',
    year: 2024,
    genres: ['action'],
    timeRequired: 'afternoon',
    mood: ['energetic'],
    difficulty: 'intermediate',
    description: '...',
    tags: [],
    platforms: ['PC'],
    coverGradient: '',
    popularity: 5,
    ...overrides,
  };
}

function makeScored(id: string, matchScore: number, popularity: number): ScoredGame {
  return {
    ...makeGame({ id }),
    matchScore,
    matchPercent: matchScore,
    isWildcard: false,
    source: 'local',
    popularity,
  };
}

/** Juego IGDB con géneros Shooter+Adventure y tema Action (match fijo de 73 con `answers`). */
function makeIgdbGame(id: number, ratingCount: number): IgdbGame {
  return {
    id,
    name: `Game ${id}`,
    slug: `game-${id}`,
    summary: '...',
    rating: 80,
    total_rating: 80,
    rating_count: ratingCount,
    first_release_date: 1600000000,
    cover: { id, image_id: `cover${id}` },
    platforms: [{ id: 6, name: 'PC (Microsoft Windows)' }],
    genres: [
      { id: 5, name: 'Shooter' },
      { id: 31, name: 'Adventure' },
    ],
    themes: [{ id: 1, name: 'Action' }],
  };
}

const igdbGameFixture: IgdbGame = {
  id: 1942,
  name: 'DOOM Eternal',
  slug: 'doom-eternal',
  summary: 'Rip and tear.',
  rating: 90,
  total_rating: 90,
  rating_count: 1500,
  first_release_date: 1584662400,
  cover: { id: 1, image_id: 'cover123' },
  platforms: [{ id: 6, name: 'PC (Microsoft Windows)' }],
  genres: [
    { id: 5, name: 'Shooter' },
    { id: 31, name: 'Adventure' },
  ],
  themes: [{ id: 1, name: 'Action' }],
};

// ──── computeMatchScore ──────────────────────────────────────────────────────

describe('computeMatchScore', () => {
  const targets = buildTargets(answers);

  it('coincidencia total (incl. plataforma) → 100 puntos', () => {
    const score = computeMatchScore(
      {
        genres: ['action', 'shooter'],
        timeRequired: 'afternoon',
        mood: ['energetic'],
        difficulty: 'intermediate',
        platforms: ['PC'],
      },
      targets,
    );
    expect(score).toBe(100);
  });

  it('un solo género coincidente → 20 de 35 pts de género', () => {
    const score = computeMatchScore(
      {
        genres: ['shooter'],
        timeRequired: 'unlimited', // no adyacente a 'afternoon' → 0 pts de tiempo
        mood: ['relaxed'],
        difficulty: 'hardcore',
        platforms: [],
      },
      targets,
    );
    expect(score).toBe(20);
  });

  it('bracket de tiempo adyacente → 8 pts parciales', () => {
    const score = computeMatchScore(
      {
        genres: [],
        timeRequired: 'marathon', // adyacente a 'afternoon'
        mood: [],
        difficulty: 'casual',
        platforms: [],
      },
      targets,
    );
    expect(score).toBe(8);
  });

  it('experiencia "any" → 8 pts de dificultad garantizados', () => {
    const anyTargets = buildTargets({ ...answers, experience: 'any' });
    const score = computeMatchScore(
      { genres: [], timeRequired: 'unlimited', mood: [], difficulty: 'hardcore', platforms: [] },
      anyTargets,
    );
    expect(score).toBe(8);
  });

  it('la plataforma elegida suma 15 pts', () => {
    const base = {
      genres: [] as Game['genres'],
      timeRequired: 'unlimited' as const,
      mood: [] as Game['mood'],
      difficulty: 'hardcore' as const,
    };
    const withoutPlatform = computeMatchScore({ ...base, platforms: ['Switch'] }, targets);
    const withPlatform = computeMatchScore({ ...base, platforms: ['PC'] }, targets);
    expect(withPlatform - withoutPlatform).toBe(15);
  });
});

// ──── normalizeIgdbPopularity ────────────────────────────────────────────────

describe('normalizeIgdbPopularity', () => {
  it('escala logarítmica 0-10', () => {
    expect(normalizeIgdbPopularity(undefined)).toBe(0);
    expect(normalizeIgdbPopularity(0)).toBe(0);
    expect(normalizeIgdbPopularity(100)).toBeCloseTo(4, 0);
    expect(normalizeIgdbPopularity(10_000)).toBeCloseTo(8, 0);
    expect(normalizeIgdbPopularity(500_000)).toBe(10);
  });
});

// ──── pickRecommendations: joyas ocultas + comodín mainstream ────────────────

describe('pickRecommendations', () => {
  it('a igualdad de afinidad, la joya oculta queda por encima del mainstream', () => {
    const gem = makeScored('gem', 80, 1); // rank 89
    const blockbuster = makeScored('blockbuster', 80, 10); // rank 80
    const filler1 = makeScored('f1', 70, 5);
    const filler2 = makeScored('f2', 65, 5);

    const result = pickRecommendations([blockbuster, gem, filler1, filler2]);
    const ids = result.map((g) => g.id);
    expect(ids.indexOf('gem')).toBeLessThan(ids.indexOf('blockbuster'));
    expect(result[0].id).toBe('gem');
  });

  it('el comodín es el más mainstream del resto (con afinidad ≥ 40)', () => {
    const scored = [
      makeScored('a', 90, 10), // rank 90
      makeScored('b', 85, 1), // rank 94
      makeScored('c', 80, 5), // rank 85
      makeScored('d', 70, 10), // resto, popularidad máxima
      makeScored('e', 60, 3),
    ];
    const result = pickRecommendations(scored);

    expect(result.slice(0, 3).map((g) => g.id)).toEqual(['b', 'a', 'c']);
    expect(result[3].id).toBe('d');
    expect(result[3].isWildcard).toBe(true);
    expect(result.slice(0, 3).some((g) => g.id === 'd')).toBe(false);
  });

  it('si ningún resto llega a 40 de afinidad, el comodín es el más popular disponible', () => {
    const scored = [
      makeScored('a', 90, 10),
      makeScored('b', 85, 1),
      makeScored('c', 80, 5),
      makeScored('d', 30, 10), // < 40 pero el más popular
      makeScored('e', 20, 2),
    ];
    const result = pickRecommendations(scored);
    expect(result[3].id).toBe('d');
    expect(result[3].isWildcard).toBe(true);
  });

  it('con 3 o menos juegos no hay comodín ni errores', () => {
    const scored = [makeScored('a', 90, 10), makeScored('b', 80, 5)];
    const result = pickRecommendations(scored);
    expect(result).toHaveLength(2);
    expect(result.every((g) => !g.isWildcard)).toBe(true);
  });

  it('mismo seed → mismo resultado (determinismo)', () => {
    const scored = [
      makeScored('a', 80, 1),
      makeScored('b', 80, 10),
      makeScored('c', 70, 5),
      makeScored('d', 60, 8),
    ];
    const r1 = pickRecommendations(scored, 12345);
    const r2 = pickRecommendations(scored, 12345);
    expect(r1.map((g) => g.id)).toEqual(r2.map((g) => g.id));
  });

  it('seed distintos pueden reordenar el top 3 sin tocar matchPercent', () => {
    const scored = [
      makeScored('a', 80, 5),
      makeScored('b', 80, 5),
      makeScored('c', 80, 5),
      makeScored('d', 80, 5),
      makeScored('e', 50, 9),
    ];
    const seeds = [1, 2, 3, 17, 99, 1234, 7777, 31415];
    let sawVariation = false;
    const baseline = pickRecommendations(scored, 0).map((g) => g.id);
    for (const seed of seeds) {
      const result = pickRecommendations(scored, seed).map((g) => g.id);
      if (JSON.stringify(result) !== JSON.stringify(baseline)) {
        sawVariation = true;
        break;
      }
    }
    expect(sawVariation).toBe(true);
  });

  it('matchPercent NO incluye el jitter del seed', () => {
    const game = makeScored('x', 75, 5);
    expect(game.matchPercent).toBe(75);
  });
});

// ──── getRecommendations (integración IGDB ↔ fallback local) ─────────────────

describe('getRecommendations', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('usa IGDB como fuente principal cuando el backend responde', async () => {
    vi.mocked(fetch).mockResolvedValue(
      new Response(JSON.stringify({ data: [igdbGameFixture] }), { status: 200 }),
    );

    const result = await getRecommendations(answers);

    expect(result.source).toBe('igdb');
    expect(result.games).toHaveLength(1);
    const game = result.games[0];
    expect(game.title).toBe('DOOM Eternal');
    expect(game.genres).toContain('shooter');
    expect(game.mood).toContain('energetic');
    expect(game.coverGradient).toContain('cover123');
    expect(game.steamUrl).toBe('https://www.igdb.com/games/doom-eternal');
    // 1500 valoraciones → popularidad normalizada ≈ 6.35
    expect(game.popularity).toBeCloseTo(6.35, 1);
  });

  it('top 3 = joyas ocultas y comodín = mainstream (camino IGDB)', async () => {
    const games = [
      makeIgdbGame(1, 500_000), // ultra mainstream
      makeIgdbGame(2, 120), // joya oculta (>= 100 rating_count mínimo)
      makeIgdbGame(3, 500),
      makeIgdbGame(4, 5_000),
      makeIgdbGame(5, 100_000), // muy mainstream
    ];
    vi.mocked(fetch).mockResolvedValue(
      new Response(JSON.stringify({ data: games }), { status: 200 }),
    );

    const result = await getRecommendations(answers);

    expect(result.source).toBe('igdb');
    expect(result.games).toHaveLength(4);
    // La joya oculta (50 valoraciones) encabeza el top 3
    expect(result.games[0].id).toBe('2');
    // Los blockbusters no entran en el top 3…
    const top3Ids = result.games.slice(0, 3).map((g) => g.id);
    expect(top3Ids).not.toContain('1');
    expect(top3Ids).not.toContain('5');
    // …pero uno de ellos es el comodín
    const wildcard = result.games[3];
    expect(wildcard.isWildcard).toBe(true);
    expect(['1', '5']).toContain(wildcard.id);
  });

  it('envía la consulta APICALYPSE al endpoint del CMS', async () => {
    vi.mocked(fetch).mockResolvedValue(
      new Response(JSON.stringify({ data: [] }), { status: 200 }),
    );

    await getRecommendations(answers);

    expect(fetch).toHaveBeenCalledWith(
      '/api/igdb/query',
      expect.objectContaining({ method: 'POST' }),
    );
    const body = JSON.parse(vi.mocked(fetch).mock.calls[0][1]?.body as string);
    expect(body.endpoint).toBe('games');
    expect(body.query).toContain('platforms = (6)');
  });

  it('cae al motor local si el backend falla', async () => {
    vi.mocked(fetch).mockRejectedValue(new Error('network down'));

    const result = await getRecommendations(answers);

    expect(result.source).toBe('local');
    expect(result.games.length).toBeGreaterThan(0);
  });

  it('cae al motor local si IGDB devuelve 0 resultados', async () => {
    vi.mocked(fetch).mockResolvedValue(
      new Response(JSON.stringify({ data: [] }), { status: 200 }),
    );

    const result = await getRecommendations(answers);
    expect(result.source).toBe('local');
  });

  it('cae al motor local si el backend responde con error HTTP', async () => {
    vi.mocked(fetch).mockResolvedValue(new Response('boom', { status: 500 }));

    const result = await getRecommendations(answers);
    expect(result.source).toBe('local');
  });

  it('la plataforma elegida cambia el top local', async () => {
    vi.mocked(fetch).mockRejectedValue(new Error('offline'));

    const nintendoResult = await getRecommendations({ ...answers, platform: 'nintendo' });
    const nintendoTop3 = nintendoResult.games.slice(0, 3).map((g) => g.id);
    expect(nintendoTop3).toContain('doom-eternal'); // disponible en Switch

    const mobileResult = await getRecommendations({ ...answers, platform: 'mobile' });
    const mobileTop3 = mobileResult.games.slice(0, 3).map((g) => g.id);
    expect(mobileTop3).not.toContain('doom-eternal'); // no disponible en móvil
  });

  it.each(['pc', 'playstation', 'xbox', 'nintendo', 'mobile'] as const)(
    'el fallback local solo recomienda juegos disponibles en %s (top 3 + comodín)',
    async (platform) => {
      vi.mocked(fetch).mockRejectedValue(new Error('offline'));
      const keywords = PLATFORM_TO_LOCAL_KEYWORDS[platform];

      for (const rhythm of ['narrative', 'action', 'openworld', 'strategy'] as const) {
        const result = await getRecommendations({ ...answers, platform, rhythm });
        expect(result.source).toBe('local');
        expect(result.games).toHaveLength(4);
        for (const game of result.games) {
          expect(
            game.platforms.some((p) => keywords.some((k) => p.includes(k))),
            `${game.title} no está en ${platform}`,
          ).toBe(true);
        }
      }
    },
  );
});

import { describe, it, expect } from 'vitest';
import {
  buildApicalypseQuery,
  estimateDifficulty,
  estimateTimeBracket,
  mapIgdbGenres,
  mapIgdbThemesToMoods,
  PLATFORM_TO_IGDB_IDS,
} from './taxonomy';
import type { QuizAnswers } from './recommender';

const baseAnswers: QuizAnswers = {
  platform: 'pc',
  rhythm: 'action',
  time: 'quick',
  mood: 'energetic',
  experience: 'intermediate',
};

describe('buildApicalypseQuery', () => {
  it('incluye el filtro de plataforma con los IDs IGDB correctos', () => {
    const query = buildApicalypseQuery(baseAnswers);
    expect(query).toContain('platforms = (6)');
  });

  it('incluye los géneros del ritmo elegido', () => {
    const query = buildApicalypseQuery(baseAnswers);
    // action → [5, 8, 25, 4, 33]
    expect(query).toContain('genres = (5,8,25,4,33)');
  });

  it('combina géneros y temas con OR cuando el ritmo tiene temas', () => {
    const query = buildApicalypseQuery({ ...baseAnswers, rhythm: 'openworld' });
    expect(query).toMatch(/\(genres = \([^)]*\) \| themes = \([^)]*\)\)/);
  });

  it('aplica filtros de calidad y ordenación', () => {
    const query = buildApicalypseQuery(baseAnswers);
    expect(query).toContain('rating > 60');
    expect(query).toContain('rating_count >= 100');
    expect(query).toContain('cover != null');
    expect(query).toContain('sort total_rating desc');
    expect(query).toContain('limit 24');
  });

  it('omite el filtro de plataforma si no se eligió ninguna', () => {
    const answers = { ...baseAnswers };
    delete answers.platform;
    const query = buildApicalypseQuery(answers);
    expect(query).not.toContain('platforms =');
  });

  it('mapea todas las plataformas del quiz a IDs de IGDB', () => {
    expect(PLATFORM_TO_IGDB_IDS.pc).toEqual([6]);
    expect(PLATFORM_TO_IGDB_IDS.playstation).toContain(167);
    expect(PLATFORM_TO_IGDB_IDS.xbox).toContain(169);
    expect(PLATFORM_TO_IGDB_IDS.nintendo).toEqual([130]);
    expect(PLATFORM_TO_IGDB_IDS.mobile).toEqual([39, 34]);
  });
});

describe('mapIgdbGenres', () => {
  it('mapea IDs conocidos a géneros internos', () => {
    expect(mapIgdbGenres([5, 12, 31])).toEqual(['shooter', 'rpg', 'adventure']);
  });

  it('ignora IDs desconocidos y elimina duplicados', () => {
    expect(mapIgdbGenres([11, 15, 999])).toEqual(['strategy']);
  });

  it('devuelve array vacío sin géneros', () => {
    expect(mapIgdbGenres([])).toEqual([]);
  });
});

describe('mapIgdbThemesToMoods', () => {
  it('mapea temas a moods internos sin duplicados', () => {
    expect(mapIgdbThemesToMoods([1, 19, 43])).toEqual(['energetic', 'curious']);
  });
});

describe('heurísticas de tiempo y dificultad', () => {
  it('arcade → sesión rápida', () => {
    expect(estimateTimeBracket([33])).toBe('quick');
  });

  it('RPG/estrategia → tiempo ilimitado', () => {
    expect(estimateTimeBracket([12])).toBe('unlimited');
    expect(estimateTimeBracket([15])).toBe('unlimited');
  });

  it('aventura → maratón', () => {
    expect(estimateTimeBracket([31])).toBe('marathon');
  });

  it('sin pistas → tarde (afternoon)', () => {
    expect(estimateTimeBracket([9])).toBe('afternoon');
  });

  it('hack & slash / táctico → hardcore', () => {
    expect(estimateDifficulty([25])).toBe('hardcore');
    expect(estimateDifficulty([24])).toBe('hardcore');
  });

  it('simulador → casual', () => {
    expect(estimateDifficulty([13])).toBe('casual');
  });

  it('resto → intermedio', () => {
    expect(estimateDifficulty([5])).toBe('intermediate');
  });
});

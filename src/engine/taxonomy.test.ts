import { describe, it, expect } from 'vitest';
import {
  estimateDifficulty,
  estimateTimeBracket,
  mapIgdbGenres,
  mapIgdbThemesToMoods,
} from './taxonomy';

describe('mapIgdbGenres', () => {
  it('mapea IDs conocidos a géneros internos', () => {
    expect(mapIgdbGenres([5, 12, 31])).toEqual(['shooter', 'rpg', 'adventure']);
  });

  it('ignora IDs desconocidos y elimina duplicados', () => {
    expect(mapIgdbGenres([11, 15, 999])).toEqual(['strategy']);
  });

  it('los temas aportan géneros que IGDB no tiene (mundo abierto, supervivencia…)', () => {
    expect(mapIgdbGenres([12], [38, 21, 33])).toEqual(['rpg', 'open-world', 'survival']);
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

  it('la duración real manda sobre el género', () => {
    expect(estimateTimeBracket([12], 3)).toBe('quick');
    expect(estimateTimeBracket([12], 10)).toBe('afternoon');
    expect(estimateTimeBracket([12], 30)).toBe('marathon');
    expect(estimateTimeBracket([31], 90)).toBe('unlimited');
    expect(estimateTimeBracket([33], 10)).toBe('quick');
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

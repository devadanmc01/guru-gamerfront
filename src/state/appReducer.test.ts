import { describe, it, expect } from 'vitest';
import { appReducer, initialState, CAMERA_Z, TOTAL_STEPS } from './appReducer';
import type { ScoredGame } from '../engine/recommender';

const sampleGames: ScoredGame[] = [
  {
    id: '1',
    title: 'Game 1',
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
    matchScore: 80,
    matchPercent: 80,
    isWildcard: false,
    source: 'igdb',
    breakdown: { genre: 35, time: 20, mood: 15, difficulty: 7, platform: 15 },
    store: null,
  },
];

describe('appReducer', () => {
  describe('START', () => {
    it('resetea answers y va a la pantalla quiz con el seed', () => {
      const state = appReducer(
        { ...initialState, answers: { rhythm: 'action' }, step: 2 },
        { type: 'START', seed: 42 },
      );
      expect(state.screen).toBe('quiz');
      expect(state.step).toBe(0);
      expect(state.answers).toEqual({});
      expect(state.sessionSeed).toBe(42);
      expect(state.cameraZ).toBe(CAMERA_Z.quiz);
    });
  });

  describe('SELECT_OPTION', () => {
    it('guarda la opción seleccionada', () => {
      const state = appReducer(initialState, { type: 'SELECT_OPTION', optionId: 'pc' });
      expect(state.selectedOption).toBe('pc');
    });
  });

  describe('CONFIRM_STEP', () => {
    it('no avanza si no hay opción seleccionada', () => {
      const state = appReducer(initialState, { type: 'CONFIRM_STEP', field: 'platform' });
      expect(state).toBe(initialState);
    });

    it('avanza al siguiente paso y limpia la opción', () => {
      const selected = appReducer(initialState, { type: 'SELECT_OPTION', optionId: 'pc' });
      const next = appReducer(selected, { type: 'CONFIRM_STEP', field: 'platform' });
      expect(next.step).toBe(1);
      expect(next.selectedOption).toBeNull();
      expect(next.answers.platform).toBe('pc');
    });

    it('en el último paso transiciona a oracle y guarda la respuesta final', () => {
      let state = { ...initialState, step: TOTAL_STEPS - 1 };
      state = appReducer(state, { type: 'SELECT_OPTION', optionId: 'any' });
      const confirmed = appReducer(state, { type: 'CONFIRM_STEP', field: 'experience' });
      expect(confirmed.screen).toBe('oracle');
      expect(confirmed.cameraZ).toBe(CAMERA_Z.oracle);
      expect(confirmed.answers.experience).toBe('any');
    });
  });

  describe('BACK_STEP', () => {
    it('desde el primer paso del quiz vuelve a hero limpiando answers', () => {
      const state = appReducer(
        { ...initialState, screen: 'quiz', step: 0, answers: { platform: 'pc' } },
        { type: 'BACK_STEP' },
      );
      expect(state.screen).toBe('hero');
      expect(state.answers).toEqual({});
      expect(state.cameraZ).toBe(CAMERA_Z.hero);
    });

    it('recupera la respuesta al volver, y la siguiente al avanzar de nuevo', () => {
      const back = appReducer(
        { ...initialState, screen: 'quiz', step: 2, answers: { platform: 'xbox', rhythm: 'action', time: 'quick' } },
        { type: 'BACK_STEP' },
      );
      expect(back.selectedOption).toBe('action');
      const forward = appReducer(back, { type: 'CONFIRM_STEP', field: 'rhythm' });
      expect(forward.selectedOption).toBe('quick');
    });

    it('desde un paso intermedio retrocede un paso', () => {
      const state = appReducer(
        { ...initialState, step: 2, selectedOption: 'energetic' },
        { type: 'BACK_STEP' },
      );
      expect(state.step).toBe(1);
      expect(state.selectedOption).toBeNull();
    });
  });

  describe('SET_RESULTS', () => {
    it('establece juegos, fuente y mueve a pantalla results', () => {
      const state = appReducer(initialState, {
        type: 'SET_RESULTS',
        games: sampleGames,
        source: 'igdb',
      });
      expect(state.screen).toBe('results');
      expect(state.results).toEqual(sampleGames);
      expect(state.source).toBe('igdb');
      expect(state.cameraZ).toBe(CAMERA_Z.results);
    });
  });

  describe('REROLL', () => {
    it('actualiza resultados y seed sin cambiar pantalla', () => {
      const state = appReducer(
        { ...initialState, screen: 'results', results: sampleGames, source: 'igdb' },
        { type: 'REROLL', seed: 99, games: [{ ...sampleGames[0]!, id: '2' }], source: 'local' },
      );
      expect(state.screen).toBe('results');
      expect(state.results[0]!.id).toBe('2');
      expect(state.sessionSeed).toBe(99);
      expect(state.source).toBe('local');
    });
  });

  it('REROLL tardío se ignora si ya no está en resultados', () => {
    const state = appReducer(initialState, { type: 'REROLL', seed: 1, games: sampleGames, source: 'igdb' });
    expect(state).toBe(initialState);
  });

  it('acumula los juegos mostrados y HIDE_GAME quita la tarjeta', () => {
    const shown = appReducer(initialState, { type: 'SET_RESULTS', games: sampleGames, source: 'igdb' });
    expect(shown.seenIds).toEqual(['1']);
    const hidden = appReducer(shown, { type: 'HIDE_GAME', id: '1' });
    expect(hidden.results).toEqual([]);
    expect(hidden.seenIds).toEqual(['1']);
  });

  describe('RESTART', () => {
    it('vuelve al estado inicial', () => {
      const state = appReducer(
        { ...initialState, screen: 'results', results: sampleGames, sessionSeed: 5 },
        { type: 'RESTART' },
      );
      expect(state).toEqual(initialState);
    });
  });
});

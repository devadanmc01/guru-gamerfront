import {
  QUIZ_FIELDS,
  type GameSource,
  type QuizAnswers,
  type ScoredGame,
} from '../engine/recommender';

export type Screen = 'hero' | 'quiz' | 'oracle' | 'results';

export interface AppState {
  screen: Screen;
  /** 0-indexed; total = TOTAL_STEPS. */
  step: number;
  answers: Partial<QuizAnswers>;
  /** Opción seleccionada en el paso actual (se recupera al volver a un paso). */
  selectedOption: string | null;
  results: ScoredGame[];
  source: GameSource | null;
  sessionSeed: number;
  /** IDs ya mostrados, para que cada ronda traiga juegos nuevos. */
  seenIds: string[];
  cameraZ: number;
}

export type Action =
  | { type: 'START'; seed: number }
  | { type: 'SELECT_OPTION'; optionId: string }
  | { type: 'CONFIRM_STEP'; field: keyof QuizAnswers }
  | { type: 'BACK_STEP' }
  | { type: 'SET_RESULTS'; games: ScoredGame[]; source: GameSource }
  | { type: 'REROLL'; seed: number; games: ScoredGame[]; source: GameSource }
  | { type: 'HIDE_GAME'; id: string }
  | { type: 'RESTART' };

export const TOTAL_STEPS = QUIZ_FIELDS.length;

export const CAMERA_Z = {
  hero: 7,
  quiz: 5.5,
  oracle: 4,
  results: 3.5,
} as const;

export const initialState: AppState = {
  screen: 'hero',
  step: 0,
  answers: {},
  selectedOption: null,
  results: [],
  source: null,
  sessionSeed: 0,
  seenIds: [],
  cameraZ: CAMERA_Z.hero,
};

/** Estado inicial al abrir un enlace compartido: directo al oráculo. */
export function initFromShared(shared: { answers: QuizAnswers } | null): AppState {
  if (!shared) return initialState;
  return { ...initialState, screen: 'oracle', cameraZ: CAMERA_Z.oracle, answers: shared.answers };
}

const answerAt = (answers: Partial<QuizAnswers>, step: number): string | null =>
  answers[QUIZ_FIELDS[step]!] ?? null;

const addSeen = (state: AppState, games: ScoredGame[]): string[] => [
  ...state.seenIds,
  ...games.map((g) => g.id),
];

/**
 * Reducer puro. La única acción con efectos secundarios en el caller es
 * `CONFIRM_STEP` cuando alcanza el último paso (dispara prefetch); aquí
 * solo transicionamos a la pantalla 'oracle'.
 */
export function appReducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'START':
      return {
        ...initialState,
        screen: 'quiz',
        cameraZ: CAMERA_Z.quiz,
        sessionSeed: action.seed,
      };

    case 'SELECT_OPTION':
      return { ...state, selectedOption: action.optionId };

    case 'CONFIRM_STEP': {
      if (state.selectedOption === null) return state;
      const newAnswers: Partial<QuizAnswers> = {
        ...state.answers,
        [action.field]: state.selectedOption as never,
      };
      if (state.step < TOTAL_STEPS - 1) {
        return {
          ...state,
          answers: newAnswers,
          step: state.step + 1,
          selectedOption: answerAt(newAnswers, state.step + 1),
        };
      }
      return {
        ...state,
        answers: newAnswers,
        screen: 'oracle',
        selectedOption: null,
        cameraZ: CAMERA_Z.oracle,
      };
    }

    case 'BACK_STEP': {
      if (state.step === 0) {
        return {
          ...state,
          screen: 'hero',
          answers: {},
          selectedOption: null,
          cameraZ: CAMERA_Z.hero,
        };
      }
      return {
        ...state,
        step: state.step - 1,
        selectedOption: answerAt(state.answers, state.step - 1),
      };
    }

    case 'SET_RESULTS':
      return {
        ...state,
        results: action.games,
        source: action.source,
        seenIds: addSeen(state, action.games),
        screen: 'results',
        cameraZ: CAMERA_Z.results,
      };

    case 'REROLL':
      if (state.screen !== 'results') return state;
      return {
        ...state,
        results: action.games,
        source: action.source,
        sessionSeed: action.seed,
        seenIds: addSeen(state, action.games),
      };

    case 'HIDE_GAME':
      return { ...state, results: state.results.filter((g) => g.id !== action.id) };

    case 'RESTART':
      return { ...initialState };
  }
}

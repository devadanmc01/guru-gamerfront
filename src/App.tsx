import { Suspense, lazy, useCallback, useReducer, useTransition } from 'react';
import StarfieldCanvas from './components/StarfieldCanvas';
import ScanlineLayer from './components/ScanlineLayer';
import AppHeader from './components/AppHeader';
import { Quiz, QUIZ_STEPS } from './components/Quiz';
import { COPY } from './data/copy';
import { appReducer, initialState } from './state/appReducer';
import { usePrefetchRecommendations } from './hooks/usePrefetchRecommendations';
import { applyTranslations, translateBatch } from './engine/translate';
import { getRecommendations, type QuizAnswers, type ScoredGame } from './engine/recommender';

const HeroView = lazy(() => import('./components/HeroView'));
const OracleScreen = lazy(() => import('./components/OracleScreen'));
const ResultsScreen = lazy(() => import('./components/ResultsScreen'));

// ──── App ──────────────────────────────────────────────────────────────────────

function newSeed(): number {
  return Math.floor(Math.random() * 1e9);
}

async function translateIgdbGames(games: ScoredGame[]): Promise<ScoredGame[]> {
  const texts: string[] = [];
  for (const g of games) {
    texts.push(g.description);
    texts.push(...g.tags);
  }
  const translations = await translateBatch(texts);
  return applyTranslations(games, translations);
}

export default function App() {
  const [state, dispatch] = useReducer(appReducer, initialState);
  const prefetch = usePrefetchRecommendations();
  const [, startTransition] = useTransition();

  const handleStart = useCallback(() => {
    startTransition(() => {
      dispatch({ type: 'START', seed: newSeed() });
    });
  }, []);

  const handleSelect = useCallback((id: string) => {
    dispatch({ type: 'SELECT_OPTION', optionId: id });
  }, []);

  const handleNext = useCallback(() => {
    const config = QUIZ_STEPS[state.step];
    if (!config || state.selectedOption === null) return;
    const field = config.field;
    // Si es el último paso, primero transiciona a 'oracle' y arranca prefetch.
    if (state.step === QUIZ_STEPS.length - 1) {
      dispatch({ type: 'CONFIRM_STEP', field });
      const finalAnswers = { ...state.answers, [field]: state.selectedOption as never };
      prefetch.prefetch(finalAnswers as QuizAnswers, state.sessionSeed || newSeed());
    } else {
      dispatch({ type: 'CONFIRM_STEP', field });
    }
  }, [state.step, state.selectedOption, state.answers, state.sessionSeed, prefetch]);

  const handleBack = useCallback(() => {
    dispatch({ type: 'BACK_STEP' });
  }, []);

  const handleOracleComplete = useCallback(async () => {
    const finalAnswers = state.answers as QuizAnswers;
    const seed = state.sessionSeed || newSeed();
    const result = await prefetch.resolve(finalAnswers, seed);
    const games = result.source === 'igdb' ? await translateIgdbGames(result.games) : result.games;
    dispatch({ type: 'SET_RESULTS', games, source: result.source });
  }, [state.answers, state.sessionSeed, prefetch]);

  const handleReroll = useCallback(async () => {
    const seed = newSeed();
    const result = await getRecommendations(state.answers as QuizAnswers, seed);
    const games = result.source === 'igdb' ? await translateIgdbGames(result.games) : result.games;
    dispatch({ type: 'REROLL', seed, games, source: result.source });
  }, [state.answers]);

  const handleRestart = useCallback(() => {
    prefetch.reset();
    startTransition(() => {
      dispatch({ type: 'RESTART' });
    });
  }, [prefetch]);

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:px-4 focus:py-2 focus:bg-white focus:text-black focus:rounded-lg focus:code-font focus:text-sm"
      >
        {COPY.a11y.skipLink}
      </a>

      <StarfieldCanvas cameraZTarget={state.cameraZ} />
      <ScanlineLayer />
      <AppHeader backendStatus={state.source} />

      <main
        id="main-content"
        className="relative z-10 w-full min-h-screen flex flex-col justify-center items-center px-4 md:px-6 pt-24 pb-12"
        aria-busy={state.screen === 'oracle'}
      >
        <Suspense fallback={null}>
          {state.screen === 'hero' && <HeroView onStart={handleStart} />}

          {state.screen === 'quiz' && (
            <Quiz.Provider
              step={state.step}
              total={QUIZ_STEPS.length}
              selectedId={state.selectedOption}
              onSelect={handleSelect}
              onNext={handleNext}
              onBack={handleBack}
            >
              <Quiz.Frame key={state.step}>
                <Quiz.Progress />
                <Quiz.Header />
                <Quiz.Options />
                <Quiz.Controls />
              </Quiz.Frame>
            </Quiz.Provider>
          )}

          {state.screen === 'oracle' && <OracleScreen onComplete={handleOracleComplete} />}

          {state.screen === 'results' && (
            <ResultsScreen
              games={state.results}
              sessionSeed={state.sessionSeed}
              onReroll={handleReroll}
              onRestart={handleRestart}
            />
          )}
        </Suspense>
      </main>
    </>
  );
}

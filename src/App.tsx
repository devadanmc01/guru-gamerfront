import {
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useReducer,
  useRef,
  useState,
  useTransition,
} from 'react';
import StarfieldCanvas from './components/StarfieldCanvas';
import ScanlineLayer from './components/ScanlineLayer';
import AppHeader from './components/AppHeader';
import { Quiz, QUIZ_STEPS } from './components/Quiz';
import { COPY } from './data/copy';
import { appReducer, initFromShared } from './state/appReducer';
import { usePrefetchRecommendations } from './hooks/usePrefetchRecommendations';
import { useHiddenGames, type HideReason } from './hooks/useHiddenGames';
import {
  getRecommendations,
  getSharedRecommendations,
  type QuizAnswers,
  type ScoredGame,
} from './engine/recommender';
import { buildShareUrl, parseShareUrl } from './lib/share';

const HeroView = lazy(() => import('./components/HeroView'));
const OracleScreen = lazy(() => import('./components/OracleScreen'));
const ResultsScreen = lazy(() => import('./components/ResultsScreen'));

// ──── App ──────────────────────────────────────────────────────────────────────

function newSeed(): number {
  return Math.floor(Math.random() * 1e9);
}

/** Quita de la barra de direcciones un enlace compartido que ya no aplica. */
function clearSharedUrl(): void {
  if (window.location.search) window.history.replaceState(null, '', window.location.pathname);
}

export default function App() {
  const [shared] = useState(() => parseShareUrl(window.location.search));
  const [state, dispatch] = useReducer(appReducer, shared, initFromShared);
  const prefetch = usePrefetchRecommendations();
  const { hiddenKeys, hide, clear: clearHidden } = useHiddenGames();
  const [isRerolling, setIsRerolling] = useState(false);
  /** Invalida un reroll en vuelo si el usuario reinicia la consulta. */
  const rerollIdRef = useRef(0);
  const [, startTransition] = useTransition();

  // Enlace compartido: la app arranca en el oráculo y carga esos mismos juegos.
  useEffect(() => {
    if (shared) prefetch.prefetch(() => getSharedRecommendations(shared));
  }, [shared, prefetch]);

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
    dispatch({ type: 'CONFIRM_STEP', field });
    // En el último paso, la carga arranca en paralelo a la animación del oráculo.
    if (state.step === QUIZ_STEPS.length - 1) {
      const answers = { ...state.answers, [field]: state.selectedOption } as QuizAnswers;
      prefetch.prefetch(() => getRecommendations(answers, { seed: state.sessionSeed, hiddenKeys }));
    }
  }, [state.step, state.selectedOption, state.answers, state.sessionSeed, hiddenKeys, prefetch]);

  const handleBack = useCallback(() => {
    dispatch({ type: 'BACK_STEP' });
  }, []);

  const handleOracleComplete = useCallback(async () => {
    const { games, source } = await prefetch.resolve(() =>
      getRecommendations(state.answers as QuizAnswers, { seed: state.sessionSeed, hiddenKeys }),
    );
    dispatch({ type: 'SET_RESULTS', games, source });
  }, [state.answers, state.sessionSeed, hiddenKeys, prefetch]);

  const handleReroll = useCallback(async () => {
    const id = ++rerollIdRef.current;
    const seed = newSeed();
    setIsRerolling(true);
    const { games, source } = await getRecommendations(state.answers as QuizAnswers, {
      seed,
      seenIds: state.seenIds,
      hiddenKeys,
    });
    if (id !== rerollIdRef.current) return;
    setIsRerolling(false);
    clearSharedUrl();
    dispatch({ type: 'REROLL', seed, games, source });
  }, [state.answers, state.seenIds, hiddenKeys]);

  const handleHide = useCallback(
    (game: ScoredGame, reason: HideReason) => {
      hide(game.title, reason);
      dispatch({ type: 'HIDE_GAME', id: game.id });
    },
    [hide],
  );

  const handleRestart = useCallback(() => {
    rerollIdRef.current++;
    setIsRerolling(false);
    clearSharedUrl();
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
              shareUrl={buildShareUrl(
                window.location.href,
                state.answers as QuizAnswers,
                state.results,
              )}
              isRerolling={isRerolling}
              hiddenCount={hiddenKeys.size}
              onHide={handleHide}
              onClearHidden={clearHidden}
              onReroll={handleReroll}
              onRestart={handleRestart}
            />
          )}
        </Suspense>
      </main>
    </>
  );
}

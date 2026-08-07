import { Suspense, lazy, useCallback, useReducer, useTransition } from 'react';
import {
  Monitor, Gamepad2, Gamepad, Tv, Smartphone,
  BookOpen, Zap, Map, Puzzle,
  Clock, Coffee, Moon, Infinity as InfinityIcon,
  Flame, Smile, Brain, House,
  Star, SlidersHorizontal, Medal, Shuffle,
} from 'lucide-react';
import StarfieldCanvas from './components/StarfieldCanvas';
import ScanlineLayer from './components/ScanlineLayer';
import AppHeader from './components/AppHeader';
import { COPY } from './data/copy';
import { appReducer, initialState } from './state/appReducer';
import { usePrefetchRecommendations } from './hooks/usePrefetchRecommendations';
import { applyTranslations, translateBatch } from './engine/translate';
import { getRecommendations, type QuizAnswers, type ScoredGame } from './engine/recommender';

const HeroView = lazy(() => import('./components/HeroView'));
const QuizStep = lazy(() => import('./components/QuizStep'));
const OracleScreen = lazy(() => import('./components/OracleScreen'));
const ResultsScreen = lazy(() => import('./components/ResultsScreen'));

// ──── Quiz data ────────────────────────────────────────────────────────────────

interface QuizOption {
  id: string;
  icon: React.ReactNode;
  title: string;
  description: string;
}

interface QuizStepConfig {
  step: number;
  label: string;
  question: string;
  field: keyof QuizAnswers;
  options: QuizOption[];
}

const ICON_PROPS = { className: 'w-6 h-6', strokeWidth: 1.5 } as const;

const QUIZ_STEPS: QuizStepConfig[] = [
  {
    step: COPY.quizSteps.platform.stepNumber,
    label: COPY.quizSteps.platform.label,
    question: COPY.quizSteps.platform.question,
    field: 'platform',
    options: [
      { id: 'pc', icon: <Monitor {...ICON_PROPS} />, title: COPY.quizSteps.platform.options.pc.title, description: COPY.quizSteps.platform.options.pc.description },
      { id: 'playstation', icon: <Gamepad2 {...ICON_PROPS} />, title: COPY.quizSteps.platform.options.playstation.title, description: COPY.quizSteps.platform.options.playstation.description },
      { id: 'xbox', icon: <Gamepad {...ICON_PROPS} />, title: COPY.quizSteps.platform.options.xbox.title, description: COPY.quizSteps.platform.options.xbox.description },
      { id: 'nintendo', icon: <Tv {...ICON_PROPS} />, title: COPY.quizSteps.platform.options.nintendo.title, description: COPY.quizSteps.platform.options.nintendo.description },
      { id: 'mobile', icon: <Smartphone {...ICON_PROPS} />, title: COPY.quizSteps.platform.options.mobile.title, description: COPY.quizSteps.platform.options.mobile.description },
    ],
  },
  {
    step: COPY.quizSteps.rhythm.stepNumber,
    label: COPY.quizSteps.rhythm.label,
    question: COPY.quizSteps.rhythm.question,
    field: 'rhythm',
    options: [
      { id: 'narrative', icon: <BookOpen {...ICON_PROPS} />, title: COPY.quizSteps.rhythm.options.narrative.title, description: COPY.quizSteps.rhythm.options.narrative.description },
      { id: 'action', icon: <Zap {...ICON_PROPS} />, title: COPY.quizSteps.rhythm.options.action.title, description: COPY.quizSteps.rhythm.options.action.description },
      { id: 'openworld', icon: <Map {...ICON_PROPS} />, title: COPY.quizSteps.rhythm.options.openworld.title, description: COPY.quizSteps.rhythm.options.openworld.description },
      { id: 'strategy', icon: <Puzzle {...ICON_PROPS} />, title: COPY.quizSteps.rhythm.options.strategy.title, description: COPY.quizSteps.rhythm.options.strategy.description },
    ],
  },
  {
    step: COPY.quizSteps.time.stepNumber,
    label: COPY.quizSteps.time.label,
    question: COPY.quizSteps.time.question,
    field: 'time',
    options: [
      { id: 'quick', icon: <Clock {...ICON_PROPS} />, title: COPY.quizSteps.time.options.quick.title, description: COPY.quizSteps.time.options.quick.description },
      { id: 'afternoon', icon: <Coffee {...ICON_PROPS} />, title: COPY.quizSteps.time.options.afternoon.title, description: COPY.quizSteps.time.options.afternoon.description },
      { id: 'marathon', icon: <Moon {...ICON_PROPS} />, title: COPY.quizSteps.time.options.marathon.title, description: COPY.quizSteps.time.options.marathon.description },
      { id: 'unlimited', icon: <InfinityIcon {...ICON_PROPS} />, title: COPY.quizSteps.time.options.unlimited.title, description: COPY.quizSteps.time.options.unlimited.description },
    ],
  },
  {
    step: COPY.quizSteps.mood.stepNumber,
    label: COPY.quizSteps.mood.label,
    question: COPY.quizSteps.mood.question,
    field: 'mood',
    options: [
      { id: 'energetic', icon: <Flame {...ICON_PROPS} />, title: COPY.quizSteps.mood.options.energetic.title, description: COPY.quizSteps.mood.options.energetic.description },
      { id: 'relaxed', icon: <Smile {...ICON_PROPS} />, title: COPY.quizSteps.mood.options.relaxed.title, description: COPY.quizSteps.mood.options.relaxed.description },
      { id: 'curious', icon: <Brain {...ICON_PROPS} />, title: COPY.quizSteps.mood.options.curious.title, description: COPY.quizSteps.mood.options.curious.description },
      { id: 'escapist', icon: <House {...ICON_PROPS} />, title: COPY.quizSteps.mood.options.escapist.title, description: COPY.quizSteps.mood.options.escapist.description },
    ],
  },
  {
    step: COPY.quizSteps.experience.stepNumber,
    label: COPY.quizSteps.experience.label,
    question: COPY.quizSteps.experience.question,
    field: 'experience',
    options: [
      { id: 'casual', icon: <Star {...ICON_PROPS} />, title: COPY.quizSteps.experience.options.casual.title, description: COPY.quizSteps.experience.options.casual.description },
      { id: 'intermediate', icon: <SlidersHorizontal {...ICON_PROPS} />, title: COPY.quizSteps.experience.options.intermediate.title, description: COPY.quizSteps.experience.options.intermediate.description },
      { id: 'hardcore', icon: <Medal {...ICON_PROPS} />, title: COPY.quizSteps.experience.options.hardcore.title, description: COPY.quizSteps.experience.options.hardcore.description },
      { id: 'any', icon: <Shuffle {...ICON_PROPS} />, title: COPY.quizSteps.experience.options.any.title, description: COPY.quizSteps.experience.options.any.description },
    ],
  },
];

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
      // Prefetch con el siguiente estado (incluye la respuesta recién confirmada).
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

  const stepData = QUIZ_STEPS[state.step];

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

          {state.screen === 'quiz' && stepData && (
            <QuizStep
              key={state.step}
              step={stepData.step}
              total={QUIZ_STEPS.length}
              label={stepData.label}
              question={stepData.question}
              options={stepData.options}
              selectedId={state.selectedOption}
              onSelect={handleSelect}
              onNext={handleNext}
              onBack={handleBack}
            />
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

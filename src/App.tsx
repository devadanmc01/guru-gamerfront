import { useState, useCallback, useRef } from 'react';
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
import HeroView from './components/HeroView';
import QuizStep from './components/QuizStep';
import OracleScreen from './components/OracleScreen';
import ResultsScreen from './components/ResultsScreen';
import { getRecommendations, type GameSource, type QuizAnswers, type RecommendationResult, type ScoredGame } from './engine/recommender';
import { applyTranslations, translateBatch } from './engine/translate';

import { COPY } from './data/copy';

const ICON_PROPS = { className: 'w-6 h-6', strokeWidth: 1.5 } as const;

// ──── Quiz data ────────────────────────────────────────────────────────────────

const STEPS = [
  {
    step: COPY.quizSteps.platform.stepNumber,
    label: COPY.quizSteps.platform.label,
    question: COPY.quizSteps.platform.question,
    field: 'platform' as keyof QuizAnswers,
    options: [
      {
        id: 'pc',
        icon: <Monitor {...ICON_PROPS} />,
        title: COPY.quizSteps.platform.options.pc.title,
        description: COPY.quizSteps.platform.options.pc.description,
      },
      {
        id: 'playstation',
        icon: <Gamepad2 {...ICON_PROPS} />,
        title: COPY.quizSteps.platform.options.playstation.title,
        description: COPY.quizSteps.platform.options.playstation.description,
      },
      {
        id: 'xbox',
        icon: <Gamepad {...ICON_PROPS} />,
        title: COPY.quizSteps.platform.options.xbox.title,
        description: COPY.quizSteps.platform.options.xbox.description,
      },
      {
        id: 'nintendo',
        icon: <Tv {...ICON_PROPS} />,
        title: COPY.quizSteps.platform.options.nintendo.title,
        description: COPY.quizSteps.platform.options.nintendo.description,
      },
      {
        id: 'mobile',
        icon: <Smartphone {...ICON_PROPS} />,
        title: COPY.quizSteps.platform.options.mobile.title,
        description: COPY.quizSteps.platform.options.mobile.description,
      },
    ],
  },
  {
    step: COPY.quizSteps.rhythm.stepNumber,
    label: COPY.quizSteps.rhythm.label,
    question: COPY.quizSteps.rhythm.question,
    field: 'rhythm' as keyof QuizAnswers,
    options: [
      {
        id: 'narrative',
        icon: <BookOpen {...ICON_PROPS} />,
        title: COPY.quizSteps.rhythm.options.narrative.title,
        description: COPY.quizSteps.rhythm.options.narrative.description,
      },
      {
        id: 'action',
        icon: <Zap {...ICON_PROPS} />,
        title: COPY.quizSteps.rhythm.options.action.title,
        description: COPY.quizSteps.rhythm.options.action.description,
      },
      {
        id: 'openworld',
        icon: <Map {...ICON_PROPS} />,
        title: COPY.quizSteps.rhythm.options.openworld.title,
        description: COPY.quizSteps.rhythm.options.openworld.description,
      },
      {
        id: 'strategy',
        icon: <Puzzle {...ICON_PROPS} />,
        title: COPY.quizSteps.rhythm.options.strategy.title,
        description: COPY.quizSteps.rhythm.options.strategy.description,
      },
    ],
  },
  {
    step: COPY.quizSteps.time.stepNumber,
    label: COPY.quizSteps.time.label,
    question: COPY.quizSteps.time.question,
    field: 'time' as keyof QuizAnswers,
    options: [
      {
        id: 'quick',
        icon: <Clock {...ICON_PROPS} />,
        title: COPY.quizSteps.time.options.quick.title,
        description: COPY.quizSteps.time.options.quick.description,
      },
      {
        id: 'afternoon',
        icon: <Coffee {...ICON_PROPS} />,
        title: COPY.quizSteps.time.options.afternoon.title,
        description: COPY.quizSteps.time.options.afternoon.description,
      },
      {
        id: 'marathon',
        icon: <Moon {...ICON_PROPS} />,
        title: COPY.quizSteps.time.options.marathon.title,
        description: COPY.quizSteps.time.options.marathon.description,
      },
      {
        id: 'unlimited',
        icon: <InfinityIcon {...ICON_PROPS} />,
        title: COPY.quizSteps.time.options.unlimited.title,
        description: COPY.quizSteps.time.options.unlimited.description,
      },
    ],
  },
  {
    step: COPY.quizSteps.mood.stepNumber,
    label: COPY.quizSteps.mood.label,
    question: COPY.quizSteps.mood.question,
    field: 'mood' as keyof QuizAnswers,
    options: [
      {
        id: 'energetic',
        icon: <Flame {...ICON_PROPS} />,
        title: COPY.quizSteps.mood.options.energetic.title,
        description: COPY.quizSteps.mood.options.energetic.description,
      },
      {
        id: 'relaxed',
        icon: <Smile {...ICON_PROPS} />,
        title: COPY.quizSteps.mood.options.relaxed.title,
        description: COPY.quizSteps.mood.options.relaxed.description,
      },
      {
        id: 'curious',
        icon: <Brain {...ICON_PROPS} />,
        title: COPY.quizSteps.mood.options.curious.title,
        description: COPY.quizSteps.mood.options.curious.description,
      },
      {
        id: 'escapist',
        icon: <House {...ICON_PROPS} />,
        title: COPY.quizSteps.mood.options.escapist.title,
        description: COPY.quizSteps.mood.options.escapist.description,
      },
    ],
  },
  {
    step: COPY.quizSteps.experience.stepNumber,
    label: COPY.quizSteps.experience.label,
    question: COPY.quizSteps.experience.question,
    field: 'experience' as keyof QuizAnswers,
    options: [
      {
        id: 'casual',
        icon: <Star {...ICON_PROPS} />,
        title: COPY.quizSteps.experience.options.casual.title,
        description: COPY.quizSteps.experience.options.casual.description,
      },
      {
        id: 'intermediate',
        icon: <SlidersHorizontal {...ICON_PROPS} />,
        title: COPY.quizSteps.experience.options.intermediate.title,
        description: COPY.quizSteps.experience.options.intermediate.description,
      },
      {
        id: 'hardcore',
        icon: <Medal {...ICON_PROPS} />,
        title: COPY.quizSteps.experience.options.hardcore.title,
        description: COPY.quizSteps.experience.options.hardcore.description,
      },
      {
        id: 'any',
        icon: <Shuffle {...ICON_PROPS} />,
        title: COPY.quizSteps.experience.options.any.title,
        description: COPY.quizSteps.experience.options.any.description,
      },
    ],
  },
];

// ──── App state types ──────────────────────────────────────────────────────────

type Screen = 'hero' | 'quiz' | 'oracle' | 'results';

export default function App() {
  const [screen, setScreen] = useState<Screen>('hero');
  const [currentStep, setCurrentStep] = useState(0); // 0-indexed
  const [answers, setAnswers] = useState<Partial<QuizAnswers>>({});
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [results, setResults] = useState<ScoredGame[]>([]);
  const [source, setSource] = useState<GameSource | null>(null);
  const [cameraZ, setCameraZ] = useState(7);
  const [sessionSeed, setSessionSeed] = useState(0);
  const prefetchRef = useRef<Promise<RecommendationResult> | null>(null);

  const handleStart = useCallback(() => {
    setSessionSeed(Math.floor(Math.random() * 1e9));
    setScreen('quiz');
    setCurrentStep(0);
    setCameraZ(5.5);
  }, []);

  const handleSelect = useCallback((id: string) => {
    setSelectedOption(id);
  }, []);

  const handleNext = useCallback(() => {
    const stepData = STEPS[currentStep];
    const newAnswers = { ...answers, [stepData.field]: selectedOption };
    setAnswers(newAnswers);
    setSelectedOption(null);

    if (currentStep < STEPS.length - 1) {
      setCurrentStep((s) => s + 1);
    } else {
      const seed = sessionSeed || Math.floor(Math.random() * 1e9);
      setSessionSeed(seed);
      // All steps done — prefetch IGDB while the oracle animation plays
      prefetchRef.current = getRecommendations(newAnswers as QuizAnswers, seed);
      setScreen('oracle');
      setCameraZ(4);
    }
  }, [currentStep, answers, selectedOption, sessionSeed]);

  const handleBack = useCallback(() => {
    if (currentStep === 0) {
      setScreen('hero');
      setCameraZ(7);
      setAnswers({});
      setSelectedOption(null);
    } else {
      const prevStep = currentStep - 1;
      setCurrentStep(prevStep);
      const prevField = STEPS[prevStep].field;
      setSelectedOption((answers[prevField] as string) ?? null);
    }
  }, [currentStep, answers]);

  const finishWithTranslations = useCallback(async (result: RecommendationResult) => {
    let games = result.games;
    if (result.source === 'igdb') {
      const texts: string[] = [];
      for (const g of games) {
        texts.push(g.description);
        texts.push(...g.tags);
      }
      const translations = await translateBatch(texts);
      games = applyTranslations(games, translations);
    }
    setResults(games);
    setSource(result.source);
    setScreen('results');
    setCameraZ(3.5);
  }, []);

  const handleOracleComplete = useCallback(async () => {
    const pending = prefetchRef.current ?? getRecommendations(answers as QuizAnswers, sessionSeed);
    prefetchRef.current = null;
    const result = await pending;
    await finishWithTranslations(result);
  }, [answers, sessionSeed, finishWithTranslations]);

  const handleReroll = useCallback(async () => {
    const newSeed = Math.floor(Math.random() * 1e9);
    setSessionSeed(newSeed);
    const result = await getRecommendations(answers as QuizAnswers, newSeed);
    await finishWithTranslations(result);
  }, [answers, finishWithTranslations]);

  const handleRestart = useCallback(() => {
    prefetchRef.current = null;
    setScreen('hero');
    setCurrentStep(0);
    setAnswers({});
    setSelectedOption(null);
    setResults([]);
    setSource(null);
    setCameraZ(7);
  }, []);

  const stepData = STEPS[currentStep];

  return (
    <>
      <StarfieldCanvas cameraZTarget={cameraZ} />
      <ScanlineLayer />
      <AppHeader backendStatus={source} />

      <main className="relative z-10 w-full min-h-screen flex flex-col justify-center items-center px-4 md:px-6 pt-24 pb-12">
        {screen === 'hero' && <HeroView onStart={handleStart} />}

        {screen === 'quiz' && (
          <QuizStep
            key={currentStep}
            step={stepData.step}
            total={STEPS.length}
            label={stepData.label}
            question={stepData.question}
            options={stepData.options}
            selectedId={selectedOption}
            onSelect={handleSelect}
            onNext={handleNext}
            onBack={handleBack}
          />
        )}

        {screen === 'oracle' && <OracleScreen onComplete={handleOracleComplete} />}

        {screen === 'results' && (
          <ResultsScreen
            games={results}
            sessionSeed={sessionSeed}
            onReroll={handleReroll}
            onRestart={handleRestart}
          />
        )}
      </main>
    </>
  );
}

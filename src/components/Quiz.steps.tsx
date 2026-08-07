import type { ReactNode } from 'react';
import {
  Monitor, Gamepad2, Gamepad, Tv, Smartphone,
  BookOpen, Zap, Map, Puzzle,
  Clock, Coffee, Moon, Infinity as InfinityIcon,
  Flame, Smile, Brain, House,
  Star, SlidersHorizontal, Medal, Shuffle,
} from 'lucide-react';
import type { QuizAnswers } from '../engine/recommender';
import { COPY } from '../data/copy';

// ──── Tipos ────────────────────────────────────────────────────────────────────

export interface QuizOptionConfig {
  id: string;
  icon: ReactNode;
  title: string;
  description: string;
}

export interface QuizStepConfig {
  /** Índice 1-based para mostrar al usuario (PASO 01, PASO 02…). */
  step: number;
  label: string;
  question: string;
  field: keyof QuizAnswers;
  options: QuizOptionConfig[];
}

// ──── Configuración declarativa de los pasos ──────────────────────────────────

const ICON_PROPS = { className: 'w-6 h-6', strokeWidth: 1.5 } as const;

export const QUIZ_STEPS: readonly QuizStepConfig[] = [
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
] as const;

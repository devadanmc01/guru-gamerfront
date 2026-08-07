import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import ResultsScreen from './ResultsScreen';
import type { ScoredGame } from '../engine/recommender';

const { flipMocks } = vi.hoisted(() => {
  return {
    flipMocks: {
      getState: vi.fn(() => ({ targets: [], props: 'borderColor,boxShadow' })),
      from: vi.fn(),
    },
  };
});

vi.mock('gsap', () => ({
  default: {
    fromTo: vi.fn(),
    to: vi.fn(() => ({ kill: vi.fn() })),
    set: vi.fn(),
    context: (setup: () => void) => {
      setup();
      return { revert: vi.fn() };
    },
    registerPlugin: vi.fn(),
    matchMedia: () => ({ add: vi.fn(), revert: vi.fn() }),
  },
}));
vi.mock('gsap/Flip', () => ({ Flip: flipMocks }));

function makeScoredGame(overrides: Partial<ScoredGame> = {}): ScoredGame {
  return {
    id: 'doom-eternal',
    title: 'DOOM Eternal',
    developer: 'id Software',
    year: 2020,
    genres: ['action', 'shooter'],
    timeRequired: 'afternoon',
    mood: ['energetic'],
    difficulty: 'hardcore',
    description: 'La fuerza del Slayer contra las hordas del infierno.',
    tags: ['FPS', 'Acción'],
    platforms: ['PC', 'PS5'],
    steamUrl: 'https://store.steampowered.com/app/782330',
    coverGradient:
      'linear-gradient(to bottom, rgba(10,12,16,0.3), rgba(10,12,16,0.9)), url(https://images.igdb.com/igdb/image/upload/t_cover_big/cover1.jpg) center/cover no-repeat',
    popularity: 8,
    matchScore: 92,
    matchPercent: 92,
    isWildcard: false,
    source: 'igdb',
    ...overrides,
  };
}

describe('<ResultsScreen />', () => {
  it('abre el modal con el detalle del juego al hacer click en una tarjeta', () => {
    const game = makeScoredGame();
    render(
      <ResultsScreen games={[game]} sessionSeed={1} onReroll={() => {}} onRestart={() => {}} />,
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Ver detalles de DOOM Eternal/i }));

    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeInTheDocument();
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(within(dialog).getByRole('heading', { level: 2 })).toHaveTextContent('DOOM Eternal');
  });

  it('cierra el modal al pulsar Escape', () => {
    const game = makeScoredGame();
    render(
      <ResultsScreen games={[game]} sessionSeed={1} onReroll={() => {}} onRestart={() => {}} />,
    );

    fireEvent.click(screen.getByRole('button', { name: /Ver detalles de DOOM Eternal/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    fireEvent.keyDown(document, { key: 'Escape' });

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('muestra el mensaje vacío cuando no hay juegos', () => {
    render(
      <ResultsScreen games={[]} sessionSeed={1} onReroll={() => {}} onRestart={() => {}} />,
    );

    expect(screen.getByText(/No se encontraron recomendaciones/i)).toBeInTheDocument();
  });

  it('captura el estado de las cards tras montar (Flip.getState)', async () => {
    flipMocks.getState.mockClear();
    render(
      <ResultsScreen games={[makeScoredGame()]} sessionSeed={1} onReroll={() => {}} onRestart={() => {}} />,
    );
    // Esperar al useEffect post-paint
    await new Promise((r) => setTimeout(r, 0));
    expect(flipMocks.getState).toHaveBeenCalled();
    const call = flipMocks.getState.mock.calls[0];
    expect(call).toBeDefined();
    const targets = (call as unknown[])[0] as unknown as NodeListOf<HTMLElement>;
    expect(targets.length).toBe(1);
  });

  it('usa Flip.from cuando cambia el seed (reroll)', async () => {
    flipMocks.getState.mockClear();
    flipMocks.from.mockClear();
    const { rerender } = render(
      <ResultsScreen games={[makeScoredGame()]} sessionSeed={1} onReroll={() => {}} onRestart={() => {}} />,
    );
    await new Promise((r) => setTimeout(r, 0));
    expect(flipMocks.getState).toHaveBeenCalledTimes(1);

    rerender(
      <ResultsScreen
        games={[makeScoredGame({ id: 'new-game', title: 'Nuevo Juego' })]}
        sessionSeed={2}
        onReroll={() => {}}
        onRestart={() => {}}
      />,
    );
    expect(flipMocks.from).toHaveBeenCalled();
  });
});

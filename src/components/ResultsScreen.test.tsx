import { describe, it, expect, vi } from 'vitest';
import userEvent from '@testing-library/user-event';
import { render, screen, fireEvent, within } from '@testing-library/react';
import ResultsScreen from './ResultsScreen';
import type { ScoredGame } from '../engine/recommender';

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
    breakdown: { genre: 35, time: 20, mood: 15, difficulty: 7, platform: 15 },
    store: null,
    ...overrides,
  };
}

const props = {
  shareUrl: 'https://gurugamer.app/?games=1',
  onHide: vi.fn(),
  onClearHidden: vi.fn(),
  onReroll: vi.fn(),
  onRestart: vi.fn(),
};

describe('<ResultsScreen />', () => {
  it('abre el modal con el detalle del juego al hacer click en una tarjeta', () => {
    const game = makeScoredGame();
    render(
      <ResultsScreen games={[game]} {...props} />,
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
      <ResultsScreen games={[game]} {...props} />,
    );

    fireEvent.click(screen.getByRole('button', { name: /Ver detalles de DOOM Eternal/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    fireEvent.keyDown(document, { key: 'Escape' });

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('muestra el mensaje vacío cuando no hay juegos', () => {
    render(
      <ResultsScreen games={[]} {...props} />,
    );

    expect(screen.getByText(/No se encontraron recomendaciones/i)).toBeInTheDocument();
  });

  it('ocultar un juego cierra el modal y lleva el foco a "Otra ronda"', async () => {
    const onHide = vi.fn();
    const game = makeScoredGame();
    render(<ResultsScreen games={[game]} {...props} onHide={onHide} />);
    await userEvent.click(screen.getByRole('button', { name: /Ver detalles/i }));
    await userEvent.click(screen.getByRole('button', { name: /no me interesa/i }));
    expect(onHide).toHaveBeenCalledWith(game, 'disliked');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /otra ronda/i })).toHaveFocus();
  });

  it('ignora clics en "Otra ronda" mientras carga', async () => {
    const onReroll = vi.fn();
    render(<ResultsScreen games={[makeScoredGame()]} {...props} onReroll={onReroll} isRerolling />);
    await userEvent.click(screen.getByRole('button', { name: /buscando/i }));
    expect(onReroll).not.toHaveBeenCalled();
  });

  it('copia el enlace para compartir', async () => {
    const user = userEvent.setup(); // instala un portapapeles simulado
    render(<ResultsScreen games={[makeScoredGame()]} {...props} />);
    await user.click(screen.getByRole('button', { name: /compartir/i }));
    expect(await screen.findByText('Enlace copiado')).toBeInTheDocument();
    expect(await navigator.clipboard.readText()).toBe(props.shareUrl);
  });
});

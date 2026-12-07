import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import GameDetailModal from './GameDetailModal';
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

const game: ScoredGame = {
  id: 'doom-eternal',
  title: 'DOOM Eternal',
  developer: 'id Software',
  year: 2020,
  genres: ['action', 'shooter'],
  timeRequired: 'afternoon',
  mood: ['energetic'],
  difficulty: 'hardcore',
  description: 'La fuerza del Slayer.',
  tags: ['FPS', 'Acción'],
  platforms: ['PC', 'PS5'],
  steamUrl: 'https://store.steampowered.com/app/782330',
  coverGradient: '',
  popularity: 8,
  matchScore: 92,
  matchPercent: 92,
  isWildcard: false,
  source: 'local',
  breakdown: { genre: 35, time: 20, mood: 15, difficulty: 7, platform: 15 },
  store: { name: 'Steam', url: 'https://store.steampowered.com/app/782330' },
};

describe('<GameDetailModal />', () => {
  beforeEach(() => {
    document.body.style.overflow = '';
  });
  afterEach(() => {
    document.body.style.overflow = '';
  });

  it('abre con role=dialog, aria-modal=true y label accesible', () => {
    render(
      <GameDetailModal
        game={game}
        totalGames={3}
        currentIndex={0}
        onClose={() => {}}
      />,
    );
    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(within(dialog).getByRole('heading', { name: 'DOOM Eternal' })).toBeInTheDocument();
  });

  it('muestra la posición actual y el total', () => {
    render(
      <GameDetailModal
        game={game}
        totalGames={3}
        currentIndex={1}
        onClose={() => {}}
        onPrevious={() => {}}
        onNext={() => {}}
      />,
    );
    expect(screen.getByText('2 / 3')).toBeInTheDocument();
  });

  it('deshabilita "anterior" en el primer juego y "siguiente" en el último', () => {
    const { rerender } = render(
      <GameDetailModal
        game={game}
        totalGames={3}
        currentIndex={0}
        onClose={() => {}}
        onPrevious={() => {}}
        onNext={() => {}}
      />,
    );
    expect(screen.getByRole('button', { name: /anterior/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /siguiente juego/i })).not.toBeDisabled();

    rerender(
      <GameDetailModal
        game={game}
        totalGames={3}
        currentIndex={2}
        onClose={() => {}}
        onPrevious={() => {}}
        onNext={() => {}}
      />,
    );
    expect(screen.getByRole('button', { name: /anterior/i })).not.toBeDisabled();
    expect(screen.getByRole('button', { name: /siguiente juego/i })).toBeDisabled();
  });

  it('cierra con Escape y restaura el scroll del body', () => {
    const onClose = vi.fn();
    document.body.style.overflow = 'scroll';
    render(
      <GameDetailModal
        game={game}
        totalGames={1}
        currentIndex={0}
        onClose={onClose}
      />,
    );
    expect(document.body.style.overflow).toBe('hidden');
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('navega con flechas izquierda/derecha', () => {
    const onPrev = vi.fn();
    const onNext = vi.fn();
    render(
      <GameDetailModal
        game={game}
        totalGames={3}
        currentIndex={1}
        onClose={() => {}}
        onPrevious={onPrev}
        onNext={onNext}
      />,
    );
    fireEvent.keyDown(document, { key: 'ArrowLeft' });
    fireEvent.keyDown(document, { key: 'ArrowRight' });
    expect(onPrev).toHaveBeenCalledTimes(1);
    expect(onNext).toHaveBeenCalledTimes(1);
  });

  it('los clics dentro del panel no cierran; "siguiente" solo navega', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const onNext = vi.fn();
    render(
      <GameDetailModal game={game} totalGames={3} currentIndex={0} onClose={onClose} onNext={onNext} />,
    );
    await user.click(screen.getByText(game.description));
    await user.click(screen.getByRole('button', { name: /siguiente juego/i }));
    expect(onNext).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();
  });

  it('Enter sobre el CTA activa el enlace y no cierra el modal', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<GameDetailModal game={game} totalGames={1} currentIndex={0} onClose={onClose} />);
    const link = screen.getByRole('link', { name: /steam/i });
    const onLinkClick = vi.fn((e: Event) => e.preventDefault());
    link.addEventListener('click', onLinkClick);
    link.focus();
    await user.keyboard('{Enter}');
    expect(onLinkClick).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();
  });

  it('cierra con clic en el fondo y con el botón cerrar', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<GameDetailModal game={game} totalGames={1} currentIndex={0} onClose={onClose} />);
    await user.click(screen.getByRole('dialog').parentElement!);
    expect(onClose).toHaveBeenCalledTimes(1);
    await user.click(screen.getByRole('button', { name: /cerrar detalle/i }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('se monta en <body>, fuera del contenedor de la app', () => {
    const { container } = render(
      <GameDetailModal game={game} totalGames={1} currentIndex={0} onClose={() => {}} />,
    );
    expect(container).not.toContainElement(screen.getByRole('dialog'));
  });

  it('explica la afinidad y permite ocultar el juego', async () => {
    const onHide = vi.fn();
    render(
      <GameDetailModal game={game} totalGames={1} currentIndex={0} onClose={() => {}} onHide={onHide} />,
    );
    expect(screen.getByText('35/35')).toBeInTheDocument();
    expect(screen.getByText('7/15')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /ya lo jugué/i }));
    expect(onHide).toHaveBeenCalledWith('played');
  });

  it('muestra el CTA de la tienda', () => {
    render(
      <GameDetailModal
        game={game}
        totalGames={1}
        currentIndex={0}
        onClose={() => {}}
      />,
    );
    const link = screen.getByRole('link', { name: /steam/i });
    expect(link).toHaveAttribute('href', game.store!.url);
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });
});

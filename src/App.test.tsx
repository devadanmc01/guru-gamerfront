import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import App from './App';
import { QUIZ_STEPS } from './components/Quiz';
import * as recommender from './engine/recommender';

vi.mock('gsap', () => ({
  default: {
    fromTo: vi.fn(),
    to: (_target: unknown, vars: { onComplete?: () => void }) => {
      vars.onComplete?.();
    },
    set: vi.fn(),
    context: (setup: () => void) => {
      setup();
      return { revert: vi.fn() };
    },
    registerPlugin: vi.fn(),
    matchMedia: () => ({ add: vi.fn(), revert: vi.fn() }),
  },
}));
vi.mock('gsap/Flip', () => ({ Flip: {} }));

vi.mock('./engine/recommender', { spy: true });

// Mock del canvas de Three para no tocar WebGL en jsdom.
vi.mock('./components/StarfieldCanvas', () => ({
  default: () => null,
}));

describe('<App />', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ data: [], translations: [] }), { status: 200 }),
    ));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('muestra el hero con el CTA de inicio', async () => {
    render(<App />);
    const button = await screen.findByRole('button', { name: /iniciar consulta/i }, { timeout: 3000 });
    expect(button).toBeInTheDocument();
  });

  it('incluye un skip link al contenido principal', () => {
    render(<App />);
    const link = screen.getByRole('link', { name: /saltar al contenido/i });
    expect(link).toHaveAttribute('href', '#main-content');
  });

  it('marca el main con id="main-content"', () => {
    render(<App />);
    expect(screen.getByRole('main')).toHaveAttribute('id', 'main-content');
  });

  it('aria-busy=false en la pantalla de quiz', async () => {
    render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: /iniciar consulta/i }));
    await screen.findByText('¿En qué plataforma juegas?');
    expect(screen.getByRole('main')).toHaveAttribute('aria-busy', 'false');
  });

  it('el botón start transiciona al quiz con el primer paso', async () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /iniciar consulta/i }));
    await waitFor(() => {
      expect(screen.getByText('¿En qué plataforma juegas?')).toBeInTheDocument();
    });
  });

  it('una sola pulsación numérica avanza, y el último paso busca con la respuesta final', async () => {
    const spy = vi.spyOn(recommender, 'getRecommendations');
    render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: /iniciar consulta/i }));

    for (const step of QUIZ_STEPS.slice(0, -1)) {
      await screen.findByText(step.question);
      fireEvent.keyDown(document, { key: '1' });
    }
    // Último paso: cambia de opinión (clic en la 1ª, tecla para la 3ª).
    await screen.findByText(QUIZ_STEPS.at(-1)!.question);
    fireEvent.click(screen.getAllByRole('radio')[0]!);
    fireEvent.keyDown(document, { key: '3' });

    await waitFor(() => expect(spy).toHaveBeenCalled());
    expect(spy.mock.calls[0]![0]).toEqual({
      platform: 'pc',
      rhythm: 'narrative',
      time: 'quick',
      mood: 'energetic',
      experience: 'hardcore',
    });
    spy.mockRestore();
  });
});

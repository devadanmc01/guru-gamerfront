import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import QuizStep from './QuizStep';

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
vi.mock('gsap/Flip', () => ({ Flip: {} }));

const baseProps = {
  step: 1,
  total: 5,
  label: 'PASO 01: PLATAFORMA',
  question: '¿En qué plataforma juegas?',
  options: [
    { id: 'pc', icon: <span>🖥</span>, title: 'PC', description: 'Para PC' },
    { id: 'ps', icon: <span>🎮</span>, title: 'PlayStation', description: 'Sony' },
  ],
  selectedId: null as string | null,
  onSelect: vi.fn(),
  onNext: vi.fn(),
  onBack: vi.fn(),
};

describe('<QuizStep />', () => {
  it('muestra la pregunta y el label del paso', () => {
    render(<QuizStep {...baseProps} />);
    expect(screen.getByText('¿En qué plataforma juegas?')).toBeInTheDocument();
    expect(screen.getByText('// PASO 01: PLATAFORMA')).toBeInTheDocument();
  });

  it('renderiza todas las opciones con role=radio', () => {
    render(<QuizStep {...baseProps} />);
    const radios = screen.getAllByRole('radio');
    expect(radios).toHaveLength(2);
    expect(radios[0]).toHaveAttribute('aria-checked', 'false');
  });

  it('marca la opción seleccionada con aria-checked=true', () => {
    render(<QuizStep {...baseProps} selectedId="ps" />);
    const radios = screen.getAllByRole('radio');
    expect(radios[1]).toHaveAttribute('aria-checked', 'true');
    expect(radios[0]).toHaveAttribute('aria-checked', 'false');
  });

  it('asocia la descripción vía aria-describedby', () => {
    render(<QuizStep {...baseProps} />);
    expect(screen.getByRole('radio', { name: 'PC' })).toHaveAttribute('aria-describedby', 'desc-pc');
    expect(screen.getByText('Para PC')).toHaveAttribute('id', 'desc-pc');
  });

  it('llama a onSelect al hacer click en una opción', () => {
    const onSelect = vi.fn();
    render(<QuizStep {...baseProps} onSelect={onSelect} />);
    fireEvent.click(screen.getByRole('radio', { name: 'PC' }));
    expect(onSelect).toHaveBeenCalledWith('pc');
  });

  it('deshabilita el botón "Siguiente" si no hay opción seleccionada', () => {
    render(<QuizStep {...baseProps} />);
    const next = screen.getByRole('button', { name: /siguiente/i });
    expect(next).toBeDisabled();
  });

  it('habilita el botón "Siguiente" cuando hay selección', () => {
    render(<QuizStep {...baseProps} selectedId="pc" />);
    const next = screen.getByRole('button', { name: /siguiente/i });
    expect(next).not.toBeDisabled();
  });

  it('muestra "Analizar" en el último paso', () => {
    render(<QuizStep {...baseProps} step={5} selectedId="pc" />);
    expect(screen.getByRole('button', { name: /analizar/i })).toBeInTheDocument();
  });

  it('la ProgressBar expone role=progressbar con valores correctos', () => {
    render(<QuizStep {...baseProps} step={3} total={5} label="Ritmo" />);
    const bar = screen.getByRole('progressbar');
    expect(bar).toHaveAttribute('aria-valuenow', '3');
    expect(bar).toHaveAttribute('aria-valuemax', '5');
    expect(bar).toHaveAttribute('aria-valuetext', 'Paso 3 de 5: Ritmo');
  });

  describe('atajos de teclado', () => {
    it('tecla 1 selecciona la primera opción', () => {
      const onSelect = vi.fn();
      const onNext = vi.fn();
      render(<QuizStep {...baseProps} onSelect={onSelect} onNext={onNext} />);
      fireEvent.keyDown(document, { key: '1' });
      expect(onSelect).toHaveBeenCalledWith('pc');
    });

    it('tecla 2 selecciona la segunda opción', () => {
      const onSelect = vi.fn();
      render(<QuizStep {...baseProps} onSelect={onSelect} />);
      fireEvent.keyDown(document, { key: '2' });
      expect(onSelect).toHaveBeenCalledWith('ps');
    });

    it('tecla mayor que las opciones no hace nada', () => {
      const onSelect = vi.fn();
      render(<QuizStep {...baseProps} onSelect={onSelect} />);
      fireEvent.keyDown(document, { key: '9' });
      expect(onSelect).not.toHaveBeenCalled();
    });

    it('Enter avanza cuando hay selección', () => {
      const onNext = vi.fn();
      render(<QuizStep {...baseProps} selectedId="pc" onNext={onNext} />);
      fireEvent.keyDown(document, { key: 'Enter' });
      expect(onNext).toHaveBeenCalledTimes(1);
    });

    it('Enter NO avanza sin selección', () => {
      const onNext = vi.fn();
      render(<QuizStep {...baseProps} onNext={onNext} />);
      fireEvent.keyDown(document, { key: 'Enter' });
      expect(onNext).not.toHaveBeenCalled();
    });

    it('tecla 0 llama a onBack', () => {
      const onBack = vi.fn();
      render(<QuizStep {...baseProps} onBack={onBack} />);
      fireEvent.keyDown(document, { key: '0' });
      expect(onBack).toHaveBeenCalled();
    });

    it('muestra el hint de atajos en el footer', () => {
      render(<QuizStep {...baseProps} />);
      expect(screen.getByText(/1-4.*seleccionar/)).toBeInTheDocument();
    });
  });
});

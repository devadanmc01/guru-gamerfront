import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Quiz, QUIZ_STEPS } from './Quiz';

vi.mock('gsap', () => {
  const ctx = (setup: () => void) => {
    setup();
    return { revert: vi.fn() };
  };
  return {
    default: {
      fromTo: vi.fn(),
      to: vi.fn(() => ({ kill: vi.fn() })),
      set: vi.fn(),
      context: ctx,
      registerPlugin: vi.fn(),
      matchMedia: () => ({ add: vi.fn(), revert: vi.fn() }),
    },
  };
});

function renderQuiz(
  step = 0,
  selectedId: string | null = null,
  onSelect = vi.fn(),
  onNext = vi.fn(),
  onBack = vi.fn(),
) {
  return render(
    <Quiz.Provider
      step={step}
      total={QUIZ_STEPS.length}
      selectedId={selectedId}
      onSelect={onSelect}
      onNext={onNext}
      onBack={onBack}
    >
      <Quiz.Frame>
        <Quiz.Progress />
        <Quiz.Header />
        <Quiz.Options />
        <Quiz.Controls />
      </Quiz.Frame>
    </Quiz.Provider>,
  );
}

describe('<Quiz />', () => {
  it('lanza error si se usa sin Provider', () => {
    // Silenciamos el error de consola esperado.
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<Quiz.Options />)).toThrow(/useQuiz/);
    spy.mockRestore();
  });

  it('muestra la pregunta y el label del step actual', () => {
    renderQuiz();
    expect(screen.getByText('¿En qué plataforma juegas?')).toBeInTheDocument();
    expect(screen.getByText('// PASO 01: PLATAFORMA')).toBeInTheDocument();
  });

  it('renderiza todas las opciones con role=radio', () => {
    renderQuiz();
    const radios = screen.getAllByRole('radio');
    expect(radios).toHaveLength(5); // platform tiene 5 opciones
  });

  it('marca la opción seleccionada con aria-checked=true', () => {
    renderQuiz(0, 'playstation');
    const radios = screen.getAllByRole('radio');
    expect(radios[1]).toHaveAttribute('aria-checked', 'true');
    expect(radios[0]).toHaveAttribute('aria-checked', 'false');
  });

  it('asocia la descripción vía aria-describedby', () => {
    renderQuiz();
    const pcRadio = screen.getByRole('radio', { name: 'PC' });
    expect(pcRadio).toHaveAttribute('aria-describedby', 'desc-pc');
    const desc = document.getElementById('desc-pc');
    expect(desc).toBeInTheDocument();
    expect(desc?.textContent).toMatch(/PC/);
  });

  it('llama a onSelect al hacer click en una opción', () => {
    const onSelect = vi.fn();
    renderQuiz(0, null, onSelect);
    fireEvent.click(screen.getByRole('radio', { name: 'PC' }));
    expect(onSelect).toHaveBeenCalledWith('pc');
  });

  it('deshabilita el botón "Siguiente" si no hay opción seleccionada', () => {
    renderQuiz();
    const next = screen.getByRole('button', { name: /siguiente/i });
    expect(next).toBeDisabled();
  });

  it('habilita el botón "Siguiente" cuando hay selección', () => {
    renderQuiz(0, 'pc');
    const next = screen.getByRole('button', { name: /siguiente/i });
    expect(next).not.toBeDisabled();
  });

  it('muestra "Analizar" en el último paso', () => {
    renderQuiz(4, 'any');
    expect(screen.getByRole('button', { name: /analizar/i })).toBeInTheDocument();
  });

  it('el foco va a la pregunta y "Atrás" queda fuera del progressbar', () => {
    renderQuiz(1);
    expect(screen.getByRole('heading', { level: 2 })).toHaveFocus();
    expect(screen.getByRole('progressbar').querySelector('button')).toBeNull();
  });

  it('la ProgressBar expone role=progressbar con aria-valuetext', () => {
    renderQuiz(2, null, vi.fn(), vi.fn(), vi.fn());
    const bar = screen.getByRole('progressbar');
    expect(bar).toHaveAttribute('aria-valuenow', '3');
    expect(bar).toHaveAttribute('aria-valuemax', '5');
    expect(bar.getAttribute('aria-valuetext')).toMatch(/Paso 3/);
  });

  describe('atajos de teclado', () => {
    it('tecla 1 selecciona la primera opción', () => {
      const onSelect = vi.fn();
      const onNext = vi.fn();
      renderQuiz(0, null, onSelect, onNext);
      fireEvent.keyDown(document, { key: '1' });
      expect(onSelect).toHaveBeenCalledWith('pc');
    });

    it('tecla mayor que las opciones no hace nada', () => {
      const onSelect = vi.fn();
      renderQuiz(0, null, onSelect);
      fireEvent.keyDown(document, { key: '9' });
      expect(onSelect).not.toHaveBeenCalled();
    });

    it('Enter avanza cuando hay selección', () => {
      const onNext = vi.fn();
      renderQuiz(0, 'pc', vi.fn(), onNext);
      fireEvent.keyDown(document, { key: 'Enter' });
      expect(onNext).toHaveBeenCalledTimes(1);
    });

    it('Enter NO avanza sin selección', () => {
      const onNext = vi.fn();
      renderQuiz(0, null, vi.fn(), onNext);
      fireEvent.keyDown(document, { key: 'Enter' });
      expect(onNext).not.toHaveBeenCalled();
    });

    it('Enter con el foco en "Atrás" vuelve en lugar de avanzar', async () => {
      const onNext = vi.fn();
      const onBack = vi.fn();
      renderQuiz(1, 'action', vi.fn(), onNext, onBack);
      screen.getByRole('button', { name: /volver al paso 1/i }).focus();
      await userEvent.keyboard('{Enter}');
      expect(onBack).toHaveBeenCalledTimes(1);
      expect(onNext).not.toHaveBeenCalled();
    });

    it('Enter sobre otra opción la selecciona; sobre la ya marcada avanza', async () => {
      const onSelect = vi.fn();
      const onNext = vi.fn();
      renderQuiz(0, 'pc', onSelect, onNext);
      screen.getByRole('radio', { name: 'Xbox' }).focus();
      await userEvent.keyboard('{Enter}');
      expect(onSelect).toHaveBeenCalledWith('xbox');
      expect(onNext).not.toHaveBeenCalled();

      screen.getByRole('radio', { name: 'PC' }).focus();
      await userEvent.keyboard('{Enter}');
      expect(onNext).toHaveBeenCalledTimes(1);
    });

    it('ignora la autorrepetición y los atajos del navegador (Ctrl+1)', () => {
      const onSelect = vi.fn();
      renderQuiz(0, null, onSelect);
      fireEvent.keyDown(document, { key: '1', repeat: true });
      fireEvent.keyDown(document, { key: '1', ctrlKey: true });
      expect(onSelect).not.toHaveBeenCalled();
    });

    it('las flechas mueven la selección y el foco, dando la vuelta', async () => {
      const onSelect = vi.fn();
      renderQuiz(0, 'pc', onSelect);
      const radios = screen.getAllByRole('radio');
      expect(radios.map((r) => r.tabIndex)).toEqual([0, -1, -1, -1, -1]);
      radios[0]!.focus();
      await userEvent.keyboard('{ArrowLeft}');
      expect(onSelect).toHaveBeenCalledWith('mobile');
      expect(radios[4]).toHaveFocus();
    });

    it('tecla 0 llama a onBack', () => {
      const onBack = vi.fn();
      renderQuiz(0, null, vi.fn(), vi.fn(), onBack);
      fireEvent.keyDown(document, { key: '0' });
      expect(onBack).toHaveBeenCalled();
    });

    it('muestra el hint de atajos en el footer', () => {
      renderQuiz();
      expect(screen.getByText(/1-5.*seleccionar/)).toBeInTheDocument();
    });
  });
});

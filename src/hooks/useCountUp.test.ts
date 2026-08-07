import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook } from '@testing-library/react';

vi.mock('gsap', () => {
  return {
    default: {
      to: vi.fn(),
      registerPlugin: vi.fn(),
    },
  };
});
vi.mock('gsap/Flip', () => ({ Flip: {} }));

import { useCountUp } from './useCountUp';
import gsap from 'gsap';

const mockedTo = vi.mocked(gsap.to);

describe('useCountUp', () => {
  const originalMatchMedia = window.matchMedia;

  beforeEach(() => {
    mockedTo.mockReturnValue({ kill: vi.fn() } as never);
  });

  afterEach(() => {
    mockedTo.mockReset();
    // Restaurar matchMedia por si un test lo mockeó.
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: originalMatchMedia,
    });
  });

  it('devuelve 0 inicialmente', () => {
    const { result } = renderHook(() => useCountUp(100));
    expect(result.current).toBe(0);
  });

  it('crea un tween con snap: 1 y el target', () => {
    renderHook(() => useCountUp(75, { duration: 1.5, delay: 0.2 }));
    expect(mockedTo).toHaveBeenCalledTimes(1);
    const call = mockedTo.mock.calls[0]!;
    const vars = call[1] as { snap: object; ease: string; duration: number; delay: number; onUpdate: () => void };
    expect(vars.duration).toBe(1.5);
    expect(vars.delay).toBe(0.2);
    expect(vars.snap).toEqual({ val: 1 });
    expect(vars.ease).toBe('power3.out');
    expect(typeof vars.onUpdate).toBe('function');
  });

  it('salta al target si reducedMotion está activo', () => {
    const matchMediaMock = vi.fn().mockReturnValue({
      matches: true,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    });
    Object.defineProperty(window, 'matchMedia', { writable: true, value: matchMediaMock });

    const { result } = renderHook(() => useCountUp(88));
    expect(result.current).toBe(88);
    expect(mockedTo).not.toHaveBeenCalled();
  });

  it('captura onUpdate y lo expone para testearlo', () => {
    let capturedOnUpdate: (() => void) | undefined;
    mockedTo.mockImplementation((_t, vars: { onUpdate?: () => void }) => {
      capturedOnUpdate = vars.onUpdate;
      return { kill: vi.fn() } as never;
    });
    renderHook(() => useCountUp(60));
    expect(capturedOnUpdate).toBeDefined();
    expect(typeof capturedOnUpdate).toBe('function');
  });
});

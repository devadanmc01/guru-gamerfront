import { useEffect, useState } from 'react';
import gsap from 'gsap';
import { usePrefersReducedMotion } from '../lib/motion';

interface UseCountUpOptions {
  duration?: number;
  delay?: number;
}

/**
 * Anima un número de 0 al `target` con easing `power3.out`.
 * Implementado con `gsap.to({ snap: 1 })` para redondeo automático y
 * cleanup garantizado. Si el usuario prefiere reducir movimiento, salta
 * al valor final.
 */
export function useCountUp(target: number, options: UseCountUpOptions = {}): number {
  const { duration = 1, delay = 0 } = options;
  const reducedMotion = usePrefersReducedMotion();
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (reducedMotion) {
      setValue(target);
      return;
    }
    const state = { val: 0 };
    const tween = gsap.to(state, {
      val: target,
      duration,
      delay,
      ease: 'power3.out',
      snap: { val: 1 },
      onUpdate: () => setValue(state.val),
    });
    return () => {
      tween.kill();
    };
  }, [target, duration, delay, reducedMotion]);

  return value;
}

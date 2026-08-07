import { useEffect, type RefObject } from 'react';
import gsap from 'gsap';

/**
 * Hook minimalista que envuelve `gsap.context(callback, scope)` y se
 * asegura de hacer `ctx.revert()` en el cleanup. Útil para componentes
 * que no quieran (o puedan) instalar `@gsap/react`.
 */
export function useGsapContext(
  setup: (ctx: gsap.Context) => void,
  scope?: RefObject<HTMLElement | null>,
  deps: ReadonlyArray<unknown> = [],
): void {
  useEffect(() => {
    const ctx = gsap.context(setup, scope?.current ?? undefined);
    return () => ctx.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

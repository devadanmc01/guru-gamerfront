/**
 * Devuelve true si el usuario ha activado "reducir movimiento"
 * en las preferencias de su sistema operativo.
 */
export const prefersReducedMotion = (): boolean =>
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

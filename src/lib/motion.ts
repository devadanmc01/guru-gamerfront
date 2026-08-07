import gsap from 'gsap';
import { Flip } from 'gsap/Flip';
import { useEffect, useState } from 'react';

// Registro centralizado de plugins. Es idempotente.
gsap.registerPlugin(Flip);

/**
 * Easing tokens. Centralizar los strings de easing hace que cambiar la
 * "personalidad" de las animaciones sea de un solo sitio.
 */
export const EASE = {
  enter: 'power2.out',
  exit: 'power2.in',
  inOut: 'power2.inOut',
  enterStrong: 'expo.out',
  exitStrong: 'expo.in',
  snap: 'power3.out',
  pop: 'back.out(1.4)',
  spring: 'elastic.out(1, 0.5)',
} as const;

/**
 * Devuelve `true` si el usuario ha activado "reducir movimiento" en su SO.
 * Solo cliente — durante SSR se asume `false`.
 */
export const prefersReducedMotion = (): boolean =>
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Versión reactiva de `prefersReducedMotion`. Re-renderiza el componente
 * si la preferencia cambia en tiempo de ejecución (cambio en ajustes del OS).
 */
export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(prefersReducedMotion);
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReduced(mql.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);
  return reduced;
}

/**
 * Media queries centralizadas para `gsap.matchMedia()`. Se exporta el
 * objeto para que matchMedia y usePrefersReducedMotion usen las mismas
 * condiciones.
 */
export const MEDIA_QUERIES = {
  reduceMotion: '(prefers-reduced-motion: reduce)',
  desktop: '(min-width: 768px)',
  mobile: '(max-width: 767px)',
} as const;

/**
 * Devuelve un `gsap.matchMedia()` configurado con las queries del proyecto.
 * Útil para tests y para usar en componentes que quieran un matchMedia
 * compartido (en lugar de crear uno por componente).
 *
 * Llamar `mm.revert()` al desmontar.
 */
export function createMatchMedia() {
  return gsap.matchMedia();
}


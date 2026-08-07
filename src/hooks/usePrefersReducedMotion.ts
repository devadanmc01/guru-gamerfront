/**
 * Re-export desde `src/lib/motion.ts` para mantener compatibilidad con
 * imports existentes. La implementación canónica vive en `lib/motion.ts`
 * junto a los easing tokens y matchMedia.
 */
export { usePrefersReducedMotion } from '../lib/motion';

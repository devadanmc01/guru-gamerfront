/**
 * Une clases condicionales en un solo string. Acepta strings, booleanos,
 * null y undefined. Reemplaza al ternario anidado en className.
 *
 * @example
 *   cn('base', isActive && 'active', isDisabled ? 'opacity-50' : null)
 */
export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}

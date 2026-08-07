/**
 * Logger centralizado. En producción silencia todo lo que no sea `error`.
 * Mantiene la API mínima (`info`, `warn`, `error`) para que migrar
 * luego a un logger real (Sentry, LogRocket…) sea de 1 línea.
 */
const isProd = import.meta.env.PROD;

export const logger = {
  info: (...args: unknown[]): void => {
    if (!isProd) console.info('[GuruGamer]', ...args);
  },
  warn: (...args: unknown[]): void => {
    if (!isProd) console.warn('[GuruGamer]', ...args);
  },
  error: (...args: unknown[]): void => {
    console.error('[GuruGamer]', ...args);
  },
};

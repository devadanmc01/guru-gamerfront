/**
 * Extrae la URL de imagen de IGDB embebida dentro de un `coverGradient`
 * generado por el motor (ver `engine/recommender.ts`). Devuelve `null` si
 * el juego viene del fallback local (gradiente puro sin `url(...)`).
 */
const IGDB_URL_RE = /url\((https:\/\/images\.igdb\.com\/[^)]+)\)/;

export function extractIgdbImageUrl(coverGradient: string): string | null {
  const match = IGDB_URL_RE.exec(coverGradient);
  return match ? match[1] : null;
}

// ============================================================================
// Cliente del endpoint /api/translate del CMS (guru-gamer-cms).
// El CMS cachea en MongoDB; aquí solo hacemos una llamada batch y devolvemos
// un Map<original, translated>. Si la red falla, devolvemos Map vacío y el
// caller degrada mostrando el texto original.
// ============================================================================

import { logger } from '../lib/logger';

const API_BASE: string = import.meta.env.VITE_API_BASE_URL ?? '';
const TRANSLATE_URL = `${API_BASE}/api/translate`;
const TIMEOUT_MS = 6000;

export interface TranslationPair {
  original: string;
  translated: string;
}

/**
 * Llama a POST /api/translate con un batch de textos y devuelve un Map
 * `original → translated`. Textos duplicados en la entrada se deduplican
 * antes de salir. Si la llamada falla, devuelve un Map vacío (no lanza).
 */
export async function translateBatch(
  texts: string[],
  langpair = 'en|es',
): Promise<Map<string, string>> {
  const unique = [...new Set(texts.map((t) => t.trim()).filter((t) => t.length > 0))];
  if (unique.length === 0) return new Map();

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const response = await fetch(TRANSLATE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ texts: unique, langpair }),
      signal: controller.signal,
    });

    if (!response.ok) {
      logger.warn('translate HTTP', response.status);
      return new Map();
    }

    const json = (await response.json()) as { translations?: TranslationPair[] };
    const map = new Map<string, string>();
    for (const pair of json.translations ?? []) {
      if (typeof pair.original === 'string' && typeof pair.translated === 'string') {
        map.set(pair.original, pair.translated);
      }
    }
    return map;
  } catch (error) {
    if ((error as Error).name !== 'AbortError') {
      logger.warn('translate request failed:', error);
    }
    return new Map();
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Aplica un Map<original, translated> a una lista de juegos: reemplaza
 * `description` y cada entrada de `tags` por su versión traducida cuando
 * exista en el mapa. Si no hay traducción, deja el texto original.
 * Los juegos del fallback local (source === 'local') no se tocan porque
 * sus descripciones ya están en español.
 */
export function applyTranslations<T extends { description: string; tags: string[]; source: string }>(
  games: T[],
  translations: Map<string, string>,
): T[] {
  if (translations.size === 0) return games;
  return games.map((game) => {
    if (game.source !== 'igdb') return game;
    const description = translations.get(game.description) ?? game.description;
    const tags = game.tags.map((tag) => translations.get(tag) ?? tag);
    return { ...game, description, tags };
  });
}

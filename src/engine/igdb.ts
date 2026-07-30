// ============================================================================
// CAPA DE ACCESO A LA API IGDB (a través del CMS proxy)
// ============================================================================
// El CMS (guru-gamer-cms) expone un proxy genérico APICALYPSE:
//   POST /api/igdb/query  { endpoint: 'games', query: '<APICALYPSE>' }
//   → { data: IgdbGame[] }
//
// En desarrollo, Vite proxifica '/api' → http://localhost:3000 (ver
// vite.config.ts), evitando problemas de CORS. En producción, definir
// VITE_API_BASE_URL con el origen del CMS.
// ============================================================================

const API_BASE: string = import.meta.env.VITE_API_BASE_URL ?? '';
const QUERY_URL = `${API_BASE}/api/igdb/query`;
const TIMEOUT_MS = 8000;

export interface IgdbCover {
  id: number;
  image_id: string;
}

export interface IgdbNamedRef {
  id: number;
  name: string;
}

export interface IgdbGame {
  id: number;
  name: string;
  slug: string;
  summary?: string;
  storyline?: string;
  rating?: number;
  total_rating?: number;
  rating_count?: number;
  first_release_date?: number;
  cover?: IgdbCover;
  platforms?: IgdbNamedRef[];
  genres?: IgdbNamedRef[];
  themes?: IgdbNamedRef[];
}

interface IgdbQueryResponse {
  data?: IgdbGame[];
  error?: string;
}

/**
 * Ejecuta una consulta APICALYPSE contra el endpoint `games` de IGDB
 * a través del proxy del CMS. Lanza error si la red o el backend fallan.
 */
export async function queryIgdbGames(apicalypse: string): Promise<IgdbGame[]> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const response = await fetch(QUERY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ endpoint: 'games', query: apicalypse }),
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`IGDB query failed with status ${response.status}`);
    }

    const json = (await response.json()) as IgdbQueryResponse;
    return Array.isArray(json.data) ? json.data : [];
  } finally {
    clearTimeout(timeout);
  }
}

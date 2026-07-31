import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { translateBatch, applyTranslations } from './translate';

describe('translateBatch', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('envía un batch al endpoint y devuelve Map original→traducido', async () => {
    vi.mocked(fetch).mockResolvedValue(
      new Response(
        JSON.stringify({
          translations: [
            { original: 'Rip and tear.', translated: 'Desgarrar y destrozar.' },
            { original: 'FPS', translated: 'FPS' },
          ],
        }),
        { status: 200 },
      ),
    );

    const result = await translateBatch(['Rip and tear.', 'FPS']);

    expect(result.get('Rip and tear.')).toBe('Desgarrar y destrozar.');
    expect(result.get('FPS')).toBe('FPS');
    expect(result.size).toBe(2);
  });

  it('deduplica textos repetidos antes de llamar a fetch', async () => {
    vi.mocked(fetch).mockResolvedValue(
      new Response(JSON.stringify({ translations: [{ original: 'Hello', translated: 'Hola' }] }), {
        status: 200,
      }),
    );

    await translateBatch(['Hello', 'Hello', '  Hello  ', '']);

    const body = JSON.parse(vi.mocked(fetch).mock.calls[0][1]?.body as string);
    expect(body.texts).toEqual(['Hello']);
  });

  it('devuelve Map vacío si el backend responde con error HTTP', async () => {
    vi.mocked(fetch).mockResolvedValue(new Response('boom', { status: 500 }));
    const result = await translateBatch(['Hello']);
    expect(result.size).toBe(0);
  });

  it('devuelve Map vacío si fetch rechaza (red caída)', async () => {
    vi.mocked(fetch).mockRejectedValue(new Error('network down'));
    const result = await translateBatch(['Hello']);
    expect(result.size).toBe(0);
  });

  it('devuelve Map vacío si la llamada es abortada por timeout', async () => {
    vi.mocked(fetch).mockImplementation(
      () =>
        new Promise((_resolve, reject) => {
          setTimeout(() => reject(new DOMException('aborted', 'AbortError')), 100);
        }),
    );
    const result = await translateBatch(['Hello']);
    expect(result.size).toBe(0);
  });

  it('no llama a fetch si la lista está vacía', async () => {
    const result = await translateBatch([]);
    expect(vi.mocked(fetch)).not.toHaveBeenCalled();
    expect(result.size).toBe(0);
  });
});

describe('applyTranslations', () => {
  const gameIgdb = {
    id: '1',
    description: 'Rip and tear.',
    tags: ['FPS', 'Action'],
    source: 'igdb',
  };
  const gameLocal = {
    id: '2',
    description: 'Alguna descripción en español',
    tags: ['Indie'],
    source: 'local',
  };

  it('reemplaza description y tags cuando source es igdb', () => {
    const map = new Map<string, string>([
      ['Rip and tear.', 'Desgarrar y destrozar.'],
      ['FPS', 'FPS'],
      ['Action', 'Acción'],
    ]);
    const result = applyTranslations([gameIgdb, gameLocal], map);
    expect(result[0].description).toBe('Desgarrar y destrozar.');
    expect(result[0].tags).toEqual(['FPS', 'Acción']);
  });

  it('no toca juegos del fallback local', () => {
    const map = new Map<string, string>([
      ['Alguna descripción en español', 'NO_DEBERÍA_APLICARSE'],
    ]);
    const result = applyTranslations([gameLocal], map);
    expect(result[0].description).toBe('Alguna descripción en español');
  });

  it('deja el texto original si no hay traducción en el mapa', () => {
    const result = applyTranslations([gameIgdb], new Map());
    expect(result[0].description).toBe('Rip and tear.');
    expect(result[0].tags).toEqual(['FPS', 'Action']);
  });

  it('devuelve la misma referencia si el mapa está vacío', () => {
    const games = [gameIgdb];
    const result = applyTranslations(games, new Map());
    expect(result).toBe(games);
  });
});

import type { QuizAnswers } from './recommender';
import type { StoreUrls } from './igdb';

export interface StoreLink {
  name: string;
  url: string;
}

const PC_STORES: ReadonlyArray<[host: string, name: string]> = [
  ['steampowered.com', 'Steam'],
  ['gog.com', 'GOG'],
  ['epicgames.com', 'Epic Games'],
  ['itch.io', 'itch.io'],
];

/** Tiendas con enlace de búsqueda, por si no tenemos la ficha exacta del juego. */
const STORES = {
  playstation: { name: 'PlayStation Store', search: 'https://store.playstation.com/es-es/search/' },
  xbox: { name: 'Xbox', search: 'https://www.xbox.com/es-ES/Search/Results?q=' },
  nintendo: { name: 'Nintendo', search: 'https://www.nintendo.com/es-es/Buscar/Buscar-299117.html?q=' },
  android: { name: 'Google Play', search: 'https://play.google.com/store/search?c=apps&q=' },
  ios: { name: 'App Store', search: 'https://apps.apple.com/es/iphone/search?term=' },
} as const;

const isAppleMobile = (): boolean =>
  typeof navigator !== 'undefined' && /iPhone|iPad|iPod/.test(navigator.userAgent);

/** Enlace a la tienda de la plataforma elegida, o null si no hay ninguno fiable. */
export function getStoreLink(
  game: { title: string; platforms: string[] },
  platform: QuizAnswers['platform'],
  urls: StoreUrls = {},
  preferApple = isAppleMobile(),
): StoreLink | null {
  if (platform === 'pc') {
    const url = urls.pc;
    if (!url) return null;
    return { name: PC_STORES.find(([host]) => url.includes(host))?.[1] ?? 'la tienda', url };
  }

  let key: keyof typeof STORES;
  if (platform === 'mobile') {
    const order = preferApple ? (['ios', 'android'] as const) : (['android', 'ios'] as const);
    const isAvailable = (k: 'ios' | 'android') =>
      game.platforms.includes(k === 'ios' ? 'iOS' : 'Android');
    key = order.find(isAvailable) ?? order[0];
  } else {
    key = platform;
  }

  const { name, search } = STORES[key];
  return { name, url: urls[key] ?? `${search}${encodeURIComponent(game.title)}` };
}

import { describe, expect, it } from 'vitest';
import { getStoreLink } from './stores';

const game = { title: 'Journey & Co', platforms: ['PC', 'PS4', 'iOS'] };

describe('getStoreLink', () => {
  it('usa la ficha exacta si existe', () => {
    const url = 'https://store.playstation.com/en-us/concept/1';
    expect(getStoreLink(game, 'playstation', { playstation: url })).toEqual({
      name: 'PlayStation Store',
      url,
    });
  });

  it('si no, busca el título en la tienda', () => {
    expect(getStoreLink(game, 'xbox')?.url).toMatch(/xbox.*q=Journey%20%26%20Co$/);
  });

  it('en PC solo enlaza si hay ficha', () => {
    expect(getStoreLink(game, 'pc')).toBeNull();
    expect(getStoreLink(game, 'pc', { pc: 'https://www.gog.com/game/x' })?.name).toBe('GOG');
  });

  it('en móvil elige la tienda del dispositivo, si el juego está en ella', () => {
    const both = { ...game, platforms: ['iOS', 'Android'] };
    expect(getStoreLink(both, 'mobile', {}, true)?.name).toBe('App Store');
    expect(getStoreLink(both, 'mobile', {}, false)?.name).toBe('Google Play');
    expect(getStoreLink(game, 'mobile', {}, false)?.name).toBe('App Store');
  });
});

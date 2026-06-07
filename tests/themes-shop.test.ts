import { describe, it, expect } from 'vitest';
import { THEME_LIST, getTheme } from '../src/data/themes/registry';
import { themeShop, getShopItem, shipEmoji, defaultShipId } from '../src/data/shop';

describe('tienda por tema', () => {
  for (const theme of THEME_LIST) {
    it(`${theme.name}: 4 barcos y 4 mascotas con prefijo de tema`, () => {
      const items = themeShop(theme);
      expect(items.filter((i) => i.kind === 'ship')).toHaveLength(4);
      expect(items.filter((i) => i.kind === 'pet')).toHaveLength(4);
      for (const item of items) expect(item.id.startsWith(`${theme.id}/`)).toBe(true);
    });

    it(`${theme.name}: hay un barco gratis por defecto`, () => {
      const free = themeShop(theme).find((i) => i.kind === 'ship' && i.price === 0);
      expect(free).toBeDefined();
      expect(defaultShipId(theme)).toBe(free!.id);
    });
  }

  it('getShopItem resuelve por id dentro del tema', () => {
    const t = getTheme('space');
    expect(getShopItem(t, 'space/pet-robot')?.emoji).toBe('🤖');
    expect(getShopItem(t, 'inexistente')).toBeUndefined();
  });

  it('shipEmoji cae al barco por defecto si el id no existe', () => {
    const t = getTheme('nature');
    expect(shipEmoji(t, 'nature/ship-speed')).toBe('🦋');
    expect(shipEmoji(t, 'desconocido')).toBe('🍃');
  });
});

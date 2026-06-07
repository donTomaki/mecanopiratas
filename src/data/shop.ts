import type { Theme, ShopItem } from './themes/types';

export type { ShopItem } from './themes/types';

export function themeShop(theme: Theme): ShopItem[] {
  return theme.shop;
}

export function getShopItem(theme: Theme, id: string): ShopItem | undefined {
  return theme.shop.find((item) => item.id === id);
}

/** Id del barco gratuito (precio 0) del tema. */
export function defaultShipId(theme: Theme): string {
  const free = theme.shop.find((i) => i.kind === 'ship' && i.price === 0);
  return free?.id ?? theme.shop[0].id;
}

export function shipEmoji(theme: Theme, shipId: string): string {
  return getShopItem(theme, shipId)?.emoji ?? getShopItem(theme, defaultShipId(theme))?.emoji ?? '⛵';
}

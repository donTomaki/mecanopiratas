export interface ShopItem {
  id: string;
  kind: 'ship' | 'pet';
  emoji: string;
  name: string;
  price: number;
}

export const SHOP_ITEMS: ShopItem[] = [
  { id: 'ship-classic', kind: 'ship', emoji: '⛵', name: 'Velero clásico', price: 0 },
  { id: 'ship-speed', kind: 'ship', emoji: '🚤', name: 'Lancha veloz', price: 50 },
  { id: 'ship-ferry', kind: 'ship', emoji: '⛴️', name: 'Gran ferry', price: 120 },
  { id: 'ship-galleon', kind: 'ship', emoji: '🚢', name: 'Galeón real', price: 250 },
  { id: 'pet-parrot', kind: 'pet', emoji: '🦜', name: 'Loro parlanchín', price: 40 },
  { id: 'pet-monkey', kind: 'pet', emoji: '🐒', name: 'Mono travieso', price: 80 },
  { id: 'pet-turtle', kind: 'pet', emoji: '🐢', name: 'Tortuga sabia', price: 120 },
  { id: 'pet-dragon', kind: 'pet', emoji: '🐉', name: 'Dragón legendario', price: 300 },
];

export function getShopItem(id: string): ShopItem | undefined {
  return SHOP_ITEMS.find((item) => item.id === id);
}

export function shipEmoji(shipId: string): string {
  return getShopItem(shipId)?.emoji ?? '⛵';
}

import type { Ctx } from '../app';
import { SHOP_ITEMS, type ShopItem } from '../data/shop';
import { sfx } from '../services/audio';
import { el, header } from '../ui/components';

export function renderShop(root: HTMLElement, ctx: Ctx): void {
  const profile = ctx.state.profile!;
  root.appendChild(header(profile, ctx));

  const screen = el('div');
  screen.appendChild(el('h2', '', '🛒 Mercado Pirata'));
  screen.appendChild(el('p', '', 'Gasta tus doblones en barcos y mascotas para presumir en el mapa.'));

  const sections: { title: string; kind: ShopItem['kind'] }[] = [
    { title: '⛵ Barcos', kind: 'ship' },
    { title: '🐾 Mascotas', kind: 'pet' },
  ];

  for (const section of sections) {
    screen.appendChild(el('h3', '', section.title));
    const grid = el('div', 'shop-grid');

    for (const item of SHOP_ITEMS.filter((i) => i.kind === section.kind)) {
      const card = el('div', 'shop-card');
      card.append(
        el('div', 'item-emoji', item.emoji),
        el('div', 'item-name', item.name),
      );

      const owned = item.price === 0 || profile.ownedItems.includes(item.id);
      const equipped =
        item.kind === 'ship' ? profile.activeShip === item.id : profile.activePet === item.id;

      const button = el('button');
      if (equipped) {
        button.textContent = '✅ Equipado';
        button.classList.add('equipped');
        if (item.kind === 'pet') {
          // Las mascotas se pueden desequipar
          button.addEventListener('click', () => {
            ctx.saveCurrentProfile({ ...profile, activePet: null });
            ctx.go('shop');
          });
        } else {
          button.disabled = true;
        }
      } else if (owned) {
        button.textContent = 'Equipar';
        button.addEventListener('click', () => {
          const updated =
            item.kind === 'ship'
              ? { ...profile, activeShip: item.id }
              : { ...profile, activePet: item.id };
          ctx.saveCurrentProfile(updated);
          ctx.go('shop');
        });
      } else {
        button.textContent = `${item.price} 💰`;
        if (profile.doubloons < item.price) {
          button.disabled = true;
          button.title = 'Te faltan doblones: ¡sigue jugando!';
        } else {
          button.addEventListener('click', () => {
            sfx.enabled = profile.settings.sound;
            sfx.chest();
            const updated = {
              ...profile,
              doubloons: profile.doubloons - item.price,
              ownedItems: [...profile.ownedItems, item.id],
              ...(item.kind === 'ship' ? { activeShip: item.id } : { activePet: item.id }),
            };
            ctx.saveCurrentProfile(updated);
            ctx.go('shop');
          });
        }
      }
      card.appendChild(button);
      grid.appendChild(card);
    }
    screen.appendChild(grid);
  }

  root.appendChild(screen);
}

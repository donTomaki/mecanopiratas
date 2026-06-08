import type { Ctx } from '../app';
import type { Island } from '../core/types';
import { buildIslands } from '../data/compose';
import { shipEmoji, getShopItem } from '../data/shop';
import { getTheme } from '../data/themes/registry';
import { isIslandUnlocked, islandCompleted } from '../core/progression';
import { speak } from '../services/speech';
import { el, header } from '../ui/components';

/** Posiciones (left%, top%) del camino serpenteante de las 14 islas. */
const POSITIONS: [number, number][] = [
  [4, 6], [18, 20], [33, 8], [48, 18], [63, 6], [78, 16], [87, 34],
  [70, 44], [53, 38], [36, 48], [20, 42], [6, 56], [24, 70], [55, 72],
];

export function renderMap(root: HTMLElement, ctx: Ctx): void {
  const profile = ctx.state.profile!;
  const theme = getTheme(profile.theme);
  const ISLANDS = buildIslands(theme);
  root.appendChild(header(profile, ctx));

  const sea = el('div', 'map-sea');

  // Isla "actual": la primera desbloqueada sin completar (o la 14 si está todo hecho)
  const current =
    ISLANDS.find((isl) => isIslandUnlocked(profile, isl.id) && !islandCompleted(profile, isl.id)) ??
    ISLANDS[ISLANDS.length - 1];

  for (const island of ISLANDS) {
    const [left, top] = POSITIONS[island.id - 1];
    const unlocked = isIslandUnlocked(profile, island.id);
    const stars = profile.islands[island.id]?.stars ?? 0;

    const node = el('button', 'island');
    node.style.left = `${left}%`;
    node.style.top = `${top}%`;
    node.appendChild(el('span', 'island-emoji', island.emoji));

    let label: string;
    if (!unlocked) {
      node.classList.add('locked');
      label = '🔒';
    } else if (island.id === current.id) {
      node.classList.add('current');
      label = '▶ Jugar';
    } else {
      label = '⭐'.repeat(stars) + '☆'.repeat(3 - stars);
    }
    node.appendChild(el('span', 'island-label', label));
    node.title = island.name;

    if (unlocked) node.addEventListener('click', () => openIslandModal(root, ctx, island));
    sea.appendChild(node);
  }

  // Barco del jugador junto a la isla actual (+ mascota si la hay)
  const [shipLeft, shipTop] = POSITIONS[current.id - 1];
  const ship = el('div', 'map-ship', shipEmoji(theme, profile.activeShip));
  ship.style.left = `${shipLeft + 7}%`;
  ship.style.top = `${shipTop + 9}%`;
  sea.appendChild(ship);

  if (profile.activePet) {
    const pet = el('div', 'map-pet', getShopItem(theme, profile.activePet)?.emoji ?? '');
    pet.style.left = `${shipLeft + 12}%`;
    pet.style.top = `${shipTop + 11}%`;
    sea.appendChild(pet);
  }

  root.appendChild(sea);
}

function openIslandModal(root: HTMLElement, ctx: Ctx, island: Island): void {
  const profile = ctx.state.profile!;
  const completed = profile.islands[island.id]?.completedExercises ?? [];

  const backdrop = el('div', 'modal-backdrop');
  backdrop.addEventListener('click', (event) => {
    if (event.target === backdrop) backdrop.remove();
  });

  const modal = el('div', 'modal');
  modal.append(
    el('h2', '', `${island.emoji} ${island.name}`),
    el('p', 'story', island.story),
  );
  speak(island.story, profile.settings.voice);

  const list = el('ul', 'exercise-list');
  island.exercises.forEach((exercise, index) => {
    const item = el('li');
    const button = el('button', 'exercise-button');
    const done = completed.includes(exercise.id);
    button.append(
      el('span', '', `${done ? '✅' : '⬜'} ${exercise.title}`),
      el('span', 'mode-tag', exercise.mode === 'race' ? '🏁 carrera' : '🐌 sin prisa'),
    );
    button.addEventListener('click', () => {
      backdrop.remove();
      ctx.go('level', { islandId: island.id, exerciseIndex: index });
    });
    item.appendChild(button);
    list.appendChild(item);
  });
  modal.appendChild(list);

  const close = el('button', 'big-button secondary', 'Cerrar');
  close.addEventListener('click', () => backdrop.remove());
  modal.appendChild(close);

  backdrop.appendChild(modal);
  root.appendChild(backdrop);
}

import type { Ctx } from '../app';
import type { Profile } from '../core/types';

/** Crea un elemento con clase y texto opcionales. */
export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function bigButton(label: string, onClick: () => void, className = ''): HTMLButtonElement {
  const btn = el('button', `big-button ${className}`.trim(), label);
  btn.addEventListener('click', onClick);
  return btn;
}

export function totalStars(profile: Profile): number {
  return Object.values(profile.islands).reduce((sum, isl) => sum + isl.stars, 0);
}

/** Cabecera común: avatar + nombre, doblones y navegación. */
export function header(profile: Profile, ctx: Ctx): HTMLElement {
  const bar = el('header', 'top-bar');

  const who = el('div', 'badge profile-badge');
  who.append(el('span', 'avatar', profile.avatar), el('span', '', profile.name));
  who.title = 'Cambiar de pirata';
  who.addEventListener('click', () => ctx.go('profiles'));

  const doubloons = el('div', 'badge', `💰 ${profile.doubloons}`);

  const nav = el('nav', 'nav-buttons');
  const navBtn = (label: string, title: string, screen: 'map' | 'progress' | 'shop') => {
    const b = el('button', 'nav-button', label);
    b.title = title;
    b.addEventListener('click', () => ctx.go(screen));
    return b;
  };
  nav.append(
    navBtn('🗺️ Mapa', 'Mapa de la aventura', 'map'),
    navBtn('📈 Progreso', 'Mi progreso', 'progress'),
    navBtn('🛒 Mercado', 'Mercado Pirata', 'shop'),
  );

  bar.append(who, nav, doubloons);
  return bar;
}

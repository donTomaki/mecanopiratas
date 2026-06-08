import type { Ctx } from '../app';
import type { Profile } from '../core/types';
import { sfx } from '../services/audio';
import { getTheme, THEME_LIST } from '../data/themes/registry';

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
  who.title = 'Cambiar de jugador';
  who.addEventListener('click', () => ctx.go('profiles'));

  const theme = getTheme(profile.theme);
  const doubloons = el('div', 'badge', `${theme.currency.emoji} ${profile.doubloons}`);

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
    navBtn('🛒 Mercado', 'Mercado', 'shop'),
  );

  // Interruptores de sonido y voz (persisten en el perfil)
  const toggles = el('div', 'nav-buttons');
  const toggle = (
    key: 'sound' | 'voice',
    onLabel: string,
    offLabel: string,
    title: string,
  ) => {
    const btn = el('button', 'nav-button toggle-button');
    const paint = () => {
      const active = ctx.state.profile!.settings[key];
      btn.textContent = active ? onLabel : offLabel;
      btn.classList.toggle('off', !active);
    };
    btn.title = title;
    btn.addEventListener('click', () => {
      const current = ctx.state.profile!;
      const updated = {
        ...current,
        settings: { ...current.settings, [key]: !current.settings[key] },
      };
      ctx.saveCurrentProfile(updated);
      if (key === 'sound') sfx.enabled = updated.settings.sound;
      paint();
    });
    paint();
    return btn;
  };
  toggles.append(
    toggle('sound', '🔊', '🔇', 'Sonidos del juego'),
    toggle('voice', '🗣️', '🤫', 'Voz que lee las instrucciones'),
  );

  const themeBtn = el('button', 'nav-button toggle-button', '🎨');
  themeBtn.title = 'Cambiar temática';
  themeBtn.addEventListener('click', () => openThemePicker(profile, ctx));
  toggles.appendChild(themeBtn);

  bar.append(who, nav, toggles, doubloons);
  return bar;
}

function openThemePicker(profile: Profile, ctx: Ctx): void {
  const backdrop = el('div', 'modal-backdrop');
  backdrop.addEventListener('click', (e) => { if (e.target === backdrop) backdrop.remove(); });
  const modal = el('div', 'modal');
  modal.appendChild(el('h2', '', '🎨 Elige tu mundo'));
  const grid = el('div', 'theme-grid');
  for (const theme of THEME_LIST) {
    const option = el('button', 'theme-option');
    if (theme.id === profile.theme) option.classList.add('selected');
    option.append(el('span', 'theme-emoji', theme.emoji), el('span', 'theme-name', theme.name));
    option.addEventListener('click', () => {
      ctx.saveCurrentProfile({ ...profile, theme: theme.id });
      backdrop.remove();
      ctx.go('map');
    });
    grid.appendChild(option);
  }
  modal.appendChild(grid);
  const close = el('button', 'big-button secondary', 'Cerrar');
  close.addEventListener('click', () => backdrop.remove());
  modal.appendChild(close);
  backdrop.appendChild(modal);
  document.querySelector('#app')!.appendChild(backdrop);
}

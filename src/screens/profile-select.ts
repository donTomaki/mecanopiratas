import type { Ctx } from '../app';
import { createProfile, deleteProfile, loadProfiles, saveProfile } from '../services/storage';
import { bigButton, el, totalStars } from '../ui/components';
import { THEME_LIST } from '../data/themes/registry';
import type { ThemeId } from '../data/themes/types';

const AVATARS = ['🦜', '🐙', '🦈', '🐢', '🦀', '🐬', '⚓', '🧭'];
const MAX_NAME = 12;

export function renderProfileSelect(root: HTMLElement, ctx: Ctx): void {
  const screen = el('div', 'profiles-screen');
  screen.append(
    el('h1', 'profiles-title', '🏴‍☠️ MecanoPiratas'),
    el('p', 'profiles-subtitle', '¿Quién va a navegar hoy?'),
  );

  const grid = el('div', 'profile-grid');

  for (const profile of loadProfiles()) {
    const card = el('div', 'profile-card');
    card.append(
      el('div', 'avatar-big', profile.avatar),
      el('div', 'name', profile.name),
      el('div', 'stars', `⭐ ${totalStars(profile)} · 💰 ${profile.doubloons}`),
    );
    card.addEventListener('click', () => {
      ctx.state.profile = profile;
      ctx.go('map');
    });

    const del = el('button', 'delete-profile', '🗑');
    del.title = `Borrar a ${profile.name}`;
    del.addEventListener('click', (event) => {
      event.stopPropagation();
      if (confirm(`¿Seguro que quieres borrar al pirata ${profile.name}? Se perderá su progreso.`)) {
        deleteProfile(profile.id);
        ctx.go('profiles');
      }
    });
    card.appendChild(del);
    grid.appendChild(card);
  }

  // Tarjeta "nuevo pirata"
  const newCard = el('div', 'profile-card new-profile');
  newCard.append(el('div', 'avatar-big', '➕'), el('div', 'name', 'Nuevo pirata'));
  newCard.addEventListener('click', () => {
    newCard.replaceWith(buildForm(ctx));
  });
  grid.appendChild(newCard);

  screen.appendChild(grid);

  const parentsLink = el('button', 'parents-link', '👨‍👩‍👧 Zona de padres');
  parentsLink.addEventListener('click', () => ctx.go('parents'));
  screen.appendChild(parentsLink);

  root.appendChild(screen);
}

function buildForm(ctx: Ctx): HTMLElement {
  const form = el('div', 'new-profile-form');
  form.append(el('h3', '', '¡Crea tu pirata!'));

  const input = el('input');
  input.placeholder = 'Tu nombre';
  input.maxLength = MAX_NAME;
  form.appendChild(input);

  let selectedAvatar = AVATARS[0];
  const picker = el('div', 'avatar-picker');
  const options: HTMLButtonElement[] = [];
  for (const avatar of AVATARS) {
    const option = el('button', 'avatar-option', avatar);
    if (avatar === selectedAvatar) option.classList.add('selected');
    option.addEventListener('click', () => {
      selectedAvatar = avatar;
      options.forEach((o) => o.classList.remove('selected'));
      option.classList.add('selected');
    });
    options.push(option);
    picker.appendChild(option);
  }
  form.appendChild(picker);

  form.append(el('p', 'theme-label', 'Elige tu mundo:'));
  let selectedTheme: ThemeId = THEME_LIST[0].id;
  const themeGrid = el('div', 'theme-grid');
  const themeOptions: HTMLButtonElement[] = [];
  for (const theme of THEME_LIST) {
    const option = el('button', 'theme-option');
    option.append(
      el('span', 'theme-emoji', theme.emoji),
      el('span', 'theme-name', theme.name),
    );
    const swatch = el('span', 'theme-swatch');
    for (const key of ['sea', 'gold', 'paper'] as const) {
      const dot = el('span', 'swatch-dot');
      dot.style.background = theme.palette[key];
      swatch.appendChild(dot);
    }
    option.appendChild(swatch);
    if (theme.id === selectedTheme) option.classList.add('selected');
    option.addEventListener('click', () => {
      selectedTheme = theme.id;
      themeOptions.forEach((o) => o.classList.remove('selected'));
      option.classList.add('selected');
    });
    themeOptions.push(option);
    themeGrid.appendChild(option);
  }
  form.appendChild(themeGrid);

  form.appendChild(
    bigButton('¡A navegar! ⛵', () => {
      const name = input.value.trim();
      if (!name) {
        input.focus();
        return;
      }
      const profile = createProfile(name, selectedAvatar, selectedTheme);
      saveProfile(profile);
      ctx.state.profile = profile;
      ctx.go('map');
    }),
  );

  setTimeout(() => input.focus(), 0);
  return form;
}

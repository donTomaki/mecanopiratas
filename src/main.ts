import './styles/main.css';
import type { Ctx, Screen, ScreenName, ScreenParams } from './app';
import { saveProfile } from './services/storage';
import { renderProfileSelect } from './screens/profile-select';
import { renderMap } from './screens/map';
import { renderLevel } from './screens/level';
import { renderResults } from './screens/results';
import { renderProgress } from './screens/progress';
import { renderShop } from './screens/shop';
import { renderParents } from './screens/parents';
import { applyTheme, resetPalette } from './services/palette';
import { getTheme } from './data/themes/registry';

const app = document.querySelector<HTMLDivElement>('#app')!;

const screens: Record<ScreenName, Screen> = {
  profiles: renderProfileSelect,
  map: renderMap,
  level: renderLevel,
  results: renderResults,
  progress: renderProgress,
  shop: renderShop,
  parents: renderParents,
};

/** Pantallas que funcionan sin perfil seleccionado. */
const PROFILE_FREE: ScreenName[] = ['profiles', 'parents'];

let cleanup: (() => void) | null = null;

const ctx: Ctx = {
  state: { profile: null },
  go(screen: ScreenName, params?: ScreenParams) {
    cleanup?.();
    cleanup = null;
    app.innerHTML = '';
    // Sin perfil solo tienen sentido las pantallas que no lo requieren
    const target = ctx.state.profile || PROFILE_FREE.includes(screen) ? screen : 'profiles';
    if (ctx.state.profile && target !== 'profiles') applyTheme(getTheme(ctx.state.profile.theme));
    else resetPalette();
    cleanup = screens[target](app, ctx, params) ?? null;
  },
  saveCurrentProfile(profile) {
    saveProfile(profile);
    ctx.state.profile = profile;
  },
};

// Mejor esfuerzo: pedir almacenamiento persistente para que el navegador
// no purgue el progreso (localStorage) por presión de espacio en disco.
void navigator.storage?.persist?.();

ctx.go('profiles');

import './styles/main.css';
import type { Ctx, Screen, ScreenName, ScreenParams } from './app';
import { saveProfile } from './services/storage';
import { renderProfileSelect } from './screens/profile-select';
import { renderMap } from './screens/map';
import { renderLevel } from './screens/level';
import { renderResults } from './screens/results';
import { renderProgress } from './screens/progress';
import { renderShop } from './screens/shop';

const app = document.querySelector<HTMLDivElement>('#app')!;

const screens: Record<ScreenName, Screen> = {
  profiles: renderProfileSelect,
  map: renderMap,
  level: renderLevel,
  results: renderResults,
  progress: renderProgress,
  shop: renderShop,
};

let cleanup: (() => void) | null = null;

const ctx: Ctx = {
  state: { profile: null },
  go(screen: ScreenName, params?: ScreenParams) {
    cleanup?.();
    cleanup = null;
    app.innerHTML = '';
    // Sin perfil solo tiene sentido la pantalla de perfiles
    const target = ctx.state.profile || screen === 'profiles' ? screen : 'profiles';
    cleanup = screens[target](app, ctx, params) ?? null;
  },
  saveCurrentProfile(profile) {
    saveProfile(profile);
    ctx.state.profile = profile;
  },
};

ctx.go('profiles');

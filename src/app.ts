import type { Profile } from './core/types';

export type ScreenName = 'profiles' | 'map' | 'level' | 'results' | 'progress' | 'shop' | 'parents';

export interface LevelParams {
  islandId: number;
  exerciseIndex: number;
}

export interface ResultsParams extends LevelParams {
  accuracy: number;
  ppm: number;
  failed: boolean;
  ms: number;
  hitsByChar: Record<string, number>;
  errorsByChar: Record<string, number>;
}

export type ScreenParams = Partial<LevelParams & ResultsParams>;

export interface AppState {
  profile: Profile | null;
}

export interface Ctx {
  state: AppState;
  go: (screen: ScreenName, params?: ScreenParams) => void;
  /** Persiste el perfil actual y lo refresca en el estado. */
  saveCurrentProfile: (profile: Profile) => void;
}

/** Una pantalla pinta en root y puede devolver una función de limpieza. */
export type Screen = (root: HTMLElement, ctx: Ctx, params?: ScreenParams) => (() => void) | void;

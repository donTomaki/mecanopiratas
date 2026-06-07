import type { Theme, ThemeId } from './types';
import { pirates } from './pirates';
import { space } from './space';
import { magic } from './magic';
import { nature } from './nature';

export type { ThemeId } from './types';

export const THEMES: Record<ThemeId, Theme> = { pirates, space, magic, nature };

/** Orden de presentación en la rejilla (en pie de igualdad). */
export const THEME_LIST: Theme[] = [pirates, space, magic, nature];

export const DEFAULT_THEME: ThemeId = 'pirates';

export function getTheme(id: ThemeId): Theme {
  return THEMES[id] ?? THEMES[DEFAULT_THEME];
}

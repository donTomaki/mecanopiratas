import type { Theme } from '../data/themes/types';

/** Aplica las variables CSS del tema al elemento raíz. */
export function applyTheme(theme: Theme): void {
  const root = document.documentElement;
  for (const [name, value] of Object.entries(theme.palette)) {
    root.style.setProperty(`--${name}`, value);
  }
}

/** Quita los overrides → vuelve a la paleta por defecto de :root (piratas). */
export function resetPalette(): void {
  const root = document.documentElement;
  // Nombres de variable tematizables (coinciden con las claves de palette).
  const names = [
    'sand', 'sand-dark', 'sea', 'sea-light', 'sea-deep',
    'wood', 'wood-light', 'wood-mid', 'gold', 'gold-light', 'ink', 'paper',
  ];
  for (const name of names) root.style.removeProperty(`--${name}`);
}

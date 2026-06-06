import type { Ctx, ScreenParams } from '../app';
import { el } from '../ui/components';

export function renderLevel(root: HTMLElement, _ctx: Ctx, _params?: ScreenParams): void {
  root.appendChild(el('p', '', '🚧 Nivel en construcción'));
}

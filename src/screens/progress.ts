import type { Ctx } from '../app';
import { el } from '../ui/components';

export function renderProgress(root: HTMLElement, _ctx: Ctx): void {
  root.appendChild(el('p', '', '🚧 Progreso en construcción'));
}

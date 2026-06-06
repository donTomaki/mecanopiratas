import type { Ctx } from '../app';
import { el } from '../ui/components';

export function renderMap(root: HTMLElement, _ctx: Ctx): void {
  root.appendChild(el('p', '', '🚧 Mapa en construcción'));
}

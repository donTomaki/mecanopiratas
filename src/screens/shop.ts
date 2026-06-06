import type { Ctx } from '../app';
import { el } from '../ui/components';

export function renderShop(root: HTMLElement, _ctx: Ctx): void {
  root.appendChild(el('p', '', '🚧 Tienda en construcción'));
}

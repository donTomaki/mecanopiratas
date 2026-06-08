import type { Ctx } from '../app';
import { buildIslands } from '../data/compose';
import { getTheme } from '../data/themes/registry';
import { islandCompleted } from '../core/progression';
import { el, header, totalStars } from '../ui/components';

export function renderProgress(root: HTMLElement, ctx: Ctx): void {
  const profile = ctx.state.profile!;
  const theme = getTheme(profile.theme);
  const ISLANDS = buildIslands(theme);
  root.appendChild(header(profile, ctx));

  const screen = el('div', 'progress-screen');
  screen.appendChild(el('h2', '', `📈 El cuaderno de bitácora de ${profile.name}`));

  const completedCount = ISLANDS.filter((isl) => islandCompleted(profile, isl.id)).length;
  const bestAccuracy = Math.max(0, ...Object.values(profile.islands).map((i) => i.bestAccuracy));
  const bestPpm = Math.max(0, ...Object.values(profile.islands).map((i) => i.bestPpm));

  const stats = el('div', 'results-stats');
  const stat = (value: string, label: string) => {
    const card = el('div', 'stat-card');
    card.append(el('div', 'stat-value', value), el('div', 'stat-label', label));
    return card;
  };
  stats.append(
    stat(`${completedCount}/14`, 'islas conquistadas'),
    stat(`⭐ ${totalStars(profile)}`, 'estrellas'),
    stat(`${theme.currency.emoji} ${profile.doubloons}`, theme.currency.name),
    stat(`${bestAccuracy}%`, 'mejor puntería'),
    stat(`${bestPpm}`, 'mejor rapidez (letras por minuto)'),
  );
  screen.appendChild(stats);

  // Gráfico de rapidez por isla
  const played = ISLANDS.filter((isl) => (profile.islands[isl.id]?.bestPpm ?? 0) > 0);
  if (played.length > 0) {
    screen.appendChild(el('h3', '', '🚀 Tu rapidez en cada isla'));
    const chart = el('div', 'chart');
    const maxPpm = Math.max(...played.map((isl) => profile.islands[isl.id].bestPpm));
    for (const island of played) {
      const value = profile.islands[island.id].bestPpm;
      const bar = el('div', 'bar');
      bar.style.height = `${Math.max(5, (value / maxPpm) * 100)}%`;
      bar.title = `${island.name}: ${value} letras por minuto`;
      bar.appendChild(el('span', 'bar-label', island.emoji));
      chart.appendChild(bar);
    }
    screen.appendChild(chart);
    screen.appendChild(el('p', '', 'Cada barra es una isla: cuanto más alta, ¡más rápido escribiste!'));
  } else {
    screen.appendChild(el('p', '', 'Aún no has jugado ninguna isla. ¡Zarpa desde el mapa! ⛵'));
  }

  root.appendChild(screen);
}

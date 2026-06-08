import type { Ctx } from '../app';
import type { Profile } from '../core/types';
import { STAGES } from '../data/skeleton';
import { islandCompleted } from '../core/progression';
import { MAX_PPM } from '../core/metrics';
import { meanAccuracy, minutesPerDay, recentPpm, weakKeys } from '../core/parents-stats';
import { loadProfiles } from '../services/storage';
import { el, totalStars } from '../ui/components';

const DAY_LETTERS = ['D', 'L', 'M', 'X', 'J', 'V', 'S']; // getDay(): 0=domingo

export function renderParents(root: HTMLElement, ctx: Ctx): void {
  const screen = el('div', 'parents-screen');

  const back = el('button', 'nav-button', '← Volver');
  back.addEventListener('click', () => ctx.go('profiles'));
  screen.appendChild(back);

  screen.append(
    el('h2', '', '👨‍👩‍👧 Zona de padres'),
    el('p', '', 'Progreso técnico de cada perfil: precisión, velocidad real (PPM), constancia y teclas a repasar.'),
  );

  const profiles = loadProfiles();
  if (profiles.length === 0) {
    screen.appendChild(el('p', '', 'No hay perfiles todavía. Crea uno en la pantalla principal.'));
    root.appendChild(screen);
    return;
  }

  for (const profile of profiles) screen.appendChild(profileCard(profile));
  root.appendChild(screen);
}

function profileCard(profile: Profile): HTMLElement {
  const card = el('section', 'parent-card');

  // Cabecera solo visible al imprimir (título + fecha de generación del informe).
  const reportHead = el('div', 'print-report-head');
  reportHead.append(
    el('div', 'print-report-title', `🏴‍☠️ MecanoPiratas · Informe de ${profile.avatar} ${profile.name}`),
    el('div', 'print-report-date', `Generado el ${new Date().toLocaleDateString('es-ES')}`),
  );
  card.appendChild(reportHead);

  card.appendChild(el('h3', '', `${profile.avatar} ${profile.name}`));

  // --- resumen ---
  const completedCount = STAGES.filter((isl) => islandCompleted(profile, isl.id)).length;
  const accuracy = meanAccuracy(profile.history);
  const bestPpm = profile.history.length
    ? Math.min(Math.max(...profile.history.map((e) => e.ppm)), MAX_PPM)
    : null;
  const last = profile.history.at(-1);

  const stats = el('div', 'results-stats');
  const stat = (value: string, label: string) => {
    const box = el('div', 'stat-card');
    box.append(el('div', 'stat-value', value), el('div', 'stat-label', label));
    return box;
  };
  stats.append(
    stat(`${completedCount}/14`, 'islas completadas'),
    stat(`⭐ ${totalStars(profile)}`, 'estrellas'),
    stat(accuracy === null ? '—' : `${accuracy}%`, 'precisión media'),
    stat(bestPpm === null ? '—' : `${bestPpm}`, 'mejor PPM'),
    stat(
      last ? new Date(last.date).toLocaleDateString('es-ES') : '—',
      'última actividad',
    ),
  );
  card.appendChild(stats);

  // --- evolución de velocidad ---
  const ppmSeries = recentPpm(profile.history);
  if (ppmSeries.length > 0) {
    card.appendChild(el('h4', '', 'Evolución de velocidad (últimas sesiones)'));
    const chart = el('div', 'chart');
    const maxPpm = Math.max(...ppmSeries.map((p) => Math.min(p.ppm, MAX_PPM)), 1);
    for (const point of ppmSeries) {
      const ppmValue = Math.min(point.ppm, MAX_PPM);
      const bar = el('div', 'bar');
      bar.style.height = `${Math.max(4, (ppmValue / maxPpm) * 100)}%`;
      bar.title = `${new Date(point.date).toLocaleString('es-ES')}: ${ppmValue} PPM`;
      chart.appendChild(bar);
    }
    card.appendChild(chart);
  }

  // --- tiempo de práctica ---
  card.appendChild(el('h4', '', 'Minutos de práctica (últimos 7 días)'));
  const days = minutesPerDay(profile.history, 7, new Date());
  const maxMinutes = Math.max(...days.map((d) => d.minutes), 1);
  const timeChart = el('div', 'chart');
  for (const day of days) {
    const bar = el('div', 'bar');
    bar.style.height = `${Math.max(4, (day.minutes / maxMinutes) * 100)}%`;
    bar.title = `${day.day}: ${day.minutes} min`;
    bar.appendChild(
      el('span', 'bar-label', DAY_LETTERS[new Date(`${day.day}T12:00:00`).getDay()]),
    );
    timeChart.appendChild(bar);
  }
  card.appendChild(timeChart);
  const totalWeek = Math.round(days.reduce((s, d) => s + d.minutes, 0));
  card.appendChild(el('p', 'parent-note', `Total de la semana: ${totalWeek} min.`));

  // --- puntos débiles ---
  card.appendChild(el('h4', '', 'Teclas a repasar'));
  const weak = weakKeys(profile.keyStats);
  if (weak.length === 0) {
    card.appendChild(el('p', 'parent-note', 'Aún sin datos suficientes.'));
  } else {
    const list = el('ul', 'weak-keys');
    for (const w of weak) {
      const label = w.char === ' ' ? 'Espacio' : w.char.toUpperCase();
      list.appendChild(
        el('li', '', `«${label}» — ${w.errorRate}% de fallos (${w.errors} errores)`),
      );
    }
    card.appendChild(list);
  }

  // Exportar: imprime solo esta tarjeta (el padre elige «Guardar como PDF»).
  const printBtn = el('button', 'nav-button print-button', '🖨️ Imprimir informe');
  printBtn.addEventListener('click', () => {
    card.classList.add('print-target');
    const cleanup = () => {
      card.classList.remove('print-target');
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    window.print();
  });
  card.appendChild(printBtn);

  return card;
}

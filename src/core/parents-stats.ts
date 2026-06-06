import type { HistoryEntry, KeyStat } from './types';

const round1 = (n: number): number => Math.round(n * 10) / 10;

/** Precisión media del historial (1 decimal). null si no hay datos. */
export function meanAccuracy(history: HistoryEntry[]): number | null {
  if (history.length === 0) return null;
  return round1(history.reduce((sum, e) => sum + e.accuracy, 0) / history.length);
}

/** Últimas n entradas (cronológicas) con su PPM, para el gráfico de evolución. */
export function recentPpm(history: HistoryEntry[], n = 20): { date: string; ppm: number }[] {
  return history.slice(-n).map((e) => ({ date: e.date, ppm: e.ppm }));
}

/** Clave 'YYYY-MM-DD' en hora local (toISOString sería UTC). */
function localDay(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Minutos de práctica por día de los últimos `days` días (terminando hoy). */
export function minutesPerDay(
  history: HistoryEntry[],
  days: number,
  today: Date,
): { day: string; minutes: number }[] {
  const msByDay = new Map<string, number>();
  for (const e of history) {
    const day = localDay(new Date(e.date));
    msByDay.set(day, (msByDay.get(day) ?? 0) + e.ms);
  }
  const result: { day: string; minutes: number }[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const day = localDay(d);
    result.push({ day, minutes: round1((msByDay.get(day) ?? 0) / 60_000) });
  }
  return result;
}

/**
 * Caracteres con mayor ratio de error (errors/(hits+errors), 0-100 a 1 decimal).
 * Solo con ≥minPresses pulsaciones y al menos un fallo. Orden descendente.
 */
export function weakKeys(
  keyStats: Record<string, KeyStat>,
  top = 5,
  minPresses = 5,
): { char: string; errorRate: number; errors: number }[] {
  return Object.entries(keyStats)
    .filter(([, s]) => s.hits + s.errors >= minPresses && s.errors > 0)
    .map(([char, s]) => ({
      char,
      errorRate: round1((s.errors / (s.hits + s.errors)) * 100),
      errors: s.errors,
    }))
    .sort((a, b) => b.errorRate - a.errorRate)
    .slice(0, top);
}

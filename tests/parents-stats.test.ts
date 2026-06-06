import { describe, it, expect } from 'vitest';
import { meanAccuracy, recentPpm, minutesPerDay, weakKeys } from '../src/core/parents-stats';
import type { HistoryEntry } from '../src/core/types';

const entry = (date: string, ppm = 20, accuracy = 90, ms = 60_000): HistoryEntry => ({
  date,
  exerciseId: 'x',
  accuracy,
  ppm,
  ms,
});

describe('parents-stats', () => {
  it('meanAccuracy: media a 1 decimal, null sin datos', () => {
    expect(meanAccuracy([])).toBeNull();
    expect(meanAccuracy([entry('2026-06-01', 20, 100), entry('2026-06-02', 20, 85)])).toBe(92.5);
  });

  it('recentPpm devuelve las últimas n en orden cronológico', () => {
    const h = Array.from({ length: 30 }, (_, i) =>
      entry(`2026-05-${String(i + 1).padStart(2, '0')}`, i),
    );
    const r = recentPpm(h, 20);
    expect(r).toHaveLength(20);
    expect(r[0].ppm).toBe(10);
    expect(r.at(-1)!.ppm).toBe(29);
  });

  it('minutesPerDay agrupa por día local e incluye días sin actividad', () => {
    const today = new Date('2026-06-06T18:00:00');
    const h = [
      entry('2026-06-06T10:00:00', 20, 90, 120_000), // 2 min hoy
      entry('2026-06-06T11:00:00', 20, 90, 60_000), // +1 min hoy
      entry('2026-06-04T10:00:00', 20, 90, 90_000), // 1.5 min anteayer
      entry('2026-01-01T10:00:00', 20, 90, 999_000), // fuera de rango
    ];
    const r = minutesPerDay(h, 7, today);
    expect(r).toHaveLength(7);
    expect(r.at(-1)).toEqual({ day: '2026-06-06', minutes: 3 });
    expect(r.at(-3)).toEqual({ day: '2026-06-04', minutes: 1.5 });
    expect(r[0].minutes).toBe(0);
  });

  it('weakKeys filtra por mínimo de pulsaciones y ordena por ratio', () => {
    const stats = {
      a: { hits: 8, errors: 2 }, // 20%
      b: { hits: 1, errors: 1 }, // solo 2 pulsaciones → fuera
      c: { hits: 5, errors: 5 }, // 50%
      d: { hits: 100, errors: 0 }, // 0% → fuera (sin fallos no es punto débil)
    };
    const r = weakKeys(stats);
    expect(r).toEqual([
      { char: 'c', errorRate: 50, errors: 5 },
      { char: 'a', errorRate: 20, errors: 2 },
    ]);
  });

  it('weakKeys respeta el límite top', () => {
    const stats = Object.fromEntries(
      'abcdefgh'.split('').map((ch, i) => [ch, { hits: 10, errors: i + 1 }]),
    );
    expect(weakKeys(stats, 3)).toHaveLength(3);
    expect(weakKeys(stats, 3)[0].char).toBe('h'); // mayor ratio primero
  });
});

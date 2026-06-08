import { describe, it, expect } from 'vitest';
import {
  isIslandUnlocked,
  doubloonReward,
  applyExerciseResult,
  islandCompleted,
} from '../src/core/progression';
import type { ExerciseResult, Profile } from '../src/core/types';

function makeProfile(overrides: Partial<Profile> = {}): Profile {
  return {
    id: 'p1',
    name: 'Vera',
    avatar: '🦜',
    theme: 'pirates',
    doubloons: 0,
    islands: {},
    ownedItems: [],
    activeShip: 'ship-classic',
    activePet: null,
    settings: { sound: true, voice: true },
    createdAt: '2026-06-06T00:00:00.000Z',
    history: [],
    keyStats: {},
    ...overrides,
  };
}

const result = (exerciseId: string, accuracy = 100, ppm = 30): ExerciseResult => ({
  exerciseId,
  accuracy,
  ppm,
  completed: true,
  ms: 1000,
  hitsByChar: {},
  errorsByChar: {},
});

describe('isIslandUnlocked', () => {
  it('la isla 1 siempre está desbloqueada', () => {
    expect(isIslandUnlocked(makeProfile(), 1)).toBe(true);
  });
  it('la isla n se desbloquea con ≥1 estrella en la n-1', () => {
    const p = makeProfile();
    expect(isIslandUnlocked(p, 2)).toBe(false);
    p.islands[1] = {
      stars: 1, bestAccuracy: 85, bestPpm: 20, completedExercises: [], exerciseAccuracy: {},
    };
    expect(isIslandUnlocked(p, 2)).toBe(true);
    expect(isIslandUnlocked(p, 3)).toBe(false);
  });
});

describe('doubloonReward', () => {
  it('base 10, +5 si ≥90, +5 si ≥97, x2 primera vez', () => {
    expect(doubloonReward(85, false)).toBe(10);
    expect(doubloonReward(92, false)).toBe(15);
    expect(doubloonReward(99, false)).toBe(20);
    expect(doubloonReward(99, true)).toBe(40);
    expect(doubloonReward(85, true)).toBe(20);
  });
});

describe('applyExerciseResult', () => {
  it('añade doblones y marca el ejercicio sin mutar el original', () => {
    const p = makeProfile();
    const p2 = applyExerciseResult(p, 1, result('1-1', 99));
    expect(p2).not.toBe(p);
    expect(p.doubloons).toBe(0);
    expect(p2.doubloons).toBe(40); // 20 x2 primera vez
    expect(p2.islands[1].completedExercises).toContain('1-1');
  });

  it('repetir un ejercicio no duplica y no multiplica x2', () => {
    let p = makeProfile();
    p = applyExerciseResult(p, 1, result('1-1', 85)); // +20 (10 x2)
    p = applyExerciseResult(p, 1, result('1-1', 85)); // +10
    expect(p.doubloons).toBe(30);
    expect(p.islands[1].completedExercises).toEqual(['1-1']);
  });

  it('completar todos los ejercicios de la isla fija estrellas según media', () => {
    let p = makeProfile();
    p = applyExerciseResult(p, 1, result('1-1', 100));
    expect(islandCompleted(p, 1)).toBe(false);
    expect(p.islands[1].stars).toBe(0);
    p = applyExerciseResult(p, 1, result('1-2', 95));
    p = applyExerciseResult(p, 1, result('1-3', 99));
    expect(islandCompleted(p, 1)).toBe(true);
    expect(p.islands[1].stars).toBe(3); // media 98 → 3 estrellas
  });

  it('añade entrada de historial y acumula keyStats', () => {
    let p = makeProfile();
    p = applyExerciseResult(p, 1, {
      exerciseId: '1-1', accuracy: 90, ppm: 25, completed: true,
      ms: 60_000, hitsByChar: { f: 3 }, errorsByChar: { f: 1, j: 2 },
    });
    expect(p.history).toHaveLength(1);
    expect(p.history[0]).toMatchObject({ exerciseId: '1-1', accuracy: 90, ppm: 25, ms: 60_000 });
    expect(p.keyStats).toEqual({ f: { hits: 3, errors: 1 }, j: { hits: 0, errors: 2 } });
    // acumula
    p = applyExerciseResult(p, 1, {
      exerciseId: '1-1', accuracy: 100, ppm: 30, completed: true,
      ms: 30_000, hitsByChar: { f: 2 }, errorsByChar: {},
    });
    expect(p.keyStats.f).toEqual({ hits: 5, errors: 1 });
    expect(p.history).toHaveLength(2);
  });

  it('el historial se limita a las 200 entradas más recientes', () => {
    let p = makeProfile();
    for (let i = 0; i < 205; i++)
      p = applyExerciseResult(p, 1, {
        exerciseId: '1-1', accuracy: 100, ppm: i, completed: true,
        ms: 1000, hitsByChar: {}, errorsByChar: {},
      });
    expect(p.history).toHaveLength(200);
    expect(p.history.at(-1)!.ppm).toBe(204); // se conservan las recientes
  });

  it('rejugar nunca reduce estrellas ni mejores marcas', () => {
    let p = makeProfile();
    p = applyExerciseResult(p, 1, result('1-1', 100, 40));
    p = applyExerciseResult(p, 1, result('1-2', 100, 40));
    p = applyExerciseResult(p, 1, result('1-3', 100, 40));
    expect(p.islands[1].stars).toBe(3);
    expect(p.islands[1].bestPpm).toBe(40);
    // rejugar peor
    p = applyExerciseResult(p, 1, result('1-1', 60, 10));
    expect(p.islands[1].stars).toBe(3);
    expect(p.islands[1].bestAccuracy).toBe(100);
    expect(p.islands[1].bestPpm).toBe(40);
  });
});

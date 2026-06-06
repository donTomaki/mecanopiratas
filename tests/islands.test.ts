import { describe, it, expect } from 'vitest';
import { ISLANDS, learnedKeysUpTo } from '../src/data/islands';

describe('islands', () => {
  it('hay 14 islas con ids 1..14 y 3-5 ejercicios cada una', () => {
    expect(ISLANDS).toHaveLength(14);
    ISLANDS.forEach((isl, i) => {
      expect(isl.id).toBe(i + 1);
      expect(isl.exercises.length).toBeGreaterThanOrEqual(3);
      expect(isl.exercises.length).toBeLessThanOrEqual(5);
    });
  });

  it('cada ejercicio usa solo teclas ya aprendidas', () => {
    for (const isl of ISLANDS) {
      const allowed = new Set([...learnedKeysUpTo(isl.id), ' ']);
      for (const ex of isl.exercises)
        for (const ch of ex.text)
          expect(allowed.has(ch), `'${ch}' en ${ex.id} (${isl.name})`).toBe(true);
    }
  });

  it('el último ejercicio de cada isla es race y el primero calm', () => {
    for (const isl of ISLANDS) {
      expect(isl.exercises.at(-1)!.mode, isl.name).toBe('race');
      expect(isl.exercises[0].mode, isl.name).toBe('calm');
    }
  });

  it('los ids de ejercicio son únicos y con prefijo de isla', () => {
    const seen = new Set<string>();
    for (const isl of ISLANDS)
      for (const ex of isl.exercises) {
        expect(ex.id.startsWith(`${isl.id}-`)).toBe(true);
        expect(seen.has(ex.id)).toBe(false);
        seen.add(ex.id);
      }
  });

  it('learnedKeysUpTo incluye mayúsculas desde la 12 y tildes desde la 13', () => {
    expect(learnedKeysUpTo(11)).not.toContain('A');
    expect(learnedKeysUpTo(12)).toContain('A');
    expect(learnedKeysUpTo(12)).not.toContain('á');
    expect(learnedKeysUpTo(13)).toContain('á');
    expect(learnedKeysUpTo(13)).toContain('¿');
  });

  it('todas las islas tienen historia y emoji', () => {
    for (const isl of ISLANDS) {
      expect(isl.story.length).toBeGreaterThan(10);
      expect(isl.emoji.length).toBeGreaterThan(0);
    }
  });
});

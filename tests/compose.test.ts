import { describe, it, expect } from 'vitest';
import { buildIslands } from '../src/data/compose';
import { getTheme, THEME_LIST } from '../src/data/themes/registry';
import { learnedKeysUpTo } from '../src/data/skeleton';

describe('regresión piratas', () => {
  it('buildIslands(pirates) reproduce el contenido pirata original', () => {
    expect(buildIslands(getTheme('pirates'))).toMatchSnapshot();
  });
});

describe('estructura de todos los temas', () => {
  for (const theme of THEME_LIST) {
    describe(theme.name, () => {
      const islands = buildIslands(theme);

      it('14 islas con ids 1..14 y 3-5 ejercicios', () => {
        expect(islands).toHaveLength(14);
        islands.forEach((isl, i) => {
          expect(isl.id).toBe(i + 1);
          expect(isl.exercises.length).toBeGreaterThanOrEqual(3);
          expect(isl.exercises.length).toBeLessThanOrEqual(5);
        });
      });

      it('cada ejercicio usa solo teclas ya aprendidas', () => {
        for (const isl of islands) {
          const allowed = new Set([...learnedKeysUpTo(isl.id), ' ']);
          for (const ex of isl.exercises)
            for (const ch of ex.text)
              expect(allowed.has(ch), `'${ch}' en ${ex.id} (${theme.name}/${isl.name})`).toBe(true);
        }
      });

      it('primer ejercicio calm, último race', () => {
        for (const isl of islands) {
          expect(isl.exercises[0].mode, isl.name).toBe('calm');
          expect(isl.exercises.at(-1)!.mode, isl.name).toBe('race');
        }
      });

      it('ids de ejercicio únicos con prefijo de isla', () => {
        const seen = new Set<string>();
        for (const isl of islands)
          for (const ex of isl.exercises) {
            expect(ex.id.startsWith(`${isl.id}-`)).toBe(true);
            expect(seen.has(ex.id)).toBe(false);
            seen.add(ex.id);
          }
      });

      it('todas las islas tienen historia y emoji', () => {
        for (const isl of islands) {
          expect(isl.story.length).toBeGreaterThan(10);
          expect(isl.emoji.length).toBeGreaterThan(0);
        }
      });
    });
  }
});

describe('learnedKeysUpTo', () => {
  it('mayúsculas desde la 12 y tildes desde la 13', () => {
    expect(learnedKeysUpTo(11)).not.toContain('A');
    expect(learnedKeysUpTo(12)).toContain('A');
    expect(learnedKeysUpTo(12)).not.toContain('á');
    expect(learnedKeysUpTo(13)).toContain('á');
    expect(learnedKeysUpTo(13)).toContain('¿');
  });
});

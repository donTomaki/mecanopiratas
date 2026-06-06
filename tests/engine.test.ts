import { describe, it, expect } from 'vitest';
import { ExerciseEngine } from '../src/core/engine';
import type { Exercise } from '../src/core/types';

const calm: Exercise = { id: 't1', title: 't', mode: 'calm', text: 'fj f' };
const race: Exercise = { id: 't2', title: 't', mode: 'race', text: 'fff' };

describe('ExerciseEngine', () => {
  it('avanza con caracteres correctos hasta finished', () => {
    const e = new ExerciseEngine(calm);
    expect(e.handleChar('f')).toBe('correct');
    expect(e.handleChar('j')).toBe('correct');
    expect(e.handleChar(' ')).toBe('correct');
    expect(e.handleChar('f')).toBe('finished');
    expect(e.snapshot().done).toBe(true);
    expect(e.snapshot().accuracy).toBe(100);
    expect(e.snapshot().progress).toBe(1);
  });

  it('expectedChar devuelve el carácter actual y null al acabar', () => {
    const e = new ExerciseEngine(race);
    expect(e.expectedChar()).toBe('f');
    e.handleChar('f'); e.handleChar('f'); e.handleChar('f');
    expect(e.expectedChar()).toBeNull();
  });

  it('los fallos no avanzan y bajan la precisión', () => {
    const e = new ExerciseEngine(calm);
    expect(e.handleChar('x')).toBe('wrong');
    expect(e.snapshot().pos).toBe(0);
    e.handleChar('f');
    expect(e.snapshot().accuracy).toBe(50);
  });

  it('en race 3 fallos → failed y deja de aceptar teclas', () => {
    const e = new ExerciseEngine(race);
    expect(e.snapshot().hearts).toBe(3);
    e.handleChar('x');
    e.handleChar('x');
    expect(e.handleChar('x')).toBe('failed');
    expect(e.snapshot().failed).toBe(true);
    expect(e.handleChar('f')).toBe('ignored');
  });

  it('en calm nunca falla y hearts es null', () => {
    const c = new ExerciseEngine(calm);
    for (let i = 0; i < 10; i++) c.handleChar('x');
    expect(c.snapshot().failed).toBe(false);
    expect(c.snapshot().hearts).toBeNull();
  });

  it('calcula ppm con reloj inyectado', () => {
    let t = 0;
    const e = new ExerciseEngine(calm, () => t);
    e.handleChar('f');
    t = 3000;
    e.handleChar('j');
    expect(e.snapshot().ppm).toBe(40); // 2 chars en 3 s
  });

  it('cuenta aciertos y fallos por carácter esperado y expone elapsedMs', () => {
    let t = 0;
    const e = new ExerciseEngine(calm, () => t); // text: 'fj f'
    e.handleChar('x'); // fallo esperando 'f'
    e.handleChar('f'); // acierto 'f'
    e.handleChar('x'); // fallo esperando 'j'
    e.handleChar('x'); // fallo esperando 'j'
    e.handleChar('j'); // acierto 'j'
    t = 5000;
    const s = e.snapshot();
    expect(s.errorsByChar).toEqual({ f: 1, j: 2 });
    expect(s.hitsByChar).toEqual({ f: 1, j: 1 });
    expect(s.elapsedMs).toBe(5000);
  });

  it('ignora teclas no imprimibles', () => {
    const e = new ExerciseEngine(calm);
    expect(e.handleChar('Shift')).toBe('ignored');
    expect(e.handleChar('Dead')).toBe('ignored');
    expect(e.handleChar('Enter')).toBe('ignored');
    expect(e.snapshot().total).toBe(0);
  });
});

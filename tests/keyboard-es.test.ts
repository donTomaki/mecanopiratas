import { describe, it, expect } from 'vitest';
import { KEYBOARD_ROWS, findKeyForChar, fingerName, needsShift } from '../src/data/keyboard-es';

describe('keyboard-es', () => {
  it('tiene 5 filas', () => expect(KEYBOARD_ROWS).toHaveLength(5));

  it('la a la pulsa el meñique izquierdo', () => {
    const k = findKeyForChar('a')!;
    expect(k.hand).toBe('left');
    expect(k.finger).toBe('pinky');
  });

  it('la ñ la pulsa el meñique derecho', () => {
    const k = findKeyForChar('ñ')!;
    expect(k.hand).toBe('right');
    expect(k.finger).toBe('pinky');
  });

  it('mayúsculas, tildes y espacio resuelven a una tecla', () => {
    expect(findKeyForChar('A')).toBeTruthy();   // vía shiftChar
    expect(findKeyForChar('á')).toBeTruthy();   // resuelve a la vocal base
    expect(findKeyForChar('á')!.char).toBe('a');
    expect(findKeyForChar(' ')!.finger).toBe('thumb');
  });

  it('los signos ¿ ? ¡ ! resuelven a una tecla', () => {
    expect(findKeyForChar('¡')).toBeTruthy();
    expect(findKeyForChar('!')).toBeTruthy();
    expect(findKeyForChar('¿')).toBeTruthy();
    expect(findKeyForChar('?')).toBeTruthy();
  });

  it('F y J son homeKeys', () => {
    expect(findKeyForChar('f')!.homeKey).toBe(true);
    expect(findKeyForChar('j')!.homeKey).toBe(true);
  });

  it('needsShift detecta mayúsculas y signos con shift', () => {
    expect(needsShift('A')).toBe(true);
    expect(needsShift('a')).toBe(false);
    expect(needsShift('?')).toBe(true);
    expect(needsShift('á')).toBe(false);
  });

  it('fingerName describe en castellano', () => {
    expect(fingerName('left', 'pinky')).toBe('meñique izquierdo');
    expect(fingerName('right', 'ring')).toBe('anular derecho');
    expect(fingerName('right', 'thumb')).toBe('pulgar');
  });

  it('cada tecla escribible tiene mano y dedo', () => {
    for (const row of KEYBOARD_ROWS)
      for (const k of row)
        if (k.char) {
          expect(k.hand, `tecla ${k.label}`).toBeTruthy();
          expect(k.finger, `tecla ${k.label}`).toBeTruthy();
        }
  });
});

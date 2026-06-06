import type { Finger, Hand, KeyDef } from '../core/types';

// Atajos para definir teclas con menos ruido
const k = (
  char: string,
  shiftChar: string,
  hand: Hand,
  finger: Finger,
  opts: Partial<KeyDef> = {},
): KeyDef => ({
  label: char === ' ' ? 'Espacio' : char.toUpperCase(),
  char,
  shiftChar,
  width: 1,
  hand,
  finger,
  ...opts,
});

const special = (label: string, width: number): KeyDef => ({ label, width });

/** Las 5 filas del QWERTY español físico, con anchos relativos reales. */
export const KEYBOARD_ROWS: KeyDef[][] = [
  // Fila de números
  [
    k('º', 'ª', 'left', 'pinky'),
    k('1', '!', 'left', 'pinky'),
    k('2', '"', 'left', 'ring'),
    k('3', '·', 'left', 'middle'),
    k('4', '$', 'left', 'index'),
    k('5', '%', 'left', 'index'),
    k('6', '&', 'right', 'index'),
    k('7', '/', 'right', 'index'),
    k('8', '(', 'right', 'middle'),
    k('9', ')', 'right', 'ring'),
    k('0', '=', 'right', 'pinky'),
    k("'", '?', 'right', 'pinky'),
    k('¡', '¿', 'right', 'pinky'),
    special('⌫', 1.5),
  ],
  // Fila superior
  [
    special('Tab ⇥', 1.5),
    k('q', 'Q', 'left', 'pinky'),
    k('w', 'W', 'left', 'ring'),
    k('e', 'E', 'left', 'middle'),
    k('r', 'R', 'left', 'index'),
    k('t', 'T', 'left', 'index'),
    k('y', 'Y', 'right', 'index'),
    k('u', 'U', 'right', 'index'),
    k('i', 'I', 'right', 'middle'),
    k('o', 'O', 'right', 'ring'),
    k('p', 'P', 'right', 'pinky'),
    k('`', '^', 'right', 'pinky', { label: '`' }),
    k('+', '*', 'right', 'pinky'),
  ],
  // Fila central (home row)
  [
    special('Bloq ⇪', 1.8),
    k('a', 'A', 'left', 'pinky'),
    k('s', 'S', 'left', 'ring'),
    k('d', 'D', 'left', 'middle'),
    k('f', 'F', 'left', 'index', { homeKey: true }),
    k('g', 'G', 'left', 'index'),
    k('h', 'H', 'right', 'index'),
    k('j', 'J', 'right', 'index', { homeKey: true }),
    k('k', 'K', 'right', 'middle'),
    k('l', 'L', 'right', 'ring'),
    k('ñ', 'Ñ', 'right', 'pinky'),
    k('´', '¨', 'right', 'pinky'),
    k('ç', 'Ç', 'right', 'pinky'),
    special('⏎', 1.3),
  ],
  // Fila inferior
  [
    special('⇧', 1.2),
    k('<', '>', 'left', 'pinky'),
    k('z', 'Z', 'left', 'pinky'),
    k('x', 'X', 'left', 'ring'),
    k('c', 'C', 'left', 'middle'),
    k('v', 'V', 'left', 'index'),
    k('b', 'B', 'left', 'index'),
    k('n', 'N', 'right', 'index'),
    k('m', 'M', 'right', 'index'),
    k(',', ';', 'right', 'middle'),
    k('.', ':', 'right', 'ring'),
    k('-', '_', 'right', 'pinky'),
    special('⇧ Mayús', 2.6),
  ],
  // Barra espaciadora
  [k(' ', ' ', 'right', 'thumb', { width: 6 })],
];

const ACCENT_BASE: Record<string, string> = {
  á: 'a', é: 'e', í: 'i', ó: 'o', ú: 'u', ü: 'u',
  Á: 'A', É: 'E', Í: 'I', Ó: 'O', Ú: 'U', Ü: 'U',
};

const allKeys: KeyDef[] = KEYBOARD_ROWS.flat();

/** Encuentra la tecla física que produce un carácter (resuelve tildes a su vocal base). */
export function findKeyForChar(char: string): KeyDef | null {
  const target = ACCENT_BASE[char] ?? char;
  return (
    allKeys.find((key) => key.char === target) ??
    allKeys.find((key) => key.shiftChar === target) ??
    null
  );
}

/** ¿Hace falta mantener Shift para escribir este carácter? */
export function needsShift(char: string): boolean {
  const target = ACCENT_BASE[char] ?? char;
  if (allKeys.some((key) => key.char === target)) return false;
  return allKeys.some((key) => key.shiftChar === target);
}

const FINGER_ES: Record<Finger, string> = {
  pinky: 'meñique',
  ring: 'anular',
  middle: 'corazón',
  index: 'índice',
  thumb: 'pulgar',
};

const HAND_ES: Record<Hand, string> = { left: 'izquierdo', right: 'derecho' };

/** Nombre del dedo en castellano: "meñique izquierdo", "pulgar"… */
export function fingerName(hand: Hand, finger: Finger): string {
  if (finger === 'thumb') return 'pulgar';
  return `${FINGER_ES[finger]} ${HAND_ES[hand]}`;
}

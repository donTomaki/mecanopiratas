import type { Finger, Hand } from '../core/types';
import { KEYBOARD_ROWS, findKeyForChar, fingerName, needsShift } from '../data/keyboard-es';
import { el } from './components';

export interface KeyboardView {
  /** Ilumina la tecla objetivo (y los Shift si hace falta) + dedo de la mano guía. */
  highlight(char: string | null): void;
  /** Feedback visual al pulsar. */
  flash(char: string, ok: boolean): void;
}

const KEY_UNIT_REM = 2.9; // ancho de una tecla normal

/** Coordenadas de dedos para la mano SVG izquierda (se refleja para la derecha). */
const FINGERS_LEFT: { finger: Finger; x: number; y: number; h: number }[] = [
  { finger: 'pinky', x: 14, y: 34, h: 30 },
  { finger: 'ring', x: 32, y: 20, h: 44 },
  { finger: 'middle', x: 50, y: 12, h: 52 },
  { finger: 'index', x: 68, y: 20, h: 44 },
];

function handSvg(hand: Hand): SVGSVGElement {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 120 110');
  svg.setAttribute('width', '110');
  svg.setAttribute('height', '100');

  const mirror = (x: number, w: number) => (hand === 'left' ? x : 120 - x - w);

  for (const f of FINGERS_LEFT) {
    const rect = document.createElementNS(ns, 'rect');
    rect.setAttribute('x', String(mirror(f.x, 15)));
    rect.setAttribute('y', String(f.y));
    rect.setAttribute('width', '15');
    rect.setAttribute('height', String(f.h));
    rect.setAttribute('rx', '7');
    rect.setAttribute('class', 'finger');
    rect.dataset.finger = f.finger;
    rect.dataset.hand = hand;
    svg.appendChild(rect);
  }

  // Pulgar (inclinado hacia el centro)
  const thumb = document.createElementNS(ns, 'rect');
  thumb.setAttribute('x', String(mirror(88, 14)));
  thumb.setAttribute('y', '62');
  thumb.setAttribute('width', '14');
  thumb.setAttribute('height', '34');
  thumb.setAttribute('rx', '7');
  thumb.setAttribute(
    'transform',
    hand === 'left' ? 'rotate(-35 95 62)' : 'rotate(35 25 62)',
  );
  thumb.setAttribute('class', 'finger');
  thumb.dataset.finger = 'thumb';
  thumb.dataset.hand = hand;
  svg.appendChild(thumb);

  // Palma
  const palm = document.createElementNS(ns, 'rect');
  palm.setAttribute('x', String(mirror(12, 73)));
  palm.setAttribute('y', '58');
  palm.setAttribute('width', '73');
  palm.setAttribute('height', '48');
  palm.setAttribute('rx', '22');
  palm.setAttribute('class', 'palm');
  svg.appendChild(palm);

  return svg;
}

/** Pinta el teclado QWERTY ES escalonado + manos guía y devuelve su API. */
export function renderKeyboard(container: HTMLElement): KeyboardView {
  const board = el('div', 'keyboard');
  const rowsBox = el('div', 'kb-rows');

  // Mapa carácter→elemento para iluminar/flashear
  const keyEls = new Map<string, HTMLElement>();
  const shiftEls: HTMLElement[] = [];

  for (const row of KEYBOARD_ROWS) {
    const rowEl = el('div', 'kb-row');
    for (const keyDef of row) {
      const isSpecial = !keyDef.char;
      const keyEl = el('span', `key${isSpecial ? ' special' : ''}`, keyDef.label);
      keyEl.style.width = `${keyDef.width * KEY_UNIT_REM}rem`;
      if (keyDef.homeKey) keyEl.classList.add('home-key');
      if (keyDef.char) {
        keyEls.set(keyDef.char, keyEl);
        if (keyDef.shiftChar && keyDef.shiftChar !== keyDef.char)
          keyEls.set(keyDef.shiftChar, keyEl);
      }
      if (keyDef.label.startsWith('⇧')) shiftEls.push(keyEl);
      rowEl.appendChild(keyEl);
    }
    rowsBox.appendChild(rowEl);
  }
  board.appendChild(rowsBox);

  // Manos guía
  const hands = el('div', 'hands');
  const leftHand = el('div', 'hand');
  leftHand.appendChild(handSvg('left'));
  const rightHand = el('div', 'hand');
  rightHand.appendChild(handSvg('right'));
  hands.append(leftHand, rightHand);
  board.appendChild(hands);

  const hint = el('div', 'finger-hint');
  board.appendChild(hint);

  container.appendChild(board);

  const elementForChar = (char: string): HTMLElement | undefined => {
    const keyDef = findKeyForChar(char);
    if (!keyDef?.char) return undefined;
    return keyEls.get(keyDef.char);
  };

  let highlighted: HTMLElement[] = [];

  return {
    highlight(char) {
      for (const node of highlighted) node.classList.remove('target');
      highlighted = [];
      board.querySelectorAll('.finger.active').forEach((f) => f.classList.remove('active'));
      hint.textContent = '';
      if (char === null) return;

      const keyEl = elementForChar(char);
      if (keyEl) {
        keyEl.classList.add('target');
        highlighted.push(keyEl);
      }
      if (needsShift(char)) {
        for (const s of shiftEls) {
          s.classList.add('target');
          highlighted.push(s);
        }
      }

      const keyDef = findKeyForChar(char);
      if (keyDef?.hand && keyDef.finger) {
        const fingerEl = board.querySelector(
          `.finger[data-hand="${keyDef.hand}"][data-finger="${keyDef.finger}"]`,
        );
        fingerEl?.classList.add('active');
        hint.textContent = `Dedo: ${fingerName(keyDef.hand, keyDef.finger)}`;
      }
    },

    flash(char, ok) {
      const keyEl = elementForChar(char);
      if (!keyEl) return;
      const cls = ok ? 'flash-ok' : 'flash-bad';
      keyEl.classList.add(cls);
      setTimeout(() => keyEl.classList.remove(cls), 180);
    },
  };
}

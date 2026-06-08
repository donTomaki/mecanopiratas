/** Precisión 0-100 redondeada a 1 decimal. Sin pulsaciones → 100. */
export function accuracy(correct: number, total: number): number {
  if (total === 0) return 100;
  return Math.round((correct / total) * 1000) / 10;
}

/** Tope de letras por minuto: la escritura sintética/instantánea no debe dar valores absurdos. */
export const MAX_PPM = 300;

/** Pulsaciones por minuto, con tope MAX_PPM. Sin tiempo transcurrido → 0. */
export function ppm(chars: number, elapsedMs: number): number {
  if (elapsedMs <= 0) return 0;
  return Math.min(Math.round((chars / elapsedMs) * 60_000), MAX_PPM);
}

/** Estrellas según precisión: ≥97→3, ≥90→2, ≥80→1, si no 0. */
export function starsFor(acc: number): 0 | 1 | 2 | 3 {
  if (acc >= 97) return 3;
  if (acc >= 90) return 2;
  if (acc >= 80) return 1;
  return 0;
}

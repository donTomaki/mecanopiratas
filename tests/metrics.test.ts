import { describe, it, expect } from 'vitest';
import { accuracy, MAX_PPM, ppm, starsFor } from '../src/core/metrics';

describe('metrics', () => {
  it('accuracy = correctas / pulsaciones totales', () => {
    expect(accuracy(18, 20)).toBe(90);
    expect(accuracy(0, 0)).toBe(100); // sin pulsaciones aún
    expect(accuracy(1, 3)).toBe(33.3); // redondeo a 1 decimal
  });

  it('ppm = caracteres por minuto', () => {
    expect(ppm(60, 60_000)).toBe(60);
    expect(ppm(30, 30_000)).toBe(60);
    expect(ppm(10, 0)).toBe(0); // sin tiempo no hay velocidad
  });

  it('ppm tope: la escritura sintética/instantánea no supera MAX_PPM', () => {
    expect(MAX_PPM).toBe(300);
    expect(ppm(1000, 1)).toBe(MAX_PPM); // valor absurdo → tope
    expect(ppm(300, 1)).toBe(MAX_PPM); // justo en el límite tras el cálculo
    expect(ppm(150, 30_000)).toBe(300); // 300 lpm reales → sin recorte
    expect(ppm(149, 30_000)).toBe(298); // por debajo del tope se respeta
  });

  it('estrellas: ≥97→3, ≥90→2, ≥80→1, si no 0', () => {
    expect(starsFor(100)).toBe(3);
    expect(starsFor(97)).toBe(3);
    expect(starsFor(96.9)).toBe(2);
    expect(starsFor(90)).toBe(2);
    expect(starsFor(89.9)).toBe(1);
    expect(starsFor(80)).toBe(1);
    expect(starsFor(79)).toBe(0);
  });
});

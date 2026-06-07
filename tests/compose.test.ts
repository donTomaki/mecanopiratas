import { describe, it, expect } from 'vitest';
import { ISLANDS as LEGACY_ISLANDS } from '../src/data/islands';

describe('regresión piratas (fase 1: captura)', () => {
  it('snapshot del contenido pirata actual', () => {
    expect(LEGACY_ISLANDS).toMatchSnapshot();
  });
});

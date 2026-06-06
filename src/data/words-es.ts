/**
 * Generador determinista de ejercicios de letras y bancos de palabras
 * castellanas restringidas a las teclas aprendidas en cada etapa.
 */

function lcg(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}

/** Grupos de 2-3 letras pseudoaleatorias (deterministas) separados por espacio. */
export function lettersDrill(keys: string[], groups: number, seed: number): string {
  const rnd = lcg(seed);
  const parts: string[] = [];
  for (let g = 0; g < groups; g++) {
    const size = 2 + Math.floor(rnd() * 2); // 2 o 3 letras
    let s = '';
    for (let i = 0; i < size; i++) s += keys[Math.floor(rnd() * keys.length)];
    parts.push(s);
  }
  return parts.join(' ');
}

/** Palabras reales por isla, usando SOLO letras aprendidas hasta esa isla. */
export const WORDS_BY_ISLAND: Record<number, string[]> = {
  4: ['asa', 'sal', 'las', 'sala', 'salsa', 'falda', 'salada', 'lasaña'],
  5: ['hada', 'gasa', 'alga', 'gala', 'salga', 'halaga'],
  6: ['seda', 'isla', 'idea', 'fiel', 'salida', 'iglesia', 'aldeas'],
  7: ['risa', 'rueda', 'jugar', 'lugar', 'dura', 'fresa', 'aguja'],
  8: ['tarta', 'yate', 'fruta', 'tierra', 'gata', 'ayuda', 'rey', 'tigre'],
  9: ['oro', 'pulpo', 'queso', 'espada', 'puerta', 'pirata', 'loro', 'tesoro', 'playa', 'perla'],
  10: ['barco', 'mapa', 'cofre', 'vela', 'mar', 'cueva', 'marea', 'brisa', 'remo', 'bote'],
};

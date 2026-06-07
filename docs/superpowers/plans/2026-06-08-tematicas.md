# Temáticas seleccionables — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Permitir que cada perfil juegue MecanoPiratas bajo una de cuatro temáticas (piratas, espacio, mágico, naturaleza), cambiando ambientación visual, textos, vocabulario y tienda sin alterar la pedagogía.

**Architecture:** Se separa la pedagogía (qué teclas enseña cada etapa, drills deterministas, estructura de ejercicios) en un **esqueleto** único (`src/data/skeleton.ts`), y la ambientación en **temas** (`src/data/themes/*.ts`). Una función pura `buildIslands(theme)` compone esqueleto + tema y produce el `Island[]` que ya consumen las pantallas. El tema se guarda por perfil (`Profile.theme`), se elige al crear y se cambia en ajustes; es solo cosmético (progreso compartido). La paleta de colores son variables CSS aplicadas en runtime.

**Tech Stack:** TypeScript, Vite, Vitest. DOM sin framework. Estado en `localStorage`.

**Spec:** `docs/superpowers/specs/2026-06-08-tematicas-design.md`

---

## Estructura de ficheros

**Crear:**
- `src/data/themes/types.ts` — tipos `Theme`, `StageTheme`, `ShopItem` (movido), `SoundProfile`.
- `src/data/skeleton.ts` — `STAGES: StageSkeleton[]`, `getStage`, `learnedKeysUpTo`, `neutralWords`, `neutralPhrase`.
- `src/data/compose.ts` — `buildIslands(theme)`, `buildIsland(theme, id)`.
- `src/data/themes/pirates.ts` — tema piratas (extraído del `islands.ts` actual).
- `src/data/themes/space.ts` — tema espacio.
- `src/data/themes/magic.ts` — tema mágico.
- `src/data/themes/nature.ts` — tema naturaleza.
- `src/data/themes/registry.ts` — `THEMES`, `getTheme`, `THEME_LIST`, `ThemeId`.
- `src/services/palette.ts` — `applyTheme(theme)`, `resetPalette()`.
- `tests/compose.test.ts` — regresión piratas + estructura + restricción de teclas para todos los temas.
- `tests/themes-shop.test.ts` — composición de tienda por tema.

**Modificar:**
- `src/core/types.ts` — añadir `theme: ThemeId` a `Profile`.
- `src/data/shop.ts` — pasar a funciones tema-conscientes.
- `src/data/words-es.ts` — sin cambios de API (sigue exportando `lettersDrill`, `WORDS_BY_ISLAND`); `WORDS_BY_ISLAND` pasa a ser el banco neutro.
- `src/services/storage.ts` — migración v2→v3, `createProfile` con `theme`.
- `src/core/progression.ts` — usar `getStage` (esqueleto) en vez de `getIsland`.
- `src/screens/profile-select.ts` — selector de tema al crear perfil.
- `src/screens/map.ts`, `level.ts`, `results.ts`, `shop.ts`, `progress.ts`, `parents.ts` — usar tema activo / esqueleto.
- `src/ui/components.ts` — `header` muestra moneda del tema; botón "Cambiar temática" en ajustes.
- `src/main.ts` — aplicar paleta del tema al navegar.
- `tests/islands.test.ts` — eliminar (sustituido por `compose.test.ts`).
- `src/data/islands.ts` — eliminar al final (su contenido vive ahora en skeleton + pirates).

---

## Task 1: Tipos de tema y ShopItem

**Files:**
- Create: `src/data/themes/types.ts`
- Test: (sin test; solo tipos)

- [ ] **Step 1: Crear el fichero de tipos**

`src/data/themes/types.ts`:

```ts
import type { ExerciseMode } from '../../core/types';

export type ThemeId = 'pirates' | 'space' | 'magic' | 'nature';

/** Origen del texto de un ejercicio dentro del esqueleto. */
export type ExerciseSource =
  | { kind: 'fixed'; text: string }                       // texto neutro idéntico en todos los temas
  | { kind: 'drill'; keys: string[]; groups: number; seed: number } // drill determinista
  | { kind: 'words' }                                     // banco de palabras (tema o neutro)
  | { kind: 'phrase' };                                   // frase (tema o neutro)

export interface ExerciseSlot {
  id: string;            // "4-3"
  mode: ExerciseMode;    // 'calm' | 'race'
  source: ExerciseSource;
}

export interface StageSkeleton {
  id: number;            // 1..14
  newKeys: string[];     // teclas que enseña la etapa
  exercises: ExerciseSlot[];
}

export interface ShopItem {
  id: string;            // con prefijo de tema: "space/ship-classic"
  kind: 'ship' | 'pet';
  emoji: string;
  name: string;
  price: number;
}

export interface SoundProfile {
  // Hueco para tematización sonora futura (no usado aún).
  hitFreq?: number;
}

export interface StageTheme {
  name: string;
  emoji: string;
  story: string;
  /** Título por id de ejercicio ("4-3" → "Primeras palabras"). */
  exerciseTitles: Record<string, string>;
  /** Banco temático para slots 'words' (solo letras aprendidas). Si falta, neutro. */
  words?: string[];
  /** Texto temático para slots 'phrase', por id de ejercicio. Si falta, neutro. */
  phrases?: Record<string, string>;
}

export interface Theme {
  id: ThemeId;
  name: string;
  emoji: string;
  palette: Record<string, string>;          // variable CSS (sin "--") → valor
  currency: { name: string; emoji: string };
  finalPrize: { name: string; emoji: string };
  stages: Record<number, StageTheme>;        // 1..14
  shop: ShopItem[];                          // 4 ship + 4 pet
  sound?: SoundProfile;
}
```

- [ ] **Step 2: Verificar que compila**

Run: `npx tsc --noEmit`
Expected: sin errores (tipos nuevos, nada los usa todavía).

- [ ] **Step 3: Commit**

```bash
git add src/data/themes/types.ts
git commit -m "feat(themes): tipos base de Theme y esqueleto"
```

---

## Task 2: Esqueleto pedagógico

Extrae de `src/data/islands.ts` la estructura (newKeys, ids, modos, fuentes de texto) y `learnedKeysUpTo`. El texto neutro de cada slot `fixed`/`phrase` y el banco neutro de `words` reproducen EXACTAMENTE el contenido actual de piratas, de modo que la composición con el tema piratas sea idéntica a hoy.

**Files:**
- Create: `src/data/skeleton.ts`
- Modify: `src/data/words-es.ts` (sin cambios de código; se documenta que es el banco neutro)

- [ ] **Step 1: Crear el esqueleto**

`src/data/skeleton.ts`:

```ts
import type { ExerciseSlot, StageSkeleton } from './themes/types';
import { WORDS_BY_ISLAND, lettersDrill } from './words-es';

const fixed = (id: string, mode: 'calm' | 'race', text: string): ExerciseSlot => ({
  id, mode, source: { kind: 'fixed', text },
});
const drill = (id: string, keys: string[], groups: number, seed: number): ExerciseSlot => ({
  id, mode: 'calm', source: { kind: 'drill', keys, groups, seed },
});
const words = (id: string): ExerciseSlot => ({ id, mode: 'calm', source: { kind: 'words' } });
const phrase = (id: string, mode: 'calm' | 'race'): ExerciseSlot => ({
  id, mode, source: { kind: 'phrase' },
});

export const STAGES: StageSkeleton[] = [
  { id: 1, newKeys: ['f', 'j'], exercises: [
    fixed('1-1', 'calm', 'fff jjj fff jjj fj fj'),
    drill('1-2', ['f', 'j'], 8, 11),
    fixed('1-3', 'race', 'fj jf ff jj fj jf'),
  ] },
  { id: 2, newKeys: ['d', 'k'], exercises: [
    fixed('2-1', 'calm', 'ddd kkk ddd kkk dk dk'),
    drill('2-2', ['d', 'k', 'f', 'j'], 8, 22),
    fixed('2-3', 'race', 'dk fj kd jf dd kk fj'),
  ] },
  { id: 3, newKeys: ['s', 'l'], exercises: [
    fixed('3-1', 'calm', 'sss lll sss lll sl sl'),
    drill('3-2', ['s', 'l', 'd', 'k', 'f', 'j'], 8, 33),
    fixed('3-3', 'race', 'sl dk fj ls kd jf sl'),
  ] },
  { id: 4, newKeys: ['a', 'ñ'], exercises: [
    fixed('4-1', 'calm', 'aaa ñññ aaa ñññ añ añ'),
    drill('4-2', ['a', 's', 'd', 'f', 'j', 'k', 'l', 'ñ'], 9, 44),
    words('4-3'),
    phrase('4-4', 'race'),
  ] },
  { id: 5, newKeys: ['g', 'h'], exercises: [
    fixed('5-1', 'calm', 'ggg hhh ggg hhh gh gh'),
    drill('5-2', ['g', 'h', 'f', 'j', 'a', 'ñ'], 9, 55),
    words('5-3'),
    phrase('5-4', 'race'),
  ] },
  { id: 6, newKeys: ['e', 'i'], exercises: [
    fixed('6-1', 'calm', 'eee iii eee iii ei ei'),
    drill('6-2', ['e', 'i', 'd', 'k', 's', 'l'], 9, 66),
    words('6-3'),
    phrase('6-4', 'race'),
  ] },
  { id: 7, newKeys: ['r', 'u'], exercises: [
    fixed('7-1', 'calm', 'rrr uuu rrr uuu ru ru'),
    drill('7-2', ['r', 'u', 'f', 'j', 'e', 'i'], 9, 77),
    words('7-3'),
    phrase('7-4', 'race'),
  ] },
  { id: 8, newKeys: ['t', 'y'], exercises: [
    fixed('8-1', 'calm', 'ttt yyy ttt yyy ty ty'),
    drill('8-2', ['t', 'y', 'r', 'u', 'g', 'h'], 9, 88),
    words('8-3'),
    phrase('8-4', 'race'),
  ] },
  { id: 9, newKeys: ['q', 'w', 'o', 'p'], exercises: [
    fixed('9-1', 'calm', 'qqq ppp www ooo qp wo'),
    drill('9-2', ['q', 'w', 'o', 'p', 'a', 's', 'l', 'ñ'], 9, 99),
    words('9-3'),
    phrase('9-4', 'race'),
  ] },
  { id: 10, newKeys: ['v', 'm', 'c', 'b'], exercises: [
    fixed('10-1', 'calm', 'vvv mmm ccc bbb vm cb'),
    drill('10-2', ['v', 'm', 'c', 'b', 'f', 'j', 'e', 'i'], 9, 110),
    words('10-3'),
    phrase('10-4', 'race'),
  ] },
  { id: 11, newKeys: ['z', 'x', 'n', ',', '.'], exercises: [
    fixed('11-1', 'calm', 'zzz xxx nnn zx zn xn'),
    phrase('11-2', 'calm'),
    phrase('11-3', 'calm'),
    phrase('11-4', 'race'),
  ] },
  { id: 12, newKeys: ['⇧'], exercises: [
    phrase('12-1', 'calm'),
    phrase('12-2', 'calm'),
    phrase('12-3', 'race'),
  ] },
  { id: 13, newKeys: ['´', '¿', '?', '¡', '!'], exercises: [
    phrase('13-1', 'calm'),
    phrase('13-2', 'calm'),
    phrase('13-3', 'race'),
  ] },
  { id: 14, newKeys: [], exercises: [
    phrase('14-1', 'calm'),
    phrase('14-2', 'calm'),
    phrase('14-3', 'calm'),
    phrase('14-4', 'race'),
  ] },
];

/** Texto neutro (compartido) para slots 'phrase' sin override de tema.
 *  Coincide con el contenido pirata actual → piratas no necesita override. */
export const NEUTRAL_PHRASES: Record<string, string> = {
  '4-4': 'sal a la sala salsa salada',
  '5-4': 'la hada salga a la gala',
  '6-4': 'la salida de la isla es la idea',
  '7-4': 'la fresa dura es del lugar',
  '8-4': 'el rey del yate trae la tarta',
  '9-4': 'el pirata guarda el tesoro de oro',
  '10-4': 'el barco lleva el cofre del tesoro',
  '11-2': 'un cofre lleno de monedas de oro.',
  '11-3': 'el zorro nada, la foca salta.',
  '11-4': 'el pirata navega con su mapa azul.',
  '12-1': 'Vera Mar Isla Tesoro Pirata Paco',
  '12-2': 'El loro de Vera habla mucho.',
  '12-3': 'La Isla del Tesoro es de Vera.',
  '13-1': 'mamá papá café sofá bebé',
  '13-2': '¿dónde está el tesoro?',
  '13-3': '¡tierra a la vista! el capitán navegó.',
  '14-1': 'el valiente pirata busca el tesoro escondido.',
  '14-2': 'Vera y su loro navegan hacia la isla final.',
  '14-3': '¿lo tienes todo listo? ¡zarpamos!',
  '14-4': '¡lo conseguiste! eres el gran pirata del teclado.',
};

/** Texto de un slot 'words': banco del tema o, si falta, banco neutro. */
export function wordsText(stageId: number, themeWords?: string[]): string {
  const bank = themeWords ?? WORDS_BY_ISLAND[stageId] ?? [];
  return bank.join(' ');
}

/** Genera el texto final de un slot a partir de su fuente. */
export function slotText(
  slot: ExerciseSlot,
  themeWords?: string[],
  themePhrases?: Record<string, string>,
): string {
  switch (slot.source.kind) {
    case 'fixed':
      return slot.source.text;
    case 'drill':
      return lettersDrill(slot.source.keys, slot.source.groups, slot.source.seed);
    case 'words':
      return wordsText(Number(slot.id.split('-')[0]), themeWords);
    case 'phrase':
      return themePhrases?.[slot.id] ?? NEUTRAL_PHRASES[slot.id] ?? '';
  }
}

const ACCENT_KEYS = [...'áéíóúÁÉÍÓÚ¿?¡!'];

export function learnedKeysUpTo(stageId: number): string[] {
  const learned = new Set<string>();
  for (const stage of STAGES) {
    if (stage.id > stageId) break;
    if (stage.id === 12) {
      for (const ch of [...learned]) if (/[a-zñç]/.test(ch)) learned.add(ch.toUpperCase());
    } else if (stage.id === 13) {
      for (const ch of ACCENT_KEYS) learned.add(ch);
    } else {
      for (const ch of stage.newKeys) learned.add(ch);
    }
  }
  return [...learned];
}

export function getStage(id: number): StageSkeleton {
  const stage = STAGES.find((s) => s.id === id);
  if (!stage) throw new Error(`Etapa desconocida: ${id}`);
  return stage;
}
```

- [ ] **Step 2: Verificar que compila**

Run: `npx tsc --noEmit`
Expected: sin errores.

- [ ] **Step 3: Commit**

```bash
git add src/data/skeleton.ts
git commit -m "feat(themes): esqueleto pedagógico con fuentes de ejercicio y banco neutro"
```

---

## Task 3: Composición y tema piratas + test de regresión

Crea `buildIslands`/`buildIsland`, el tema piratas (extraído del actual `islands.ts`) y un test que prueba que la composición de piratas reproduce EXACTAMENTE el `ISLANDS` actual (snapshot).

**Files:**
- Create: `src/data/compose.ts`, `src/data/themes/pirates.ts`
- Create: `tests/compose.test.ts`

- [ ] **Step 1: Crear `buildIslands`/`buildIsland`**

`src/data/compose.ts`:

```ts
import type { Exercise, Island } from '../core/types';
import type { Theme } from './themes/types';
import { STAGES, getStage, slotText } from './skeleton';

export function buildIsland(theme: Theme, id: number): Island {
  const stage = getStage(id);
  const t = theme.stages[id];
  if (!t) throw new Error(`El tema '${theme.id}' no define la etapa ${id}`);
  const exercises: Exercise[] = stage.exercises.map((slot) => ({
    id: slot.id,
    title: t.exerciseTitles[slot.id] ?? slot.id,
    mode: slot.mode,
    text: slotText(slot, t.words, t.phrases),
  }));
  return { id: stage.id, name: t.name, emoji: t.emoji, newKeys: stage.newKeys, story: t.story, exercises };
}

export function buildIslands(theme: Theme): Island[] {
  return STAGES.map((s) => buildIsland(theme, s.id));
}
```

- [ ] **Step 2: Crear el tema piratas (extracción fiel del contenido actual)**

`src/data/themes/pirates.ts`. Los títulos, nombres, emojis e historias se copian EXACTAMENTE del `src/data/islands.ts` actual. `words`/`phrases` se omiten: piratas hereda el banco neutro (que ya es el pirata).

```ts
import type { Theme } from './types';

const SHOP = [
  { id: 'pirates/ship-classic', kind: 'ship', emoji: '⛵', name: 'Velero clásico', price: 0 },
  { id: 'pirates/ship-speed', kind: 'ship', emoji: '🚤', name: 'Lancha veloz', price: 50 },
  { id: 'pirates/ship-ferry', kind: 'ship', emoji: '⛴️', name: 'Gran ferry', price: 120 },
  { id: 'pirates/ship-galleon', kind: 'ship', emoji: '🚢', name: 'Galeón real', price: 250 },
  { id: 'pirates/pet-parrot', kind: 'pet', emoji: '🦜', name: 'Loro parlanchín', price: 40 },
  { id: 'pirates/pet-monkey', kind: 'pet', emoji: '🐒', name: 'Mono travieso', price: 80 },
  { id: 'pirates/pet-turtle', kind: 'pet', emoji: '🐢', name: 'Tortuga sabia', price: 120 },
  { id: 'pirates/pet-dragon', kind: 'pet', emoji: '🐉', name: 'Dragón legendario', price: 300 },
] as const;

export const pirates: Theme = {
  id: 'pirates',
  name: 'Piratas',
  emoji: '🏴‍☠️',
  currency: { name: 'doblones', emoji: '💰' },
  finalPrize: { name: 'Tesoro Legendario', emoji: '🏆' },
  palette: {
    sand: '#ffecb3', 'sand-dark': '#ffe082',
    sea: '#74c2e3', 'sea-light': '#aedff0', 'sea-deep': '#3a9cc9',
    wood: '#5d4037', 'wood-light': '#8d6e63', 'wood-mid': '#6d4c41',
    gold: '#ffb300', 'gold-light': '#ffe082',
    ink: '#3e2723', paper: '#fff8e1',
  },
  shop: SHOP.map((s) => ({ ...s })),
  stages: {
    1: { name: 'Playa de la Posición Base', emoji: '🏖️',
      story: '¡Bienvenido a bordo, grumete! Pon los dedos índice sobre la F y la J: son tus teclas guía, ¡tócalas y nota las marcas!',
      exerciseTitles: { '1-1': 'Los dedos guía', '1-2': 'Mezcla de F y J', '1-3': '¡Carrera a la playa!' } },
    2: { name: 'Cala de los Índices', emoji: '⛱️',
      story: 'Los dedos corazón entran en acción: la D y la K viven justo al lado de tus teclas guía.',
      exerciseTitles: { '2-1': 'Llegan D y K', '2-2': 'Mezcla pirata', '2-3': '¡Carrera a la cala!' } },
    3: { name: 'Bahía Central', emoji: '🌊',
      story: 'Los dedos anulares se estrenan con la S y la L. ¡Tu tripulación de dedos crece!',
      exerciseTitles: { '3-1': 'Llegan S y L', '3-2': 'Mezcla pirata', '3-3': '¡Carrera a la bahía!' } },
    4: { name: 'Isla de la Fila Central', emoji: '🏝️',
      story: 'Los meñiques completan la fila central con la A y la Ñ. ¡Ya puedes escribir tus primeras palabras de verdad!',
      exerciseTitles: { '4-1': 'Llegan A y Ñ', '4-2': 'Toda la fila central', '4-3': 'Primeras palabras', '4-4': '¡Carrera a la isla!' } },
    5: { name: 'Arrecife G-H', emoji: '🪸',
      story: 'Estira los índices hacia el centro: la G y la H custodian el corazón del teclado.',
      exerciseTitles: { '5-1': 'Llegan G y H', '5-2': 'Mezcla pirata', '5-3': 'Palabras del arrecife', '5-4': '¡Carrera al arrecife!' } },
    6: { name: 'Acantilado Superior', emoji: '⛰️',
      story: '¡Toca subir! Los dedos corazón saltan a la fila de arriba para alcanzar la E y la I.',
      exerciseTitles: { '6-1': 'Llegan E e I', '6-2': 'Saltos arriba', '6-3': 'Palabras del acantilado', '6-4': '¡Carrera al acantilado!' } },
    7: { name: 'Cueva R-U', emoji: '🕳️',
      story: 'En la cueva resuenan la R y la U. Los índices suben a explorarla con valentía.',
      exerciseTitles: { '7-1': 'Llegan R y U', '7-2': 'Mezcla pirata', '7-3': 'Palabras de la cueva', '7-4': '¡Carrera a la cueva!' } },
    8: { name: 'Monte T-Y', emoji: '🗻',
      story: 'Desde la cima del monte se ven la T y la Y. ¡Tus índices ya dominan media montaña!',
      exerciseTitles: { '8-1': 'Llegan T e Y', '8-2': 'Mezcla pirata', '8-3': 'Palabras del monte', '8-4': '¡Carrera al monte!' } },
    9: { name: 'Selva Q-P, W-O', emoji: '🌴',
      story: 'La selva esconde las últimas letras de arriba: Q, W, O y P. ¡Meñiques y anulares al rescate!',
      exerciseTitles: { '9-1': 'Llegan Q, W, O y P', '9-2': 'Mezcla pirata', '9-3': 'Palabras de la selva', '9-4': '¡Carrera por la selva!' } },
    10: { name: 'Pantano Inferior', emoji: '🐊',
      story: 'Cuidado al bajar al pantano: la V, la M, la C y la B viven en la fila de abajo.',
      exerciseTitles: { '10-1': 'Llegan V, M, C y B', '10-2': 'Mezcla pirata', '10-3': 'Palabras del pantano', '10-4': '¡Carrera por el pantano!' } },
    11: { name: 'Volcán Z-N', emoji: '🌋',
      story: '¡El volcán retumba! Con la Z, la X, la N, la coma y el punto ya conoces todas las letras.',
      exerciseTitles: { '11-1': 'Llegan Z, X y N', '11-2': 'Frases con chispa', '11-3': 'Más frases', '11-4': '¡Carrera al volcán!' } },
    12: { name: 'Templo de las Mayúsculas', emoji: '🛕',
      story: 'En el templo aprenderás el poder de las MAYÚSCULAS: mantén pulsada la tecla Shift con el meñique libre.',
      exerciseTitles: { '12-1': 'Nombres propios', '12-2': 'Frases con mayúscula', '12-3': '¡Carrera al templo!' } },
    13: { name: 'Gruta de los Acentos', emoji: '💎',
      story: 'La gruta brilla con tildes y signos mágicos: pulsa la tecla ´ y después la vocal para acentuarla.',
      exerciseTitles: { '13-1': 'Palabras con tilde', '13-2': 'Preguntas piratas', '13-3': '¡Carrera a la gruta!' } },
    14: { name: 'Isla del Tesoro Legendario', emoji: '🏆',
      story: '¡Has llegado al final del mapa! Demuestra todo lo aprendido y el Tesoro Legendario será tuyo.',
      exerciseTitles: { '14-1': 'La gran travesía', '14-2': 'Rumbo final', '14-3': '¿Preparado?', '14-4': '¡El Tesoro Legendario!' } },
  },
};
```

- [ ] **Step 3: Escribir el test de regresión (genera snapshot del contenido actual)**

Primero capturamos el `ISLANDS` ACTUAL en un snapshot, ANTES de tocar `islands.ts`.

`tests/compose.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { ISLANDS as LEGACY_ISLANDS } from '../src/data/islands';

describe('regresión piratas (fase 1: captura)', () => {
  it('snapshot del contenido pirata actual', () => {
    expect(LEGACY_ISLANDS).toMatchSnapshot();
  });
});
```

- [ ] **Step 4: Ejecutar para generar el snapshot**

Run: `npx vitest run tests/compose.test.ts`
Expected: PASS, crea `tests/__snapshots__/compose.test.ts.snap` (1 snapshot escrito).

- [ ] **Step 5: Commit del snapshot de referencia**

```bash
git add tests/compose.test.ts tests/__snapshots__/compose.test.ts.snap src/data/compose.ts src/data/themes/pirates.ts
git commit -m "test(themes): capturar snapshot del contenido pirata actual + compose y tema piratas"
```

- [ ] **Step 6: Cambiar el test para comparar la composición contra el snapshot**

Reescribe `tests/compose.test.ts` por completo:

```ts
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
```

Este test depende de `registry.ts` (Task 4). Se ejecutará al completar la Task 4. Por ahora solo se guarda.

- [ ] **Step 7: Commit**

```bash
git add tests/compose.test.ts
git commit -m "test(themes): generalizar tests de estructura a todos los temas"
```

---

## Task 4: Registro de temas + temas espacio, mágico y naturaleza

Crea los tres temas nuevos y el registro. Al terminar, el test de la Task 3 debe pasar entero (regresión + estructura + restricción de teclas para los 4 temas).

**Restricción al autorar `words`/`phrases`:** solo letras de `learnedKeysUpTo(isla)`. Recordatorio de letras disponibles: I8 sin `o` ni `b c m n p q v w x z`; I9 añade `o p q w`; I10 añade `b c m v` (aún sin `n`); I11 añade `z x n , .`; I12 mayúsculas; I13 tildes y `¿?¡!`. Las islas 4-7 omiten `words`/`phrases` (heredan neutro). Si el test de restricción falla por una letra, corrige esa palabra/frase.

- [ ] **Step 1: Crear `src/data/themes/space.ts`**

```ts
import type { Theme } from './types';

export const space: Theme = {
  id: 'space',
  name: 'Espacio',
  emoji: '🚀',
  currency: { name: 'cristales', emoji: '💎' },
  finalPrize: { name: 'Planeta Dorado', emoji: '🪐' },
  palette: {
    sand: '#2a2a4e', 'sand-dark': '#1f1f3d',
    sea: '#2c2c54', 'sea-light': '#474787', 'sea-deep': '#1b1b3a',
    wood: '#3d3d6b', 'wood-light': '#5757a3', 'wood-mid': '#4a4a85',
    gold: '#f9c74f', 'gold-light': '#fcd97a',
    ink: '#f0f0ff', paper: '#2f2f5c',
  },
  shop: [
    { id: 'space/ship-classic', kind: 'ship', emoji: '🛰️', name: 'Cápsula básica', price: 0 },
    { id: 'space/ship-speed', kind: 'ship', emoji: '🚀', name: 'Cohete veloz', price: 50 },
    { id: 'space/ship-shuttle', kind: 'ship', emoji: '🛸', name: 'Platillo plateado', price: 120 },
    { id: 'space/ship-station', kind: 'ship', emoji: '🌠', name: 'Crucero estelar', price: 250 },
    { id: 'space/pet-alien', kind: 'pet', emoji: '👽', name: 'Alienígena amistoso', price: 40 },
    { id: 'space/pet-robot', kind: 'pet', emoji: '🤖', name: 'Robot ayudante', price: 80 },
    { id: 'space/pet-star', kind: 'pet', emoji: '⭐', name: 'Estrellita', price: 120 },
    { id: 'space/pet-dragon', kind: 'pet', emoji: '🐲', name: 'Dragón cósmico', price: 300 },
  ],
  stages: {
    1: { name: 'Plataforma de Lanzamiento', emoji: '🚀',
      story: '¡Prepárate para el despegue! Pon los dedos índice sobre la F y la J: son tus mandos de guía, ¡nota las marcas!',
      exerciseTitles: { '1-1': 'Mandos de guía', '1-2': 'Mezcla de F y J', '1-3': '¡Cuenta atrás!' } },
    2: { name: 'Órbita Baja', emoji: '🛰️',
      story: 'Ya flotas en órbita: la D y la K aparecen junto a tus mandos de guía.',
      exerciseTitles: { '2-1': 'Llegan D y K', '2-2': 'Mezcla espacial', '2-3': '¡Vuelta a la órbita!' } },
    3: { name: 'Estación Espacial', emoji: '🛸',
      story: 'En la estación se acoplan la S y la L. ¡Tu panel de mando crece!',
      exerciseTitles: { '3-1': 'Llegan S y L', '3-2': 'Mezcla espacial', '3-3': '¡Acoplamiento!' } },
    4: { name: 'Cinturón de Asteroides', emoji: '☄️',
      story: 'Esquiva las rocas: los meñiques completan la fila central con la A y la Ñ. ¡Primeras palabras!',
      exerciseTitles: { '4-1': 'Llegan A y Ñ', '4-2': 'Toda la fila central', '4-3': 'Primeras palabras', '4-4': '¡Cruza el cinturón!' } },
    5: { name: 'Luna Helada', emoji: '🌙',
      story: 'Aterrizas en la luna: la G y la H esperan en el centro del teclado.',
      exerciseTitles: { '5-1': 'Llegan G y H', '5-2': 'Mezcla espacial', '5-3': 'Palabras lunares', '5-4': '¡Salto lunar!' } },
    6: { name: 'Nebulosa Brillante', emoji: '🌌',
      story: 'Subes entre estrellas: los dedos corazón saltan arriba para alcanzar la E y la I.',
      exerciseTitles: { '6-1': 'Llegan E e I', '6-2': 'Saltos arriba', '6-3': 'Palabras de la nebulosa', '6-4': '¡Atraviesa la nebulosa!' } },
    7: { name: 'Cometa Veloz', emoji: '☄️',
      story: 'Cabalga el cometa: la R y la U te dan velocidad. Los índices suben a por ellas.',
      exerciseTitles: { '7-1': 'Llegan R y U', '7-2': 'Mezcla espacial', '7-3': 'Palabras del cometa', '7-4': '¡Persigue el cometa!' } },
    8: { name: 'Anillos de Saturno', emoji: '🪐',
      story: 'Rodeas los anillos: la T y la Y coronan tu vuelo. ¡Tus índices ya vuelan alto!',
      exerciseTitles: { '8-1': 'Llegan T e Y', '8-2': 'Mezcla espacial', '8-3': 'Palabras de los anillos', '8-4': '¡Rodea Saturno!' },
      words: ['estela', 'estrella', 'satelite', 'tierra'],
      phrases: { '8-4': 'la estrella se aleja' } },
    9: { name: 'Galaxia Espiral', emoji: '🌀',
      story: 'Entras en la galaxia: Q, W, O y P son las últimas letras de arriba. ¡Meñiques al timón!',
      exerciseTitles: { '9-1': 'Llegan Q, W, O y P', '9-2': 'Mezcla espacial', '9-3': 'Palabras galácticas', '9-4': '¡Gira la galaxia!' },
      words: ['sol', 'astro', 'asteroide', 'estrella', 'satelite', 'estela'],
      phrases: { '9-4': 'el astro se aleja hasta el sol' } },
    10: { name: 'Agujero Negro', emoji: '🕳️',
      story: 'Cuidado al descender: la V, la M, la C y la B viven en la fila de abajo.',
      exerciseTitles: { '10-1': 'Llegan V, M, C y B', '10-2': 'Mezcla espacial', '10-3': 'Palabras del cosmos', '10-4': '¡Esquiva el agujero!' },
      words: ['cohete', 'cometa', 'marte', 'orbita', 'meteorito', 'crater'],
      phrases: { '10-4': 'el cohete despega hacia marte' } },
    11: { name: 'Supernova', emoji: '💥',
      story: '¡La supernova estalla! Con la Z, la X, la N, la coma y el punto ya tienes todas las letras.',
      exerciseTitles: { '11-1': 'Llegan Z, X y N', '11-2': 'Frases con chispa', '11-3': 'Más frases', '11-4': '¡Hacia la supernova!' },
      phrases: {
        '11-2': 'un cometa cruza el cielo oscuro.',
        '11-3': 'la nave enciende sus motores.',
        '11-4': 'el cohete vuela entre las estrellas.',
      } },
    12: { name: 'Constelaciones', emoji: '✨',
      story: 'Dibujas constelaciones con MAYÚSCULAS: mantén pulsada la tecla Shift con el meñique libre.',
      exerciseTitles: { '12-1': 'Nombres propios', '12-2': 'Frases con mayúscula', '12-3': '¡Une las estrellas!' },
      phrases: {
        '12-1': 'Marte Venus Sol Luna Cohete Orion',
        '12-2': 'La Luna gira cerca de Marte.',
        '12-3': 'El cohete viaja hasta Orion.',
      } },
    13: { name: 'Estrella de Cristal', emoji: '🌟',
      story: 'La estrella brilla con tildes y signos: pulsa la tecla ´ y después la vocal para acentuarla.',
      exerciseTitles: { '13-1': 'Palabras con tilde', '13-2': 'Preguntas estelares', '13-3': '¡Brillo final!' },
      phrases: {
        '13-1': 'órbita satélite cráter astrónomo',
        '13-2': '¿dónde está el planeta dorado?',
        '13-3': '¡despegamos hacia las estrellas! la nave aceleró.',
      } },
    14: { name: 'Planeta Dorado', emoji: '🪐',
      story: '¡Has llegado al final de la galaxia! Demuestra todo lo aprendido y el Planeta Dorado será tuyo.',
      exerciseTitles: { '14-1': 'La gran travesía', '14-2': 'Rumbo final', '14-3': '¿Preparado?', '14-4': '¡El Planeta Dorado!' },
      phrases: {
        '14-1': 'la nave valiente cruza la galaxia dorada.',
        '14-2': 'el cohete alcanza por fin el planeta dorado.',
        '14-3': '¿lo tienes todo listo? ¡cuenta atrás, despegamos!',
        '14-4': '¡lo conseguiste! eres la gran piloto del teclado.',
      } },
  },
};
```

- [ ] **Step 2: Crear `src/data/themes/magic.ts`**

```ts
import type { Theme } from './types';

export const magic: Theme = {
  id: 'magic',
  name: 'Mundo mágico',
  emoji: '🦄',
  currency: { name: 'estrellas', emoji: '🌟' },
  finalPrize: { name: 'Reino de Cristal', emoji: '🦄' },
  palette: {
    sand: '#f3e5ff', 'sand-dark': '#e7d4fb',
    sea: '#d8b4fe', 'sea-light': '#ede9fe', 'sea-deep': '#c084fc',
    wood: '#7c5295', 'wood-light': '#a679c0', 'wood-mid': '#8e5fa8',
    gold: '#f9a8d4', 'gold-light': '#fbcfe8',
    ink: '#4a2c5e', paper: '#fdf4ff',
  },
  shop: [
    { id: 'magic/ship-classic', kind: 'ship', emoji: '🧹', name: 'Escoba mágica', price: 0 },
    { id: 'magic/ship-speed', kind: 'ship', emoji: '🪄', name: 'Varita voladora', price: 50 },
    { id: 'magic/ship-carpet', kind: 'ship', emoji: '🟪', name: 'Alfombra voladora', price: 120 },
    { id: 'magic/ship-pegasus', kind: 'ship', emoji: '🦄', name: 'Pegaso real', price: 250 },
    { id: 'magic/pet-owl', kind: 'pet', emoji: '🦉', name: 'Búho sabio', price: 40 },
    { id: 'magic/pet-cat', kind: 'pet', emoji: '🐈‍⬛', name: 'Gato mágico', price: 80 },
    { id: 'magic/pet-frog', kind: 'pet', emoji: '🐸', name: 'Sapo encantado', price: 120 },
    { id: 'magic/pet-dragon', kind: 'pet', emoji: '🐉', name: 'Dragón de cristal', price: 300 },
  ],
  stages: {
    1: { name: 'Puerta del Castillo', emoji: '🏰',
      story: '¡Entras en la escuela de magia! Pon los dedos índice sobre la F y la J: son tus teclas encantadas, ¡nota las marcas!',
      exerciseTitles: { '1-1': 'Teclas encantadas', '1-2': 'Mezcla de F y J', '1-3': '¡Primer hechizo!' } },
    2: { name: 'Salón de los Espejos', emoji: '🪞',
      story: 'En el salón aparecen la D y la K, junto a tus teclas encantadas.',
      exerciseTitles: { '2-1': 'Llegan D y K', '2-2': 'Mezcla mágica', '2-3': '¡Hechizo de espejo!' } },
    3: { name: 'Torre de las Pócimas', emoji: '🧪',
      story: 'En la torre se mezclan la S y la L. ¡Tu repertorio de magia crece!',
      exerciseTitles: { '3-1': 'Llegan S y L', '3-2': 'Mezcla mágica', '3-3': '¡Pócima lista!' } },
    4: { name: 'Bosque Encantado', emoji: '🌲',
      story: 'Cruzas el bosque mágico: los meñiques completan la fila central con la A y la Ñ. ¡Primeras palabras!',
      exerciseTitles: { '4-1': 'Llegan A y Ñ', '4-2': 'Toda la fila central', '4-3': 'Primeras palabras', '4-4': '¡Atraviesa el bosque!' } },
    5: { name: 'Claro de las Hadas', emoji: '🧚',
      story: 'En el claro revolotean la G y la H, en el centro del teclado.',
      exerciseTitles: { '5-1': 'Llegan G y H', '5-2': 'Mezcla mágica', '5-3': 'Palabras de hada', '5-4': '¡Vuelo de hada!' } },
    6: { name: 'Cascada de Luz', emoji: '💧',
      story: 'Subes por la cascada: los dedos corazón saltan arriba para alcanzar la E y la I.',
      exerciseTitles: { '6-1': 'Llegan E e I', '6-2': 'Saltos arriba', '6-3': 'Palabras de luz', '6-4': '¡Sube la cascada!' } },
    7: { name: 'Gruta de los Deseos', emoji: '🕯️',
      story: 'En la gruta brillan la R y la U. Los índices suben a pedir un deseo.',
      exerciseTitles: { '7-1': 'Llegan R y U', '7-2': 'Mezcla mágica', '7-3': 'Palabras de la gruta', '7-4': '¡Pide un deseo!' } },
    8: { name: 'Puente Arcoíris', emoji: '🌈',
      story: 'Cruzas el arcoíris: la T y la Y coronan el puente. ¡Tu magia ya llega lejos!',
      exerciseTitles: { '8-1': 'Llegan T e Y', '8-2': 'Mezcla mágica', '8-3': 'Palabras del arcoíris', '8-4': '¡Cruza el arcoíris!' },
      words: ['hada', 'hadas', 'estrella', 'estela'],
      phrases: { '8-4': 'el hada teje su estela' } },
    9: { name: 'Jardín de Cristal', emoji: '🔮',
      story: 'Entras al jardín mágico: Q, W, O y P completan la fila de arriba. ¡Meñiques a la varita!',
      exerciseTitles: { '9-1': 'Llegan Q, W, O y P', '9-2': 'Mezcla mágica', '9-3': 'Palabras del jardín', '9-4': '¡Florece el jardín!' },
      words: ['hada', 'estrella', 'tesoro', 'perla', 'pradera', 'rosa'],
      phrases: { '9-4': 'el hada guarda su tesoro' } },
    10: { name: 'Cueva del Dragón', emoji: '🐉',
      story: 'Bajas a la cueva: la V, la M, la C y la B viven en la fila de abajo.',
      exerciseTitles: { '10-1': 'Llegan V, M, C y B', '10-2': 'Mezcla mágica', '10-3': 'Palabras del dragón', '10-4': '¡Despierta al dragón!' },
      words: ['varita', 'capa', 'cristal', 'mago', 'amuleto', 'brillo'],
      phrases: { '10-4': 'el mago agita su varita' } },
    11: { name: 'Torre del Hechizo', emoji: '⚡',
      story: '¡La torre crepita de magia! Con la Z, la X, la N, la coma y el punto ya tienes todas las letras.',
      exerciseTitles: { '11-1': 'Llegan Z, X y N', '11-2': 'Frases con chispa', '11-3': 'Más frases', '11-4': '¡Lanza el hechizo!' },
      phrases: {
        '11-2': 'un hechizo ilumina la torre.',
        '11-3': 'el dragon vuela sobre el bosque.',
        '11-4': 'la magia brilla en el reino encantado.',
      } },
    12: { name: 'Sala del Trono', emoji: '👑',
      story: 'En la sala del trono aprendes las MAYÚSCULAS: mantén pulsada la tecla Shift con el meñique libre.',
      exerciseTitles: { '12-1': 'Nombres propios', '12-2': 'Frases con mayúscula', '12-3': '¡Hacia el trono!' },
      phrases: {
        '12-1': 'Hada Mago Cristal Reino Varita Luna',
        '12-2': 'El Hada guarda el Cristal magico.',
        '12-3': 'El Mago entra en el Reino de Cristal.',
      } },
    13: { name: 'Fuente de los Acentos', emoji: '⛲',
      story: 'La fuente brilla con tildes y signos mágicos: pulsa la tecla ´ y después la vocal para acentuarla.',
      exerciseTitles: { '13-1': 'Palabras con tilde', '13-2': 'Preguntas mágicas', '13-3': '¡Magia final!' },
      phrases: {
        '13-1': 'mágico brújula túnica pócima',
        '13-2': '¿dónde está el reino de cristal?',
        '13-3': '¡aparece la magia! el unicornio voló.',
      } },
    14: { name: 'Reino de Cristal', emoji: '🦄',
      story: '¡Has llegado al corazón del reino! Demuestra todo lo aprendido y el Reino de Cristal será tuyo.',
      exerciseTitles: { '14-1': 'El gran viaje', '14-2': 'Rumbo final', '14-3': '¿Preparado?', '14-4': '¡El Reino de Cristal!' },
      phrases: {
        '14-1': 'el unicornio mágico cruza el bosque encantado.',
        '14-2': 'la magia abre las puertas del reino de cristal.',
        '14-3': '¿tienes lista la varita? ¡vamos al castillo!',
        '14-4': '¡lo lograste! eres la gran maga del teclado.',
      } },
  },
};
```

- [ ] **Step 3: Crear `src/data/themes/nature.ts`**

```ts
import type { Theme } from './types';

export const nature: Theme = {
  id: 'nature',
  name: 'Naturaleza',
  emoji: '🌿',
  currency: { name: 'semillas', emoji: '🌱' },
  finalPrize: { name: 'Jardín Secreto', emoji: '🌸' },
  palette: {
    sand: '#e8f5d0', 'sand-dark': '#d4ebb0',
    sea: '#a8d676', 'sea-light': '#c8e6a0', 'sea-deep': '#7cb342',
    wood: '#5d4037', 'wood-light': '#8d6e63', 'wood-mid': '#6d4c41',
    gold: '#f9a825', 'gold-light': '#ffd54f',
    ink: '#33402a', paper: '#f6fbe9',
  },
  shop: [
    { id: 'nature/ship-classic', kind: 'ship', emoji: '🍃', name: 'Hoja flotante', price: 0 },
    { id: 'nature/ship-speed', kind: 'ship', emoji: '🦋', name: 'Mariposa veloz', price: 50 },
    { id: 'nature/ship-leaf', kind: 'ship', emoji: '🪷', name: 'Nenúfar real', price: 120 },
    { id: 'nature/ship-eagle', kind: 'ship', emoji: '🦅', name: 'Águila majestuosa', price: 250 },
    { id: 'nature/pet-bee', kind: 'pet', emoji: '🐝', name: 'Abeja zumbona', price: 40 },
    { id: 'nature/pet-hedgehog', kind: 'pet', emoji: '🦔', name: 'Erizo curioso', price: 80 },
    { id: 'nature/pet-fox', kind: 'pet', emoji: '🦊', name: 'Zorro listo', price: 120 },
    { id: 'nature/pet-deer', kind: 'pet', emoji: '🦌', name: 'Ciervo del bosque', price: 300 },
  ],
  stages: {
    1: { name: 'Sendero del Prado', emoji: '🌱',
      story: '¡Empieza el paseo por la naturaleza! Pon los dedos índice sobre la F y la J: son tus guías, ¡nota las marcas!',
      exerciseTitles: { '1-1': 'Dedos guía', '1-2': 'Mezcla de F y J', '1-3': '¡Primer paso!' } },
    2: { name: 'Charca de las Ranas', emoji: '🐸',
      story: 'Junto a la charca saltan la D y la K, al lado de tus dedos guía.',
      exerciseTitles: { '2-1': 'Llegan D y K', '2-2': 'Mezcla natural', '2-3': '¡Salto de rana!' } },
    3: { name: 'Arroyo Cantarín', emoji: '💧',
      story: 'En el arroyo fluyen la S y la L. ¡Tu paseo crece!',
      exerciseTitles: { '3-1': 'Llegan S y L', '3-2': 'Mezcla natural', '3-3': '¡Cruza el arroyo!' } },
    4: { name: 'Campo de Flores', emoji: '🌼',
      story: 'Entras al campo florido: los meñiques completan la fila central con la A y la Ñ. ¡Primeras palabras!',
      exerciseTitles: { '4-1': 'Llegan A y Ñ', '4-2': 'Toda la fila central', '4-3': 'Primeras palabras', '4-4': '¡Cruza el campo!' } },
    5: { name: 'Colina Verde', emoji: '⛰️',
      story: 'Subes la colina: la G y la H esperan en el centro del teclado.',
      exerciseTitles: { '5-1': 'Llegan G y H', '5-2': 'Mezcla natural', '5-3': 'Palabras del campo', '5-4': '¡Sube la colina!' } },
    6: { name: 'Cima del Roble', emoji: '🌳',
      story: 'Trepas al roble: los dedos corazón saltan arriba para alcanzar la E y la I.',
      exerciseTitles: { '6-1': 'Llegan E e I', '6-2': 'Saltos arriba', '6-3': 'Palabras del roble', '6-4': '¡Trepa al roble!' } },
    7: { name: 'Madriguera', emoji: '🦊',
      story: 'En la madriguera asoman la R y la U. Los índices suben a explorarla.',
      exerciseTitles: { '7-1': 'Llegan R y U', '7-2': 'Mezcla natural', '7-3': 'Palabras de la madriguera', '7-4': '¡A la madriguera!' } },
    8: { name: 'Cañaveral', emoji: '🌾',
      story: 'Atraviesas el cañaveral: la T y la Y coronan los tallos. ¡Tu paseo ya llega lejos!',
      exerciseTitles: { '8-1': 'Llegan T e Y', '8-2': 'Mezcla natural', '8-3': 'Palabras del cañaveral', '8-4': '¡Cruza el cañaveral!' },
      words: ['fresa', 'seta', 'hiedra', 'tierra'],
      phrases: { '8-4': 'la fresa y la hiedra' } },
    9: { name: 'Claro del Bosque', emoji: '🌿',
      story: 'Llegas a un claro: Q, W, O y P completan la fila de arriba. ¡Meñiques a recolectar!',
      exerciseTitles: { '9-1': 'Llegan Q, W, O y P', '9-2': 'Mezcla natural', '9-3': 'Palabras del claro', '9-4': '¡Recorre el claro!' },
      words: ['hoja', 'flor', 'rosa', 'pradera', 'arroyo', 'sapo'],
      phrases: { '9-4': 'el sapo salta hasta la hoja' } },
    10: { name: 'Tronco Hueco', emoji: '🪵',
      story: 'Te asomas al tronco: la V, la M, la C y la B viven en la fila de abajo.',
      exerciseTitles: { '10-1': 'Llegan V, M, C y B', '10-2': 'Mezcla natural', '10-3': 'Palabras del bosque', '10-4': '¡Explora el tronco!' },
      words: ['abeja', 'mariposa', 'bosque', 'rama', 'arbol', 'bellota'],
      phrases: { '10-4': 'la mariposa vuela sobre la flor' } },
    11: { name: 'Tormenta de Verano', emoji: '🌦️',
      story: '¡La tormenta refresca el bosque! Con la Z, la X, la N, la coma y el punto ya tienes todas las letras.',
      exerciseTitles: { '11-1': 'Llegan Z, X y N', '11-2': 'Frases con chispa', '11-3': 'Más frases', '11-4': '¡Pasa la tormenta!' },
      phrases: {
        '11-2': 'el viento mueve las ramas.',
        '11-3': 'una abeja zumba entre las flores.',
        '11-4': 'el bosque despierta con la primavera.',
      } },
    12: { name: 'Mirador del Valle', emoji: '🏞️',
      story: 'Desde el mirador nombras todo con MAYÚSCULAS: mantén pulsada la tecla Shift con el meñique libre.',
      exerciseTitles: { '12-1': 'Nombres propios', '12-2': 'Frases con mayúscula', '12-3': '¡Al mirador!' },
      phrases: {
        '12-1': 'Flor Abeja Bosque Rio Hoja Sol',
        '12-2': 'La Abeja vuela sobre la Flor.',
        '12-3': 'El Bosque esconde un Jardin secreto.',
      } },
    13: { name: 'Rocío del Amanecer', emoji: '🌅',
      story: 'El rocío brilla con tildes y signos: pulsa la tecla ´ y después la vocal para acentuarla.',
      exerciseTitles: { '13-1': 'Palabras con tilde', '13-2': 'Preguntas del bosque', '13-3': '¡Amanecer final!' },
      phrases: {
        '13-1': 'árbol pájaro jardín néctar',
        '13-2': '¿dónde está el jardín secreto?',
        '13-3': '¡florece el jardín! la semilla creció.',
      } },
    14: { name: 'Jardín Secreto', emoji: '🌸',
      story: '¡Has llegado al final del sendero! Demuestra todo lo aprendido y el Jardín Secreto será tuyo.',
      exerciseTitles: { '14-1': 'El gran paseo', '14-2': 'Rumbo final', '14-3': '¿Preparado?', '14-4': '¡El Jardín Secreto!' },
      phrases: {
        '14-1': 'la pequeña abeja recorre el bosque florido.',
        '14-2': 'al final del camino aparece el jardín secreto.',
        '14-3': '¿tienes la semilla? ¡vamos a sembrar!',
        '14-4': '¡lo lograste! eres la gran jardinera del teclado.',
      } },
  },
};
```

- [ ] **Step 4: Crear el registro `src/data/themes/registry.ts`**

```ts
import type { Theme, ThemeId } from './types';
import { pirates } from './pirates';
import { space } from './space';
import { magic } from './magic';
import { nature } from './nature';

export type { ThemeId } from './types';

export const THEMES: Record<ThemeId, Theme> = { pirates, space, magic, nature };

/** Orden de presentación en la rejilla (en pie de igualdad). */
export const THEME_LIST: Theme[] = [pirates, space, magic, nature];

export const DEFAULT_THEME: ThemeId = 'pirates';

export function getTheme(id: ThemeId): Theme {
  return THEMES[id] ?? THEMES[DEFAULT_THEME];
}
```

- [ ] **Step 5: Ejecutar el test de composición (regresión + restricción de teclas de los 4 temas)**

Run: `npx vitest run tests/compose.test.ts`
Expected: PASS. La regresión de piratas coincide con el snapshot; los 4 temas cumplen estructura y restricción de teclas.
Si falla la restricción de teclas en algún tema, el mensaje indica `'<letra>' en <id> (<tema>/<isla>)`: corrige esa palabra/frase del tema y reejecuta.

- [ ] **Step 6: Commit**

```bash
git add src/data/themes/space.ts src/data/themes/magic.ts src/data/themes/nature.ts src/data/themes/registry.ts
git commit -m "feat(themes): temas espacio, mágico y naturaleza + registro"
```

---

## Task 5: Tienda tema-consciente

Convierte `shop.ts` a funciones que reciben el tema. Sustituye los antiguos `SHOP_ITEMS`/`getShopItem`/`shipEmoji`.

**Files:**
- Modify: `src/data/shop.ts`
- Create: `tests/themes-shop.test.ts`

- [ ] **Step 1: Escribir el test de tienda**

`tests/themes-shop.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { THEME_LIST, getTheme } from '../src/data/themes/registry';
import { themeShop, getShopItem, shipEmoji, defaultShipId } from '../src/data/shop';

describe('tienda por tema', () => {
  for (const theme of THEME_LIST) {
    it(`${theme.name}: 4 barcos y 4 mascotas con prefijo de tema`, () => {
      const items = themeShop(theme);
      expect(items.filter((i) => i.kind === 'ship')).toHaveLength(4);
      expect(items.filter((i) => i.kind === 'pet')).toHaveLength(4);
      for (const item of items) expect(item.id.startsWith(`${theme.id}/`)).toBe(true);
    });

    it(`${theme.name}: hay un barco gratis por defecto`, () => {
      const free = themeShop(theme).find((i) => i.kind === 'ship' && i.price === 0);
      expect(free).toBeDefined();
      expect(defaultShipId(theme)).toBe(free!.id);
    });
  }

  it('getShopItem resuelve por id dentro del tema', () => {
    const t = getTheme('space');
    expect(getShopItem(t, 'space/pet-robot')?.emoji).toBe('🤖');
    expect(getShopItem(t, 'inexistente')).toBeUndefined();
  });

  it('shipEmoji cae al barco por defecto si el id no existe', () => {
    const t = getTheme('nature');
    expect(shipEmoji(t, 'nature/ship-speed')).toBe('🦋');
    expect(shipEmoji(t, 'desconocido')).toBe('🍃');
  });
});
```

- [ ] **Step 2: Ejecutar para ver fallar**

Run: `npx vitest run tests/themes-shop.test.ts`
Expected: FAIL (las funciones aún no existen).

- [ ] **Step 3: Reescribir `src/data/shop.ts`**

```ts
import type { Theme, ShopItem } from './themes/types';

export type { ShopItem } from './themes/types';

export function themeShop(theme: Theme): ShopItem[] {
  return theme.shop;
}

export function getShopItem(theme: Theme, id: string): ShopItem | undefined {
  return theme.shop.find((item) => item.id === id);
}

/** Id del barco gratuito (precio 0) del tema. */
export function defaultShipId(theme: Theme): string {
  const free = theme.shop.find((i) => i.kind === 'ship' && i.price === 0);
  return free?.id ?? theme.shop[0].id;
}

export function shipEmoji(theme: Theme, shipId: string): string {
  return getShopItem(theme, shipId)?.emoji ?? getShopItem(theme, defaultShipId(theme))?.emoji ?? '⛵';
}
```

- [ ] **Step 4: Ejecutar el test**

Run: `npx vitest run tests/themes-shop.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/data/shop.ts tests/themes-shop.test.ts
git commit -m "feat(themes): tienda tema-consciente con prefijo de id por tema"
```

---

## Task 6: `Profile.theme` y migración v2→v3

**Files:**
- Modify: `src/core/types.ts`, `src/services/storage.ts`
- Modify: `tests/storage.test.ts`

- [ ] **Step 1: Añadir `theme` a `Profile`**

En `src/core/types.ts`, añade el import y el campo. Al inicio del fichero:

```ts
import type { ThemeId } from '../data/themes/types';
```

En la interfaz `Profile`, tras `avatar: string;`:

```ts
  theme: ThemeId;                          // tema activo (cosmético)
```

- [ ] **Step 2: Escribir el test de migración**

Añade a `tests/storage.test.ts` (revisa primero el patrón existente de mocks de `localStorage` y reutilízalo). Añade este bloque al final del fichero, antes del cierre:

```ts
describe('migración v2→v3 (tema)', () => {
  it('perfiles v2 ganan theme=pirates y prefijo de tema en items', () => {
    localStorage.clear();
    const v2 = {
      version: 2,
      profiles: [{
        id: 'p1', name: 'Ana', avatar: '🦜', doubloons: 30,
        islands: {}, ownedItems: ['ship-speed', 'pet-parrot'],
        activeShip: 'ship-speed', activePet: 'pet-parrot',
        settings: { sound: true, voice: true }, createdAt: '2026-01-01T00:00:00.000Z',
        history: [], keyStats: {},
      }],
    };
    localStorage.setItem('mecanopiratas:v2', JSON.stringify(v2));

    const profiles = loadProfiles();
    expect(profiles).toHaveLength(1);
    expect(profiles[0].theme).toBe('pirates');
    expect(profiles[0].activeShip).toBe('pirates/ship-speed');
    expect(profiles[0].activePet).toBe('pirates/pet-parrot');
    expect(profiles[0].ownedItems).toEqual(['pirates/ship-speed', 'pirates/pet-parrot']);
    expect(profiles[0].doubloons).toBe(30); // progreso intacto
  });

  it('createProfile incluye theme', () => {
    const p = createProfile('Leo', '🚀', 'space');
    expect(p.theme).toBe('space');
    expect(p.activeShip).toBe('space/ship-classic');
  });
});
```

Asegúrate de que el import de la cabecera del test incluye `createProfile` y `loadProfiles`.

- [ ] **Step 3: Ejecutar para ver fallar**

Run: `npx vitest run tests/storage.test.ts`
Expected: FAIL (migración v3 y firma de `createProfile` aún no existen).

- [ ] **Step 4: Implementar migración y `createProfile`**

En `src/services/storage.ts`:

1. Cambia las constantes de versión:

```ts
const STORE_KEY = 'mecanopiratas:v3';
const LEGACY_V2_KEY = 'mecanopiratas:v2';
const LEGACY_V1_KEY = 'mecanopiratas:v1';
const VERSION = 3;
```

2. Añade el import:

```ts
import type { Profile } from '../core/types';
import type { ThemeId } from '../data/themes/types';
import { DEFAULT_THEME } from '../data/themes/registry';
```

3. Sustituye `migrateFromV1` por una cadena de migraciones v1→v2→v3:

```ts
const prefixItem = (id: string) => (id.includes('/') ? id : `pirates/${id}`);

/** v2→v3: cada perfil gana theme='pirates' y los ids de tienda llevan prefijo. */
function toV3(profiles: any[]): Profile[] {
  return profiles.map((p) => ({
    ...p,
    theme: (p.theme as ThemeId) ?? 'pirates',
    activeShip: prefixItem(p.activeShip ?? 'ship-classic'),
    activePet: p.activePet ? prefixItem(p.activePet) : null,
    ownedItems: (p.ownedItems ?? []).map(prefixItem),
  })) as Profile[];
}

/** v1→v2: añade history y keyStats vacíos. */
function v1ToV2(profiles: any[]): any[] {
  return profiles.map((p) => ({ ...p, history: p.history ?? [], keyStats: p.keyStats ?? {} }));
}

function migrateLegacy(): Profile[] | null {
  const v2raw = localStorage.getItem(LEGACY_V2_KEY);
  if (v2raw) {
    const v2 = parseStore(v2raw, 2);
    if (v2) {
      const migrated = toV3(v2);
      persist(migrated);
      localStorage.removeItem(LEGACY_V2_KEY);
      return migrated;
    }
  }
  const v1 = parseStore(localStorage.getItem(LEGACY_V1_KEY), 1);
  if (v1) {
    const migrated = toV3(v1ToV2(v1));
    persist(migrated);
    localStorage.removeItem(LEGACY_V1_KEY);
    return migrated;
  }
  return null;
}
```

4. En `loadProfiles`, sustituye `return migrateFromV1() ?? [];` por `return migrateLegacy() ?? [];`. Nota: `parseStore` recibe el `Profile[]` sin validar campos nuevos, así que sigue funcionando con perfiles v2 (cast laxo).

5. Cambia la firma de `createProfile`:

```ts
export function createProfile(name: string, avatar: string, theme: ThemeId = DEFAULT_THEME): Profile {
  return {
    id: `${Date.now().toString(36)}-${(idCounter++).toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    name,
    avatar,
    theme,
    doubloons: 0,
    islands: {},
    ownedItems: [],
    activeShip: `${theme}/ship-classic`,
    activePet: null,
    settings: { sound: true, voice: true },
    createdAt: new Date().toISOString(),
    history: [],
    keyStats: {},
  };
}
```

- [ ] **Step 5: Ejecutar el test**

Run: `npx vitest run tests/storage.test.ts`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/core/types.ts src/services/storage.ts tests/storage.test.ts
git commit -m "feat(themes): Profile.theme y migración v2→v3 con prefijo de items"
```

---

## Task 7: Servicio de paleta

**Files:**
- Create: `src/services/palette.ts`

- [ ] **Step 1: Crear el servicio**

`src/services/palette.ts`:

```ts
import type { Theme } from '../data/themes/types';

/** Aplica las variables CSS del tema al elemento raíz. */
export function applyTheme(theme: Theme): void {
  const root = document.documentElement;
  for (const [name, value] of Object.entries(theme.palette)) {
    root.style.setProperty(`--${name}`, value);
  }
}

/** Quita los overrides → vuelve a la paleta por defecto de :root (piratas). */
export function resetPalette(): void {
  const root = document.documentElement;
  // Nombres de variable tematizables (coinciden con las claves de palette).
  const names = [
    'sand', 'sand-dark', 'sea', 'sea-light', 'sea-deep',
    'wood', 'wood-light', 'wood-mid', 'gold', 'gold-light', 'ink', 'paper',
  ];
  for (const name of names) root.style.removeProperty(`--${name}`);
}
```

- [ ] **Step 2: Verificar que compila**

Run: `npx tsc --noEmit`
Expected: sin errores.

- [ ] **Step 3: Commit**

```bash
git add src/services/palette.ts
git commit -m "feat(themes): servicio de aplicación de paleta CSS"
```

---

## Task 8: Aplicar la paleta al navegar + cabecera con moneda del tema

**Files:**
- Modify: `src/main.ts`, `src/ui/components.ts`

- [ ] **Step 1: Aplicar paleta en `main.ts`**

En `src/main.ts`, añade imports:

```ts
import { applyTheme, resetPalette } from './services/palette';
import { getTheme } from './data/themes/registry';
```

Dentro de `ctx.go`, tras calcular `target` y antes de renderizar, añade:

```ts
    if (ctx.state.profile && target !== 'profiles') applyTheme(getTheme(ctx.state.profile.theme));
    else resetPalette();
```

(La pantalla de perfiles se ve siempre con la paleta por defecto, ya que muestra a todos los niños.)

- [ ] **Step 2: Cabecera con moneda del tema**

En `src/ui/components.ts`, añade el import al principio:

```ts
import { getTheme } from '../data/themes/registry';
```

En `header`, sustituye la línea de doblones:

```ts
  const doubloons = el('div', 'badge', `💰 ${profile.doubloons}`);
```

por:

```ts
  const theme = getTheme(profile.theme);
  const doubloons = el('div', 'badge', `${theme.currency.emoji} ${profile.doubloons}`);
```

Y cambia el título del badge de perfil de `'Cambiar de pirata'` a `'Cambiar de jugador'`, y la etiqueta de nav `navBtn('🛒 Mercado', 'Mercado Pirata', 'shop')` a `navBtn('🛒 Mercado', 'Mercado', 'shop')`.

- [ ] **Step 3: Verificar que compila y tests siguen verdes**

Run: `npx tsc --noEmit && npx vitest run`
Expected: compila; todos los tests PASS.

- [ ] **Step 4: Commit**

```bash
git add src/main.ts src/ui/components.ts
git commit -m "feat(themes): aplicar paleta al navegar y mostrar moneda del tema en cabecera"
```

---

## Task 9: Conectar pantallas al tema activo

Sustituye los imports estáticos (`ISLANDS`, `getIsland`, `SHOP_ITEMS`...) por composición según el tema activo, y `progression.ts` por el esqueleto.

**Files:**
- Modify: `src/core/progression.ts`, `src/screens/map.ts`, `src/screens/level.ts`, `src/screens/results.ts`, `src/screens/shop.ts`, `src/screens/progress.ts`, `src/screens/parents.ts`

- [ ] **Step 1: `progression.ts` usa el esqueleto**

En `src/core/progression.ts`, sustituye `import { getIsland } from '../data/islands';` por:

```ts
import { getStage } from '../data/skeleton';
```

Sustituye las dos referencias `const island = getIsland(islandId);` + `island.exercises` por el esqueleto. En `islandCompleted`:

```ts
  const stage = getStage(islandId);
  return stage.exercises.every((ex) => progress.completedExercises.includes(ex.id));
```

En `applyExerciseResult`:

```ts
  const stage = getStage(islandId);
  const allDone = stage.exercises.every((ex) => progress.completedExercises.includes(ex.id));
  if (allDone) {
    const accuracies = stage.exercises.map((ex) => progress.exerciseAccuracy[ex.id] ?? 0);
    const mean = accuracies.reduce((a, b) => a + b, 0) / accuracies.length;
    progress.stars = Math.max(previous.stars, starsFor(mean)) as IslandProgress['stars'];
  }
```

- [ ] **Step 2: `map.ts` usa tema activo**

En `src/screens/map.ts`, sustituye los imports de datos:

```ts
import { buildIslands } from '../data/compose';
import { shipEmoji, getShopItem } from '../data/shop';
import { getTheme } from '../data/themes/registry';
```

Tras `const profile = ctx.state.profile!;`:

```ts
  const theme = getTheme(profile.theme);
  const ISLANDS = buildIslands(theme);
```

Cambia `shipEmoji(profile.activeShip)` por `shipEmoji(theme, profile.activeShip)` y `getShopItem(profile.activePet)?.emoji` por `getShopItem(theme, profile.activePet)?.emoji`. El resto del fichero usa la `ISLANDS` local sin más cambios.

- [ ] **Step 3: `level.ts` usa tema activo**

En `src/screens/level.ts`, sustituye `import { getIsland } from '../data/islands';` y `import { shipEmoji } from '../data/shop';` por:

```ts
import { buildIsland } from '../data/compose';
import { shipEmoji } from '../data/shop';
import { getTheme } from '../data/themes/registry';
```

Donde hace `const island = getIsland(islandId);`, sustituye por:

```ts
  const theme = getTheme(ctx.state.profile!.theme);
  const island = buildIsland(theme, islandId);
```

Y `shipEmoji(profile.activeShip)` por `shipEmoji(theme, profile.activeShip)`.

- [ ] **Step 4: `results.ts` usa tema activo**

En `src/screens/results.ts`, sustituye `import { getIsland } from '../data/islands';` por:

```ts
import { buildIsland } from '../data/compose';
import { getTheme } from '../data/themes/registry';
```

Sustituye `const island = getIsland(islandId);` por:

```ts
  const island = buildIsland(getTheme(ctx.state.profile!.theme), islandId);
```

- [ ] **Step 5: `shop.ts` usa tema activo y moneda del tema**

En `src/screens/shop.ts`, sustituye `import { SHOP_ITEMS, type ShopItem } from '../data/shop';` por:

```ts
import { themeShop, type ShopItem } from '../data/shop';
import { getTheme } from '../data/themes/registry';
```

Tras `const profile = ctx.state.profile!;`:

```ts
  const theme = getTheme(profile.theme);
  const items = themeShop(theme);
```

Cambia el título `'🛒 Mercado Pirata'` por `'🛒 Mercado'` y el subtítulo a `\`Gasta tus ${theme.currency.name} en vehículos y mascotas para presumir en el mapa.\``. Sustituye `SHOP_ITEMS.filter(...)` por `items.filter(...)`. En el botón de precio, cambia `\`${item.price} 💰\`` por `\`${item.price} ${theme.currency.emoji}\`` y el `title` de doblones insuficientes a `\`Te faltan ${theme.currency.name}: ¡sigue jugando!\``.

- [ ] **Step 6: `progress.ts` y `parents.ts` usan el esqueleto**

En ambos ficheros, sustituye `import { ISLANDS } from '../data/islands';` por:

```ts
import { STAGES } from '../data/skeleton';
```

Y sustituye los usos de `ISLANDS` por `STAGES` (ambos solo usan `.id` y la longitud; `STAGES` tiene `id` 1..14 igual). En `progress.ts` línea ~33 (`ISLANDS.filter((isl) => (profile.islands[isl.id]?.bestPpm ?? 0) > 0)`) → `STAGES.filter(...)`. En `parents.ts` línea ~39 → `STAGES.filter(...)`.

- [ ] **Step 7: Eliminar `islands.ts` y su test antiguo**

```bash
git rm src/data/islands.ts tests/islands.test.ts
```

- [ ] **Step 8: Verificar compilación y toda la batería**

Run: `npx tsc --noEmit && npx vitest run`
Expected: compila sin errores; todos los tests PASS (incluida la regresión de piratas).
Si `tsc` reporta algún import residual de `../data/islands`, corrígelo apuntando a `compose`/`skeleton` según corresponda.

- [ ] **Step 9: Commit**

```bash
git add -A
git commit -m "refactor(themes): pantallas y progresión usan tema activo / esqueleto; eliminar islands.ts"
```

---

## Task 10: Selector de tema al crear perfil + cambiar tema en cabecera

**Files:**
- Modify: `src/screens/profile-select.ts`, `src/ui/components.ts`
- Modify: `src/styles/main.css` (estilos de la rejilla de temas)

- [ ] **Step 1: Selector de tema en el alta de perfil**

En `src/screens/profile-select.ts`, añade imports:

```ts
import { THEME_LIST } from '../data/themes/registry';
import type { ThemeId } from '../data/themes/types';
```

En `buildForm`, antes del `bigButton('¡A navegar! ⛵', ...)`, añade un selector de tema en pie de igualdad:

```ts
  form.append(el('p', 'theme-label', 'Elige tu mundo:'));
  let selectedTheme: ThemeId = THEME_LIST[0].id;
  const themeGrid = el('div', 'theme-grid');
  const themeOptions: HTMLButtonElement[] = [];
  for (const theme of THEME_LIST) {
    const option = el('button', 'theme-option');
    option.append(
      el('span', 'theme-emoji', theme.emoji),
      el('span', 'theme-name', theme.name),
    );
    // Miniatura de paleta
    const swatch = el('span', 'theme-swatch');
    for (const key of ['sea', 'gold', 'paper'] as const) {
      const dot = el('span', 'swatch-dot');
      dot.style.background = theme.palette[key];
      swatch.appendChild(dot);
    }
    option.appendChild(swatch);
    if (theme.id === selectedTheme) option.classList.add('selected');
    option.addEventListener('click', () => {
      selectedTheme = theme.id;
      themeOptions.forEach((o) => o.classList.remove('selected'));
      option.classList.add('selected');
    });
    themeOptions.push(option);
    themeGrid.appendChild(option);
  }
  form.appendChild(themeGrid);
```

Y en el handler de `bigButton`, cambia `const profile = createProfile(name, selectedAvatar);` por:

```ts
      const profile = createProfile(name, selectedAvatar, selectedTheme);
```

- [ ] **Step 2: Botón "Cambiar temática" en la cabecera**

En `src/ui/components.ts`, dentro de `header`, en el bloque de `toggles` (junto a los interruptores de sonido/voz), añade un botón que abra un selector. Tras crear el grupo `toggles` y antes de devolverlo, añade:

```ts
  const themeBtn = el('button', 'nav-button toggle-button', '🎨');
  themeBtn.title = 'Cambiar temática';
  themeBtn.addEventListener('click', () => openThemePicker(profile, ctx));
  toggles.appendChild(themeBtn);
```

Y añade al final del fichero la función (con imports `THEME_LIST` y `el` ya disponibles; añade `import { THEME_LIST } from '../data/themes/registry';` arriba):

```ts
function openThemePicker(profile: Profile, ctx: Ctx): void {
  const backdrop = el('div', 'modal-backdrop');
  backdrop.addEventListener('click', (e) => { if (e.target === backdrop) backdrop.remove(); });
  const modal = el('div', 'modal');
  modal.appendChild(el('h2', '', '🎨 Elige tu mundo'));
  const grid = el('div', 'theme-grid');
  for (const theme of THEME_LIST) {
    const option = el('button', 'theme-option');
    if (theme.id === profile.theme) option.classList.add('selected');
    option.append(el('span', 'theme-emoji', theme.emoji), el('span', 'theme-name', theme.name));
    option.addEventListener('click', () => {
      ctx.saveCurrentProfile({ ...profile, theme: theme.id });
      backdrop.remove();
      ctx.go('map');
    });
    grid.appendChild(option);
  }
  modal.appendChild(grid);
  const close = el('button', 'big-button secondary', 'Cerrar');
  close.addEventListener('click', () => backdrop.remove());
  modal.appendChild(close);
  backdrop.appendChild(modal);
  document.querySelector('#app')!.appendChild(backdrop);
}
```

Nota: el cambio de tema reaplica la paleta porque `saveCurrentProfile` actualiza `ctx.state.profile` y el posterior `ctx.go('map')` ejecuta `applyTheme` (Task 8, Step 1).

- [ ] **Step 3: Estilos de la rejilla de temas**

Añade al final de `src/styles/main.css`:

```css
/* ---------- selector de temáticas ---------- */
.theme-label { margin: 0.6rem 0 0.2rem; font-weight: bold; color: var(--wood-mid); }
.theme-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 0.6rem; margin: 0.4rem 0 0.8rem; }
.theme-option {
  display: flex; flex-direction: column; align-items: center; gap: 0.2rem;
  padding: 0.6rem; border: 3px solid transparent; border-radius: 1rem;
  background: var(--paper); cursor: pointer; font-size: 1rem;
}
.theme-option:hover { background: var(--gold-light); }
.theme-option.selected { border-color: var(--gold); transform: scale(1.03); }
.theme-emoji { font-size: 2rem; }
.theme-name { font-weight: bold; color: var(--ink); }
.theme-swatch { display: flex; gap: 0.2rem; margin-top: 0.2rem; }
.swatch-dot { width: 0.9rem; height: 0.9rem; border-radius: 50%; border: 1px solid rgba(0,0,0,0.15); }
```

- [ ] **Step 4: Verificar compilación y tests**

Run: `npx tsc --noEmit && npx vitest run`
Expected: compila; todos los tests PASS.

- [ ] **Step 5: Verificación manual en el navegador**

Run: `npm run dev`
Comprueba:
1. Crear un perfil nuevo muestra las 4 temáticas en rejilla; al elegir "Espacio" el mapa, la tienda y los colores son espaciales y la moneda es 💎.
2. El botón 🎨 de la cabecera cambia de tema al vuelo, conservando estrellas y monedas.
3. Un perfil pirata existente (si lo hay en localStorage) sigue idéntico.
4. Completar un ejercicio en un tema no-pirata muestra texto temático en islas 8+.

- [ ] **Step 6: Commit**

```bash
git add src/screens/profile-select.ts src/ui/components.ts src/styles/main.css
git commit -m "feat(themes): selector de temática al crear perfil y cambio desde la cabecera"
```

---

## Task 11: Build de producción y cierre

- [ ] **Step 1: Build completo**

Run: `npm run build`
Expected: `tsc` sin errores y `vite build` genera `dist/` sin warnings de import rotos.

- [ ] **Step 2: Verificar batería completa**

Run: `npm test`
Expected: todos los tests PASS.

- [ ] **Step 3: Actualizar README**

En `README.md`, en la sección de características, añade una línea sobre las 4 temáticas seleccionables (piratas, espacio, mágico, naturaleza) en pie de igualdad, elegibles al crear el perfil y cambiables desde la cabecera.

- [ ] **Step 4: Commit final**

```bash
git add README.md
git commit -m "docs: documentar temáticas seleccionables en el README"
```

---

## Notas de verificación contra el spec

- **4 temas en pie de igualdad** → Task 4 (datos), Task 10 (rejilla sin agrupar/ordenar por género).
- **Esqueleto compartido + capa temática + buildIslands** → Tasks 2, 3.
- **Tema por perfil, default piratas, cambiable, cosmético** → Tasks 6, 10.
- **Migración v2→v3 con prefijo de items; doblones bolsa común** → Task 6 (la moneda no se migra: es el mismo número `doubloons`, solo cambia su nombre/emoji al mostrarse — Tasks 8, 9).
- **Colores por tema; sonido aplazado** → Tasks 7, 8 (`SoundProfile` queda como hueco en types).
- **Contenido B: palabras y frases temáticas con fallback neutro; sin protagonista** → Tasks 2 (neutro), 4 (temático).
- **Tests: composición, restricción de teclas, migración, regresión piratas** → Tasks 3, 4, 5, 6.

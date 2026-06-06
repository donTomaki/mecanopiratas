# MecanoPiratas — Plan de Implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** App web de mecanografía gamificada (tema pirata) para niños 6-10, con perfiles locales, mapa de 14 islas, teclado virtual QWERTY ES escalonado con manos guía, sonido/voz y tienda de cosméticos.

**Architecture:** Vite + TypeScript estricto sin framework. Lógica pura (core/, data/, services/storage) separada del DOM y testeada con Vitest. Pantallas (screens/) renderizan DOM y consumen la lógica. Persistencia en localStorage versionado.

**Tech Stack:** Vite 5, TypeScript 5, Vitest, Web Audio API, SpeechSynthesis API. Node 20.

**Spec:** `docs/superpowers/specs/2026-06-06-mecanopiratas-design.md`

---

## Estructura de ficheros final

```
index.html
package.json / tsconfig.json / vite.config.ts
src/
  main.ts              # bootstrap + router de pantallas
  core/types.ts        # tipos compartidos
  core/metrics.ts      # precisión, PPM, estrellas
  core/engine.ts       # motor de ejercicio
  core/progression.ts  # desbloqueos y recompensas
  data/keyboard-es.ts  # layout QWERTY ES + mapa tecla→dedo
  data/words-es.ts     # banco de sílabas/palabras por teclas
  data/islands.ts      # 14 islas con ejercicios
  data/shop.ts         # catálogo Mercado Pirata
  services/storage.ts  # perfiles en localStorage
  services/audio.ts    # efectos sintetizados
  services/speech.ts   # voz es-ES
  ui/components.ts     # cabecera, botones, helpers DOM
  ui/keyboard.ts       # teclado virtual + manos guía
  screens/profile-select.ts
  screens/map.ts
  screens/level.ts
  screens/results.ts
  screens/progress.ts
  screens/shop.ts
  styles/main.css      # tema pirata completo
tests/
  metrics.test.ts  engine.test.ts  progression.test.ts
  storage.test.ts  islands.test.ts  keyboard-es.test.ts
```

---

### Task 1: Scaffold del proyecto

**Files:** Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `src/main.ts`, `src/styles/main.css`

- [ ] **Step 1:** `npm create vite@latest . -- --template vanilla-ts` (o crear ficheros a mano), añadir Vitest: `npm i -D vitest`. Scripts: `dev`, `build`, `test: vitest run`, `preview`. `tsconfig` con `strict: true`.
- [ ] **Step 2:** `index.html` con `<html lang="es">`, título "MecanoPiratas 🏴‍☠️", `<div id="app">`, link a fuente redondeada (system stack, sin CDN). `main.ts` mínimo que pinta "MecanoPiratas" en `#app`.
- [ ] **Step 3:** Verificar: `npm run build` compila y `npm test` pasa (sin tests aún → usar `--passWithNoTests` en script test).
- [ ] **Step 4:** Commit `chore: scaffold Vite + TypeScript + Vitest`.

### Task 2: Tipos compartidos + layout de teclado ES

**Files:** Create: `src/core/types.ts`, `src/data/keyboard-es.ts`; Test: `tests/keyboard-es.test.ts`

- [ ] **Step 1:** `src/core/types.ts`:

```ts
export type Hand = 'left' | 'right';
export type Finger = 'pinky' | 'ring' | 'middle' | 'index' | 'thumb';

export interface KeyDef {
  label: string;          // texto en la tecla ("A", "Espacio", "⇧")
  char?: string;          // carácter sin shift ("a"); undefined para teclas no escribibles
  shiftChar?: string;     // carácter con shift ("A")
  width: number;          // ancho relativo (1 = tecla normal)
  hand?: Hand;
  finger?: Finger;
  homeKey?: boolean;      // F y J (marca táctil)
}

export type ExerciseMode = 'calm' | 'race';

export interface Exercise {
  id: string;             // "1-1", "1-2"…
  title: string;
  mode: ExerciseMode;
  text: string;           // texto exacto a escribir
}

export interface Island {
  id: number;             // 1..14
  name: string;
  emoji: string;
  newKeys: string[];      // chars nuevos que enseña
  story: string;          // 1-2 frases al desbloquear
  exercises: Exercise[];
}

export interface ExerciseResult {
  exerciseId: string;
  accuracy: number;       // 0-100
  ppm: number;            // pulsaciones por minuto
  completed: boolean;
}

export interface IslandProgress {
  stars: 0 | 1 | 2 | 3;
  bestAccuracy: number;
  bestPpm: number;
  completedExercises: string[];  // ids
}

export interface ProfileSettings { sound: boolean; voice: boolean; }

export interface Profile {
  id: string;
  name: string;
  avatar: string;                          // emoji
  doubloons: number;
  islands: Record<number, IslandProgress>;
  ownedItems: string[];                    // ids de shop
  activeShip: string;                      // id de skin, default 'ship-classic'
  activePet: string | null;
  settings: ProfileSettings;
  createdAt: string;                       // ISO
}
```

- [ ] **Step 2:** Test `tests/keyboard-es.test.ts` (escribir antes de implementar):

```ts
import { describe, it, expect } from 'vitest';
import { KEYBOARD_ROWS, findKeyForChar, fingerName } from '../src/data/keyboard-es';

describe('keyboard-es', () => {
  it('tiene 5 filas', () => expect(KEYBOARD_ROWS).toHaveLength(5));
  it('la a la pulsa el meñique izquierdo', () => {
    const k = findKeyForChar('a')!;
    expect(k.hand).toBe('left'); expect(k.finger).toBe('pinky');
  });
  it('la ñ la pulsa el meñique derecho', () => {
    expect(findKeyForChar('ñ')!.finger).toBe('pinky');
  });
  it('mayúsculas y tildes resuelven a una tecla', () => {
    expect(findKeyForChar('A')).toBeTruthy();   // vía shiftChar
    expect(findKeyForChar('á')).toBeTruthy();   // vocal base
    expect(findKeyForChar(' ')!.finger).toBe('thumb');
  });
  it('F y J son homeKeys', () => {
    expect(findKeyForChar('f')!.homeKey).toBe(true);
    expect(findKeyForChar('j')!.homeKey).toBe(true);
  });
  it('fingerName describe en castellano', () => {
    expect(fingerName('left', 'pinky')).toBe('meñique izquierdo');
  });
});
```

- [ ] **Step 3:** Implementar `src/data/keyboard-es.ts`: `KEYBOARD_ROWS: KeyDef[][]` con las 5 filas del QWERTY ES físico (números `º1234567890'¡⌫`, superior `Tab QWERTYUIOP \`+`, central `Bloq ASDFGHJKLÑ´Ç ⏎`, inferior `⇧ <ZXCVBNM,.- ⇧`, espacio) con anchos relativos reales (Tab 1.5, Bloq 1.8, ⇧ izq 1.2, ⇧ der 2.6, ⏎ 1.3, ⌫ 1.5, Espacio 6) y dedo/mano asignado a cada tecla escribible según mecanografía estándar. `findKeyForChar(c)` busca por `char`, `shiftChar`, y para vocales acentuadas (á→a, é→e…) y diéresis resuelve a la vocal base. `fingerName(hand, finger)` → "meñique izquierdo", "anular derecho", "pulgar"…
- [ ] **Step 4:** `npm test` → PASS. Commit `feat: tipos base y layout QWERTY español con mapa de dedos`.

### Task 3: Métricas (TDD)

**Files:** Create: `src/core/metrics.ts`; Test: `tests/metrics.test.ts`

- [ ] **Step 1:** Test:

```ts
import { describe, it, expect } from 'vitest';
import { accuracy, ppm, starsFor } from '../src/core/metrics';

describe('metrics', () => {
  it('accuracy = correctas / pulsaciones totales', () => {
    expect(accuracy(18, 20)).toBe(90);
    expect(accuracy(0, 0)).toBe(100);  // sin pulsaciones aún
  });
  it('ppm = caracteres por minuto', () => {
    expect(ppm(60, 60_000)).toBe(60);
    expect(ppm(30, 30_000)).toBe(60);
    expect(ppm(10, 0)).toBe(0);        // sin tiempo no hay velocidad
  });
  it('estrellas: ≥97→3, ≥90→2, ≥80→1, si no 0', () => {
    expect(starsFor(100)).toBe(3); expect(starsFor(97)).toBe(3);
    expect(starsFor(96.9)).toBe(2); expect(starsFor(90)).toBe(2);
    expect(starsFor(80)).toBe(1); expect(starsFor(79)).toBe(0);
  });
});
```

- [ ] **Step 2:** Run → FAIL. Implementar las 3 funciones (accuracy redondeada a 1 decimal). Run → PASS.
- [ ] **Step 3:** Commit `feat: métricas de precisión, PPM y estrellas`.

### Task 4: Motor de ejercicio (TDD)

**Files:** Create: `src/core/engine.ts`; Test: `tests/engine.test.ts`

- [ ] **Step 1:** API:

```ts
import type { Exercise } from './types';
import { accuracy, ppm } from './metrics';

export type KeyOutcome = 'correct' | 'wrong' | 'ignored' | 'finished' | 'failed';

export interface EngineSnapshot {
  text: string; pos: number; done: boolean; failed: boolean;
  hearts: number | null;            // null en modo calm
  correct: number; total: number;   // pulsaciones
  accuracy: number; ppm: number; progress: number; // 0-1
}

export class ExerciseEngine {
  constructor(exercise: Exercise, now: () => number = () => Date.now());
  handleChar(char: string): KeyOutcome;
  snapshot(): EngineSnapshot;
  expectedChar(): string | null;
}
```

Reglas: el cronómetro arranca en la primera pulsación válida; `char` de longitud ≠1 → `ignored`; carácter correcto avanza `pos`; incorrecto no avanza (hay que pulsar la correcta) y en modo `race` resta un corazón (3 iniciales) — al llegar a 0 → `failed`. Última posición completada → `finished`. Comparación exacta (sensible a mayúsculas/tildes).

- [ ] **Step 2:** Test (escribir primero, ver FAIL):

```ts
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
  });
  it('los fallos no avanzan y bajan la precisión', () => {
    const e = new ExerciseEngine(calm);
    expect(e.handleChar('x')).toBe('wrong');
    expect(e.snapshot().pos).toBe(0);
    e.handleChar('f');
    expect(e.snapshot().accuracy).toBe(50);
  });
  it('en race 3 fallos → failed; en calm nunca falla', () => {
    const e = new ExerciseEngine(race);
    e.handleChar('x'); e.handleChar('x');
    expect(e.handleChar('x')).toBe('failed');
    expect(e.snapshot().failed).toBe(true);
    const c = new ExerciseEngine(calm);
    for (let i = 0; i < 10; i++) c.handleChar('x');
    expect(c.snapshot().failed).toBe(false);
    expect(c.snapshot().hearts).toBeNull();
  });
  it('calcula ppm con reloj inyectado', () => {
    let t = 0; const e = new ExerciseEngine(calm, () => t);
    e.handleChar('f'); t = 3000; e.handleChar('j');
    expect(e.snapshot().ppm).toBe(40); // 2 chars en 3 s
  });
  it('ignora teclas no imprimibles', () => {
    const e = new ExerciseEngine(calm);
    expect(e.handleChar('Shift')).toBe('ignored');
    expect(e.handleChar('Dead')).toBe('ignored');
  });
});
```

- [ ] **Step 3:** Implementar, run → PASS. Commit `feat: motor de ejercicio con modos calm y race`.

### Task 5: Contenido — palabras e islas

**Files:** Create: `src/data/words-es.ts`, `src/data/islands.ts`; Test: `tests/islands.test.ts`

- [ ] **Step 1:** `words-es.ts`: función `lettersDrill(keys: string[], len: number): string` (secuencia pseudoaleatoria determinista de letras con espacios cada 2-3) y bancos manuales de sílabas/palabras castellanas reales por etapa, p. ej. tras isla 4: `asa, sal, lana, añal…`; tras isla 6: `silla, fiesta…`; etc. Exportar `WORD_BANKS: { keys: string[]; words: string[] }[]` acumulativo.
- [ ] **Step 2:** `islands.ts`: las 14 islas de la spec, cada una con 3-5 ejercicios (`calm` primero, último `race`): isla 1 «Playa de la Posición Base» (f/j), … isla 13 tildes y signos, isla 14 examen con frases completas castellanas. Textos construidos SOLO con teclas ya aprendidas (acumuladas).
- [ ] **Step 3:** Test que valida la coherencia del contenido:

```ts
import { describe, it, expect } from 'vitest';
import { ISLANDS, learnedKeysUpTo } from '../src/data/islands';

describe('islands', () => {
  it('hay 14 islas con ids 1..14 y 3-5 ejercicios cada una', () => {
    expect(ISLANDS).toHaveLength(14);
    ISLANDS.forEach((isl, i) => {
      expect(isl.id).toBe(i + 1);
      expect(isl.exercises.length).toBeGreaterThanOrEqual(3);
      expect(isl.exercises.length).toBeLessThanOrEqual(5);
    });
  });
  it('cada ejercicio usa solo teclas ya aprendidas', () => {
    for (const isl of ISLANDS) {
      const allowed = new Set([...learnedKeysUpTo(isl.id), ' ']);
      for (const ex of isl.exercises)
        for (const ch of ex.text)
          expect(allowed.has(ch), `'${ch}' en ${ex.id}`).toBe(true);
    }
  });
  it('el último ejercicio de cada isla es race y los primeros calm', () => {
    for (const isl of ISLANDS) {
      expect(isl.exercises.at(-1)!.mode).toBe('race');
      expect(isl.exercises[0].mode).toBe('calm');
    }
  });
});
```

Nota: `learnedKeysUpTo(n)` debe incluir mayúsculas desde la isla 12 y vocales acentuadas/signos desde la 13.

- [ ] **Step 4:** Run → PASS. Commit `feat: contenido de las 14 islas con banco de palabras ES`.

### Task 6: Progresión y recompensas (TDD)

**Files:** Create: `src/core/progression.ts`; Test: `tests/progression.test.ts`

- [ ] **Step 1:** API:

```ts
export function isIslandUnlocked(profile: Profile, islandId: number): boolean;
// isla 1 siempre; n>1 si islands[n-1]?.stars >= 1
export function doubloonReward(accuracy: number, firstTime: boolean): number;
// base 10, +5 si accuracy>=90, +5 si >=97, x2 si firstTime
export function applyExerciseResult(
  profile: Profile, islandId: number, result: ExerciseResult
): Profile; // inmutable: añade ejercicio completado, doblones, y al completar
            // todos los ejercicios de la isla recalcula stars/bestAccuracy/bestPpm
export function islandCompleted(profile: Profile, islandId: number): boolean;
```

- [ ] **Step 2:** Tests con un perfil de fixture: desbloqueo encadenado, recompensas (10/15/20, x2 primera vez), aplicar resultado parcial no completa isla, completar todos los ejercicios fija estrellas según `starsFor(media de accuracy de la pasada)` y nunca reduce estrellas ya conseguidas al rejugar. Run → FAIL → implementar → PASS.
- [ ] **Step 3:** Commit `feat: progresión de islas y recompensas de doblones`.

### Task 7: Storage de perfiles (TDD)

**Files:** Create: `src/services/storage.ts`; Test: `tests/storage.test.ts`

- [ ] **Step 1:** API sobre `localStorage` (en tests, stub con un objeto en memoria vía `vi.stubGlobal`):

```ts
const STORE_KEY = 'mecanopiratas:v1';
export function loadProfiles(): Profile[];        // [] si no hay datos, corruptos o versión desconocida
export function saveProfile(p: Profile): void;    // upsert por id
export function deleteProfile(id: string): void;
export function createProfile(name: string, avatar: string): Profile; // defaults: 0 doblones, ship-classic, sound+voice on
```

Formato guardado: `{ version: 1, profiles: Profile[] }`.

- [ ] **Step 2:** Tests: roundtrip save/load, upsert actualiza sin duplicar, JSON corrupto → `[]` sin lanzar, versión futura desconocida → `[]`, `createProfile` genera id único y defaults. Run → FAIL → implementar → PASS.
- [ ] **Step 3:** Commit `feat: persistencia de perfiles en localStorage versionado`.

### Task 8: Audio y voz

**Files:** Create: `src/services/audio.ts`, `src/services/speech.ts`

- [ ] **Step 1:** `audio.ts`: clase `Sfx` con `enabled: boolean` y métodos `key()` (blip corto 600 Hz), `error()` (descenso 220→160 Hz), `fanfare()` (arpegio mayor), `chest()` (arpegio + brillo). Web Audio con osciladores + ganancia con envolvente; `AudioContext` perezoso (se crea en el primer uso, requisito de gesto de usuario). Sin ficheros.
- [ ] **Step 2:** `speech.ts`: `speak(text: string, enabled: boolean)` — usa `speechSynthesis` con `lang='es-ES'`, cancela la frase anterior, no-op si la API no existe.
- [ ] **Step 3:** `npm run build` compila. Commit `feat: efectos de sonido sintetizados y voz es-ES`.

### Task 9: Router, helpers de UI y tema CSS

**Files:** Modify: `src/main.ts`; Create: `src/ui/components.ts`, completar `src/styles/main.css`

- [ ] **Step 1:** `main.ts`: estado global mínimo `{ profile: Profile | null }` + router `go(screen: ScreenName, params?)` que limpia `#app` y llama al render de la pantalla. Pantallas: `profiles | map | level | results | progress | shop`. Arranque → `profiles`.
- [ ] **Step 2:** `ui/components.ts`: `el(tag, className?, text?)` helper, `header(profile, onNav)` (avatar+nombre, doblones, botones Mapa/Progreso/Tienda/Cambiar perfil), `bigButton(label, onClick)`.
- [ ] **Step 3:** `main.css`: tema pirata — paleta (arena `#ffecb3`, mar `#74c2e3`, madera `#5d4037`, oro `#ffb300`), tipografía grande y redondeada, botones táctiles grandes (mín 48px), animaciones (`bounce` para isla actual, `sail` para el barco, `shake` para error, `pop` para recompensas), `prefers-reduced-motion` respetado.
- [ ] **Step 4:** Commit `feat: router de pantallas, componentes base y tema pirata`.

### Task 10: Pantalla de perfiles

**Files:** Create: `src/screens/profile-select.ts`

- [ ] **Step 1:** Grid de tarjetas grandes (avatar + nombre + estrellas totales) desde `loadProfiles()`, más tarjeta «+ Nuevo pirata». Crear: input de nombre (máx 12 chars) + selector de 8 avatares (🦜 🐙 🦈 🐢 🦀 🐬 ⚓ 🧭) + botón «¡A navegar!». Borrar perfil con pulsación larga/icono 🗑 + confirmación simple. Seleccionar → `go('map')`.
- [ ] **Step 2:** Verificar en `npm run dev` manualmente: crear, seleccionar, borrar. Commit `feat: pantalla de selección y creación de perfiles`.

### Task 11: Teclado virtual con manos guía

**Files:** Create: `src/ui/keyboard.ts`

- [ ] **Step 1:** `renderKeyboard(container): KeyboardView` que pinta `KEYBOARD_ROWS` con CSS grid/flex y anchos relativos (alineación escalonada idéntica al físico, validada en mockup). Marcas táctiles en F/J. API:

```ts
interface KeyboardView {
  highlight(char: string | null): void;  // ilumina tecla objetivo (y ⇧ si requiere shift)
  flash(char: string, ok: boolean): void; // feedback visual al pulsar
}
```

- [ ] **Step 2:** Manos guía: dos SVG inline simplificados (manos infantiles semitransparentes) bajo el teclado, con un dedo resaltable por clase CSS según `findKeyForChar(char).finger/hand`. Etiqueta de texto «meñique izquierdo» visible.
- [ ] **Step 3:** Verificación manual en dev con una página de prueba temporal. Commit `feat: teclado virtual QWERTY ES escalonado con manos guía`.

### Task 12: Mapa de la aventura

**Files:** Create: `src/screens/map.ts`

- [ ] **Step 1:** Mar CSS con camino serpenteante de 14 islas (posiciones fijas en % sobre un contenedor con scroll horizontal suave). Cada isla: emoji, nombre, estrellas o 🔒 (vía `isIslandUnlocked`). Isla actual con animación `bounce` y botón «▶ Jugar». Barco del perfil (skin activa) junto a la isla actual; mascota activa si la hay. Cabecera con `header()`.
- [ ] **Step 2:** Click en isla desbloqueada → modal con historia (`story`, leída por voz si activada) y lista de ejercicios (✓ completados) → empezar ejercicio → `go('level', { islandId, exerciseIndex })`.
- [ ] **Step 3:** Verificación manual. Commit `feat: mapa de la aventura con islas y desbloqueo`.

### Task 13: Pantalla de juego

**Files:** Create: `src/screens/level.ts`

- [ ] **Step 1:** Composición: cabecera mini (isla + ejercicio, corazones si `race`, doblones), escena del mar (barco avanza con `progress` del engine; en `race` también muestra corazones ❤️), línea de texto (verde/naranja/gris, carácter actual con cursor parpadeante), teclado virtual + manos.
- [ ] **Step 2:** Input: listener `keydown` global del documento (limpiado al salir de la pantalla); ignora si `event.ctrlKey/metaKey/altKey`; pasa `event.key` a `engine.handleChar`. Resultado: `correct` → `sfx.key()` + avance de barco; `wrong` → `sfx.error()` + `shake`; `finished/failed` → `go('results', …)`. Al entrar, voz: instrucción del ejercicio («Pon los dedos índice en la F y la J…» en isla 1; título en el resto) y `highlight` de la primera tecla.
- [ ] **Step 3:** Verificación manual completa de un ejercicio calm y uno race. Commit `feat: pantalla de juego con engine, teclado y feedback`.

### Task 14: Resultados

**Files:** Create: `src/screens/results.ts`

- [ ] **Step 1:** Si `failed` (race sin corazones): mensaje ánimo («¡Casi! Inténtalo otra vez») + reintentar. Si completado: cofre animado (`pop`), doblones ganados (`doubloonReward`), precisión y «rapidez» con lenguaje infantil, `applyExerciseResult` + `saveProfile`. Si era el último ejercicio pendiente de la isla: estrellas grandes + `sfx.chest()`; isla 14 → medalla «Gran Pirata del Teclado» 🏅. Botones: «Siguiente» (próximo ejercicio o mapa) y «Repetir».
- [ ] **Step 2:** Verificación manual: completar isla 1 entera y comprobar estrellas + doblones persistidos tras recargar. Commit `feat: pantalla de resultados con recompensas y persistencia`.

### Task 15: Mi progreso

**Files:** Create: `src/screens/progress.ts`

- [ ] **Step 1:** Tarjetas: islas completadas/14, estrellas totales, doblones, mejor precisión, mejor rapidez. Gráfico de barras CSS (div con alturas %) de `bestPpm` por isla completada. Texto adaptado a niños.
- [ ] **Step 2:** Verificación manual. Commit `feat: pantalla Mi progreso`.

### Task 16: Mercado Pirata

**Files:** Create: `src/data/shop.ts`, `src/screens/shop.ts`

- [ ] **Step 1:** `data/shop.ts`: `SHOP_ITEMS: { id, kind: 'ship'|'pet', emoji, name, price }[]` — 4 barcos (⛵ clásico gratis, 🚤 50, ⛴️ 120, 🚢 250) y 4 mascotas (🦜 40, 🐒 80, 🐢 120, 🐉 300).
- [ ] **Step 2:** `screens/shop.ts`: grid de tarjetas con precio; estados comprado/equipado/sin doblones; comprar descuenta y persiste; equipar cambia `activeShip`/`activePet` (visible en el mapa).
- [ ] **Step 3:** Verificación manual: comprar, equipar, comprobar persistencia. Commit `feat: Mercado Pirata con barcos y mascotas`.

### Task 17: Verificación final

- [ ] **Step 1:** `npm test` → todos PASS. `npm run build` → sin errores.
- [ ] **Step 2:** Flujo manual completo en `npm run dev`: crear 2 perfiles → jugar isla 1 completa con perfil A → comprobar estrellas, doblones, progreso → cambiar a perfil B y verificar que está limpio → comprar en tienda → recargar página y verificar persistencia.
- [ ] **Step 3:** Commit final + revisar que README breve existe (`README.md` con cómo arrancar: `npm i && npm run dev`).

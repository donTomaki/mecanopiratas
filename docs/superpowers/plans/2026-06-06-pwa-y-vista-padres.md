# PWA y Vista para Padres — Plan de Implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Convertir MecanoPiratas en PWA instalable/offline publicada en GitHub Pages (`dontomaki/mecanopiratas`) y añadir una vista para padres con progreso, tiempo de práctica y puntos débiles por tecla.

**Architecture:** El engine expone fallos/aciertos por carácter y duración; `applyExerciseResult` los acumula en `Profile.history` (cap 200) y `Profile.keyStats`; storage migra v1→v2. La vista de padres consume funciones puras de agregación testeadas. PWA con `vite-plugin-pwa` y deploy con GitHub Actions.

**Tech Stack:** Existente (Vite 5 + TS + Vitest) + `vite-plugin-pwa`. GitHub Pages + Actions. Playwright MCP para generar iconos PNG.

**Spec:** `docs/superpowers/specs/2026-06-06-pwa-y-vista-padres-design.md`

---

### Task 1: Engine — hitsByChar, errorsByChar y elapsedMs (TDD)

**Files:** Modify: `src/core/engine.ts`; Test: `tests/engine.test.ts`

- [ ] **Step 1:** Añadir a `tests/engine.test.ts`:

```ts
it('cuenta aciertos y fallos por carácter esperado y expone elapsedMs', () => {
  let t = 0;
  const e = new ExerciseEngine(calm, () => t); // text: 'fj f'
  e.handleChar('x');        // fallo esperando 'f'
  e.handleChar('f');        // acierto 'f'
  e.handleChar('x');        // fallo esperando 'j'
  e.handleChar('x');        // fallo esperando 'j'
  e.handleChar('j');        // acierto 'j'
  t = 5000;
  const s = e.snapshot();
  expect(s.errorsByChar).toEqual({ f: 1, j: 2 });
  expect(s.hitsByChar).toEqual({ f: 1, j: 1 });
  expect(s.elapsedMs).toBe(5000);
});
```

- [ ] **Step 2:** Run `npx vitest run tests/engine.test.ts` → FAIL (propiedades inexistentes).
- [ ] **Step 3:** En `EngineSnapshot` añadir `hitsByChar: Record<string, number>`, `errorsByChar: Record<string, number>`, `elapsedMs: number`. En la clase, campos privados `hitsByChar`/`errorsByChar` que se incrementan en `handleChar` usando el carácter **esperado** (`this.exercise.text[this.pos]`) tanto en acierto como en fallo. `elapsedMs` = el mismo cálculo `elapsed` ya existente en `snapshot()` (exponerlo).
- [ ] **Step 4:** Run → PASS (los 8 tests). Commit `feat: engine expone aciertos/fallos por carácter y duración`.

### Task 2: Modelo + progression — history y keyStats (TDD)

**Files:** Modify: `src/core/types.ts`, `src/core/progression.ts`; Test: `tests/progression.test.ts`

- [ ] **Step 1:** En `types.ts` añadir:

```ts
export interface HistoryEntry {
  date: string;        // ISO completo
  exerciseId: string;
  accuracy: number;
  ppm: number;
  ms: number;
}
export interface KeyStat { hits: number; errors: number; }
```

En `ExerciseResult` añadir: `ms: number; hitsByChar: Record<string, number>; errorsByChar: Record<string, number>;`.
En `Profile` añadir: `history: HistoryEntry[]; keyStats: Record<string, KeyStat>;`.

- [ ] **Step 2:** Actualizar fixtures de tests existentes (`makeProfile` en progression.test añade `history: [], keyStats: {}`; el helper `result()` añade `ms: 1000, hitsByChar: {}, errorsByChar: {}`) y `createProfile` en storage (Task 3 lo cubre — de momento el test de storage fallará en TS; añadir ya los campos en `createProfile`).
- [ ] **Step 3:** Tests nuevos en `tests/progression.test.ts`:

```ts
it('añade entrada de historial y acumula keyStats', () => {
  let p = makeProfile();
  p = applyExerciseResult(p, 1, {
    exerciseId: '1-1', accuracy: 90, ppm: 25, completed: true,
    ms: 60_000, hitsByChar: { f: 3 }, errorsByChar: { f: 1, j: 2 },
  });
  expect(p.history).toHaveLength(1);
  expect(p.history[0]).toMatchObject({ exerciseId: '1-1', accuracy: 90, ppm: 25, ms: 60_000 });
  expect(p.keyStats).toEqual({ f: { hits: 3, errors: 1 }, j: { hits: 0, errors: 2 } });
  // acumula
  p = applyExerciseResult(p, 1, {
    exerciseId: '1-1', accuracy: 100, ppm: 30, completed: true,
    ms: 30_000, hitsByChar: { f: 2 }, errorsByChar: {},
  });
  expect(p.keyStats.f).toEqual({ hits: 5, errors: 1 });
  expect(p.history).toHaveLength(2);
});

it('el historial se limita a las 200 entradas más recientes', () => {
  let p = makeProfile();
  for (let i = 0; i < 205; i++)
    p = applyExerciseResult(p, 1, {
      exerciseId: '1-1', accuracy: 100, ppm: i, completed: true,
      ms: 1000, hitsByChar: {}, errorsByChar: {},
    });
  expect(p.history).toHaveLength(200);
  expect(p.history.at(-1)!.ppm).toBe(204); // se conservan las recientes
});
```

- [ ] **Step 4:** Run → FAIL. En `applyExerciseResult`, tras calcular `progress`, construir:

```ts
const HISTORY_CAP = 200;
const entry: HistoryEntry = {
  date: new Date().toISOString(),
  exerciseId: result.exerciseId,
  accuracy: result.accuracy,
  ppm: result.ppm,
  ms: result.ms,
};
const keyStats = { ...profile.keyStats };
for (const [ch, n] of Object.entries(result.hitsByChar))
  keyStats[ch] = { hits: (keyStats[ch]?.hits ?? 0) + n, errors: keyStats[ch]?.errors ?? 0 };
for (const [ch, n] of Object.entries(result.errorsByChar))
  keyStats[ch] = { hits: keyStats[ch]?.hits ?? 0, errors: (keyStats[ch]?.errors ?? 0) + n };
```

y en el return: `history: [...profile.history, entry].slice(-HISTORY_CAP), keyStats`.

- [ ] **Step 5:** Run suite completa → PASS. Commit `feat: historial de resultados y estadísticas por tecla en el perfil`.

### Task 3: Storage v2 con migración (TDD)

**Files:** Modify: `src/services/storage.ts`; Test: `tests/storage.test.ts`

- [ ] **Step 1:** Tests nuevos:

```ts
it('migra datos v1 a v2 añadiendo history y keyStats', () => {
  const v1Profile = { ...createProfile('Vera', '🦜') } as Record<string, unknown>;
  delete v1Profile.history; delete v1Profile.keyStats;
  localStorage.setItem('mecanopiratas:v1', JSON.stringify({ version: 1, profiles: [v1Profile] }));
  const loaded = loadProfiles();
  expect(loaded).toHaveLength(1);
  expect(loaded[0].name).toBe('Vera');
  expect(loaded[0].history).toEqual([]);
  expect(loaded[0].keyStats).toEqual({});
  // reescrito como v2 y v1 eliminado
  expect(localStorage.getItem('mecanopiratas:v2')).toBeTruthy();
  expect(localStorage.getItem('mecanopiratas:v1')).toBeNull();
});

it('v1 corrupto durante la migración → []', () => {
  localStorage.setItem('mecanopiratas:v1', '{rota');
  expect(loadProfiles()).toEqual([]);
});
```

Y actualizar los 2 tests existentes que escriben en `mecanopiratas:v1` directamente para que usen `mecanopiratas:v2` (corrupto y versión desconocida).

- [ ] **Step 2:** Run → FAIL. Implementar: `STORE_KEY = 'mecanopiratas:v2'`, `LEGACY_KEY = 'mecanopiratas:v1'`, `VERSION = 2`. En `loadProfiles()`: si no hay v2, intentar leer v1 (`{version: 1}`); si es válido, mapear perfiles añadiendo `history: profile.history ?? []` y `keyStats: profile.keyStats ?? {}`, persistir como v2 y `localStorage.removeItem(LEGACY_KEY)`. `createProfile` añade `history: [], keyStats: {}`.
- [ ] **Step 3:** Run suite completa → PASS. Commit `feat: storage v2 con migración automática desde v1`.

### Task 4: Cablear resultados → progression

**Files:** Modify: `src/screens/level.ts`, `src/screens/results.ts`, `src/app.ts`

- [ ] **Step 1:** En `app.ts`, `ResultsParams` añade `ms: number; hitsByChar: Record<string, number>; errorsByChar: Record<string, number>;` (y `ScreenParams` los hereda vía Partial).
- [ ] **Step 2:** En `level.ts` → `finish()`: pasar `ms: snap.elapsedMs, hitsByChar: snap.hitsByChar, errorsByChar: snap.errorsByChar` en el `ctx.go('results', …)`.
- [ ] **Step 3:** En `results.ts`: leer los tres campos de `params` (defaults `0`/`{}`), pasarlos en el objeto de `applyExerciseResult`.
- [ ] **Step 4:** `npm run build` → OK. Commit `feat: resultados registran historial y teclas en el perfil`.

### Task 5: Agregaciones para padres (TDD)

**Files:** Create: `src/core/parents-stats.ts`; Test: `tests/parents-stats.test.ts`

- [ ] **Step 1:** API (funciones puras, reloj/fecha inyectables):

```ts
import type { HistoryEntry, KeyStat } from './types';

export function meanAccuracy(history: HistoryEntry[]): number | null; // null si vacío; 1 decimal
export function recentPpm(history: HistoryEntry[], n?: number): { date: string; ppm: number }[]; // últimas n=20, orden cronológico
export function minutesPerDay(history: HistoryEntry[], days: number, today: Date): { day: string; minutes: number }[];
// days entradas terminando hoy; day = 'YYYY-MM-DD' local; minutos redondeados a 1 decimal
export function weakKeys(keyStats: Record<string, KeyStat>, top?: number, minPresses?: number):
  { char: string; errorRate: number; errors: number }[];
// top=5, minPresses=5 (hits+errors), orden por errorRate desc; errorRate 0-100 con 1 decimal
```

- [ ] **Step 2:** Test:

```ts
import { describe, it, expect } from 'vitest';
import { meanAccuracy, recentPpm, minutesPerDay, weakKeys } from '../src/core/parents-stats';
import type { HistoryEntry } from '../src/core/types';

const entry = (date: string, ppm = 20, accuracy = 90, ms = 60_000): HistoryEntry =>
  ({ date, exerciseId: 'x', accuracy, ppm, ms });

describe('parents-stats', () => {
  it('meanAccuracy: media a 1 decimal, null sin datos', () => {
    expect(meanAccuracy([])).toBeNull();
    expect(meanAccuracy([entry('2026-06-01', 20, 100), entry('2026-06-02', 20, 85)])).toBe(92.5);
  });

  it('recentPpm devuelve las últimas n en orden cronológico', () => {
    const h = Array.from({ length: 30 }, (_, i) => entry(`2026-05-${String(i + 1).padStart(2, '0')}`, i));
    const r = recentPpm(h, 20);
    expect(r).toHaveLength(20);
    expect(r[0].ppm).toBe(10);
    expect(r.at(-1)!.ppm).toBe(29);
  });

  it('minutesPerDay agrupa por día local e incluye días sin actividad', () => {
    const today = new Date('2026-06-06T18:00:00');
    const h = [
      entry('2026-06-06T10:00:00', 20, 90, 120_000), // 2 min hoy
      entry('2026-06-06T11:00:00', 20, 90, 60_000),  // +1 min hoy
      entry('2026-06-04T10:00:00', 20, 90, 90_000),  // 1.5 min anteayer
      entry('2026-01-01T10:00:00', 20, 90, 999_000), // fuera de rango
    ];
    const r = minutesPerDay(h, 7, today);
    expect(r).toHaveLength(7);
    expect(r.at(-1)).toEqual({ day: '2026-06-06', minutes: 3 });
    expect(r.at(-3)).toEqual({ day: '2026-06-04', minutes: 1.5 });
    expect(r[0].minutes).toBe(0);
  });

  it('weakKeys filtra por mínimo de pulsaciones y ordena por ratio', () => {
    const stats = {
      a: { hits: 8, errors: 2 },   // 20%
      b: { hits: 1, errors: 1 },   // solo 2 pulsaciones → fuera
      c: { hits: 5, errors: 5 },   // 50%
      d: { hits: 100, errors: 0 }, // 0% → fuera (sin fallos no es punto débil)
    };
    const r = weakKeys(stats);
    expect(r).toEqual([
      { char: 'c', errorRate: 50, errors: 5 },
      { char: 'a', errorRate: 20, errors: 2 },
    ]);
  });
});
```

- [ ] **Step 3:** Run → FAIL → implementar (usar fecha local con `getFullYear/getMonth/getDate` para `day`, no `toISOString` que es UTC). Run → PASS.
- [ ] **Step 4:** Commit `feat: agregaciones de estadísticas para la vista de padres`.

### Task 6: Pantalla Zona de Padres

**Files:** Create: `src/screens/parents.ts`; Modify: `src/app.ts` (ScreenName + registro en `src/main.ts`), `src/screens/profile-select.ts`, `src/styles/main.css`

- [ ] **Step 1:** `app.ts`: añadir `'parents'` a `ScreenName`. `main.ts`: importar y registrar `renderParents`. Nota: `go('parents')` debe funcionar sin perfil seleccionado — en el router, tratar `parents` como `profiles` (pantallas que no requieren perfil).
- [ ] **Step 2:** `profile-select.ts`: bajo la rejilla, enlace discreto `<button class="parents-link">👨‍👩‍👧 Zona de padres</button>` → `ctx.go('parents')`.
- [ ] **Step 3:** `parents.ts`: botón «← Volver» → `profiles`. Si no hay perfiles: mensaje. Por cada perfil de `loadProfiles()`, una `<section class="parent-card">` con:
  - Resumen: `islas X/14` (reutilizar `islandCompleted`), `⭐ total` (`totalStars`), `precisión media` (`meanAccuracy`), `mejor PPM` (max de history, o '—'), `última actividad` (date de la última entrada, formateada `toLocaleDateString('es-ES')`).
  - Gráfico barras `recentPpm(history)` (reutilizar clase `.chart`, título con valor en `title`).
  - Gráfico barras `minutesPerDay(history, 7, new Date())` con etiqueta de día (`'L M X J V S D'` según `getDay`).
  - Lista `weakKeys(keyStats)`: `«F» — 20% de fallos (2 errores)`; si vacía: «Aún sin datos suficientes».
- [ ] **Step 4:** CSS: `.parents-link` (pequeño, opacidad 0.7, centrado), `.parent-card` (tarjeta `--paper` con borde, margen vertical, texto alineado a la izquierda), reutilizar `.chart`/`.stat-card`.
- [ ] **Step 5:** Verificación manual (`npm run dev`): entrar, ver datos del perfil Vera tras jugar un ejercicio. Commit `feat: vista Zona de Padres con progreso, tiempo y puntos débiles`.

### Task 7: PWA con vite-plugin-pwa + iconos

**Files:** Modify: `vite.config.ts`, `index.html`, `package.json`; Create: `public/icons/icon-192.png`, `public/icons/icon-512.png`

- [ ] **Step 1:** `npm i -D vite-plugin-pwa`.
- [ ] **Step 2:** Generar iconos: con Playwright MCP, navegar a `data:text/html,...` con un div de 512×512 (gradiente mar `#74c2e3`→`#3a9cc9`, borde redondeado, emoji 🏴‍☠️ a ~340px centrado) y `browser_take_screenshot` del elemento a `public/icons/icon-512.png`; repetir con 192×192 (emoji ~128px) a `public/icons/icon-192.png`.
- [ ] **Step 3:** `vite.config.ts`:

```ts
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: process.env.DEPLOY_BASE ?? './',
  plugins: [
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/icon-192.png', 'icons/icon-512.png'],
      manifest: {
        name: 'MecanoPiratas',
        short_name: 'MecanoPiratas',
        description: 'Aprende mecanografía con una aventura pirata',
        lang: 'es',
        display: 'standalone',
        theme_color: '#ffb300',
        background_color: '#74c2e3',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
});
```

- [ ] **Step 4:** `index.html`: `<meta name="theme-color" content="#ffb300" />`. (El plugin inyecta manifest y registro del SW automáticamente con `injectRegister` por defecto.)
- [ ] **Step 5:** `npm run build` → genera `dist/sw.js` y `dist/manifest.webmanifest`. `npm run preview` + Playwright: cargar, comprobar `navigator.serviceWorker.getRegistration()` no nulo. Commit `feat: PWA instalable con precaché offline`.

### Task 8: Repo GitHub + deploy a Pages

**Files:** Create: `.github/workflows/deploy.yml`

- [ ] **Step 1:** Crear repo público `dontomaki/mecanopiratas` (vía `gh repo create dontomaki/mecanopiratas --public` o MCP de GitHub) y `git remote add origin`.
- [ ] **Step 2:** `.github/workflows/deploy.yml`:

```yaml
name: Deploy a GitHub Pages
on:
  push:
    branches: [main]
permissions:
  contents: read
  pages: write
  id-token: write
concurrency:
  group: pages
  cancel-in-progress: true
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 20, cache: npm }
      - run: npm ci
      - run: npm test
      - run: npm run build
        env: { DEPLOY_BASE: /mecanopiratas/ }
      - uses: actions/upload-pages-artifact@v3
        with: { path: dist }
  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - id: deployment
        uses: actions/deploy-pages@v4
```

- [ ] **Step 3:** Habilitar Pages con origen «GitHub Actions» (`gh api repos/dontomaki/mecanopiratas/pages -X POST -f build_type=workflow` o desde Settings).
- [ ] **Step 4:** Commit `ci: deploy automático a GitHub Pages` + push de `main`. Esperar al workflow y comprobar `https://dontomaki.github.io/mecanopiratas/`.

### Task 9: Verificación final

- [ ] **Step 1:** `npm test` (toda la suite) → PASS. `npm run build` → OK.
- [ ] **Step 2:** Manual con Playwright sobre `npm run preview`: (a) migración — sembrar datos v1 en localStorage, recargar, verificar que el perfil aparece y `mecanopiratas:v2` existe; (b) jugar un ejercicio y abrir Zona de Padres → aparecen tiempo y puntos débiles; (c) service worker registrado.
- [ ] **Step 3:** Verificar el deploy público (página carga, manifest accesible). Actualizar README (sección «Jugar online» + PWA). Commit final.

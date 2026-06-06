# MecanoPiratas v2 — PWA y Vista para Padres

**Fecha:** 2026-06-06
**Estado:** Aprobado por el usuario
**Base:** v1 en `main` (spec: `2026-06-06-mecanopiratas-design.md`)

## Resumen

Dos mejoras sobre la v1: (1) empaquetado **PWA** instalable y usable sin internet, publicada en **GitHub Pages** (repo público del usuario `dontomaki`); (2) **vista para padres** con progreso técnico por hijo, tiempo de práctica y puntos débiles por tecla.

## Decisiones validadas con el usuario

| Decisión | Elección |
|---|---|
| Contenido vista padres | Progreso por hijo + tiempo de práctica + puntos débiles (las 3) |
| Protección de acceso | Sin protección — botón directo |
| Despliegue PWA | GitHub Pages, repo público en la cuenta `dontomaki` |
| PWA | `vite-plugin-pwa` (Workbox), precaché completo |
| Registro de datos | Historial de resultados por perfil + contadores por tecla |

## 1. Registro de datos (requisito de la vista de padres)

### Motor (`core/engine.ts`)
- Nuevo en `EngineSnapshot`: `errorsByChar: Record<string, number>` (carácter **esperado** en cada fallo) y `elapsedMs: number`.
- Sin cambios de comportamiento en validación ni métricas.

### Modelo (`core/types.ts`)
- `Profile.history: HistoryEntry[]` — añadida al **completar** un ejercicio (no al fallar una carrera), limitada a las **200** más recientes (se descartan las antiguas):

```ts
interface HistoryEntry {
  date: string;        // ISO completo
  exerciseId: string;
  accuracy: number;    // 0-100
  ppm: number;
  ms: number;          // duración del ejercicio
}
```

- `Profile.keyStats: Record<string, { hits: number; errors: number }>` — acumulado de por vida por carácter (hits = pulsaciones correctas de ese carácter; errors = fallos cuando se esperaba ese carácter).

### Persistencia (`services/storage.ts`)
- Clave nueva `mecanopiratas:v2` con `{ version: 2, profiles }`.
- **Migración automática v1→v2** al cargar: si no hay datos v2 pero sí v1, cada perfil gana `history: []` y `keyStats: {}` y se reescribe como v2 (la clave v1 se elimina). Datos corruptos o versión desconocida → `[]` como hasta ahora.
- `applyExerciseResult` (progression) incorpora la entrada de historial y los keyStats — la pantalla de resultados le pasa el snapshot del engine.

## 2. Vista para padres (`screens/parents.ts`)

- Acceso: enlace discreto «👨‍👩‍👧 Zona de padres» bajo la rejilla de perfiles. Sin protección. Botón «← Volver» a perfiles.
- Lenguaje técnico adulto (PPM real, porcentajes), no infantil.
- Por cada perfil, una tarjeta con:
  - **Resumen:** islas completadas /14, estrellas totales, precisión media (media de todas las entradas de `history`), mejor PPM, fecha de última actividad.
  - **Evolución de velocidad:** gráfico de barras CSS con el PPM de las **últimas 20** entradas del historial (orden cronológico).
  - **Tiempo de práctica:** minutos por día de los **últimos 7 días** (suma de `ms` agrupada por día local), gráfico de barras CSS.
  - **Puntos débiles:** top **5** caracteres con mayor ratio de error `errors/(hits+errors)`, mostrando ratio y nº de fallos; solo caracteres con ≥5 pulsaciones totales (evita ruido). Si no hay datos: mensaje «aún sin datos suficientes».
- Sin perfiles creados → mensaje y volver.

## 3. PWA

- Dependencia dev: `vite-plugin-pwa`.
- `registerType: 'autoUpdate'`, precaché de todos los assets del build (`globPatterns` por defecto + fuentes si las hubiera).
- Manifest: nombre «MecanoPiratas», `lang: es`, `display: standalone`, `theme_color: #ffb300`, `background_color: #74c2e3`, iconos **192 y 512 px** (más `maskable` 512).
- Iconos: pixel-art pirata (bandera/cofre) creados con Aseprite vía MCP, exportados a `public/icons/`.
- La app ya funciona 100 % en cliente (localStorage) → offline completo tras la primera visita.

## 4. Despliegue en GitHub Pages

- Repo público `dontomaki/mecanopiratas` (creado vía API/`gh`).
- `vite.config.ts`: `base: '/mecanopiratas/'` en build de producción (en dev sigue `./`). Nota: `base` afecta al scope del service worker — usar la misma ruta en el manifest.
- Workflow `.github/workflows/deploy.yml`: en push a `main` → `npm ci` → `npm test` → `npm run build` → publicar `dist/` en Pages (acción oficial `actions/deploy-pages`).
- Habilitar Pages con origen «GitHub Actions».

## Gestión de errores

- Migración: cualquier fallo al parsear v1 → se ignora y se parte de cero (criterio v1 mantenido).
- `history`/`keyStats` ausentes en runtime (perfiles antiguos en memoria) → tratados como vacíos.
- La vista de padres tolera perfiles sin historial (muestra guiones/mensajes, no rompe).

## Testing

- `engine.test.ts`: `errorsByChar` cuenta por carácter esperado; `elapsedMs` con reloj inyectado.
- `progression.test.ts`: `applyExerciseResult` añade historial (cap 200) y acumula keyStats.
- `storage.test.ts`: migración v1→v2 (perfiles conservan datos y ganan campos), v2 roundtrip, corruptos → [].
- Nuevo `parents-stats.test.ts`: funciones puras de agregación (precisión media, minutos por día, top teclas débiles con umbral de 5 pulsaciones).
- Verificación manual: build + preview, instalar PWA en Chrome, modo avión → la app carga; vista padres con datos reales.

## Fuera de alcance (YAGNI)

- Protección por PIN, exportar informes, notificaciones push, sincronización entre dispositivos.

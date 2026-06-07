# Temáticas seleccionables — Diseño

**Fecha:** 2026-06-08
**Estado:** aprobado, pendiente de plan de implementación

## Objetivo

Permitir que cada niño juegue MecanoPiratas bajo una de **cuatro temáticas en
pie de igualdad**, ampliando la motivación extrínseca (el motor de aprendizaje
de una habilidad secundaria a estas edades) sin tocar la pedagogía. El mapa, la
progresión de teclas y los ejercicios son idénticos entre temas; cambian la
ambientación visual, los textos, el vocabulario de práctica y la tienda.

### Las cuatro temáticas

| Tema | id | Emoji | Premio final | Paleta (tentativa) |
|---|---|---|---|---|
| Piratas *(ya existe)* | `pirates` | 🏴‍☠️ | Tesoro Legendario 🏆 | arena / mar / madera / oro |
| Espacio | `space` | 🚀 | Planeta Dorado 🪐 | azul noche / violeta / cian neón / plata |
| Mundo mágico | `magic` | 🦄 | Reino de Cristal 🦄 | lavanda / rosa / turquesa / dorado pastel |
| Naturaleza | `nature` | 🌿 | Jardín Secreto 🌸 | verdes hoja / tierra / cielo / ámbar miel |

Se presentan **sin agrupar por género, sin etiquetas de popularidad ni orden
sugerente**: misma rejilla, mismo tamaño. Un niño elige unicornios y una niña
dinosaurios con total naturalidad; la app no insinúa lo contrario.

## Restricción pedagógica (clave del diseño)

El mapa enseña las teclas en orden estricto y **cada etapa solo puede usar las
teclas ya aprendidas** (`learnedKeysUpTo(etapa)`). Esto limita dónde es viable
el vocabulario temático:

- **Etapas 1–3** (`f j d k s l`): no hay palabras temáticas posibles → solo
  ambientación (nombre, emoji, historia, títulos); drills neutros idénticos
  entre temas.
- **Etapas 4–8**: bancos de palabras temáticas *donde las letras lo permiten*;
  si no salen, se cae al banco neutro compartido. Frases de carrera "ligeras".
- **Etapas 9–10** (casi todo el alfabeto): vocabulario plenamente temático.
- **Etapas 11–14** (+ mayúsculas y tildes): frases temáticas completas; la
  narrativa de cada tema culmina en su premio final.

Las historias van **sin protagonista fijo**: centradas en el lugar y la acción.

## Arquitectura del contenido

Enfoque elegido: **esqueleto pedagógico compartido + capa temática**. Se separa
el actual `src/data/islands.ts` en dos.

### a) Esqueleto (`src/data/skeleton.ts`)

Define las 14 etapas con lo que NO cambia entre temas:

```ts
interface StageSkeleton {
  id: number;                 // 1..14
  newKeys: string[];          // teclas que enseña (idéntico a hoy)
  exercises: ExerciseSlot[];
}

interface ExerciseSlot {
  id: string;                 // "4-3"
  mode: ExerciseMode;         // 'calm' | 'race'
  kind: 'drill' | 'words' | 'phrase';
  // drill: { keys, groups, seed } — determinista, idéntico a hoy
  // words: usa Theme.stages[id].words (o el banco neutro si falta)
  // phrase: usa Theme.stages[id].phrases[exId] (o frase neutra si falta)
}
```

Las semillas y parámetros de los drills se conservan exactamente como en el
`islands.ts` actual para no alterar el contenido determinista.

### b) Tema (`src/data/themes/<tema>.ts`)

```ts
interface Theme {
  id: 'pirates' | 'space' | 'magic' | 'nature';
  name: string;                       // "Piratas"
  emoji: string;                      // 🏴‍☠️
  palette: Record<string, string>;    // variables CSS (--sand, --sea, --gold, --wood, --ink, ...)
  currency: { name: string; emoji: string };   // "doblones" 💰 / "cristales" 💎 / ...
  finalPrize: { name: string; emoji: string };
  stages: Record<number, StageTheme>;
  shop: ShopItem[];                   // 4 vehículos + 4 mascotas temáticos
  sound?: SoundProfile;               // opcional; aplazado (ver más abajo)
}

interface StageTheme {
  name: string;
  emoji: string;
  story: string;
  exerciseTitles: Record<string, string>;   // por id de ejercicio
  words?: string[];                          // banco temático (solo letras aprendidas)
  phrases?: Record<string, string>;          // texto para slots 'phrase'
}
```

### c) Composición (`buildIslands(theme): Island[]`)

Función pura que cruza esqueleto + tema y produce el `Island[]` que las
pantallas ya consumen hoy. Fallbacks:

- slot `words` sin `Theme.stages[id].words` → banco neutro compartido
  (las palabras letras-restringidas actuales de `WORDS_BY_ISLAND`).
- slot `phrase` sin entrada en `phrases` → frase neutra compartida.

El contenido pirata actual se migra **tal cual** al tema `pirates`, de modo que
el juego se vea idéntico para quien siga en piratas (test de regresión).

### Consumo en pantallas

`map.ts`, `shop.ts`, `level.ts`, etc. dejan de importar `ISLANDS`/`SHOP_ITEMS`
estáticos y reciben el `Island[]` / la tienda ya compuestos según el tema activo
del perfil.

## Selección de tema y almacenamiento

### Dato en el perfil

```ts
theme: 'pirates' | 'space' | 'magic' | 'nature';  // default 'pirates'
```

### Migración v2 → v3

Análoga a la v1→v2 existente:

- Perfiles existentes ganan `theme: 'pirates'`.
- Los ids de ítems de tienda pasan a llevar **prefijo de tema**
  (`pirates/ship-classic`, `space/ship-classic`, ...). La migración reescribe
  los `ownedItems` y `activeShip`/`activePet` antiguos al prefijo `pirates/`.
- Progreso (islas, estrellas, doblones, historial, keyStats) **intacto**.

### Dónde se elige

- **Al crear perfil:** tras nombre y avatar, una pantalla con las 4 temáticas en
  rejilla en pie de igualdad (emoji, nombre, miniatura de paleta). El niño toca
  la suya.
- **Cambiar después:** botón "Cambiar temática" en Ajustes del perfil; reabre la
  misma rejilla. Cambio instantáneo y solo cosmético.

### Economía y tienda al cambiar de tema

- **Doblones = bolsa común**: solo cambia el nombre/emoji mostrado
  (`Theme.currency`). No se fragmenta la economía.
- **Ítems con prefijo de tema**: al cambiar a "espacio" se ve la tienda
  espacial; el ítem gratis por defecto de cada tema existe siempre. Lo comprado
  en otro tema se conserva si se vuelve a él.

## Tematización visual y sonora

### Colores

Cada `Theme.palette` define los mismos nombres de variable que hoy viven en
`:root` de `main.css` (`--sand`, `--sea`, `--sea-light`, `--sea-deep`, `--wood`,
`--wood-light`, `--wood-mid`, `--gold`, `--gold-light`, `--paper`, `--ink`). Al
activar el perfil se aplican vía
`document.documentElement.style.setProperty(...)`.

Se mantienen **comunes** (no tematizadas): `--ok` / `--bad` (feedback verde/rojo)
y `--key-unit` (geometría del teclado), para no comprometer legibilidad ni el
layout.

### Sonido y voz

- Efectos (`audio.ts`): **se reutilizan** en esta versión. El campo
  `Theme.sound` queda como hueco para una mejora posterior.
- Voz (`speech.ts`): lee el texto del ejercicio, que ya es temático → se
  beneficia gratis.

## Testing

- **`buildIslands(theme)`**: para los 4 temas produce 14 islas con la misma
  estructura de ejercicios y mismos `newKeys` que el esqueleto.
- **Regresión piratas**: `buildIslands(pirates)` reproduce exactamente el
  `ISLANDS` actual (snapshot del contenido de hoy).
- **Restricción de teclas**: para cada tema y etapa, toda palabra/frase usa solo
  caracteres de `learnedKeysUpTo(etapa)` (más espacio y puntuación permitida).
- **Migración v2→v3**: perfiles v2 ganan `theme: 'pirates'` y reescriben
  `ownedItems`/`activeShip`/`activePet` al prefijo `pirates/`; progreso intacto.
- **Composición de tienda**: ids con prefijo correcto por tema; el ítem gratis
  por defecto existe en los 4.

## Fuera de alcance (YAGNI)

- Tematización de efectos de sonido (queda el hueco `Theme.sound`).
- Más de 4 temas (añadir uno futuro será solo un archivo de datos).
- Progreso separado por tema (B descartado): el tema es cosmético.

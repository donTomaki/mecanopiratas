# MecanoPiratas — Diseño

**Fecha:** 2026-06-06
**Estado:** Aprobado por el usuario (brainstorming completado)

## Resumen

Aplicación web gamificada de mecanografía para niños de 6 a 10 años que nunca han usado un ordenador. Tema: **aventura pirata — la Isla del Tesoro**. El niño aprende la posición de manos y dedos en un teclado QWERTY español y gana velocidad progresivamente, avanzando por un mapa de islas hasta encontrar el Tesoro Legendario.

## Decisiones de diseño (validadas con el usuario)

| Decisión | Elección |
|---|---|
| Contexto de uso | Casa, ordenador compartido (varios hermanos) |
| Teclado / idioma | QWERTY español (ES), contenido en castellano |
| Estructura de juego | Mapa de aventura con niveles desbloqueables en orden |
| Tema | Isla del tesoro (piratas) |
| Ayudas | Teclado virtual + manos guía, sonidos y voz, modo sin prisa |
| Tecnología | TypeScript + Vite, sin framework. DOM + CSS. localStorage |
| Teclado virtual | Alineación escalonada idéntica a un QWERTY ES físico (filas desplazadas, espacio, marcas táctiles F/J) |

## Perfiles

- Pantalla inicial de selección de perfil (estilo "kids"): tarjetas grandes con avatar y nombre.
- Crear perfil: nombre + avatar pirata a elegir (8 avatares emoji: 🦜 🐙 🦈 🐢 🦀 🐬 ⚓ 🧭).
- Sin contraseñas. Todo en `localStorage` con un esquema versionado para futuras migraciones.
- Cada perfil guarda: islas completadas, estrellas por isla, doblones, mejores métricas (precisión, PPM), objetos comprados, ajustes (sonido/voz on-off).

## Estructura del juego

### Mapa de la aventura
- Camino de 14 islas sobre un mar dibujado con CSS. Las islas se desbloquean en orden.
- Cada isla muestra sus estrellas (☆/⭐ x3). La isla actual destaca con animación.
- Cabecera: avatar + nombre, doblones acumulados.
- El barco del jugador aparece junto a la isla actual.

### Progresión pedagógica (14 islas)

| # | Isla | Teclas nuevas |
|---|---|---|
| 1 | Playa de la Posición Base | F, J |
| 2 | Cala de los Índices | D, K |
| 3 | Bahía Central | S, L |
| 4 | Isla de la Fila Central | A, Ñ |
| 5 | Arrecife G-H | G, H |
| 6 | Acantilado Superior | E, I |
| 7 | Cueva R-U | R, U |
| 8 | Monte T-Y | T, Y |
| 9 | Selva Q-P, W-O | Q, W, O, P |
| 10 | Pantano Inferior | V, M, C, B |
| 11 | Volcán Z-N | Z, X, N, coma, punto |
| 12 | Templo de las Mayúsculas | Shift + mayúsculas |
| 13 | Gruta de los Acentos | tildes (á é í ó ú), ¿? ¡! |
| 14 | Isla del Tesoro Legendario | Examen final: frases completas con velocidad |

- Cada isla tiene **3-5 ejercicios** de 1-2 minutos: letras sueltas → sílabas → palabras reales en castellano (usando solo teclas ya aprendidas).
- Los primeros ejercicios de cada isla son **modo sin prisa** (solo precisión, sin tiempo).
- El último ejercicio de cada isla es de **velocidad suave** (el barco compite por llegar; 3 corazones — cada pulsación errónea resta uno; sin corazones se repite el ejercicio sin penalización adicional).
- Estrellas por precisión al completar la isla: ⭐ ≥80 %, ⭐⭐ ≥90 %, ⭐⭐⭐ ≥97 %.
- Cualquier isla completada se puede rejugar para mejorar estrellas.

### Pantalla de juego (ejercicio)
- Zona superior: escena del mar — el barco ⛵ avanza hacia la isla 🏝️ con cada pulsación correcta (barra de progreso).
- Centro: texto a escribir en tipografía grande monoespaciada — verde lo completado, resaltado naranja el carácter actual, gris lo pendiente.
- Zona inferior: **teclado virtual QWERTY ES escalonado** con la tecla objetivo iluminada, marcas táctiles en F/J, y **manos virtuales semitransparentes** superpuestas con el dedo correcto destacado.
- Indicación del dedo también por texto/voz ("meñique izquierdo").
- Al completar: pantalla de resultados con cofre, doblones ganados, estrellas, precisión y PPM con lenguaje adaptado a niños.

## Gamificación

- **Doblones 💰:** se ganan al completar ejercicios (bonus por precisión y por primera vez).
- **Mercado Pirata:** tienda sencilla donde gastar doblones en cosméticos: skins de barco (4) y mascotas que acompañan en el mapa (4). Sin economía compleja.
- **Estrellas y medallas:** estrellas por isla; medalla final "Gran Pirata del Teclado" al completar la isla 14.
- **Historia:** texto/voz breve al desbloquear cada isla (1-2 frases) que hila la búsqueda del tesoro.

## Pantalla "Mi progreso"

- Por perfil: islas completadas / 14, total de estrellas, precisión media, PPM máximo y evolución (gráfico de barras simple por isla), doblones.
- Lenguaje y visual adaptados a niños (sin jerga; "rapidez" en vez de "PPM" con explicación).

## Sonido y voz

- **Efectos:** Web Audio API con sonidos sintetizados (tecla correcta, error, fanfarria, cofre). Sin ficheros de audio externos.
- **Voz:** SpeechSynthesis API en `es-ES` para instrucciones ("Pulsa la A con el meñique izquierdo") — clave para niños de 6 años que aún leen poco.
- Ambos desactivables por perfil.

## Arquitectura técnica

- **Stack:** Vite + TypeScript estricto, sin framework de UI. DOM + CSS (animaciones CSS). Vitest para tests.
- **Persistencia:** `localStorage`, clave única `mecanopiratas:v1`, JSON versionado.
- **Estructura de carpetas:**

```
src/
  main.ts              # bootstrap + router de pantallas
  core/
    types.ts           # tipos compartidos (Profile, IslandResult, …)
    engine.ts          # motor de ejercicio: estado, validación de pulsaciones, métricas
    metrics.ts         # cálculo de precisión, PPM, estrellas
    progression.ts     # desbloqueo de islas, recompensas
  data/
    keyboard-es.ts     # layout QWERTY ES: geometría escalonada + mapa tecla→dedo
    islands.ts         # definición de las 14 islas y sus ejercicios
    words-es.ts        # banco de sílabas/palabras castellanas por conjunto de teclas
    shop.ts            # catálogo del Mercado Pirata
  services/
    storage.ts         # perfiles en localStorage (versionado)
    audio.ts           # efectos Web Audio sintetizados
    speech.ts          # voz es-ES (SpeechSynthesis)
  screens/
    profile-select.ts  # selección/creación de perfil
    map.ts             # mapa de islas
    level.ts           # pantalla de juego (ejercicio)
    results.ts         # resultados del ejercicio/isla
    progress.ts        # "Mi progreso"
    shop.ts            # Mercado Pirata
  ui/
    keyboard.ts        # componente teclado virtual + manos guía
    components.ts      # botones, cabecera, helpers DOM
  styles/              # CSS (tema pirata, animaciones)
```

- **Captura de teclado:** `keydown` global en la pantalla de juego usando `event.key` (respeta el layout ES del SO); las teclas muertas de tilde se gestionan componiendo (´ + vocal).
- **Unidades aisladas:** `engine`, `metrics`, `progression`, `storage` y `data` son TypeScript puro sin DOM → testeables con Vitest. Las pantallas consumen estas unidades.

## Gestión de errores

- `localStorage` corrupto o de versión antigua → se regenera con aviso amistoso (no crashea).
- SpeechSynthesis no disponible → la app funciona solo con texto y efectos.
- Pulsaciones de teclas no relevantes (F1-F12, Ctrl…) → ignoradas.

## Testing

- **Vitest** para la lógica pura: motor de ejercicio (validación, avance, fallos), métricas (precisión, PPM, estrellas), progresión (desbloqueos, doblones), storage (serialización, migración, corrupción).
- Verificación manual del flujo completo en navegador (crear perfil → jugar isla 1 → ver progreso).

## Fuera de alcance (YAGNI)

- Sincronización en servidor / multiusuario en red.
- Vista para padres/profesores.
- Más idiomas o layouts de teclado.
- Niveles generados proceduralmente.

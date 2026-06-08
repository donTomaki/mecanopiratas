# 🏴‍☠️ MecanoPiratas

Aplicación web gamificada de mecanografía para niños de 6 a 10 años. Aprende a
posicionar las manos y los dedos en un teclado **QWERTY español** y gana
velocidad avanzando por un mapa de **14 niveles** con una temática a elegir:
piratas, espacio, mundo mágico o naturaleza.

## Características

- 🎨 **Cuatro temáticas** en pie de igualdad — 🏴‍☠️ piratas, 🚀 espacio, 🦄 mundo mágico y 🌿 naturaleza — elegibles al crear el perfil y cambiables en cualquier momento desde la cabecera. Cada una cambia colores, textos, palabras de práctica, moneda y tienda; el progreso se comparte.
- 🗺️ **Mapa de aventura** con 14 islas que se desbloquean en orden — cada isla enseña teclas nuevas (de la fila central a tildes y mayúsculas).
- ⌨️ **Teclado virtual** con la alineación escalonada de un teclado físico ES, tecla objetivo iluminada y **manos guía** que señalan el dedo correcto.
- 🐌 **Modo sin prisa** (solo precisión) y 🏁 **carreras** con corazones para introducir la velocidad gradualmente.
- ⭐ Estrellas por precisión, moneda temática y una 🛒 **tienda** con coleccionables según la temática.
- 👧👦 **Perfiles locales** (varios hermanos en el mismo ordenador) con progreso individual, guardados en el navegador.
- 🔊 Efectos de sonido sintetizados y 🗣️ voz en español (desactivables).

## 🎮 Jugar online

**https://dontomaki.github.io/mecanopiratas/**

Es una **PWA**: desde Chrome/Edge puedes instalarla (icono ⊕ en la barra de
direcciones) y funciona **sin internet** después de la primera visita. El
progreso se guarda en cada ordenador.

## 👨‍👩‍👧 Zona de padres

Desde la pantalla de perfiles, el enlace «Zona de padres» muestra por cada
hijo: islas completadas, precisión media, evolución de velocidad (PPM),
minutos de práctica de los últimos 7 días y las teclas con más fallos.

## Cómo arrancar

```bash
npm install
npm run dev     # abre http://localhost:5173
```

## Otros comandos

```bash
npm test        # tests unitarios (Vitest)
npm run build   # build de producción en dist/
npm run preview # servir el build
```

## Estructura

- `src/core/` — lógica pura: motor de ejercicios, métricas, progresión.
- `src/data/` — layout del teclado ES, las 14 islas, palabras, tienda.
- `src/services/` — almacenamiento (localStorage), audio, voz.
- `src/screens/` y `src/ui/` — pantallas y componentes DOM.
- `docs/superpowers/` — spec de diseño y plan de implementación.

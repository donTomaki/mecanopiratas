# 🏴‍☠️ MecanoPiratas

Aplicación web gamificada de mecanografía para niños de 6 a 10 años. Aprende a
posicionar las manos y los dedos en un teclado **QWERTY español** y gana
velocidad avanzando por un mapa pirata de **14 islas** hasta encontrar el
Tesoro Legendario.

## Características

- 🗺️ **Mapa de aventura** con 14 islas que se desbloquean en orden — cada isla enseña teclas nuevas (de la fila central a tildes y mayúsculas).
- ⌨️ **Teclado virtual** con la alineación escalonada de un teclado físico ES, tecla objetivo iluminada y **manos guía** que señalan el dedo correcto.
- 🐌 **Modo sin prisa** (solo precisión) y 🏁 **carreras** con corazones para introducir la velocidad gradualmente.
- ⭐ Estrellas por precisión, 💰 doblones, y un 🛒 **Mercado Pirata** con barcos y mascotas.
- 👧👦 **Perfiles locales** (varios hermanos en el mismo ordenador) con progreso individual, guardados en el navegador.
- 🔊 Efectos de sonido sintetizados y 🗣️ voz en español (desactivables).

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

import type { Ctx, ScreenParams } from '../app';
import { ExerciseEngine } from '../core/engine';
import { buildIsland } from '../data/compose';
import { shipEmoji } from '../data/shop';
import { getTheme } from '../data/themes/registry';
import { findKeyForChar, fingerName } from '../data/keyboard-es';
import { sfx } from '../services/audio';
import { speak } from '../services/speech';
import { el } from '../ui/components';
import { renderKeyboard } from '../ui/keyboard';

export function renderLevel(root: HTMLElement, ctx: Ctx, params?: ScreenParams): (() => void) | void {
  const profile = ctx.state.profile!;
  const islandId = params?.islandId ?? 1;
  const exerciseIndex = params?.exerciseIndex ?? 0;
  const theme = getTheme(ctx.state.profile!.theme);
  const island = buildIsland(theme, islandId);
  const exercise = island.exercises[exerciseIndex];
  if (!exercise) {
    ctx.go('map');
    return;
  }

  sfx.enabled = profile.settings.sound;
  sfx.startAmbient(theme.sound?.ambient);
  const engine = new ExerciseEngine(exercise);

  const screen = el('div', 'level-screen');

  // --- barra superior ---
  const top = el('div', 'level-top');
  const titleBadge = el('div', 'badge', `${island.emoji} ${island.name} · ${exercise.title}`);
  const statusBadge = el('div', 'badge');
  top.append(titleBadge, statusBadge);
  screen.appendChild(top);

  // --- escena del mar ---
  const scene = el('div', 'sea-scene');
  const track = el('div', 'sea-track');
  const ship = el('span', 'sea-ship', shipEmoji(theme, profile.activeShip));
  const goal = el('span', 'sea-goal', `${island.emoji}${theme.currency.emoji}`);
  track.append(ship, goal);
  const progressTrack = el('div', 'progress-track');
  const progressFill = el('div', 'progress-fill');
  progressTrack.appendChild(progressFill);
  scene.append(track, progressTrack);
  screen.appendChild(scene);

  // --- línea de texto ---
  const typeLine = el('div', 'type-line');
  screen.appendChild(typeLine);

  // --- teclado virtual ---
  const keyboardBox = el('div');
  screen.appendChild(keyboardBox);
  const keyboard = renderKeyboard(keyboardBox);

  root.appendChild(screen);

  function refresh(): void {
    const snap = engine.snapshot();

    // texto: hecho / actual / pendiente
    typeLine.innerHTML = '';
    const done = el('span', 'done', snap.text.slice(0, snap.pos));
    typeLine.appendChild(done);
    if (snap.pos < snap.text.length) {
      const currentChar = snap.text[snap.pos];
      typeLine.appendChild(el('span', 'current', currentChar === ' ' ? '␣' : currentChar));
      typeLine.appendChild(el('span', 'pending', snap.text.slice(snap.pos + 1)));
    }

    // barco y progreso
    ship.style.marginLeft = `${snap.progress * 85}%`;
    progressFill.style.width = `${snap.progress * 100}%`;

    // estado: corazones (race) o tortuga (calm)
    statusBadge.textContent =
      snap.hearts === null ? '🐌 Sin prisa' : '❤️'.repeat(snap.hearts) + '🖤'.repeat(3 - snap.hearts);

    keyboard.highlight(engine.expectedChar());
  }

  function finish(failed: boolean): void {
    const snap = engine.snapshot();
    ctx.go('results', {
      islandId,
      exerciseIndex,
      accuracy: snap.accuracy,
      ppm: snap.ppm,
      failed,
      ms: snap.elapsedMs,
      hitsByChar: snap.hitsByChar,
      errorsByChar: snap.errorsByChar,
    });
  }

  const onKeyDown = (event: KeyboardEvent): void => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === 'Tab' || event.key === ' ') event.preventDefault();

    const expected = engine.expectedChar();
    const outcome = engine.handleChar(event.key);

    switch (outcome) {
      case 'correct':
        sfx.key();
        if (expected) keyboard.flash(expected, true);
        refresh();
        break;
      case 'wrong':
        sfx.error();
        keyboard.flash(event.key, false);
        typeLine.classList.remove('shake');
        void typeLine.offsetWidth; // reinicia la animación
        typeLine.classList.add('shake');
        refresh();
        break;
      case 'finished':
        sfx.fanfare();
        refresh();
        setTimeout(() => finish(false), 400);
        break;
      case 'failed':
        sfx.error();
        setTimeout(() => finish(true), 400);
        break;
      case 'ignored':
        break;
    }
  };

  document.addEventListener('keydown', onKeyDown);

  // Instrucción hablada al entrar
  const firstChar = engine.expectedChar();
  const keyDef = firstChar ? findKeyForChar(firstChar) : null;
  const fingerHint =
    keyDef?.hand && keyDef.finger
      ? ` Pulsa la ${keyDef.label} con el dedo ${fingerName(keyDef.hand, keyDef.finger)}.`
      : '';
  const intro =
    islandId === 1 && exerciseIndex === 0
      ? `Pon los dedos índice sobre la F y la J, ¡tienen una marca para encontrarlas sin mirar!${fingerHint}`
      : `${exercise.title}.${fingerHint}`;
  speak(intro, profile.settings.voice);

  refresh();

  return () => {
    document.removeEventListener('keydown', onKeyDown);
    sfx.stopAmbient();
  };
}

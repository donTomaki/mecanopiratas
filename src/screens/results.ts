import type { Ctx, ScreenParams } from '../app';
import { applyExerciseResult, doubloonReward, islandCompleted } from '../core/progression';
import { buildIsland } from '../data/compose';
import { getTheme } from '../data/themes/registry';
import { sfx } from '../services/audio';
import { speak } from '../services/speech';
import { bigButton, el } from '../ui/components';

export function renderResults(root: HTMLElement, ctx: Ctx, params?: ScreenParams): void {
  const profile = ctx.state.profile!;
  const islandId = params?.islandId ?? 1;
  const exerciseIndex = params?.exerciseIndex ?? 0;
  const accuracy = params?.accuracy ?? 0;
  const ppm = params?.ppm ?? 0;
  const failed = params?.failed ?? false;
  const ms = params?.ms ?? 0;
  const hitsByChar = params?.hitsByChar ?? {};
  const errorsByChar = params?.errorsByChar ?? {};

  const theme = getTheme(profile.theme);
  const island = buildIsland(theme, islandId);
  const exercise = island.exercises[exerciseIndex];
  const screen = el('div', 'results-screen');

  if (failed) {
    // Sin corazones: ánimo y reintentar, sin penalización
    screen.append(
      el('div', 'results-chest', '🌊'),
      el('h2', '', '¡Casi lo tenías!'),
      el('p', '', 'Las olas movieron el barco. Respira hondo y… ¡al abordaje otra vez!'),
    );
    const buttons = el('div', 'results-buttons');
    buttons.append(
      bigButton('🔁 Repetir', () => ctx.go('level', { islandId, exerciseIndex })),
      bigButton('🗺️ Al mapa', () => ctx.go('map'), 'secondary'),
    );
    screen.appendChild(buttons);
    speak('¡Casi lo tenías! Inténtalo otra vez.', profile.settings.voice);
    root.appendChild(screen);
    return;
  }

  // --- ejercicio completado: aplicar recompensas y persistir ---
  const wasCompleted = islandCompleted(profile, islandId);
  const firstTime = !(profile.islands[islandId]?.completedExercises ?? []).includes(exercise.id);
  const reward = doubloonReward(accuracy, firstTime);
  const updated = applyExerciseResult(profile, islandId, {
    exerciseId: exercise.id,
    accuracy,
    ppm,
    completed: true,
    ms,
    hitsByChar,
    errorsByChar,
  });
  ctx.saveCurrentProfile(updated);

  const justCompletedIsland = !wasCompleted && islandCompleted(updated, islandId);
  const isFinalIsland = islandId === 14;

  screen.appendChild(el('div', 'results-chest', justCompletedIsland ? '🎁' : theme.currency.emoji));
  screen.appendChild(el('h2', '', justCompletedIsland ? `¡${island.name} conquistada!` : '¡Ejercicio superado!'));

  if (justCompletedIsland) {
    const stars = updated.islands[islandId].stars;
    screen.appendChild(el('div', 'results-stars', '⭐'.repeat(stars) + '☆'.repeat(3 - stars)));
    sfx.chest();
    if (isFinalIsland) {
      screen.append(
        el('div', 'medal', '🏅'),
        el('h2', '', '¡Eres el Gran Pirata del Teclado!'),
        el('p', '', 'Has encontrado el Tesoro Legendario. ¡Toda la tripulación te aclama!'),
      );
      speak('¡Lo conseguiste! Eres el Gran Pirata del Teclado.', profile.settings.voice);
    } else {
      speak(`¡Isla conquistada con ${stars} estrellas!`, profile.settings.voice);
    }
  } else {
    speak('¡Ejercicio superado!', profile.settings.voice);
  }

  const stats = el('div', 'results-stats');
  const stat = (value: string, label: string) => {
    const card = el('div', 'stat-card');
    card.append(el('div', 'stat-value', value), el('div', 'stat-label', label));
    return card;
  };
  stats.append(
    stat(`+${reward} ${theme.currency.emoji}`, `${theme.currency.name} ganados`),
    stat(`${accuracy}%`, 'puntería'),
    stat(`${ppm}`, 'rapidez (letras por minuto)'),
  );
  screen.appendChild(stats);

  const buttons = el('div', 'results-buttons');
  const nextIndex = exerciseIndex + 1;
  if (nextIndex < island.exercises.length) {
    buttons.appendChild(
      bigButton('➡️ Siguiente', () => ctx.go('level', { islandId, exerciseIndex: nextIndex })),
    );
  }
  buttons.append(
    bigButton('🔁 Repetir', () => ctx.go('level', { islandId, exerciseIndex }), 'secondary'),
    bigButton('🗺️ Al mapa', () => ctx.go('map'), 'secondary'),
  );
  screen.appendChild(buttons);

  root.appendChild(screen);
}

import type { ExerciseResult, HistoryEntry, IslandProgress, KeyStat, Profile } from './types';
import { starsFor } from './metrics';
import { getIsland } from '../data/islands';

/** La isla 1 siempre; las demás requieren ≥1 estrella en la anterior. */
export function isIslandUnlocked(profile: Profile, islandId: number): boolean {
  if (islandId <= 1) return true;
  return (profile.islands[islandId - 1]?.stars ?? 0) >= 1;
}

/** Base 10, +5 si precisión ≥90, +5 si ≥97; x2 la primera vez. */
export function doubloonReward(accuracy: number, firstTime: boolean): number {
  let reward = 10;
  if (accuracy >= 90) reward += 5;
  if (accuracy >= 97) reward += 5;
  return firstTime ? reward * 2 : reward;
}

export function islandCompleted(profile: Profile, islandId: number): boolean {
  const progress = profile.islands[islandId];
  if (!progress) return false;
  const island = getIsland(islandId);
  return island.exercises.every((ex) => progress.completedExercises.includes(ex.id));
}

const emptyProgress = (): IslandProgress => ({
  stars: 0,
  bestAccuracy: 0,
  bestPpm: 0,
  completedExercises: [],
  exerciseAccuracy: {},
});

/**
 * Aplica el resultado de un ejercicio (inmutable): suma doblones, marca el
 * ejercicio y, si la isla queda completa, recalcula estrellas con la media
 * de precisión — sin reducir nunca estrellas ni mejores marcas previas.
 */
export function applyExerciseResult(
  profile: Profile,
  islandId: number,
  result: ExerciseResult,
): Profile {
  const previous = profile.islands[islandId] ?? emptyProgress();
  const firstTime = !previous.completedExercises.includes(result.exerciseId);

  const progress: IslandProgress = {
    ...previous,
    completedExercises: firstTime
      ? [...previous.completedExercises, result.exerciseId]
      : previous.completedExercises,
    exerciseAccuracy: { ...previous.exerciseAccuracy, [result.exerciseId]: result.accuracy },
    bestAccuracy: Math.max(previous.bestAccuracy, result.accuracy),
    bestPpm: Math.max(previous.bestPpm, result.ppm),
  };

  const island = getIsland(islandId);
  const allDone = island.exercises.every((ex) => progress.completedExercises.includes(ex.id));
  if (allDone) {
    const accuracies = island.exercises.map((ex) => progress.exerciseAccuracy[ex.id] ?? 0);
    const mean = accuracies.reduce((a, b) => a + b, 0) / accuracies.length;
    progress.stars = Math.max(previous.stars, starsFor(mean)) as IslandProgress['stars'];
  }

  // Historial (cap 200) y acumulado por tecla para la vista de padres
  const entry: HistoryEntry = {
    date: new Date().toISOString(),
    exerciseId: result.exerciseId,
    accuracy: result.accuracy,
    ppm: result.ppm,
    ms: result.ms,
  };
  const keyStats: Record<string, KeyStat> = { ...profile.keyStats };
  for (const [ch, n] of Object.entries(result.hitsByChar))
    keyStats[ch] = { hits: (keyStats[ch]?.hits ?? 0) + n, errors: keyStats[ch]?.errors ?? 0 };
  for (const [ch, n] of Object.entries(result.errorsByChar))
    keyStats[ch] = { hits: keyStats[ch]?.hits ?? 0, errors: (keyStats[ch]?.errors ?? 0) + n };

  return {
    ...profile,
    doubloons: profile.doubloons + doubloonReward(result.accuracy, firstTime),
    islands: { ...profile.islands, [islandId]: progress },
    history: [...profile.history, entry].slice(-HISTORY_CAP),
    keyStats,
  };
}

const HISTORY_CAP = 200;

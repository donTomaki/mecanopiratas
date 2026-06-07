import type { Exercise, Island } from '../core/types';
import type { Theme } from './themes/types';
import { STAGES, getStage, slotText } from './skeleton';

export function buildIsland(theme: Theme, id: number): Island {
  const stage = getStage(id);
  const t = theme.stages[id];
  if (!t) throw new Error(`El tema '${theme.id}' no define la etapa ${id}`);
  const exercises: Exercise[] = stage.exercises.map((slot) => ({
    id: slot.id,
    title: t.exerciseTitles[slot.id] ?? slot.id,
    mode: slot.mode,
    text: slotText(slot, t.words, t.phrases),
  }));
  return { id: stage.id, name: t.name, emoji: t.emoji, newKeys: stage.newKeys, story: t.story, exercises };
}

export function buildIslands(theme: Theme): Island[] {
  return STAGES.map((s) => buildIsland(theme, s.id));
}

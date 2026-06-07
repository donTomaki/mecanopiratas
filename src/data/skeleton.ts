import type { ExerciseSlot, StageSkeleton } from './themes/types';
import { WORDS_BY_ISLAND, lettersDrill } from './words-es';

const fixed = (id: string, mode: 'calm' | 'race', text: string): ExerciseSlot => ({
  id, mode, source: { kind: 'fixed', text },
});
const drill = (id: string, keys: string[], groups: number, seed: number): ExerciseSlot => ({
  id, mode: 'calm', source: { kind: 'drill', keys, groups, seed },
});
const words = (id: string): ExerciseSlot => ({ id, mode: 'calm', source: { kind: 'words' } });
const phrase = (id: string, mode: 'calm' | 'race'): ExerciseSlot => ({
  id, mode, source: { kind: 'phrase' },
});

export const STAGES: StageSkeleton[] = [
  { id: 1, newKeys: ['f', 'j'], exercises: [
    fixed('1-1', 'calm', 'fff jjj fff jjj fj fj'),
    drill('1-2', ['f', 'j'], 8, 11),
    fixed('1-3', 'race', 'fj jf ff jj fj jf'),
  ] },
  { id: 2, newKeys: ['d', 'k'], exercises: [
    fixed('2-1', 'calm', 'ddd kkk ddd kkk dk dk'),
    drill('2-2', ['d', 'k', 'f', 'j'], 8, 22),
    fixed('2-3', 'race', 'dk fj kd jf dd kk fj'),
  ] },
  { id: 3, newKeys: ['s', 'l'], exercises: [
    fixed('3-1', 'calm', 'sss lll sss lll sl sl'),
    drill('3-2', ['s', 'l', 'd', 'k', 'f', 'j'], 8, 33),
    fixed('3-3', 'race', 'sl dk fj ls kd jf sl'),
  ] },
  { id: 4, newKeys: ['a', 'ñ'], exercises: [
    fixed('4-1', 'calm', 'aaa ñññ aaa ñññ añ añ'),
    drill('4-2', ['a', 's', 'd', 'f', 'j', 'k', 'l', 'ñ'], 9, 44),
    words('4-3'),
    phrase('4-4', 'race'),
  ] },
  { id: 5, newKeys: ['g', 'h'], exercises: [
    fixed('5-1', 'calm', 'ggg hhh ggg hhh gh gh'),
    drill('5-2', ['g', 'h', 'f', 'j', 'a', 'ñ'], 9, 55),
    words('5-3'),
    phrase('5-4', 'race'),
  ] },
  { id: 6, newKeys: ['e', 'i'], exercises: [
    fixed('6-1', 'calm', 'eee iii eee iii ei ei'),
    drill('6-2', ['e', 'i', 'd', 'k', 's', 'l'], 9, 66),
    words('6-3'),
    phrase('6-4', 'race'),
  ] },
  { id: 7, newKeys: ['r', 'u'], exercises: [
    fixed('7-1', 'calm', 'rrr uuu rrr uuu ru ru'),
    drill('7-2', ['r', 'u', 'f', 'j', 'e', 'i'], 9, 77),
    words('7-3'),
    phrase('7-4', 'race'),
  ] },
  { id: 8, newKeys: ['t', 'y'], exercises: [
    fixed('8-1', 'calm', 'ttt yyy ttt yyy ty ty'),
    drill('8-2', ['t', 'y', 'r', 'u', 'g', 'h'], 9, 88),
    words('8-3'),
    phrase('8-4', 'race'),
  ] },
  { id: 9, newKeys: ['q', 'w', 'o', 'p'], exercises: [
    fixed('9-1', 'calm', 'qqq ppp www ooo qp wo'),
    drill('9-2', ['q', 'w', 'o', 'p', 'a', 's', 'l', 'ñ'], 9, 99),
    words('9-3'),
    phrase('9-4', 'race'),
  ] },
  { id: 10, newKeys: ['v', 'm', 'c', 'b'], exercises: [
    fixed('10-1', 'calm', 'vvv mmm ccc bbb vm cb'),
    drill('10-2', ['v', 'm', 'c', 'b', 'f', 'j', 'e', 'i'], 9, 110),
    words('10-3'),
    phrase('10-4', 'race'),
  ] },
  { id: 11, newKeys: ['z', 'x', 'n', ',', '.'], exercises: [
    fixed('11-1', 'calm', 'zzz xxx nnn zx zn xn'),
    phrase('11-2', 'calm'),
    phrase('11-3', 'calm'),
    phrase('11-4', 'race'),
  ] },
  { id: 12, newKeys: ['⇧'], exercises: [
    phrase('12-1', 'calm'),
    phrase('12-2', 'calm'),
    phrase('12-3', 'race'),
  ] },
  { id: 13, newKeys: ['´', '¿', '?', '¡', '!'], exercises: [
    phrase('13-1', 'calm'),
    phrase('13-2', 'calm'),
    phrase('13-3', 'race'),
  ] },
  { id: 14, newKeys: [], exercises: [
    phrase('14-1', 'calm'),
    phrase('14-2', 'calm'),
    phrase('14-3', 'calm'),
    phrase('14-4', 'race'),
  ] },
];

/** Texto neutro (compartido) para slots 'phrase' sin override de tema.
 *  Coincide con el contenido pirata actual → piratas no necesita override. */
export const NEUTRAL_PHRASES: Record<string, string> = {
  '4-4': 'sal a la sala salsa salada',
  '5-4': 'la hada salga a la gala',
  '6-4': 'la salida de la isla es la idea',
  '7-4': 'la fresa dura es del lugar',
  '8-4': 'el rey del yate trae la tarta',
  '9-4': 'el pirata guarda el tesoro de oro',
  '10-4': 'el barco lleva el cofre del tesoro',
  '11-2': 'un cofre lleno de monedas de oro.',
  '11-3': 'el zorro nada, la foca salta.',
  '11-4': 'el pirata navega con su mapa azul.',
  '12-1': 'Vera Mar Isla Tesoro Pirata Paco',
  '12-2': 'El loro de Vera habla mucho.',
  '12-3': 'La Isla del Tesoro es de Vera.',
  '13-1': 'mamá papá café sofá bebé',
  '13-2': '¿dónde está el tesoro?',
  '13-3': '¡tierra a la vista! el capitán navegó.',
  '14-1': 'el valiente pirata busca el tesoro escondido.',
  '14-2': 'Vera y su loro navegan hacia la isla final.',
  '14-3': '¿lo tienes todo listo? ¡zarpamos!',
  '14-4': '¡lo conseguiste! eres el gran pirata del teclado.',
};

/** Texto de un slot 'words': banco del tema o, si falta, banco neutro. */
export function wordsText(stageId: number, themeWords?: string[]): string {
  const bank = themeWords ?? WORDS_BY_ISLAND[stageId] ?? [];
  return bank.join(' ');
}

/** Genera el texto final de un slot a partir de su fuente. */
export function slotText(
  slot: ExerciseSlot,
  themeWords?: string[],
  themePhrases?: Record<string, string>,
): string {
  switch (slot.source.kind) {
    case 'fixed':
      return slot.source.text;
    case 'drill':
      return lettersDrill(slot.source.keys, slot.source.groups, slot.source.seed);
    case 'words':
      return wordsText(Number(slot.id.split('-')[0]), themeWords);
    case 'phrase':
      return themePhrases?.[slot.id] ?? NEUTRAL_PHRASES[slot.id] ?? '';
  }
}

const ACCENT_KEYS = [...'áéíóúÁÉÍÓÚ¿?¡!'];

export function learnedKeysUpTo(stageId: number): string[] {
  const learned = new Set<string>();
  for (const stage of STAGES) {
    if (stage.id > stageId) break;
    if (stage.id === 12) {
      for (const ch of [...learned]) if (/[a-zñç]/.test(ch)) learned.add(ch.toUpperCase());
    } else if (stage.id === 13) {
      for (const ch of ACCENT_KEYS) learned.add(ch);
    } else {
      for (const ch of stage.newKeys) learned.add(ch);
    }
  }
  return [...learned];
}

export function getStage(id: number): StageSkeleton {
  const stage = STAGES.find((s) => s.id === id);
  if (!stage) throw new Error(`Etapa desconocida: ${id}`);
  return stage;
}

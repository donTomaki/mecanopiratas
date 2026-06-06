import type { Exercise, ExerciseMode, Island } from '../core/types';
import { lettersDrill, WORDS_BY_ISLAND } from './words-es';

const ex = (id: string, title: string, mode: ExerciseMode, text: string): Exercise => ({
  id,
  title,
  mode,
  text,
});

/** Ejercicio de letras: grupos deterministas con las teclas indicadas. */
const drill = (id: string, title: string, keys: string[], groups: number, seed: number): Exercise =>
  ex(id, title, 'calm', lettersDrill(keys, groups, seed));

const words = (islandId: number) => WORDS_BY_ISLAND[islandId].join(' ');

export const ISLANDS: Island[] = [
  {
    id: 1,
    name: 'Playa de la Posición Base',
    emoji: '🏖️',
    newKeys: ['f', 'j'],
    story:
      '¡Bienvenido a bordo, grumete! Pon los dedos índice sobre la F y la J: son tus teclas guía, ¡tócalas y nota las marcas!',
    exercises: [
      ex('1-1', 'Los dedos guía', 'calm', 'fff jjj fff jjj fj fj'),
      drill('1-2', 'Mezcla de F y J', ['f', 'j'], 8, 11),
      ex('1-3', '¡Carrera a la playa!', 'race', 'fj jf ff jj fj jf'),
    ],
  },
  {
    id: 2,
    name: 'Cala de los Índices',
    emoji: '⛱️',
    newKeys: ['d', 'k'],
    story:
      'Los dedos corazón entran en acción: la D y la K viven justo al lado de tus teclas guía.',
    exercises: [
      ex('2-1', 'Llegan D y K', 'calm', 'ddd kkk ddd kkk dk dk'),
      drill('2-2', 'Mezcla pirata', ['d', 'k', 'f', 'j'], 8, 22),
      ex('2-3', '¡Carrera a la cala!', 'race', 'dk fj kd jf dd kk fj'),
    ],
  },
  {
    id: 3,
    name: 'Bahía Central',
    emoji: '🌊',
    newKeys: ['s', 'l'],
    story: 'Los dedos anulares se estrenan con la S y la L. ¡Tu tripulación de dedos crece!',
    exercises: [
      ex('3-1', 'Llegan S y L', 'calm', 'sss lll sss lll sl sl'),
      drill('3-2', 'Mezcla pirata', ['s', 'l', 'd', 'k', 'f', 'j'], 8, 33),
      ex('3-3', '¡Carrera a la bahía!', 'race', 'sl dk fj ls kd jf sl'),
    ],
  },
  {
    id: 4,
    name: 'Isla de la Fila Central',
    emoji: '🏝️',
    newKeys: ['a', 'ñ'],
    story:
      'Los meñiques completan la fila central con la A y la Ñ. ¡Ya puedes escribir tus primeras palabras de verdad!',
    exercises: [
      ex('4-1', 'Llegan A y Ñ', 'calm', 'aaa ñññ aaa ñññ añ añ'),
      drill('4-2', 'Toda la fila central', ['a', 's', 'd', 'f', 'j', 'k', 'l', 'ñ'], 9, 44),
      ex('4-3', 'Primeras palabras', 'calm', words(4)),
      ex('4-4', '¡Carrera a la isla!', 'race', 'sal a la sala salsa salada'),
    ],
  },
  {
    id: 5,
    name: 'Arrecife G-H',
    emoji: '🪸',
    newKeys: ['g', 'h'],
    story: 'Estira los índices hacia el centro: la G y la H custodian el corazón del teclado.',
    exercises: [
      ex('5-1', 'Llegan G y H', 'calm', 'ggg hhh ggg hhh gh gh'),
      drill('5-2', 'Mezcla pirata', ['g', 'h', 'f', 'j', 'a', 'ñ'], 9, 55),
      ex('5-3', 'Palabras del arrecife', 'calm', words(5)),
      ex('5-4', '¡Carrera al arrecife!', 'race', 'la hada salga a la gala'),
    ],
  },
  {
    id: 6,
    name: 'Acantilado Superior',
    emoji: '⛰️',
    newKeys: ['e', 'i'],
    story:
      '¡Toca subir! Los dedos corazón saltan a la fila de arriba para alcanzar la E y la I.',
    exercises: [
      ex('6-1', 'Llegan E e I', 'calm', 'eee iii eee iii ei ei'),
      drill('6-2', 'Saltos arriba', ['e', 'i', 'd', 'k', 's', 'l'], 9, 66),
      ex('6-3', 'Palabras del acantilado', 'calm', words(6)),
      ex('6-4', '¡Carrera al acantilado!', 'race', 'la salida de la isla es la idea'),
    ],
  },
  {
    id: 7,
    name: 'Cueva R-U',
    emoji: '🕳️',
    newKeys: ['r', 'u'],
    story: 'En la cueva resuenan la R y la U. Los índices suben a explorarla con valentía.',
    exercises: [
      ex('7-1', 'Llegan R y U', 'calm', 'rrr uuu rrr uuu ru ru'),
      drill('7-2', 'Mezcla pirata', ['r', 'u', 'f', 'j', 'e', 'i'], 9, 77),
      ex('7-3', 'Palabras de la cueva', 'calm', words(7)),
      ex('7-4', '¡Carrera a la cueva!', 'race', 'la fresa dura es del lugar'),
    ],
  },
  {
    id: 8,
    name: 'Monte T-Y',
    emoji: '🗻',
    newKeys: ['t', 'y'],
    story: 'Desde la cima del monte se ven la T y la Y. ¡Tus índices ya dominan media montaña!',
    exercises: [
      ex('8-1', 'Llegan T e Y', 'calm', 'ttt yyy ttt yyy ty ty'),
      drill('8-2', 'Mezcla pirata', ['t', 'y', 'r', 'u', 'g', 'h'], 9, 88),
      ex('8-3', 'Palabras del monte', 'calm', words(8)),
      ex('8-4', '¡Carrera al monte!', 'race', 'el rey del yate trae la tarta'),
    ],
  },
  {
    id: 9,
    name: 'Selva Q-P, W-O',
    emoji: '🌴',
    newKeys: ['q', 'w', 'o', 'p'],
    story:
      'La selva esconde las últimas letras de arriba: Q, W, O y P. ¡Meñiques y anulares al rescate!',
    exercises: [
      ex('9-1', 'Llegan Q, W, O y P', 'calm', 'qqq ppp www ooo qp wo'),
      drill('9-2', 'Mezcla pirata', ['q', 'w', 'o', 'p', 'a', 's', 'l', 'ñ'], 9, 99),
      ex('9-3', 'Palabras de la selva', 'calm', words(9)),
      ex('9-4', '¡Carrera por la selva!', 'race', 'el pirata guarda el tesoro de oro'),
    ],
  },
  {
    id: 10,
    name: 'Pantano Inferior',
    emoji: '🐊',
    newKeys: ['v', 'm', 'c', 'b'],
    story:
      'Cuidado al bajar al pantano: la V, la M, la C y la B viven en la fila de abajo.',
    exercises: [
      ex('10-1', 'Llegan V, M, C y B', 'calm', 'vvv mmm ccc bbb vm cb'),
      drill('10-2', 'Mezcla pirata', ['v', 'm', 'c', 'b', 'f', 'j', 'e', 'i'], 9, 110),
      ex('10-3', 'Palabras del pantano', 'calm', words(10)),
      ex('10-4', '¡Carrera por el pantano!', 'race', 'el barco lleva el cofre del tesoro'),
    ],
  },
  {
    id: 11,
    name: 'Volcán Z-N',
    emoji: '🌋',
    newKeys: ['z', 'x', 'n', ',', '.'],
    story:
      '¡El volcán retumba! Con la Z, la X, la N, la coma y el punto ya conoces todas las letras.',
    exercises: [
      ex('11-1', 'Llegan Z, X y N', 'calm', 'zzz xxx nnn zx zn xn'),
      ex('11-2', 'Frases con chispa', 'calm', 'un cofre lleno de monedas de oro.'),
      ex('11-3', 'Más frases', 'calm', 'el zorro nada, la foca salta.'),
      ex('11-4', '¡Carrera al volcán!', 'race', 'el pirata navega con su mapa azul.'),
    ],
  },
  {
    id: 12,
    name: 'Templo de las Mayúsculas',
    emoji: '🛕',
    newKeys: ['⇧'],
    story:
      'En el templo aprenderás el poder de las MAYÚSCULAS: mantén pulsada la tecla Shift con el meñique libre.',
    exercises: [
      ex('12-1', 'Nombres propios', 'calm', 'Vera Mar Isla Tesoro Pirata Paco'),
      ex('12-2', 'Frases con mayúscula', 'calm', 'El loro de Vera habla mucho.'),
      ex('12-3', '¡Carrera al templo!', 'race', 'La Isla del Tesoro es de Vera.'),
    ],
  },
  {
    id: 13,
    name: 'Gruta de los Acentos',
    emoji: '💎',
    newKeys: ['´', '¿', '?', '¡', '!'],
    story:
      'La gruta brilla con tildes y signos mágicos: pulsa la tecla ´ y después la vocal para acentuarla.',
    exercises: [
      ex('13-1', 'Palabras con tilde', 'calm', 'mamá papá café sofá bebé'),
      ex('13-2', 'Preguntas piratas', 'calm', '¿dónde está el tesoro?'),
      ex('13-3', '¡Carrera a la gruta!', 'race', '¡tierra a la vista! el capitán navegó.'),
    ],
  },
  {
    id: 14,
    name: 'Isla del Tesoro Legendario',
    emoji: '🏆',
    newKeys: [],
    story:
      '¡Has llegado al final del mapa! Demuestra todo lo aprendido y el Tesoro Legendario será tuyo.',
    exercises: [
      ex('14-1', 'La gran travesía', 'calm', 'el valiente pirata busca el tesoro escondido.'),
      ex('14-2', 'Rumbo final', 'calm', 'Vera y su loro navegan hacia la isla final.'),
      ex('14-3', '¿Preparado?', 'calm', '¿lo tienes todo listo? ¡zarpamos!'),
      ex('14-4', '¡El Tesoro Legendario!', 'race', '¡lo conseguiste! eres el gran pirata del teclado.'),
    ],
  },
];

const ACCENT_KEYS = [...'áéíóúÁÉÍÓÚ¿?¡!'];

/** Conjunto acumulado de caracteres que el niño sabe escribir al llegar a una isla. */
export function learnedKeysUpTo(islandId: number): string[] {
  const learned = new Set<string>();
  for (const island of ISLANDS) {
    if (island.id > islandId) break;
    if (island.id === 12) {
      // Mayúsculas de todas las letras aprendidas
      for (const ch of [...learned]) if (/[a-zñç]/.test(ch)) learned.add(ch.toUpperCase());
    } else if (island.id === 13) {
      for (const ch of ACCENT_KEYS) learned.add(ch);
    } else {
      for (const ch of island.newKeys) learned.add(ch);
    }
  }
  return [...learned];
}

export function getIsland(id: number): Island {
  const island = ISLANDS.find((i) => i.id === id);
  if (!island) throw new Error(`Isla desconocida: ${id}`);
  return island;
}

import type { ThemeId } from '../data/themes/types';

export type Hand = 'left' | 'right';
export type Finger = 'pinky' | 'ring' | 'middle' | 'index' | 'thumb';

export interface KeyDef {
  label: string;          // texto en la tecla ("A", "Espacio", "⇧")
  char?: string;          // carácter sin shift ("a"); undefined para teclas no escribibles
  shiftChar?: string;     // carácter con shift ("A")
  width: number;          // ancho relativo (1 = tecla normal)
  hand?: Hand;
  finger?: Finger;
  homeKey?: boolean;      // F y J (marca táctil)
}

export type ExerciseMode = 'calm' | 'race';

export interface Exercise {
  id: string;             // "1-1", "1-2"…
  title: string;
  mode: ExerciseMode;
  text: string;           // texto exacto a escribir
}

export interface Island {
  id: number;             // 1..14
  name: string;
  emoji: string;
  newKeys: string[];      // chars nuevos que enseña
  story: string;          // 1-2 frases al desbloquear
  exercises: Exercise[];
}

export interface ExerciseResult {
  exerciseId: string;
  accuracy: number;       // 0-100
  ppm: number;            // pulsaciones por minuto
  completed: boolean;
  ms: number;             // duración del ejercicio
  hitsByChar: Record<string, number>;   // aciertos por carácter esperado
  errorsByChar: Record<string, number>; // fallos por carácter esperado
}

export interface HistoryEntry {
  date: string;        // ISO completo
  exerciseId: string;
  accuracy: number;
  ppm: number;
  ms: number;
}

export interface KeyStat { hits: number; errors: number; }

export interface IslandProgress {
  stars: 0 | 1 | 2 | 3;
  bestAccuracy: number;
  bestPpm: number;
  completedExercises: string[];            // ids
  exerciseAccuracy: Record<string, number>; // última precisión por ejercicio
}

export interface ProfileSettings { sound: boolean; voice: boolean; }

export interface Profile {
  id: string;
  name: string;
  avatar: string;                          // emoji
  theme: ThemeId;                          // tema activo (cosmético)
  doubloons: number;
  islands: Record<number, IslandProgress>;
  ownedItems: string[];                    // ids de shop
  activeShip: string;                      // id de skin, default 'ship-classic'
  activePet: string | null;
  settings: ProfileSettings;
  createdAt: string;                       // ISO
  history: HistoryEntry[];                 // últimos resultados (cap 200)
  keyStats: Record<string, KeyStat>;       // acumulado por carácter
}

import type { ExerciseMode } from '../../core/types';

export type ThemeId = 'pirates' | 'space' | 'magic' | 'nature';

/** Origen del texto de un ejercicio dentro del esqueleto. */
export type ExerciseSource =
  | { kind: 'fixed'; text: string }                       // texto neutro idéntico en todos los temas
  | { kind: 'drill'; keys: string[]; groups: number; seed: number } // drill determinista
  | { kind: 'words' }                                     // banco de palabras (tema o neutro)
  | { kind: 'phrase' };                                   // frase (tema o neutro)

export interface ExerciseSlot {
  id: string;            // "4-3"
  mode: ExerciseMode;    // 'calm' | 'race'
  source: ExerciseSource;
}

export interface StageSkeleton {
  id: number;            // 1..14
  newKeys: string[];     // teclas que enseña la etapa
  exercises: ExerciseSlot[];
}

export interface ShopItem {
  id: string;            // con prefijo de tema: "space/ship-classic"
  kind: 'ship' | 'pet';
  emoji: string;
  name: string;
  price: number;
}

/** Bucle ambiental sintetizado de un tema (acorde grave sostenido que «respira»). */
export interface AmbientProfile {
  freqs: number[];           // frecuencias (Hz) del acorde sostenido
  wave?: OscillatorType;     // forma de onda (por defecto 'sine')
  volume?: number;           // ganancia base 0-1 (por defecto 0.03)
}

export interface SoundProfile {
  hitFreq?: number;          // hueco para tematización del acierto (no usado aún)
  ambient?: AmbientProfile;  // fondo ambiental de la pantalla de práctica
}

export interface StageTheme {
  name: string;
  emoji: string;
  story: string;
  /** Título por id de ejercicio ("4-3" → "Primeras palabras"). */
  exerciseTitles: Record<string, string>;
  /** Banco temático para slots 'words' (solo letras aprendidas). Si falta, neutro. */
  words?: string[];
  /** Texto temático para slots 'phrase', por id de ejercicio. Si falta, neutro. */
  phrases?: Record<string, string>;
}

export interface Theme {
  id: ThemeId;
  name: string;
  emoji: string;
  palette: Record<string, string>;          // variable CSS (sin "--") → valor
  currency: { name: string; emoji: string };
  finalPrize: { name: string; emoji: string };
  stages: Record<number, StageTheme>;        // 1..14
  shop: ShopItem[];                          // 4 ship + 4 pet
  sound?: SoundProfile;
}

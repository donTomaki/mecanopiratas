import type { Exercise } from './types';
import { accuracy, ppm } from './metrics';

export type KeyOutcome = 'correct' | 'wrong' | 'ignored' | 'finished' | 'failed';

export interface EngineSnapshot {
  text: string;
  pos: number;
  done: boolean;
  failed: boolean;
  hearts: number | null;   // null en modo calm
  correct: number;
  total: number;            // pulsaciones válidas (correctas + erróneas)
  accuracy: number;
  ppm: number;
  progress: number;         // 0-1
  elapsedMs: number;
  hitsByChar: Record<string, number>;   // aciertos por carácter esperado
  errorsByChar: Record<string, number>; // fallos por carácter esperado
}

const INITIAL_HEARTS = 3;

/** Motor de un ejercicio: valida pulsaciones, avanza posición y acumula métricas. */
export class ExerciseEngine {
  private pos = 0;
  private correct = 0;
  private total = 0;
  private hearts: number | null;
  private startedAt: number | null = null;
  private endedAt: number | null = null;
  private failed = false;
  private hitsByChar: Record<string, number> = {};
  private errorsByChar: Record<string, number> = {};

  constructor(
    private exercise: Exercise,
    private now: () => number = () => Date.now(),
  ) {
    this.hearts = exercise.mode === 'race' ? INITIAL_HEARTS : null;
  }

  expectedChar(): string | null {
    return this.pos < this.exercise.text.length ? this.exercise.text[this.pos] : null;
  }

  handleChar(char: string): KeyOutcome {
    if (this.failed || this.pos >= this.exercise.text.length) return 'ignored';
    if (char.length !== 1) return 'ignored'; // 'Shift', 'Dead', 'Enter'…

    if (this.startedAt === null) this.startedAt = this.now();
    this.total++;

    const expected = this.exercise.text[this.pos];
    if (char === expected) {
      this.hitsByChar[expected] = (this.hitsByChar[expected] ?? 0) + 1;
      this.correct++;
      this.pos++;
      if (this.pos >= this.exercise.text.length) {
        this.endedAt = this.now();
        return 'finished';
      }
      return 'correct';
    }

    this.errorsByChar[expected] = (this.errorsByChar[expected] ?? 0) + 1;
    if (this.hearts !== null) {
      this.hearts--;
      if (this.hearts <= 0) {
        this.failed = true;
        this.endedAt = this.now();
        return 'failed';
      }
    }
    return 'wrong';
  }

  snapshot(): EngineSnapshot {
    const elapsed =
      this.startedAt === null ? 0 : (this.endedAt ?? this.now()) - this.startedAt;
    return {
      text: this.exercise.text,
      pos: this.pos,
      done: this.pos >= this.exercise.text.length,
      failed: this.failed,
      hearts: this.hearts,
      correct: this.correct,
      total: this.total,
      accuracy: accuracy(this.correct, this.total),
      ppm: ppm(this.correct, elapsed),
      progress: this.pos / this.exercise.text.length,
      elapsedMs: elapsed,
      hitsByChar: { ...this.hitsByChar },
      errorsByChar: { ...this.errorsByChar },
    };
  }
}

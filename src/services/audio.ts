/**
 * Efectos de sonido sintetizados con Web Audio API — sin ficheros externos.
 * El AudioContext se crea perezosamente (requiere un gesto del usuario).
 */
export class Sfx {
  enabled = true;
  private ctx: AudioContext | null = null;

  private context(): AudioContext | null {
    if (typeof AudioContext === 'undefined') return null;
    if (!this.ctx) this.ctx = new AudioContext();
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    return this.ctx;
  }

  /** Tono simple con envolvente. */
  private tone(
    freq: number,
    duration: number,
    delay = 0,
    type: OscillatorType = 'sine',
    volume = 0.15,
    glideTo?: number,
  ): void {
    if (!this.enabled) return;
    const ctx = this.context();
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (glideTo) osc.frequency.exponentialRampToValueAtTime(glideTo, t0 + duration);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(volume, t0 + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.05);
  }

  /** Blip corto al acertar una tecla. */
  key(): void {
    this.tone(600, 0.08, 0, 'square', 0.06);
  }

  /** Tono descendente de error (suave, no punitivo). */
  error(): void {
    this.tone(220, 0.2, 0, 'sawtooth', 0.08, 160);
  }

  /** Arpegio mayor al completar un ejercicio. */
  fanfare(): void {
    const notes = [523, 659, 784, 1047]; // C5 E5 G5 C6
    notes.forEach((f, i) => this.tone(f, 0.18, i * 0.12, 'triangle', 0.12));
  }

  /** Cofre del tesoro: fanfarria + brillo final. */
  chest(): void {
    this.fanfare();
    this.tone(1568, 0.4, 0.5, 'sine', 0.1); // G6 brillante
    this.tone(2093, 0.5, 0.6, 'sine', 0.08); // C7
  }
}

export const sfx = new Sfx();

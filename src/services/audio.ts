import type { AmbientProfile } from '../data/themes/types';

/**
 * Efectos de sonido sintetizados con Web Audio API — sin ficheros externos.
 * El AudioContext se crea perezosamente (requiere un gesto del usuario).
 */
export class Sfx {
  private _enabled = true;
  private ctx: AudioContext | null = null;

  /** Nodos del bucle ambiental activo (null si no suena nada). */
  private ambient: {
    oscs: OscillatorNode[];
    lfo: OscillatorNode;
    master: GainNode;
    volume: number;
  } | null = null;

  /** Activa/desactiva el audio. Al cambiar, ajusta el ambiente sin destruirlo. */
  get enabled(): boolean {
    return this._enabled;
  }

  set enabled(value: boolean) {
    this._enabled = value;
    this.syncAmbientGain();
  }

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
    if (!this._enabled) return;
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

  /**
   * Arranca un bucle ambiental sostenido (un oscilador por frecuencia del acorde),
   * con un LFO lento que hace «respirar» el volumen. Idempotente y no-op sin AudioContext.
   */
  startAmbient(profile?: AmbientProfile): void {
    this.stopAmbient();
    if (!profile || profile.freqs.length === 0) return;
    const ctx = this.context();
    if (!ctx) return;

    const volume = profile.volume ?? 0.03;
    const master = ctx.createGain();
    master.gain.setValueAtTime(this._enabled ? volume : 0, ctx.currentTime);
    master.connect(ctx.destination);

    // LFO de volumen (respiración lenta): 0.1 Hz modulando una pequeña fracción del master.
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.setValueAtTime(0.1, ctx.currentTime);
    lfoGain.gain.setValueAtTime(volume * 0.4, ctx.currentTime);
    lfo.connect(lfoGain).connect(master.gain);
    lfo.start();

    const oscs = profile.freqs.map((freq) => {
      const osc = ctx.createOscillator();
      osc.type = profile.wave ?? 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      osc.connect(master);
      osc.start();
      return osc;
    });

    this.ambient = { oscs, lfo, master, volume };
  }

  /** Detiene y libera el bucle ambiental activo. */
  stopAmbient(): void {
    const a = this.ambient;
    if (!a) return;
    this.ambient = null;
    try {
      a.lfo.stop();
      a.oscs.forEach((osc) => osc.stop());
    } catch {
      // los osciladores ya detenidos lanzan; ignorar
    }
    a.lfo.disconnect();
    a.oscs.forEach((osc) => osc.disconnect());
    a.master.disconnect();
  }

  /** Sincroniza el volumen del ambiente con el estado enabled (silencia/recupera). */
  private syncAmbientGain(): void {
    const a = this.ambient;
    if (!a || !this.ctx) return;
    a.master.gain.setTargetAtTime(this._enabled ? a.volume : 0, this.ctx.currentTime, 0.05);
  }
}

export const sfx = new Sfx();

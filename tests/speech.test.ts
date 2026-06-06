import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { speak } from '../src/services/speech';

class FakeUtterance {
  lang = '';
  rate = 1;
  constructor(public text: string) {}
}

function stubSpeech(state: { speaking?: boolean; pending?: boolean } = {}) {
  const synth = {
    speaking: state.speaking ?? false,
    pending: state.pending ?? false,
    cancel: vi.fn(),
    speak: vi.fn(),
  };
  vi.stubGlobal('speechSynthesis', synth);
  vi.stubGlobal('SpeechSynthesisUtterance', FakeUtterance);
  return synth;
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('speak', () => {
  it('no hace nada si está desactivada', () => {
    const synth = stubSpeech();
    speak('hola', false);
    expect(synth.speak).not.toHaveBeenCalled();
    expect(synth.cancel).not.toHaveBeenCalled();
  });

  it('no lanza si la API no existe', () => {
    vi.stubGlobal('speechSynthesis', undefined);
    expect(() => speak('hola', true)).not.toThrow();
  });

  it('con el sintetizador libre habla directamente, sin cancel()', () => {
    const synth = stubSpeech();
    speak('hola', true);
    expect(synth.cancel).not.toHaveBeenCalled();
    expect(synth.speak).toHaveBeenCalledOnce();
    const utterance = synth.speak.mock.calls[0][0] as FakeUtterance;
    expect(utterance.lang).toBe('es-ES');
    expect(utterance.text).toBe('hola');
  });

  it('si está hablando: cancel() y speak() DIFERIDO (workaround WebKit antiguo)', () => {
    const synth = stubSpeech({ speaking: true });
    speak('hola', true);
    expect(synth.cancel).toHaveBeenCalledOnce();
    expect(synth.speak).not.toHaveBeenCalled(); // nunca inmediato tras cancel
    vi.advanceTimersByTime(150);
    expect(synth.speak).toHaveBeenCalledOnce();
  });

  it('dos llamadas seguidas hablando: solo se pronuncia la última', () => {
    const synth = stubSpeech({ speaking: true });
    speak('primera', true);
    speak('segunda', true);
    vi.advanceTimersByTime(150);
    expect(synth.speak).toHaveBeenCalledOnce();
    expect((synth.speak.mock.calls[0][0] as FakeUtterance).text).toBe('segunda');
  });

  it('si speak() lanza, el error no se propaga al juego', () => {
    const synth = stubSpeech();
    synth.speak.mockImplementation(() => {
      throw new Error('boom');
    });
    expect(() => speak('hola', true)).not.toThrow();
  });
});

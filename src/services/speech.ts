/**
 * Voz es-ES con SpeechSynthesis. No-op si la API no existe.
 *
 * Defensivo contra un crash conocido de WebKit/Safari antiguos (macOS viejos):
 * llamar a speak() inmediatamente después de cancel() con una locución activa
 * puede tumbar el navegador. Por eso: (1) solo se cancela si de verdad hay
 * algo sonando, (2) tras cancelar, la nueva frase se difiere unos ms, y
 * (3) ningún error de la API se propaga al juego.
 */

const CANCEL_SPEAK_DELAY_MS = 120;

let pendingTimer: ReturnType<typeof setTimeout> | undefined;

function utter(text: string): void {
  try {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'es-ES';
    utterance.rate = 0.95; // un poco más lenta para niños
    speechSynthesis.speak(utterance);
  } catch {
    // La voz nunca debe romper el juego
  }
}

export function speak(text: string, enabled: boolean): void {
  if (!enabled) return;
  if (typeof speechSynthesis === 'undefined' || typeof SpeechSynthesisUtterance === 'undefined')
    return;
  try {
    clearTimeout(pendingTimer);
    if (speechSynthesis.speaking || speechSynthesis.pending) {
      speechSynthesis.cancel();
      pendingTimer = setTimeout(() => utter(text), CANCEL_SPEAK_DELAY_MS);
    } else {
      utter(text);
    }
  } catch {
    // no-op: sin voz antes que sin juego
  }
}

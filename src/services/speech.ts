/** Voz es-ES con SpeechSynthesis. No-op si la API no existe (la app sigue funcionando). */
export function speak(text: string, enabled: boolean): void {
  if (!enabled) return;
  if (typeof speechSynthesis === 'undefined' || typeof SpeechSynthesisUtterance === 'undefined')
    return;
  speechSynthesis.cancel(); // no encadenar frases antiguas
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'es-ES';
  utterance.rate = 0.95; // un poco más lenta para niños
  speechSynthesis.speak(utterance);
}

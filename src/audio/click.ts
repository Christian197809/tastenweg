/**
 * Kurzer Klick über den Gerätelautsprecher (Web Audio).
 * Zeiten werden in performance.now()-Millisekunden angegeben und auf die
 * Audio-Uhr umgerechnet, damit Klicks exakt geplant werden können.
 */
let ctx: AudioContext | null = null;

export function getAudioContext(): AudioContext {
  if (!ctx) ctx = new AudioContext({ latencyHint: 'interactive' });
  // iOS startet den Kontext erst nach einer Berührung – deshalb bei jedem Aufruf fortsetzen.
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

/** Ungefähre Ausgabeverzögerung des Lautsprechers in ms (wenn der Browser sie kennt). */
export function audioOutputLatencyMs(): number {
  const c = getAudioContext();
  return ((c.outputLatency || 0) + (c.baseLatency || 0)) * 1000;
}

const scheduled = new Map<OscillatorNode, GainNode>();

/** Bricht alle noch geplanten Klicks ab. */
export function stopClicks(): void {
  // Trennen statt stop(): ein zweites stop() ist nicht überall erlaubt.
  scheduled.forEach((gain) => gain.disconnect());
  scheduled.clear();
}

export function scheduleClick(atPerfMs: number, accent = false): void {
  const c = getAudioContext();
  const when = Math.max(c.currentTime, c.currentTime + (atPerfMs - performance.now()) / 1000);
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.frequency.value = accent ? 1760 : 1320;
  gain.gain.setValueAtTime(0.0001, when);
  gain.gain.exponentialRampToValueAtTime(accent ? 0.6 : 0.4, when + 0.002);
  gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.06);
  osc.connect(gain).connect(c.destination);
  osc.start(when);
  osc.stop(when + 0.08);
  scheduled.set(osc, gain);
  osc.onended = () => scheduled.delete(osc);
}

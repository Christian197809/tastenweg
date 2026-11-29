import { getMidi } from '../midi';
import { noteOff, noteOn } from '../midi/parse';
import { settingsStore } from '../storage/settings';
import { audioOutputLatencyMs, getAudioContext, scheduleClick, stopClicks } from './click';

/**
 * Metronom-Klicks über den Lautsprecher (Web Audio, sehr genau) oder über das
 * Klavier (hohe, leise Töne auf Kanal 1). Zeiten in performance.now()-ms.
 */

const ACCENT_NOTE = 96; // C7
const BEAT_NOTE = 91; // G6

export function metronomeTarget(): 'klavier' | 'lautsprecher' {
  const wanted = settingsStore.get().metronomeTarget;
  return wanted === 'klavier' && getMidi().getSelectedOutput()?.connected ? 'klavier' : 'lautsprecher';
}

/** Im Klick-Handler aufrufen (iOS gibt Audio nur nach einer Berührung frei). */
export function unlockMetronome(): void {
  if (metronomeTarget() === 'lautsprecher') getAudioContext();
}

/** Wann der Klick tatsächlich zu hören ist, relativ zur geplanten Zeit. */
export function clickDelayMs(): number {
  return metronomeTarget() === 'lautsprecher' ? audioOutputLatencyMs() : 0;
}

export function click(at: number, accent: boolean): void {
  if (metronomeTarget() === 'lautsprecher') {
    scheduleClick(at, accent);
    return;
  }
  const midi = getMidi();
  const k = accent ? ACCENT_NOTE : BEAT_NOTE;
  midi.send(noteOn(k, accent ? 70 : 45), at);
  midi.send(noteOff(k), at + 60);
}

export function stopMetronomeClicks(): void {
  stopClicks();
}

/**
 * Laufendes Metronom mit Vorausplanung (alle 25 ms werden die Klicks der
 * nächsten 150 ms geplant) – stabil auch bei kurzen Rucklern der Oberfläche.
 */
export class Metronome {
  private timer: ReturnType<typeof setInterval> | null = null;
  private nextTime = 0;
  private beat = 0;
  private bpm = 80;
  private beatsPerBar = 4;
  private beatTimers: ReturnType<typeof setTimeout>[] = [];

  constructor(private onBeat?: (beatInBar: number) => void) {}

  get running(): boolean {
    return this.timer !== null;
  }

  start(bpm: number, beatsPerBar = 4): void {
    this.stop();
    unlockMetronome();
    this.bpm = bpm;
    this.beatsPerBar = beatsPerBar;
    this.beat = 0;
    this.nextTime = performance.now() + 100;
    this.timer = setInterval(() => this.tick(), 25);
    this.tick();
  }

  setBpm(bpm: number): void {
    this.bpm = bpm;
  }

  stop(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    this.beatTimers.forEach(clearTimeout);
    this.beatTimers = [];
    stopMetronomeClicks();
    getMidi().cancelScheduled();
  }

  private tick(): void {
    const horizon = performance.now() + 150;
    while (this.nextTime < horizon) {
      const inBar = this.beat % this.beatsPerBar;
      click(this.nextTime, inBar === 0);
      if (this.onBeat) {
        const cb = this.onBeat;
        const delay = Math.max(0, this.nextTime + clickDelayMs() - performance.now());
        this.beatTimers.push(setTimeout(() => cb(inBar), delay));
        if (this.beatTimers.length > 16) this.beatTimers.splice(0, 8);
      }
      this.beat++;
      this.nextTime += 60000 / this.bpm;
    }
  }
}

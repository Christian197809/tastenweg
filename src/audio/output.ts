import { getMidi } from '../midi';
import { allNotesOff, noteOff, noteOn } from '../midi/parse';
import { settingsStore } from '../storage/settings';

/**
 * Klangausgabe der App: über das Klavier (MIDI-Out, Kanal 1) oder über den
 * Gerätelautsprecher (Tone.js mit Salamander-Flügel-Samples).
 * Gespielte Noten vom Klavier werden NICHT zurückgeschickt (Local Control ist an).
 */

type ToneModule = typeof import('tone');
let tone: ToneModule | null = null;
let sampler: import('tone').Sampler | null = null;
let samplerReady: Promise<void> | null = null;
const speakerListeners = new Set<(s: SpeakerState) => void>();
export type SpeakerState = 'nicht-geladen' | 'laedt' | 'bereit' | 'fehler';
let speakerState: SpeakerState = 'nicht-geladen';

function setSpeakerState(s: SpeakerState) {
  speakerState = s;
  speakerListeners.forEach((cb) => cb(s));
}

export function getSpeakerState(): SpeakerState {
  return speakerState;
}

export function onSpeakerState(cb: (s: SpeakerState) => void): () => void {
  speakerListeners.add(cb);
  return () => speakerListeners.delete(cb);
}

const SAMPLE_NOTES = ['A0', 'C1', 'D#1', 'F#1', 'A1', 'C2', 'D#2', 'F#2', 'A2', 'C3', 'D#3', 'F#3', 'A3', 'C4', 'D#4', 'F#4', 'A4', 'C5', 'D#5', 'F#5', 'A5', 'C6', 'D#6', 'F#6', 'A6', 'C7', 'D#7', 'F#7', 'A7', 'C8'];

/** Lädt die Flügel-Samples (einmalig, danach offline aus dem Cache). */
function loadSpeaker(): Promise<void> {
  if (samplerReady) return samplerReady;
  setSpeakerState('laedt');
  samplerReady = (async () => {
    tone = await import('tone');
    // Audio freigeben, aber nicht darauf warten: die Samples laden auch so.
    void tone.start().catch(() => undefined);
    const urls: Record<string, string> = {};
    for (const n of SAMPLE_NOTES) urls[n] = `${n.replace('#', 's')}.mp3`;
    await new Promise<void>((resolve, reject) => {
      sampler = new tone!.Sampler({
        urls,
        baseUrl: 'https://tonejs.github.io/audio/salamander/',
        release: 1,
        onload: () => resolve(),
        onerror: (e) => reject(e),
      }).toDestination();
    });
    setSpeakerState('bereit');
  })().catch((err) => {
    console.warn('Klavier-Samples nicht geladen', err);
    samplerReady = null;
    setSpeakerState('fehler');
    throw err;
  });
  return samplerReady;
}

/** Tatsächlich genutztes Ziel: fällt auf den Lautsprecher zurück, wenn kein MIDI-Ausgang da ist. */
export function effectiveTarget(): 'klavier' | 'lautsprecher' {
  const wanted = settingsStore.get().soundTarget;
  if (wanted === 'klavier' && getMidi().getSelectedOutput()?.connected) return 'klavier';
  return 'lautsprecher';
}

/** Vor dem Abspielen aufrufen (am besten direkt im Klick-Handler, wegen iOS). */
export async function prepareOutput(): Promise<void> {
  if (effectiveTarget() === 'lautsprecher') await loadSpeaker();
  else applyAccompSound();
}

/** Kanal 2 des ES520 auf den gewählten Begleitklang stellen (Programmwechsel + Lautstärke). */
export function applyAccompSound(): void {
  const a = settingsStore.get().accompSound;
  const midi = getMidi();
  if (!a.enabled || !midi.getSelectedOutput()?.connected) return;
  midi.send([0xc1, (a.program - 1) & 0x7f]);
  midi.send([0xb1, 7, a.volume & 0x7f]);
}

/** MIDI-Kanal für Begleitstimmen: 2 bei aktivem Begleitklang, sonst 1. */
export function accompChannel(): number {
  const a = settingsStore.get().accompSound;
  return a.enabled && effectiveTarget() === 'klavier' ? 2 : 1;
}

export interface PlayOptions {
  velocity?: number; // 1–127
  durationMs?: number;
  /** Startzeit in performance.now()-ms; ohne Angabe sofort. */
  at?: number;
  /** Begleitstimme (bei aktivem Begleitklang auf Kanal 2). */
  accompaniment?: boolean;
}

export function playNote(note: number, opts: PlayOptions = {}): void {
  const velocity = opts.velocity ?? 80;
  const dur = opts.durationMs ?? 500;
  const now = performance.now();
  const at = Math.max(now, opts.at ?? now);

  if (effectiveTarget() === 'klavier') {
    const midi = getMidi();
    const ch = opts.accompaniment ? accompChannel() : 1;
    midi.send(noteOn(note, velocity, ch), at);
    midi.send(noteOff(note, ch), at + dur);
    return;
  }
  if (!sampler || !tone) {
    void loadSpeaker().catch(() => undefined);
    return;
  }
  const when = tone.now() + (at - now) / 1000;
  sampler.triggerAttackRelease(tone.Frequency(note, 'midi').toFrequency(), dur / 1000, when, velocity / 127);
}

/** Hält eine Note, bis releaseNote() kommt (für die Bildschirm-Klaviatur). */
export function pressNote(note: number, velocity = 80): void {
  if (effectiveTarget() === 'klavier') {
    getMidi().send(noteOn(note, velocity));
    return;
  }
  if (!sampler || !tone) {
    void loadSpeaker().catch(() => undefined);
    return;
  }
  sampler.triggerAttack(tone.Frequency(note, 'midi').toFrequency(), undefined, velocity / 127);
}

export function releaseNote(note: number): void {
  if (effectiveTarget() === 'klavier') {
    getMidi().send(noteOff(note));
    return;
  }
  if (sampler && tone) sampler.triggerRelease(tone.Frequency(note, 'midi').toFrequency());
}

export function stopAll(): void {
  const midi = getMidi();
  midi.cancelScheduled();
  if (midi.getSelectedOutput()?.connected) [...allNotesOff(1), ...allNotesOff(2)].forEach((m) => midi.send(m));
  sampler?.releaseAll();
  cancelSequence();
}

// -----------------------------------------------------------------------------
// Folgen von Noten vorspielen

export interface SeqNote {
  note: number;
  /** Start relativ zum Beginn in ms. */
  time: number;
  durationMs: number;
  velocity?: number;
}

let seqTimers: ReturnType<typeof setTimeout>[] = [];

function cancelSequence() {
  seqTimers.forEach(clearTimeout);
  seqTimers = [];
}

/**
 * Spielt eine Folge und meldet jede Note per onNote (für die Hervorhebung).
 * Rückgabe: Promise, das nach der letzten Note erfüllt ist.
 */
export async function playSequence(notes: SeqNote[], onNote?: (index: number) => void): Promise<void> {
  cancelSequence();
  await prepareOutput().catch(() => undefined);
  const start = performance.now() + 120;
  notes.forEach((n, i) => {
    playNote(n.note, { at: start + n.time, durationMs: n.durationMs, velocity: n.velocity });
    if (onNote) seqTimers.push(setTimeout(() => onNote(i), start + n.time - performance.now()));
  });
  const end = notes.reduce((m, n) => Math.max(m, n.time + n.durationMs), 0);
  await new Promise<void>((resolve) => seqTimers.push(setTimeout(resolve, start + end - performance.now())));
}

/** Gleichmäßige Folge aus Notennummern (z. B. zum Vorspielen einer Übung). */
export function evenSequence(notes: number[], bpm = 80): SeqNote[] {
  const beat = 60000 / bpm;
  return notes.map((note, i) => ({ note, time: i * beat, durationMs: beat * 0.9 }));
}

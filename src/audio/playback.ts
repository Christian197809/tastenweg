import { getMidi } from '../midi';
import { pairNotes, type RecEvent } from '../engine/recording';
import { effectiveTarget, playNote, prepareOutput, stopAll } from './output';

/**
 * Spielt eine Aufnahme ab: Töne über das Klavier oder den Lautsprecher,
 * Pedal (CC64) nur über das Klavier.
 * Rückgabe: Startzeit (performance.now) und Ende als Promise.
 */
let endTimer: ReturnType<typeof setTimeout> | null = null;

export async function playEvents(events: RecEvent[], speed = 1): Promise<{ startAt: number; done: Promise<void> }> {
  stopPlayback();
  await prepareOutput().catch(() => undefined);
  const startAt = performance.now() + 150;
  const notes = pairNotes(events);
  for (const n of notes) {
    playNote(n.note, { at: startAt + n.time / speed, durationMs: n.duration / speed, velocity: n.velocity });
  }
  if (effectiveTarget() === 'klavier') {
    const midi = getMidi();
    for (const e of events) if (e.type === 'pedal') midi.send([0xb0, 64, e.value], startAt + e.t / speed);
  }
  const end = notes.reduce((m, n) => Math.max(m, n.time + n.duration), 0) / speed;
  const done = new Promise<void>((resolve) => {
    endTimer = setTimeout(resolve, startAt + end + 200 - performance.now());
  });
  return { startAt, done };
}

export function stopPlayback(): void {
  if (endTimer) clearTimeout(endTimer);
  endTimer = null;
  stopAll();
}

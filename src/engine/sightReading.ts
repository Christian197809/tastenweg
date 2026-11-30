import type { Finger, KeySig, RhythmNote } from '../content/types';
import { chordSpans, generateLeftHand } from './accompaniment';

/**
 * Blattspiel: unbekannte kurze Stücke passend zum Niveau erzeugen.
 * Stufe 1: C-Position, Viertel/Halbe, 4 Takte.
 * Stufe 2: Achtel und punktierte Viertel, größere Sprünge, C- oder G-Position, 8 Takte.
 * Stufe 3: wie 2, dazu linke Hand (Grundtöne nach einer Kadenz), auch F-Dur.
 */

export interface SightPiece {
  title: string;
  level: number;
  bpm: number;
  beatsPerBar: number;
  key: KeySig;
  notes: RhythmNote[];
}

const POSITIONS: Record<string, { key: KeySig; rh: number[]; chords: string[] }> = {
  C: { key: 'C', rh: [60, 62, 64, 65, 67], chords: ['C', 'F', 'G', 'C'] },
  G: { key: 'G', rh: [67, 69, 71, 72, 74], chords: ['G', 'C', 'D', 'G'] },
  F: { key: 'F', rh: [65, 67, 69, 70, 72], chords: ['F', 'B', 'C', 'F'] },
};

const RHYTHMS: Record<number, number[][]> = {
  1: [
    [1, 1, 1, 1],
    [2, 1, 1],
    [1, 1, 2],
    [2, 2],
    [1, 2, 1],
  ],
  2: [
    [1, 1, 1, 1],
    [2, 1, 1],
    [1, 1, 2],
    [0.5, 0.5, 1, 1, 1],
    [1, 0.5, 0.5, 2],
    [1.5, 0.5, 1, 1],
    [1, 1, 0.5, 0.5, 1],
  ],
};

const pick = <T,>(xs: T[], rand: () => number): T => xs[Math.min(xs.length - 1, Math.floor(rand() * xs.length))];

function nextIndex(i: number, level: number, rand: () => number): number {
  const r = rand();
  let d: number;
  if (r < 0.55) d = 1;
  else if (r < 0.8) d = 2;
  else if (r < 0.9) d = 0;
  else d = level >= 2 ? 3 + Math.floor(rand() * 2) : 1;
  const dir = rand() < 0.5 ? -1 : 1;
  let n = i + d * dir;
  if (n < 0 || n > 4) n = i - d * dir;
  return Math.max(0, Math.min(4, n));
}

export function generateSightReading(level: number, rand: () => number, number = 1): SightPiece {
  const lv = Math.max(1, Math.min(3, level));
  const posName = lv === 1 ? 'C' : lv === 2 ? pick(['C', 'G'], rand) : pick(['C', 'G', 'F'], rand);
  const pos = POSITIONS[posName];
  const bars = lv === 1 ? 4 : 8;
  const notes: RhythmNote[] = [];
  let idx = pick([0, 2, 4], rand);
  let beat = 0;
  for (let b = 0; b < bars; b++) {
    const last = b === bars - 1;
    const pattern = last ? pick([[2, 2], [1, 1, 2], [4]], rand) : pick(RHYTHMS[Math.min(2, lv)], rand);
    pattern.forEach((d, k) => {
      const isFinal = last && k === pattern.length - 1;
      // Vorletzter Ton führt zum Grundton
      if (isFinal) idx = 0;
      else if (last && k === pattern.length - 2) idx = pick([1, 2, 4], rand);
      else if (notes.length) idx = nextIndex(idx, lv, rand);
      notes.push({ note: pos.rh[idx], beat, duration: d, finger: (idx + 1) as Finger, hand: 'rechts' });
      beat += d;
    });
  }
  if (lv >= 3) {
    const prog = Array.from({ length: bars }, (_, b) => [pos.chords[b % 4]]);
    const lh = generateLeftHand(chordSpans(prog, 4), 'basston', 4);
    notes.push(...lh);
    notes.sort((a, b) => a.beat - b.beat);
  }
  return { title: `Blattspiel Nr. ${number}`, level: lv, bpm: lv === 1 ? 66 : 72, beatsPerBar: 4, key: pos.key, notes };
}

/** Zufallszahlen mit Startwert (gleicher Tag → gleiches Stück). */
export function seededRandom(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

export function dateSeed(date: string): number {
  return [...date].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
}

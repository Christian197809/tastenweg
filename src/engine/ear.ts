/**
 * Gehörbildung: Aufgaben erzeugen (reine Funktionen, zufällig über `rand`).
 */

export const INTERVALS: { semitones: number; name: string }[] = [
  { semitones: 2, name: 'Sekunde' },
  { semitones: 4, name: 'Terz' },
  { semitones: 5, name: 'Quarte' },
  { semitones: 7, name: 'Quinte' },
  { semitones: 12, name: 'Oktave' },
];

/** Weiße Tasten der C-Position (rechte Hand) als Tonvorrat fürs Nachspielen. */
export const ECHO_POOL = [60, 62, 64, 65, 67];

const pick = <T,>(xs: T[], rand: () => number): T => xs[Math.min(xs.length - 1, Math.floor(rand() * xs.length))];

/**
 * Kurzes Motiv zum Nachspielen. Beginnt immer auf C (wird angezeigt),
 * danach Schritte von höchstens `maxStep` Positionen im Tonvorrat.
 */
export function makeMotif(length: number, rand: () => number, pool = ECHO_POOL, maxStep = 2): number[] {
  const out = [pool[0]];
  let idx = 0;
  while (out.length < length) {
    const options: number[] = [];
    for (let d = -maxStep; d <= maxStep; d++) if (d !== 0 && idx + d >= 0 && idx + d < pool.length) options.push(idx + d);
    idx = pick(options, rand);
    out.push(pool[idx]);
  }
  return out;
}

export interface IntervalQuestion {
  low: number;
  high: number;
  answer: string;
  options: string[];
}

export function intervalQuestion(rand: () => number, allowed = INTERVALS): IntervalQuestion {
  const iv = pick(allowed, rand);
  const low = 55 + Math.floor(rand() * 10); // G3 … E4
  return { low, high: low + iv.semitones, answer: iv.name, options: allowed.map((x) => x.name) };
}

export interface ChordQuestion {
  notes: number[];
  answer: 'Dur' | 'Moll';
}

export function majorMinorQuestion(rand: () => number): ChordQuestion {
  const root = 53 + Math.floor(rand() * 8); // F3 … C4
  const minor = rand() < 0.5;
  return { notes: [root, root + (minor ? 3 : 4), root + 7], answer: minor ? 'Moll' : 'Dur' };
}

/** C-Dur-Pentatonik: diese Töne passen zu C, Am, F (meist) und G – ideal zum Improvisieren. */
export const PENTATONIC = [0, 2, 4, 7, 9];
/** C-Blues-Tonleiter: C Es F Fis G B. */
export const BLUES_SCALE = [0, 3, 5, 6, 7, 10];
/** C-Dur-Tonleiter (für Jazz-Akkorde in C). */
export const MAJOR_SCALE = [0, 2, 4, 5, 7, 9, 11];

/** Anteil „passender“ Töne: Pentatonik oder Töne des aktuellen Akkords. */
export function fitRatio(played: { note: number; chordPcs: number[] }[], scale = PENTATONIC): number {
  if (!played.length) return 0;
  const ok = played.filter((p) => scale.includes(p.note % 12) || p.chordPcs.includes(p.note % 12)).length;
  return ok / played.length;
}

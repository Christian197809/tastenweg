import type { RhythmNote } from '../content/types';

/**
 * Begleitung aus Akkordsymbolen: Akkordtöne berechnen und daraus eine linke
 * Hand in verschiedenen Mustern erzeugen. Symbole in deutscher Schreibweise:
 * C, Dm, G7, B (= B-Dur), H (= H-Dur), Fis, Es, Am …
 */

export type Pattern = 'basston' | 'akkord' | 'walzer' | 'pop' | 'arpeggio';

export const PATTERNS: { id: Pattern; label: string }[] = [
  { id: 'basston', label: 'Basston' },
  { id: 'akkord', label: 'Akkorde' },
  { id: 'walzer', label: 'Um-pa-pa' },
  { id: 'arpeggio', label: 'Arpeggio' },
];

const ROOTS: Record<string, number> = {
  C: 0, Cis: 1, Des: 1, D: 2, Dis: 3, Es: 3, E: 4, F: 5, Fis: 6, Ges: 6, G: 7, Gis: 8, As: 8, A: 9, B: 10, H: 11,
};

export interface ChordInfo {
  symbol: string;
  root: number; // Tonklasse 0–11
  /** Tonklassen des Akkords (Grundton, Terz, Quinte, ggf. Septime). */
  pcs: number[];
  minor: boolean;
}

export function parseChord(symbol: string): ChordInfo {
  const m = /^([A-H](?:is|es|s)?)(maj7|m7|m|7)?$/.exec(symbol.trim());
  if (!m || ROOTS[m[1]] === undefined) throw new Error(`Unbekanntes Akkordsymbol: ${symbol}`);
  const root = ROOTS[m[1]];
  const q = m[2] ?? '';
  const minor = q === 'm' || q === 'm7';
  const pcs = [root, (root + (minor ? 3 : 4)) % 12, (root + 7) % 12];
  if (q === '7' || q === 'm7') pcs.push((root + 10) % 12);
  if (q === 'maj7') pcs.push((root + 11) % 12);
  return { symbol, root, pcs, minor };
}

const SHARP_NAMES = ['C', 'Cis', 'D', 'Dis', 'E', 'F', 'Fis', 'G', 'Gis', 'A', 'B', 'H'];
const FLAT_NAMES = ['C', 'Des', 'D', 'Es', 'E', 'F', 'Ges', 'G', 'As', 'A', 'B', 'H'];

/** Akkordsymbol um Halbtöne verschieben (z. B. G7 +2 → A7). */
export function transposeChord(symbol: string, semis: number, preferFlats = false): string {
  const m = /^([A-H](?:is|es|s)?)(.*)$/.exec(symbol.trim());
  if (!m || ROOTS[m[1]] === undefined) return symbol;
  const pc = (((ROOTS[m[1]] + semis) % 12) + 12) % 12;
  return (preferFlats ? FLAT_NAMES : SHARP_NAMES)[pc] + m[2];
}

/** Basston in der Lage F2–E3 (bequem für die linke Hand). */
export function bassNote(c: ChordInfo): number {
  const low = 41; // F2
  return low + ((c.root - (low % 12) + 12) % 12);
}

/** Dreiklang in enger Lage, möglichst nah an G3 (über dem Basston). */
export function chordVoicing(c: ChordInfo): number[] {
  const tri = c.pcs.slice(0, 3);
  let best: number[] = [];
  let bestDist = Infinity;
  for (let inv = 0; inv < 3; inv++) {
    const order = [...tri.slice(inv), ...tri.slice(0, inv)];
    for (let base = 48; base <= 59; base++) {
      if (base % 12 !== order[0]) continue;
      const notes = [base];
      for (const pc of order.slice(1)) {
        let x = notes[notes.length - 1] + 1;
        while (x % 12 !== pc) x++;
        notes.push(x);
      }
      const mean = notes.reduce((a, b) => a + b, 0) / 3;
      const d = Math.abs(mean - 55);
      if (d < bestDist) {
        bestDist = d;
        best = notes;
      }
    }
  }
  return best;
}

/** „C | G | C G | F“ → je Takt eine Liste von Akkorden. */
export function parseChordLine(line: string): string[][] {
  return line
    .split('|')
    .map((bar) => bar.trim().split(/\s+/).filter(Boolean))
    .filter((bar) => bar.length > 0);
}

export interface ChordSpan {
  chord: ChordInfo;
  beat: number;
  duration: number;
}

/** Akkordfolge mit Zeiten (Takte gleichmäßig auf die Akkorde verteilt). */
export function chordSpans(bars: string[][], beatsPerBar: number, startBeat = 0): ChordSpan[] {
  const out: ChordSpan[] = [];
  bars.forEach((bar, i) => {
    const each = beatsPerBar / bar.length;
    bar.forEach((sym, k) => out.push({ chord: parseChord(sym), beat: startBeat + i * beatsPerBar + k * each, duration: each }));
  });
  return out;
}

const L = (note: number, beat: number, duration: number, finger?: 1 | 2 | 3 | 4 | 5): RhythmNote => ({ note, beat, duration, hand: 'links', finger });

/** Linke Hand aus Akkordsymbolen in einem Muster erzeugen. */
export function generateLeftHand(spans: ChordSpan[], pattern: Pattern, beatsPerBar: number): RhythmNote[] {
  const out: RhythmNote[] = [];
  for (const s of spans) {
    const bass = bassNote(s.chord);
    const v = chordVoicing(s.chord);
    const d = s.duration;
    if (pattern === 'basston' || d < 1) {
      out.push(L(bass, s.beat, d, 5));
    } else if (pattern === 'akkord') {
      v.forEach((x, i) => out.push(L(x, s.beat, d, ([5, 3, 1] as const)[i])));
    } else if (pattern === 'walzer' || pattern === 'pop') {
      // 3/4: Bass – Akkord – Akkord, 4/4: Bass – Akkord – Bass(Quinte) – Akkord
      out.push(L(bass, s.beat, 1, 5));
      for (let b = 1; b < d - 1e-6; b++) {
        if (beatsPerBar === 4 && b === 2 && d >= 4) out.push(L(bass + 7 <= v[0] ? bass + 7 : bass, s.beat + b, 1, 5));
        else v.forEach((x) => out.push(L(x, s.beat + b, 1)));
      }
    } else {
      // Arpeggio in Achteln: Bass, dann Akkordtöne auf und ab
      const seq = [bass, v[0], v[1], v[2], v[1], v[0]];
      const steps = Math.round(d / 0.5);
      for (let i = 0; i < steps; i++) out.push(L(seq[i % seq.length], s.beat + i * 0.5, 0.5));
    }
  }
  return out;
}

/** Ziel-Noten für „Begleiten nach Akkordsymbolen“: Tonklassen statt fester Tasten (jede Lage zählt). */
export function chordTargets(spans: ChordSpan[], mode: 'bass' | 'akkord'): RhythmNote[] {
  const out: RhythmNote[] = [];
  for (const s of spans) {
    if (mode === 'bass') out.push({ note: null, pcs: [s.chord.root], beat: s.beat, duration: s.duration, hand: 'links' });
    else s.chord.pcs.forEach((pc) => out.push({ note: null, pcs: [pc], beat: s.beat, duration: s.duration, hand: 'links' }));
  }
  return out;
}

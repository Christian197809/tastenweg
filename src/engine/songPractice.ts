import type { HandChoice, RhythmNote } from '../content/types';
import type { Grade } from './rhythm';

/**
 * Besser üben mit Liedern: Problemstellen je Takt, geführte Lernstufen
 * („Hände getrennt → zusammen“) und Wiederholung gelernter Lieder.
 */

/** Durchschnittliche Bewertung je Takt (absolute Taktnummer ab 0). */
export function barScores(notes: RhythmNote[], grades: Grade[], offsetBeats: number, beatsPerBar: number, pickup = 0): Record<number, number> {
  const sum: Record<number, { s: number; n: number }> = {};
  notes.forEach((x, i) => {
    const g = grades[i];
    if (!g || g.kind === 'offen') return;
    const bar = Math.floor((x.beat + offsetBeats - pickup) / beatsPerBar + 1e-9);
    if (bar < 0) return; // Auftakt zählt zu keinem Takt
    sum[bar] ??= { s: 0, n: 0 };
    sum[bar].s += g.score;
    sum[bar].n++;
  });
  return Object.fromEntries(Object.entries(sum).map(([b, v]) => [Number(b), v.s / v.n]));
}

/** Neue Takt-Werte einmischen (gleitender Mittelwert, neue Durchgänge zählen halb). */
export function mergeBars(prev: (number | null)[] | undefined, update: Record<number, number>, barCount: number): (number | null)[] {
  const out: (number | null)[] = Array.from({ length: barCount }, (_, i) => prev?.[i] ?? null);
  for (const [k, v] of Object.entries(update)) {
    const i = Number(k);
    if (i < 0 || i >= barCount) continue;
    out[i] = out[i] === null ? v : out[i]! * 0.5 + v * 0.5;
  }
  return out;
}

/** Schwächster Takt (nur gespielte Takte unter 0,9); null = keiner auffällig. */
export function weakestBar(bars: (number | null)[]): number | null {
  let best: number | null = null;
  bars.forEach((v, i) => {
    if (v === null || v >= 0.9) return;
    if (best === null || v < bars[best]!) best = i;
  });
  return best;
}

export interface Stage {
  title: string;
  detail: string;
  hand: HandChoice;
  accompany: boolean;
  tempo: number;
  /** Ab diesem Ergebnis (ganzes Lied) gilt die Stufe als geschafft. */
  pass: number;
}

export const STAGES: Stage[] = [
  { title: '1 · Rechte Hand', detail: 'Die App spielt links', hand: 'rechts', accompany: true, tempo: 0.8, pass: 0.8 },
  { title: '2 · Linke Hand', detail: 'Die App spielt die Melodie', hand: 'links', accompany: true, tempo: 0.8, pass: 0.8 },
  { title: '3 · Beide Hände langsam', detail: '70 % Tempo', hand: 'beide', accompany: false, tempo: 0.7, pass: 0.8 },
  { title: '4 · Beide Hände im Tempo', detail: 'Volles Tempo', hand: 'beide', accompany: false, tempo: 1, pass: 0.85 },
];

/** Prüft, ob ein Durchgang die aktuelle Stufe erfüllt (ganzes Lied, passende Hand, Tempo mind. wie verlangt). */
export function stageReached(stage: number, run: { hand: HandChoice; wholeSong: boolean; tempo: number; score: number }): boolean {
  const s = STAGES[stage];
  if (!s || !run.wholeSong || run.hand !== s.hand) return false;
  return run.tempo >= s.tempo - 1e-6 && run.score >= s.pass;
}

export interface SongReview {
  interval: number;
  due: string;
}

/** Wiederholung gelernter Lieder: wie bei Lektionen, aber nur für das ganze Lied mit beiden Händen. */
export function nextSongReview(prev: SongReview | undefined, score: number, today: string, addDays: (n: number) => string): SongReview {
  const p = prev?.interval ?? 1;
  const interval = score >= 0.9 ? Math.min(60, Math.max(3, p * 2)) : score >= 0.75 ? Math.max(2, p) : 1;
  return { interval, due: interval > 0 ? addDays(interval) : today };
}

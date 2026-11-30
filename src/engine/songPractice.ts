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

// -----------------------------------------------------------------------------
// Rhythmische Varianten (bewährte Übe-Technik) und Auswendig-Stufen

export type Variant = 'original' | 'punktiert' | 'umgekehrt' | 'stopp';

export const VARIANTS: { id: Variant; label: string; text: string }[] = [
  { id: 'original', label: 'Original', text: '' },
  { id: 'punktiert', label: 'Lang–kurz', text: 'Je zwei gleiche Noten werden lang–kurz gespielt.' },
  { id: 'umgekehrt', label: 'Kurz–lang', text: 'Je zwei gleiche Noten werden kurz–lang gespielt.' },
  { id: 'stopp', label: 'Stopp', text: 'Nach jedem Ton eine kleine Pause – Zeit, den nächsten vorzubereiten.' },
];

/**
 * Wendet eine Variante an. Lang–kurz/kurz–lang verändert Paare gleich langer,
 * aufeinanderfolgender Einzeltöne (Viertel oder kürzer) einer Hand.
 * „Stopp“ dehnt die Zeit auf das Doppelte (Töne bleiben gleich lang).
 */
export function applyVariant(notes: RhythmNote[], variant: Variant): RhythmNote[] {
  if (variant === 'original') return notes;
  if (variant === 'stopp') return notes.map((x) => ({ ...x, beat: x.beat * 2 }));
  const out = notes.map((x) => ({ ...x }));
  for (const hand of ['rechts', 'links', undefined] as const) {
    const idx = out.map((_, i) => i).filter((i) => out[i].hand === hand);
    const beatsCount = new Map<number, number>();
    idx.forEach((i) => beatsCount.set(out[i].beat, (beatsCount.get(out[i].beat) ?? 0) + 1));
    for (let k = 0; k + 1 < idx.length; k++) {
      const a = out[idx[k]];
      const b = out[idx[k + 1]];
      const d = a.duration;
      const single = beatsCount.get(a.beat) === 1 && beatsCount.get(b.beat) === 1;
      const aligned = Math.abs(a.beat / (2 * d) - Math.round(a.beat / (2 * d))) < 1e-6;
      if (!single || d > 1 || b.duration !== d || Math.abs(b.beat - a.beat - d) > 1e-6 || !aligned) continue;
      if (variant === 'punktiert') {
        a.duration = 1.5 * d;
        b.beat += 0.5 * d;
        b.duration = 0.5 * d;
      } else {
        a.duration = 0.5 * d;
        b.beat -= 0.5 * d;
        b.duration = 1.5 * d;
      }
      k++; // Paar verbraucht
    }
  }
  return out;
}

/**
 * Auswendig-Stufe: 0 alles sichtbar, 1 jeder zweite Takt ausgeblendet,
 * 2 nur der erste Ton jedes Takts sichtbar, 3 nichts sichtbar.
 */
export function hiddenNotes(notes: RhythmNote[], level: number, beatsPerBar: number, pickup = 0): boolean[] {
  if (level <= 0) return notes.map(() => false);
  if (level >= 3) return notes.map(() => true);
  const firstInBar = new Map<number, number>();
  notes.forEach((x) => {
    const bar = Math.floor((x.beat - pickup) / beatsPerBar + 1e-9);
    const prev = firstInBar.get(bar);
    if (prev === undefined || x.beat < prev) firstInBar.set(bar, x.beat);
  });
  return notes.map((x) => {
    const bar = Math.floor((x.beat - pickup) / beatsPerBar + 1e-9);
    if (level === 1) return ((bar % 2) + 2) % 2 === 1;
    return Math.abs(x.beat - (firstInBar.get(bar) ?? x.beat)) > 1e-6;
  });
}

/**
 * Rhythmusmodus: Bewertung von Ton und Timing.
 * Reine Funktionen – Zeiten in ms relativ zum Beginn des ersten Schlags nach dem Einzählen.
 */

export interface TimedNote {
  /** Erwartete Taste; null = beliebige Taste (Tippübungen). */
  note: number | null;
  /** Zeitpunkt in ms. */
  time: number;
}

export interface PlayedNote {
  note: number;
  time: number;
}

export type GradeKind = 'genau' | 'frueh' | 'spaet' | 'falsche-taste' | 'verpasst' | 'offen';

export interface Grade {
  kind: GradeKind;
  /** Abweichung in ms (negativ = zu früh), wenn getroffen. */
  deltaMs?: number;
  /** 0–1 */
  score: number;
  /** Index der zugeordneten gespielten Note. */
  playedIndex?: number;
}

export interface RhythmOptions {
  /** Bis hierher gilt ein Anschlag als „genau“ (ms). */
  perfectMs: number;
  /** Bis hierher als „knapp“ (zu früh/zu spät, aber gut). */
  okMs: number;
  /** Größtes Suchfenster um eine erwartete Note. */
  maxWindowMs: number;
}

export const BEGINNER: RhythmOptions = { perfectMs: 90, okMs: 180, maxWindowMs: 350 };

export interface RhythmEvaluation {
  grades: Grade[];
  /** Gespielte Noten, die keiner erwarteten Note zugeordnet wurden. */
  extras: number[];
  /** Gesamtwert 0–1 (Durchschnitt, Abzug für zusätzliche Töne). */
  score: number;
  counts: Record<GradeKind, number>;
  /** Mittlere Abweichung der getroffenen Noten (ms, negativ = eher zu früh). */
  meanDeltaMs: number | null;
}

/** Notenwerte (in Schlägen) → Zeiten in ms. */
export function beatsToMs(beat: number, bpm: number): number {
  return (beat * 60000) / bpm;
}

/**
 * Suchfenster je Note: höchstens die halbe Lücke zum vorigen/nächsten Zeitpunkt.
 * Gleichzeitige Noten (Akkord, beide Hände) teilen sich denselben Zeitpunkt.
 */
function windows(expected: TimedNote[], max: number): number[] {
  const times = [...new Set(expected.map((e) => e.time))].sort((a, b) => a - b);
  return expected.map((e) => {
    const i = times.indexOf(e.time);
    const prev = i > 0 ? e.time - times[i - 1] : Infinity;
    const next = i < times.length - 1 ? times[i + 1] - e.time : Infinity;
    return Math.min(max, prev / 2, next / 2);
  });
}

function gradeDelta(delta: number, o: RhythmOptions): Grade {
  const a = Math.abs(delta);
  if (a <= o.perfectMs) return { kind: 'genau', deltaMs: delta, score: 1 };
  const kind = delta < 0 ? 'frueh' : 'spaet';
  return { kind, deltaMs: delta, score: a <= o.okMs ? 0.7 : 0.3 };
}

/**
 * Ordnet gespielte Noten den erwarteten zu und bewertet sie.
 * @param now Bisher vergangene Zeit; erwartete Noten, deren Fenster noch offen ist, gelten als „offen“.
 */
export function evaluateRhythm(
  expected: TimedNote[],
  played: PlayedNote[],
  o: RhythmOptions = BEGINNER,
  now = Infinity,
): RhythmEvaluation {
  const win = windows(expected, o.maxWindowMs);
  const used = new Set<number>();
  // 1. Durchgang: passende Tasten zuordnen (zuerst die nächstgelegenen)
  const matched: (Grade | null)[] = expected.map(() => null);
  const pairs: { i: number; j: number; d: number }[] = [];
  expected.forEach((e, i) =>
    played.forEach((p, j) => {
      if (e.note !== null && p.note !== e.note) return;
      const d = Math.abs(p.time - e.time);
      if (d <= win[i]) pairs.push({ i, j, d });
    }),
  );
  pairs.sort((x, y) => x.d - y.d);
  for (const { i, j } of pairs) {
    if (matched[i] || used.has(j)) continue;
    used.add(j);
    matched[i] = { ...gradeDelta(played[j].time - expected[i].time, o), playedIndex: j };
  }
  // 2. Durchgang: Rest ist offen, falsche Taste oder verpasst
  const grades: Grade[] = expected.map((e, i) => {
    if (matched[i]) return matched[i]!;
    if (e.time + win[i] > now) return { kind: 'offen', score: 0 };
    const wrong = played.findIndex((p, j) => !used.has(j) && Math.abs(p.time - e.time) <= win[i]);
    if (wrong >= 0) {
      used.add(wrong);
      return { kind: 'falsche-taste', score: 0, playedIndex: wrong };
    }
    return { kind: 'verpasst', score: 0 };
  });

  const extras = played.map((_, j) => j).filter((j) => !used.has(j));
  const counts: Record<GradeKind, number> = { genau: 0, frueh: 0, spaet: 0, 'falsche-taste': 0, verpasst: 0, offen: 0 };
  grades.forEach((g) => counts[g.kind]++);
  const n = expected.length || 1;
  const raw = grades.reduce((s, g) => s + g.score, 0) / n;
  const score = Math.max(0, raw - (extras.length * 0.5) / n);
  const deltas = grades.filter((g) => g.deltaMs !== undefined).map((g) => g.deltaMs!);
  const meanDeltaMs = deltas.length ? deltas.reduce((a, b) => a + b, 0) / deltas.length : null;
  return { grades, extras, score, counts, meanDeltaMs };
}

/** Ab diesem Wert gilt eine Rhythmusübung als bestanden. */
export const RHYTHM_PASS = 0.6;

/** Kurzer, ermutigender Tipp zur Auswertung. */
export function rhythmTip(ev: RhythmEvaluation): string {
  const c = ev.counts;
  if (ev.score >= 0.95) return 'Perfekt im Takt!';
  if (c.verpasst > c['falsche-taste'] && c.verpasst >= 2) return 'Ein paar Töne fehlten – lieber langsamer und dafür durchspielen.';
  if (c['falsche-taste'] >= 2) return 'Achte auf die richtigen Tasten – die nächste Taste ist blau markiert.';
  if (ev.meanDeltaMs !== null && ev.meanDeltaMs < -60) return 'Du bist etwas voraus – lass dir Zeit bis zum Klick.';
  if (ev.meanDeltaMs !== null && ev.meanDeltaMs > 60) return 'Du kommst etwas spät – hör genau auf den Klick.';
  if (ev.score >= RHYTHM_PASS) return 'Gut gemacht!';
  return 'Noch einmal – zähl leise mit: 1, 2, 3, 4.';
}

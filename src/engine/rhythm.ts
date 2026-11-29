/**
 * Rhythmusmodus: Bewertung von Ton und Timing.
 * Reine Funktionen – Zeiten in ms relativ zum Beginn des ersten Schlags nach dem Einzählen.
 */

export type Dynamic = 'p' | 'mf' | 'f';

export interface TimedNote {
  /** Erwartete Taste; null = beliebige Taste (Tippübungen). */
  note: number | null;
  /** Zeitpunkt in ms. */
  time: number;
  /** Verlangte Lautstärke (ab Kapitel 6). */
  dyn?: Dynamic;
}

export interface PlayedNote {
  note: number;
  time: number;
  velocity?: number;
}

/** Grenzen zwischen p/mf/f aus der Anschlag-Kalibrierung (Velocity 1–127). */
export interface DynamicThresholds {
  /** Darunter: leise (p). */
  pMax: number;
  /** Darüber: laut (f). */
  fMin: number;
}

/** Aus den gemessenen Medianen „ganz leise“ und „ganz laut“ die Grenzen ableiten. */
export function dynamicThresholds(soft: number, loud: number): DynamicThresholds {
  const lo = Math.min(soft, loud);
  const hi = Math.max(soft, loud, lo + 12);
  return { pMax: Math.round(lo + (hi - lo) / 3), fMin: Math.round(lo + (2 * (hi - lo)) / 3) };
}

export const DEFAULT_THRESHOLDS: DynamicThresholds = dynamicThresholds(35, 100);

export function classifyVelocity(v: number, t: DynamicThresholds): Dynamic {
  if (v <= t.pMax) return 'p';
  if (v >= t.fMin) return 'f';
  return 'mf';
}

const DYN_ORDER: Record<Dynamic, number> = { p: 0, mf: 1, f: 2 };

export type GradeKind = 'genau' | 'frueh' | 'spaet' | 'falsche-taste' | 'verpasst' | 'offen';

export interface Grade {
  kind: GradeKind;
  /** Lautstärke getroffen? Nur bei Noten mit verlangter Dynamik. */
  dynamic?: 'ok' | 'zu-laut' | 'zu-leise';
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
  /** Grenzen für die Dynamik-Bewertung. */
  dynamics?: DynamicThresholds;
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
  /** Noten mit falscher Lautstärke. */
  dynamicMisses: number;
  /** Ergebnis je Pedal-Markierung (falls vorhanden). */
  pedal: PedalResult[];
}

export type PedalResult = 'ok' | 'zu-frueh' | 'fehlt';

export interface PedalEvent {
  time: number;
  value: number;
}

const PEDAL_DOWN = 64;
const PEDAL_UP = 32;

/** Pedal-Zustandswechsel mit Hysterese (Halbpedal-Werte erzeugen kein Flattern). */
export function pedalTransitions(events: PedalEvent[]): { time: number; down: boolean }[] {
  const out: { time: number; down: boolean }[] = [];
  let down = false;
  for (const e of [...events].sort((a, b) => a.time - b.time)) {
    if (!down && e.value >= PEDAL_DOWN) {
      down = true;
      out.push({ time: e.time, down: true });
    } else if (down && e.value <= PEDAL_UP) {
      down = false;
      out.push({ time: e.time, down: false });
    }
  }
  return out;
}

/**
 * Pedalwechsel „nach dem Anschlag“: Nach dem Ton muss das Pedal (wieder)
 * heruntergedrückt werden, und davor kurz oben gewesen sein.
 * @param marks Zeitpunkte der Töne, nach denen gewechselt werden soll
 * @param windowMs wie lange nach dem Ton der Wechsel spätestens kommen muss
 */
export function evaluatePedal(marks: number[], events: PedalEvent[], windowMs: number): PedalResult[] {
  const tr = pedalTransitions(events);
  const stateAt = (t: number) => {
    let down = false;
    for (const x of tr) {
      if (x.time > t) break;
      down = x.down;
    }
    return down;
  };
  return marks.map((t) => {
    const downAfter = tr.find((x) => x.down && x.time > t + 10 && x.time <= t + windowMs);
    if (downAfter) {
      const upBetween = tr.some((x) => !x.down && x.time >= t - 150 && x.time <= downAfter.time);
      if (upBetween || !stateAt(t - 150)) return 'ok';
    }
    // Gewechselt, aber vor dem Anschlag (Ton wird abgeschnitten/verwischt)
    const changedBefore = tr.some((x) => x.down && x.time >= t - 500 && x.time <= t + 10);
    return changedBefore ? 'zu-frueh' : 'fehlt';
  });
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
  pedalCheck?: { marks: number[]; events: PedalEvent[]; windowMs: number },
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
    const g: Grade = { ...gradeDelta(played[j].time - expected[i].time, o), playedIndex: j };
    const want = expected[i].dyn;
    const vel = played[j].velocity;
    if (want && vel !== undefined) {
      const got = classifyVelocity(vel, o.dynamics ?? DEFAULT_THRESHOLDS);
      g.dynamic = got === want ? 'ok' : DYN_ORDER[got] > DYN_ORDER[want] ? 'zu-laut' : 'zu-leise';
      if (g.dynamic !== 'ok') g.score *= 0.5;
    }
    matched[i] = g;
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
  const pedal = pedalCheck && now === Infinity ? evaluatePedal(pedalCheck.marks, pedalCheck.events, pedalCheck.windowMs) : [];
  const n = (expected.length + pedal.length) || 1;
  const raw = (grades.reduce((s, g) => s + g.score, 0) + pedal.filter((x) => x === 'ok').length) / n;
  const score = Math.max(0, raw - (extras.length * 0.5) / n);
  const deltas = grades.filter((g) => g.deltaMs !== undefined).map((g) => g.deltaMs!);
  const meanDeltaMs = deltas.length ? deltas.reduce((a, b) => a + b, 0) / deltas.length : null;
  const dynamicMisses = grades.filter((g) => g.dynamic && g.dynamic !== 'ok').length;
  return { grades, extras, score, counts, meanDeltaMs, dynamicMisses, pedal };
}

/** Ab diesem Wert gilt eine Rhythmusübung als bestanden. */
export const RHYTHM_PASS = 0.6;

/** Kurzer, ermutigender Tipp zur Auswertung. */
export function rhythmTip(ev: RhythmEvaluation): string {
  const c = ev.counts;
  if (ev.score >= 0.95) return 'Perfekt im Takt!';
  const pedalMiss = ev.pedal.filter((x) => x !== 'ok');
  if (pedalMiss.length >= 1 && pedalMiss.filter((x) => x === 'zu-frueh').length > pedalMiss.length / 2)
    return 'Pedal erst nach dem Anschlag wechseln: Ton spielen – dann Fuß hoch und wieder runter.';
  if (pedalMiss.length >= Math.max(1, ev.pedal.length / 3)) return 'Denk ans Pedal: nach jedem markierten Ton kurz hoch und wieder runter.';
  if (ev.dynamicMisses >= 2) {
    const loud = ev.grades.filter((g) => g.dynamic === 'zu-laut').length;
    return loud * 2 >= ev.dynamicMisses ? 'Achte auf die Lautstärke – bei p ganz zart anschlagen.' : 'Bei f kräftiger anschlagen – aus dem Arm, nicht nur aus dem Finger.';
  }
  if (c.verpasst > c['falsche-taste'] && c.verpasst >= 2) return 'Ein paar Töne fehlten – lieber langsamer und dafür durchspielen.';
  if (c['falsche-taste'] >= 2) return 'Achte auf die richtigen Tasten – die nächste Taste ist blau markiert.';
  if (ev.meanDeltaMs !== null && ev.meanDeltaMs < -60) return 'Du bist etwas voraus – lass dir Zeit bis zum Klick.';
  if (ev.meanDeltaMs !== null && ev.meanDeltaMs > 60) return 'Du kommst etwas spät – hör genau auf den Klick.';
  if (ev.score >= RHYTHM_PASS) return 'Gut gemacht!';
  return 'Noch einmal – zähl leise mit: 1, 2, 3, 4.';
}

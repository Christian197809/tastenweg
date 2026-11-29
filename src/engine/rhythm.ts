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
  /** Anschlagsart: gebunden oder kurz. */
  art?: 'legato' | 'staccato';
  /** Jede Taste dieser Tonklassen zählt (Akkordbegleitung in beliebiger Lage). */
  pcs?: number[];
  /** Notierte Dauer in ms (für Staccato/Legato). */
  durationMs?: number;
}

export interface PlayedNote {
  note: number;
  time: number;
  velocity?: number;
  /** Zeitpunkt des Loslassens (für Legato/Staccato). */
  offTime?: number;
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
  /** Anschlagsart getroffen? Nur bei Legato-/Staccato-Noten. */
  articulation?: 'ok' | 'abgesetzt' | 'zu-lang';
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
  /** Noten mit falscher Anschlagsart. */
  articulationMisses: number;
  /** Lautstärkeverläufe (Crescendo/Diminuendo), falls verlangt. */
  hairpins: HairpinResult[];
}

export interface Hairpin {
  /** Bereich in Indizes der erwarteten Noten (einschließlich). */
  first: number;
  last: number;
  dir: 'cresc' | 'dim';
}

export interface HairpinResult {
  dir: 'cresc' | 'dim';
  ok: boolean;
  /** Anstieg der Lautstärke über den Bereich (Velocity, aus einer Ausgleichsgeraden). */
  rise: number;
}

/** Mindest-Änderung der Velocity über ein Crescendo/Diminuendo. */
export const HAIRPIN_MIN_RISE = 15;

/** Steigung über eine Ausgleichsgerade: Wert am Ende minus Wert am Anfang. */
export function trendRise(values: number[]): number {
  const n = values.length;
  if (n < 2) return 0;
  const mx = (n - 1) / 2;
  const my = values.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let den = 0;
  values.forEach((v, i) => {
    num += (i - mx) * (v - my);
    den += (i - mx) ** 2;
  });
  return (num / den) * (n - 1);
}

export interface Evenness {
  /** Streuung der Lautstärke (Standardabweichung der Velocity). */
  velocitySd: number;
  /** Streuung des Timings (Standardabweichung der Abweichungen in ms). */
  timingSd: number;
  rating: 'sehr gleichmäßig' | 'gleichmäßig' | 'noch ungleichmäßig';
}

function sd(xs: number[]): number {
  if (xs.length < 2) return 0;
  const m = xs.reduce((a, b) => a + b, 0) / xs.length;
  return Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / (xs.length - 1));
}

/** Wie gleichmäßig wurden die getroffenen Noten gespielt (Lautstärke und Timing)? */
export function evenness(ev: RhythmEvaluation, played: PlayedNote[]): Evenness | null {
  const hit = ev.grades.filter((g) => g.playedIndex !== undefined && g.deltaMs !== undefined);
  if (hit.length < 4) return null;
  const velocitySd = sd(hit.map((g) => played[g.playedIndex!].velocity ?? 64));
  const timingSd = sd(hit.map((g) => g.deltaMs!));
  const rating = velocitySd <= 7 && timingSd <= 30 ? 'sehr gleichmäßig' : velocitySd <= 12 && timingSd <= 50 ? 'gleichmäßig' : 'noch ungleichmäßig';
  return { velocitySd, timingSd, rating };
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
  hairpins: Hairpin[] = [],
): RhythmEvaluation {
  const win = windows(expected, o.maxWindowMs);
  const used = new Set<number>();
  // 1. Durchgang: passende Tasten zuordnen (zuerst die nächstgelegenen)
  const matched: (Grade | null)[] = expected.map(() => null);
  const pairs: { i: number; j: number; d: number }[] = [];
  expected.forEach((e, i) =>
    played.forEach((p, j) => {
      if (e.note !== null && p.note !== e.note) return;
      if (e.note === null && e.pcs && !e.pcs.includes(p.note % 12)) return;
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
  // Anschlagsart (erst wenn alles gespielt ist – dafür braucht es das Loslassen)
  if (now === Infinity) {
    expected.forEach((e, i) => {
      const g = grades[i];
      if (!e.art || g.playedIndex === undefined) return;
      const p = played[g.playedIndex];
      if (p.offTime === undefined) return;
      if (e.art === 'staccato') {
        const limit = Math.max(120, (e.durationMs ?? 500) * 0.6);
        g.articulation = p.offTime - p.time <= limit ? 'ok' : 'zu-lang';
      } else {
        // Legato: bis zum nächsten (späteren) Ton gehalten – etwas Überlappung ist richtig
        const next = expected.findIndex((x, k) => k > i && x.time > e.time + 1);
        if (next < 0) return;
        const gn = grades[next];
        const nextOn = gn.playedIndex !== undefined ? played[gn.playedIndex].time : expected[next].time;
        g.articulation = p.offTime >= nextOn - 40 ? 'ok' : 'abgesetzt';
      }
      if (g.articulation !== 'ok') g.score *= 0.6;
    });
  }
  const hairpinResults: HairpinResult[] =
    now === Infinity
      ? hairpins.map((h) => {
          const vels = grades
            .slice(h.first, h.last + 1)
            .filter((g) => g.playedIndex !== undefined)
            .map((g) => played[g.playedIndex!].velocity ?? 64);
          const rise = trendRise(vels);
          const ok = vels.length >= 3 && (h.dir === 'cresc' ? rise >= HAIRPIN_MIN_RISE : rise <= -HAIRPIN_MIN_RISE);
          return { dir: h.dir, ok, rise };
        })
      : [];
  const articulationMisses = grades.filter((g) => g.articulation && g.articulation !== 'ok').length;
  const pedal = pedalCheck && now === Infinity ? evaluatePedal(pedalCheck.marks, pedalCheck.events, pedalCheck.windowMs) : [];
  const n = (expected.length + pedal.length + hairpinResults.length) || 1;
  const raw =
    (grades.reduce((s, g) => s + g.score, 0) + pedal.filter((x) => x === 'ok').length + hairpinResults.filter((h) => h.ok).length) / n;
  const score = Math.max(0, raw - (extras.length * 0.5) / n);
  const deltas = grades.filter((g) => g.deltaMs !== undefined).map((g) => g.deltaMs!);
  const meanDeltaMs = deltas.length ? deltas.reduce((a, b) => a + b, 0) / deltas.length : null;
  const dynamicMisses = grades.filter((g) => g.dynamic && g.dynamic !== 'ok').length;
  return { grades, extras, score, counts, meanDeltaMs, dynamicMisses, pedal, articulationMisses, hairpins: hairpinResults };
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
  const hp = ev.hairpins.find((h) => !h.ok);
  if (hp) return hp.dir === 'cresc' ? 'Crescendo: Ton für Ton etwas kräftiger – der letzte deutlich lauter als der erste.' : 'Diminuendo: Ton für Ton zarter werden, bis ganz leise.';
  if (ev.articulationMisses >= 2) {
    const short = ev.grades.filter((g) => g.articulation === 'abgesetzt').length;
    return short * 2 >= ev.articulationMisses
      ? 'Legato: Die Taste erst loslassen, wenn der nächste Finger schon unten ist.'
      : 'Staccato: Taste nur kurz antippen und sofort loslassen – wie auf einer heißen Herdplatte.';
  }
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

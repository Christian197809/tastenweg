import { noteName } from '../midi/notes';
import type { Lesson, RhythmNote, Step } from '../content/types';

/**
 * Gezielt üben: schwierige Übergänge (von Note a nach Note b) sammeln –
 * aus falschen Tönen, Zögern und verpassten Noten – und daraus kurze
 * Übungen erzeugen.
 */

export type Transitions = Record<string, number>;

export const transitionKey = (from: number, to: number) => `${from}>${to}`;

export function parseTransition(key: string): [number, number] | null {
  const m = /^(\d+)>(\d+)$/.exec(key);
  return m ? [Number(m[1]), Number(m[2])] : null;
}

export function addTransitions(t: Transitions, add: [number, number][], weight = 1): Transitions {
  const out = { ...t };
  for (const [a, b] of add) {
    if (a === b) continue;
    const k = transitionKey(a, b);
    out[k] = (out[k] ?? 0) + weight;
  }
  return out;
}

/** Erfolgreiches Üben baut die Gewichte langsam wieder ab. */
export function decayTransitions(t: Transitions, played: [number, number][]): Transitions {
  const out = { ...t };
  for (const [a, b] of played) {
    const k = transitionKey(a, b);
    if (out[k] !== undefined) {
      out[k] = Math.max(0, out[k] - 0.5);
      if (out[k] === 0) delete out[k];
    }
  }
  return out;
}

/**
 * Zögern im Wartemodus: Abstände zwischen zwei richtigen Tönen.
 * Ein Abstand gilt als Zögern, wenn er deutlich länger ist als die übrigen.
 */
export function hesitations(gaps: number[], minMs = 1500, factor = 2.5): number[] {
  if (gaps.length < 3) return gaps.map((g, i) => (g > minMs * 1.5 ? i : -1)).filter((i) => i >= 0);
  const sorted = [...gaps].sort((a, b) => a - b);
  const median = sorted[Math.floor(sorted.length / 2)];
  const limit = Math.max(minMs, median * factor);
  return gaps.map((g, i) => (g > limit ? i : -1)).filter((i) => i >= 0);
}

/** Die schwierigsten Übergänge (nur nahe Töne, die eine Hand greifen kann). */
export function topTransitions(t: Transitions, count = 3, minWeight = 2): [number, number][] {
  return Object.entries(t)
    .filter(([, w]) => w >= minWeight)
    .sort((a, b) => b[1] - a[1])
    .map(([k]) => parseTransition(k))
    .filter((x): x is [number, number] => !!x && Math.abs(x[0] - x[1]) <= 9)
    .slice(0, count);
}

const R = (note: number, beat: number, duration: number): RhythmNote => ({ note, beat, duration, hand: note < 60 ? 'links' : 'rechts' });

/** Übung für einen Übergang: langsam hin und her, dann mit Nachbarton davor und danach. */
export function transitionDrill(a: number, b: number): RhythmNote[] {
  const step = b > a ? 1 : -1;
  const before = a - step * (Math.abs(b - a) >= 2 ? 2 : 1);
  const after = b + step * (Math.abs(b - a) >= 2 ? 2 : 1);
  const seq = [a, b, a, b, a, b, a, b, before, a, b, after, b, a, b, b];
  const notes = seq.map((n, i) => R(n, i, 1));
  notes[notes.length - 1].duration = 1;
  return notes;
}

/** Gezielte Übung als Lektion (für Tagesübung und „Gezielt üben“). */
export function drillLesson(t: Transitions, id: string): Lesson | null {
  const top = topTransitions(t);
  if (!top.length) return null;
  const steps: Step[] = [
    {
      kind: 'info',
      title: 'Deine Knackpunkte',
      text: `Hier hast du zuletzt öfter gezögert oder danebengegriffen: ${top.map(([a, b]) => `${noteName(a)} → ${noteName(b)}`).join(', ')}. Erst langsam hin und her, dann mit Nachbartönen.`,
    },
  ];
  for (const [a, b] of top) {
    const low = Math.min(a, b) - 4;
    const high = Math.max(a, b) + 4;
    steps.push({
      kind: 'rhythm',
      instruction: `${noteName(a)} → ${noteName(b)}: langsam und sicher.`,
      bpm: 60,
      notes: transitionDrill(a, b),
      view: { low, high },
    });
  }
  return { id, title: 'Gezielt üben', summary: 'Deine schwierigsten Übergänge', minutes: 3, steps };
}

/** Übergänge aus einer Rhythmus-Auswertung: vor jeder verpassten/falschen Note. */
export function transitionsFromGrades(notes: RhythmNote[], ok: boolean[]): { bad: [number, number][]; good: [number, number][] } {
  const bad: [number, number][] = [];
  const good: [number, number][] = [];
  for (let i = 1; i < notes.length; i++) {
    const a = notes[i - 1];
    const b = notes[i];
    if (a.note === null || b.note === null || a.hand !== b.hand || b.beat - a.beat > 2) continue;
    (ok[i] ? good : bad).push([a.note, b.note]);
  }
  return { bad, good };
}

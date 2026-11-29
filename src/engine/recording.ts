/**
 * Aufnahmen: Folge von MIDI-Ereignissen mit Zeit relativ zum Start (ms).
 */

export type RecEvent =
  | { t: number; type: 'on'; note: number; velocity: number }
  | { t: number; type: 'off'; note: number }
  | { t: number; type: 'pedal'; value: number };

export interface Recording {
  id: string;
  title: string;
  createdAt: string;
  durationMs: number;
  events: RecEvent[];
  /** Herkunft, z. B. „lied:ode:rechts“ – für den Vergleich mit der Vorlage. */
  source?: string;
  /** Vorlage (erwartete Noten) in ms, falls aus einer Übung aufgenommen. */
  template?: RollNote[];
}

export interface RollNote {
  note: number;
  time: number;
  duration: number;
  velocity?: number;
}

/** Note-On/Off zu Noten mit Dauer zusammenführen. Offene Töne enden bei `end`. */
export function pairNotes(events: RecEvent[], end?: number): RollNote[] {
  const open = new Map<number, { time: number; velocity: number }[]>();
  const out: RollNote[] = [];
  const sorted = [...events].sort((a, b) => a.t - b.t);
  const last = end ?? (sorted.length ? sorted[sorted.length - 1].t : 0);
  for (const e of sorted) {
    if (e.type === 'on') {
      const list = open.get(e.note) ?? [];
      list.push({ time: e.t, velocity: e.velocity });
      open.set(e.note, list);
    } else if (e.type === 'off') {
      const list = open.get(e.note);
      const start = list?.shift();
      if (start) out.push({ note: e.note, time: start.time, duration: Math.max(30, e.t - start.time), velocity: start.velocity });
    }
  }
  for (const [note, list] of open) for (const s of list) out.push({ note, time: s.time, duration: Math.max(30, last - s.time), velocity: s.velocity });
  return out.sort((a, b) => a.time - b.time || a.note - b.note);
}

/** Ereignisse auf den ersten Ton verschieben (Stille am Anfang abschneiden). */
export function trimStart(events: RecEvent[], keepMs = 300): RecEvent[] {
  const first = events.find((e) => e.type === 'on');
  if (!first) return events;
  const shift = Math.max(0, first.t - keepMs);
  return events.filter((e) => e.t >= shift || e.type === 'pedal').map((e) => ({ ...e, t: Math.max(0, e.t - shift) }));
}

export function recordingDuration(events: RecEvent[]): number {
  return events.reduce((m, e) => Math.max(m, e.t), 0);
}

export function noteCount(events: RecEvent[]): number {
  return events.filter((e) => e.type === 'on').length;
}

export function formatDuration(ms: number): string {
  const s = Math.round(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export type CompareState = 'genau' | 'knapp' | 'falsch' | 'neutral';

/** Gespielte Töne mit der Vorlage abgleichen: gleiche Taste in der Nähe = genau/knapp, sonst falsch. */
export function compareToTemplate(notes: RollNote[], template?: RollNote[]): (RollNote & { state: CompareState })[] {
  if (!template) return notes.map((n) => ({ ...n, state: 'neutral' }));
  const used = new Set<number>();
  return notes.map((n) => {
    let best = -1;
    let bestD = Infinity;
    template.forEach((x, i) => {
      if (used.has(i) || x.note !== n.note) return;
      const d = Math.abs(x.time - n.time);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    });
    if (best >= 0 && bestD <= 180) {
      used.add(best);
      return { ...n, state: bestD <= 90 ? 'genau' : 'knapp' };
    }
    return { ...n, state: 'falsch' };
  });
}

/**
 * Datenformat der Lerninhalte. Neue Lektionen/Kapitel: einfach in
 * src/content/chapterN.ts ergänzen und in src/content/index.ts eintragen.
 * Noten werden lesbar mit n('C4'), n('Fis3') usw. angegeben (MIDI 60 = C4).
 */

import type { KeySig } from '../midi/spelling';
export type { KeySig };

export type Hand = 'rechts' | 'links';
export type Finger = 1 | 2 | 3 | 4 | 5;

export interface NoteSpec {
  note: number;
  finger?: Finger;
  hand?: Hand;
}

/** Ausschnitt der Klaviatur, der angezeigt wird. */
export interface KeyboardView {
  low: number;
  high: number;
  /** Zusätzlich markierte Tasten (z. B. „hier liegt der Daumen“). */
  marked?: number[];
  /** Fingernummern über Tasten (Note → Finger). */
  fingers?: Record<number, Finger>;
}

export type Illustration = 'sitzen' | 'handhaltung' | 'fingernummern' | 'notenwerte';

/** Note im Rhythmusmodus: Start und Länge in Schlägen. note = null: beliebige Taste. */
export interface RhythmNote {
  note: number | null;
  beat: number;
  duration: number;
  finger?: Finger;
  hand?: Hand;
  /** Verlangte Lautstärke: p (leise), mf (mittel), f (laut). */
  dyn?: 'p' | 'mf' | 'f';
  /** Nach diesem Ton das Haltepedal wechseln (hoch und wieder runter). */
  pedal?: 'wechsel';
  /** Anschlagsart: gebunden (legato) oder kurz (staccato). */
  art?: 'legato' | 'staccato';
  /** Statt einer festen Taste: jede Taste dieser Tonklassen zählt (z. B. Akkord in beliebiger Lage). */
  pcs?: number[];
}

export type Accept = { notes: number[] } | { pitchClasses: number[] } | { any: true };

export type Step =
  | {
      kind: 'info';
      title: string;
      text: string;
      illustration?: Illustration;
      view?: KeyboardView;
    }
  | {
      kind: 'quiz';
      question: string;
      options: string[];
      answer: number;
      explain?: string;
      /** Noten, die zur Frage angezeigt werden (z. B. ein Intervall). */
      notes?: number[];
      clef?: 'treble' | 'bass';
      key?: KeySig;
      /** Noten gleichzeitig zeigen/spielen (Akkord) statt nacheinander. */
      chord?: boolean;
      /** Knopf „Anhören“ anbieten; bei hideNotes nur hören, nicht sehen (Gehörbildung). */
      playable?: boolean;
      hideNotes?: boolean;
    }
  | {
      kind: 'find';
      instruction: string;
      accept: Accept;
      /** Wie viele verschiedene Treffer nötig sind. */
      count: number;
      /** Was als „verschieden“ zählt: einzelne Taste (Standard) oder Oktave (z. B. Gruppen). */
      distinctBy?: 'note' | 'octave';
      hint?: string;
      view?: KeyboardView;
      /** Gefundene Treffer auf der Klaviatur stehen lassen (Standard: ja). */
      showFound?: boolean;
    }
  | {
      kind: 'play';
      instruction: string;
      notes: NoteSpec[];
      view?: KeyboardView;
      /** Tempo fürs Vorspielen. */
      demoBpm?: number;
      /** Notennamen der Folge anzeigen (Standard: ja). */
      showNames?: boolean;
      /** Immer als Notenschrift zeigen (Blattspiel). */
      notation?: boolean;
      key?: KeySig;
      preferFlats?: boolean;
    }
  | {
      /** Anschlag kalibrieren: ganz leise und ganz laut spielen. */
      kind: 'dynamics-calibration';
      instruction: string;
    }
  | {
      /** Haltepedal kennenlernen: mehrmals ganz drücken und loslassen. */
      kind: 'pedal-press';
      instruction: string;
      count: number;
    }
  | {
      kind: 'read';
      instruction: string;
      /** Noten, aus denen zufällig gewählt wird. */
      pool: number[];
      count: number;
      clef?: 'treble' | 'bass';
      view?: KeyboardView;
      key?: KeySig;
      preferFlats?: boolean;
    }
  | {
      kind: 'rhythm';
      instruction: string;
      /** Grundtempo (100 %). */
      bpm: number;
      beatsPerBar?: number;
      /** Takte zum Einzählen (Standard: 1). */
      countInBars?: number;
      notes: RhythmNote[];
      view?: KeyboardView;
      notation?: boolean;
      /** Diese Noten spielt die App dazu (Begleitmodus), sie werden nicht bewertet. */
      accompaniment?: RhythmNote[];
      /** Gleichmäßigkeit (Lautstärke/Timing) auswerten. */
      even?: boolean;
      /** Lautstärkeverläufe: von Schlag bis Schlag (einschließlich) lauter oder leiser werden. */
      hairpins?: { from: number; to: number; dir: 'cresc' | 'dim' }[];
      key?: KeySig;
      preferFlats?: boolean;
      /** Auftakt: so viele Schläge vor dem ersten vollen Takt (Schlag 0 = Beginn des Auftakts). */
      pickup?: number;
      /** Akkordsymbole je Takt anzeigen (Begleiten nach Symbolen). */
      chordChart?: string[];
      /** Keine fallenden Noten/Notenschrift – nur die Akkordsymbole lesen. */
      hideNotes?: boolean;
    };

export interface Lesson {
  id: string;
  title: string;
  summary: string;
  minutes: number;
  steps: Step[];
}

export interface Chapter {
  id: string;
  number: number;
  title: string;
  summary: string;
  lessons: Lesson[];
  /** Noch nicht verfügbar (wird in einem späteren Meilenstein gefüllt). */
  comingSoon?: boolean;
}

// -----------------------------------------------------------------------------
// Hilfen zum Schreiben von Inhalten

const PC: Record<string, number> = {
  C: 0, Cis: 1, Des: 1, D: 2, Dis: 3, Es: 3, E: 4, F: 5, Fis: 6, Ges: 6,
  G: 7, Gis: 8, As: 8, A: 9, Ais: 10, B: 10, H: 11,
};

/** Deutscher Notenname → MIDI-Nummer, z. B. n('C4') = 60, n('Fis3') = 54, n('H0') = 23. */
export function n(name: string): number {
  const m = /^([A-H][a-z]*)(-?\d)$/.exec(name);
  if (!m || PC[m[1]] === undefined) throw new Error(`Unbekannter Notenname: ${name}`);
  return (Number(m[2]) + 1) * 12 + PC[m[1]];
}

/** Folge mit Fingersatz: seq('rechts', 'C4 D4 E4', [1, 2, 3]). */
export function seq(hand: Hand, names: string, fingers?: Finger[]): NoteSpec[] {
  return names
    .trim()
    .split(/\s+/)
    .map((name, i) => ({ note: n(name), finger: fingers?.[i], hand }));
}

export function view(low: string, high: string, extra: Partial<KeyboardView> = {}): KeyboardView {
  return { low: n(low), high: n(high), ...extra };
}

/**
 * Rhythmus mit Notenwerten in Schlägen: rhythm('rechts', 'G4:1 E4:1 E4:2', [5, 3, 3]).
 * „P:1“ ist eine Pause von einem Schlag, „X:1“ eine beliebige Taste (Tippübung).
 * Zusätze: „C4:1@p“ (leise), „@mf“, „@f“ (laut), „@ped“ (danach Pedal wechseln),
 * „@leg“ (gebunden), „@st“ (staccato).
 */
export function rhythm(hand: Hand, spec: string, fingers?: Finger[]): RhythmNote[] {
  let beat = 0;
  let fi = 0;
  const out: RhythmNote[] = [];
  for (const raw of spec.trim().split(/\s+/)) {
    const [token, ...marks] = raw.split('@');
    const [name, len] = token.split(':');
    const duration = Number(len ?? 1);
    if (!(duration > 0)) throw new Error(`Ungültiger Notenwert: ${token}`);
    if (name !== 'P') {
      const note: RhythmNote = { note: name === 'X' ? null : n(name), beat, duration, finger: fingers?.[fi], hand };
      for (const m of marks) {
        if (m === 'p' || m === 'mf' || m === 'f') note.dyn = m;
        else if (m === 'ped') note.pedal = 'wechsel';
        else if (m === 'leg') note.art = 'legato';
        else if (m === 'st') note.art = 'staccato';
        else throw new Error(`Unbekannter Zusatz: @${m}`);
      }
      out.push(note);
      fi++;
    }
    beat += duration;
  }
  return out;
}

/** Tippübung: Notenwerte in Schlägen, jede Taste zählt. taps('1 1 2') */
export function taps(spec: string): RhythmNote[] {
  return rhythm('rechts', spec.trim().split(/\s+/).map((d) => `X:${d}`).join(' '));
}

// -----------------------------------------------------------------------------
// Lieder

export interface SongSection {
  name: string;
  /** Beginn und Ende in Schlägen. */
  from: number;
  to: number;
}

export interface Song {
  id: string;
  title: string;
  /** Herkunft (alle Lieder sind gemeinfrei). */
  origin: string;
  bpm: number;
  beatsPerBar: number;
  right: RhythmNote[];
  left: RhythmNote[];
  sections: SongSection[];
  /** Schwierigkeit 1 (leicht) bis 4. */
  level?: number;
  category?: 'Kinderlieder' | 'Weihnachten' | 'Klassik' | 'Feiern' | 'Eigene';
  key?: KeySig;
  pickup?: number;
  /** Akkordsymbole je Takt, z. B. ["C", "G C", "F"] – für Begleitmuster und Begleiten nach Symbolen. */
  chords?: string[];
  /** Eigene Lieder: der eingegebene Text (zum Bearbeiten im Editor). */
  source?: { melody: string; chords: string; fingers: string };
}

export type HandChoice = 'rechts' | 'links' | 'beide';

/** Noten eines Abschnitts, auf Schlag 0 verschoben. */
export function sliceNotes(notes: RhythmNote[], from: number, to: number): RhythmNote[] {
  return notes.filter((x) => x.beat >= from - 1e-6 && x.beat < to - 1e-6).map((x) => ({ ...x, beat: x.beat - from }));
}

/**
 * Teilt ein Lied für eine Übung auf: was der Spieler spielt und was die App
 * (im Begleitmodus) dazu spielt.
 */
export function songParts(song: Song, hand: HandChoice, accompany: boolean, from = 0, to = Infinity) {
  const end = Math.min(to, songLength(song));
  const r = sliceNotes(song.right, from, end);
  const l = sliceNotes(song.left, from, end);
  if (hand === 'beide') return { notes: [...r, ...l].sort((a, b) => a.beat - b.beat), accompaniment: [] as RhythmNote[] };
  const mine = hand === 'rechts' ? r : l;
  const other = hand === 'rechts' ? l : r;
  return { notes: mine, accompaniment: accompany ? other : [] };
}

export function songLength(song: Song): number {
  const all = [...song.right, ...song.left];
  return Math.max(...all.map((x) => x.beat + x.duration));
}

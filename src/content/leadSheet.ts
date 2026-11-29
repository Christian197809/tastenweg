import { chordSpans, generateLeftHand, parseChordLine, type Pattern } from '../engine/accompaniment';
import { rhythm, type Finger, type KeySig, type Song, type SongSection } from './types';

/**
 * Lied als „Lead Sheet“: Melodie (rechte Hand) + Akkordsymbole je Takt.
 * Die linke Hand wird aus den Akkorden erzeugt.
 */
export interface LeadSheet {
  id: string;
  title: string;
  origin: string;
  bpm: number;
  beatsPerBar: number;
  level: number;
  category: Song['category'];
  melody: string;
  fingers?: Finger[];
  /** „C | G | C G | …“ – Takte ab dem ersten vollen Takt (nach einem Auftakt). */
  chords: string;
  key?: KeySig;
  pickup?: number;
  sections?: SongSection[];
  pattern?: Pattern;
}

export function fromLeadSheet(ls: LeadSheet): Song {
  const right = rhythm('rechts', ls.melody, ls.fingers);
  const bars = parseChordLine(ls.chords);
  const pickup = ls.pickup ?? 0;
  const pattern = ls.pattern ?? (ls.level <= 1 ? 'basston' : ls.beatsPerBar === 3 ? 'walzer' : 'basston');
  const left = generateLeftHand(chordSpans(bars, ls.beatsPerBar, pickup), pattern, ls.beatsPerBar);
  const end = pickup + bars.length * ls.beatsPerBar;
  return {
    id: ls.id,
    title: ls.title,
    origin: ls.origin,
    bpm: ls.bpm,
    beatsPerBar: ls.beatsPerBar,
    right,
    left,
    sections: ls.sections ?? [{ name: 'Ganzes Lied', from: 0, to: end }],
    level: ls.level,
    category: ls.category,
    key: ls.key,
    pickup,
    chords: bars.map((b) => b.join(' ')),
  };
}

/** Linke Hand eines Lieds in einem anderen Muster (nur bei Liedern mit Akkordsymbolen). */
export function withPattern(song: Song, pattern: Pattern | 'original'): Song {
  if (pattern === 'original' || !song.chords) return song;
  const left = generateLeftHand(chordSpans(song.chords.map((c) => c.split(' ')), song.beatsPerBar, song.pickup ?? 0), pattern, song.beatsPerBar);
  return { ...song, left };
}

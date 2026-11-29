/**
 * Notenschreibung: welche Stammnote mit welchem Vorzeichen eine MIDI-Note in
 * einer Tonart bekommt, und ob im Takt ein Vorzeichen gesetzt werden muss.
 */

export type KeySig = 'C' | 'G' | 'D' | 'F' | 'Bb' | 'Am' | 'Em' | 'Dm';
export type Acc = '#' | 'b' | '';

export interface Spelled {
  /** Stammton in VexFlow-Schreibweise (c d e f g a b). */
  letter: string;
  acc: Acc;
  octave: number;
}

const SHARP_SPELL: [string, Acc][] = [
  ['c', ''], ['c', '#'], ['d', ''], ['d', '#'], ['e', ''], ['f', ''], ['f', '#'], ['g', ''], ['g', '#'], ['a', ''], ['a', '#'], ['b', ''],
];
const FLAT_SPELL: [string, Acc][] = [
  ['c', ''], ['d', 'b'], ['d', ''], ['e', 'b'], ['e', ''], ['f', ''], ['g', 'b'], ['g', ''], ['a', 'b'], ['a', ''], ['b', 'b'], ['b', ''],
];

const KEY_ACCS: Record<KeySig, Record<string, Acc>> = {
  C: {},
  Am: {},
  G: { f: '#' },
  Em: { f: '#' },
  D: { f: '#', c: '#' },
  F: { b: 'b' },
  Dm: { b: 'b' },
  Bb: { b: 'b', e: 'b' },
};

export function usesFlats(key: KeySig, preferFlats = false): boolean {
  return preferFlats || key === 'F' || key === 'Bb' || key === 'Dm';
}

export function spell(note: number, key: KeySig = 'C', preferFlats = false): Spelled {
  const [letter, acc] = (usesFlats(key, preferFlats) ? FLAT_SPELL : SHARP_SPELL)[note % 12];
  // Ces/His kommen in diesen Tonarten nicht vor – Oktave folgt der MIDI-Note
  return { letter, acc, octave: Math.floor(note / 12) - 1 };
}

/** Vorzeichen, das vor die Note muss: '#', 'b', 'n' (Auflösungszeichen) oder null. */
export function accidentalFor(s: Spelled, key: KeySig = 'C'): '#' | 'b' | 'n' | null {
  const inKey = KEY_ACCS[key][s.letter] ?? '';
  if (s.acc === inKey) return null;
  if (s.acc === '') return 'n';
  return s.acc;
}

/** Deutscher Name passend zur Schreibweise: Fis, B, Es, As, Des … */
export function germanName(note: number, key: KeySig = 'C', preferFlats = false): string {
  const s = spell(note, key, preferFlats);
  const base: Record<string, string> = { c: 'C', d: 'D', e: 'E', f: 'F', g: 'G', a: 'A', b: 'H' };
  let name: string;
  if (s.acc === '#') name = `${base[s.letter]}is`;
  else if (s.acc === 'b') name = s.letter === 'b' ? 'B' : s.letter === 'e' ? 'Es' : s.letter === 'a' ? 'As' : `${base[s.letter]}es`;
  else name = base[s.letter];
  return `${name}${s.octave}`;
}

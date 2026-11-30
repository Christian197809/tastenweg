import { transposeChord } from '../engine/accompaniment';
import type { KeySig, Song } from './types';

/** Dur-/Moll-Tonarten, die die Notenschrift mit Vorzeichen darstellt. */
const MAJOR: (KeySig | null)[] = ['C', null, 'D', null, null, 'F', null, 'G', null, null, 'Bb', null];
const MINOR: (KeySig | null)[] = [null, null, 'Dm', null, 'Em', null, null, null, null, 'Am', null, null];
const KEY_ROOT: Record<KeySig, number> = { C: 0, G: 7, D: 2, F: 5, Bb: 10, Am: 9, Em: 4, Dm: 2 };
const KEY_NAMES = ['C', 'Des', 'D', 'Es', 'E', 'F', 'Fis', 'G', 'As', 'A', 'B', 'H'];

export function transposedKey(key: KeySig | undefined, semis: number): { keySig: KeySig; name: string; preferFlats: boolean } {
  const k = key ?? 'C';
  const minor = k.endsWith('m');
  const root = (((KEY_ROOT[k] + semis) % 12) + 12) % 12;
  const sig = (minor ? MINOR : MAJOR)[root];
  const flatRoots = [1, 3, 5, 8, 10];
  return { keySig: sig ?? (minor ? 'Am' : 'C'), name: `${KEY_NAMES[root]}${minor ? '-Moll' : '-Dur'}`, preferFlats: flatRoots.includes(root) };
}

/** Lied um Halbtöne verschieben: Noten, Tonart und Akkordsymbole. */
export function transposeSong(song: Song, semis: number): Song {
  if (!semis) return song;
  const t = transposedKey(song.key, semis);
  const shift = (n: number | null) => (n === null ? null : n + semis);
  return {
    ...song,
    right: song.right.map((x) => ({ ...x, note: shift(x.note) })),
    left: song.left.map((x) => ({ ...x, note: shift(x.note) })),
    key: t.keySig,
    chords: song.chords?.map((bar) => bar.split(' ').map((c) => transposeChord(c, semis, t.preferFlats)).join(' ')),
  };
}

import { describe, expect, it } from 'vitest';
import { transposedKey, transposeSong } from './transpose';
import { findSong } from './songs';

describe('Transponieren', () => {
  it('berechnet die neue Tonart', () => {
    expect(transposedKey('C', 7)).toMatchObject({ keySig: 'G', name: 'G-Dur' });
    expect(transposedKey('C', 5)).toMatchObject({ keySig: 'F', name: 'F-Dur' });
    expect(transposedKey('C', 3)).toMatchObject({ name: 'Es-Dur', preferFlats: true });
    expect(transposedKey('Am', 5)).toMatchObject({ keySig: 'Dm' });
  });
  it('verschiebt Noten und Akkorde', () => {
    const s = findSong('mary')!;
    const t = transposeSong(s, 7);
    expect(t.right[0].note).toBe(s.right[0].note! + 7);
    expect(t.chords![0]).toBe('G');
    expect(t.key).toBe('G');
    expect(transposeSong(s, 0)).toBe(s);
  });
});

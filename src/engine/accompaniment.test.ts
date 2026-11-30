import { describe, expect, it } from 'vitest';
import { bassNote, chordSpans, chordTargets, chordVoicing, generateLeftHand, parseChord, parseChordLine } from './accompaniment';

describe('Akkordsymbole', () => {
  it('liest deutsche Symbole', () => {
    expect(parseChord('C').pcs).toEqual([0, 4, 7]);
    expect(parseChord('Am')).toMatchObject({ root: 9, minor: true, pcs: [9, 0, 4] });
    expect(parseChord('G7').pcs).toEqual([7, 11, 2, 5]);
    expect(parseChord('B').root).toBe(10);
    expect(parseChord('H').root).toBe(11);
    expect(parseChord('Fis').root).toBe(6);
    expect(() => parseChord('X9')).toThrow();
  });

  it('wählt Bass und enge Lage für die linke Hand', () => {
    expect(bassNote(parseChord('C'))).toBe(48);
    expect(bassNote(parseChord('G'))).toBe(43);
    const v = chordVoicing(parseChord('F'));
    expect(v.map((x) => x % 12).sort((a, b) => a - b)).toEqual([0, 5, 9]);
    expect(Math.max(...v) - Math.min(...v)).toBeLessThanOrEqual(9);
  });

  it('verteilt Takte auf Akkorde', () => {
    const spans = chordSpans(parseChordLine('C | G C | F'), 4);
    expect(spans.map((s) => [s.chord.symbol, s.beat, s.duration])).toEqual([
      ['C', 0, 4],
      ['G', 4, 2],
      ['C', 6, 2],
      ['F', 8, 4],
    ]);
  });

  it('erzeugt Muster in voller Länge', () => {
    const spans = chordSpans(parseChordLine('C | G'), 4);
    for (const p of ['basston', 'akkord', 'pop', 'arpeggio'] as const) {
      const lh = generateLeftHand(spans, p, 4);
      const end = Math.max(...lh.map((x) => x.beat + x.duration));
      expect(end).toBe(8);
      expect(lh.every((x) => x.hand === 'links' && x.note! >= 41 && x.note! <= 62)).toBe(true);
    }
    const waltz = generateLeftHand(chordSpans(parseChordLine('C'), 3), 'walzer', 3);
    expect(waltz.filter((x) => x.beat === 0)).toHaveLength(1);
    expect(waltz.filter((x) => x.beat === 1)).toHaveLength(3);
  });

  it('Ziele nach Tonklassen', () => {
    const t = chordTargets(chordSpans(parseChordLine('C | G'), 4), 'akkord');
    expect(t).toHaveLength(6);
    expect(t.every((x) => x.note === null && x.pcs!.length === 1)).toBe(true);
  });
});

import { transposeChord } from './accompaniment';

describe('Septakkorde und Transponieren', () => {
  it('kennt maj7 und m7', () => {
    expect(parseChord('Cmaj7').pcs).toEqual([0, 4, 7, 11]);
    expect(parseChord('Dm7')).toMatchObject({ minor: true, pcs: [2, 5, 9, 0] });
  });
  it('verschiebt Akkordsymbole', () => {
    expect(transposeChord('G7', 2)).toBe('A7');
    expect(transposeChord('C', -2, true)).toBe('B');
    expect(transposeChord('Am', 3)).toBe('C' + 'm');
    expect(transposeChord('F', 1)).toBe('Fis');
    expect(transposeChord('F', 1, true)).toBe('Ges');
  });
});

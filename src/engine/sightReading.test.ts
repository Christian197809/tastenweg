import { describe, expect, it } from 'vitest';
import { dateSeed, generateSightReading, seededRandom } from './sightReading';

describe('Blattspiel-Generator', () => {
  for (const level of [1, 2, 3]) {
    it(`Stufe ${level}: volle Takte, endet auf dem Grundton, bleibt in der Position`, () => {
      for (let seed = 1; seed < 40; seed++) {
        const p = generateSightReading(level, seededRandom(seed));
        const rh = p.notes.filter((x) => x.hand === 'rechts');
        const end = Math.max(...rh.map((x) => x.beat + x.duration));
        expect(end).toBe(level === 1 ? 16 : 32);
        // keine Melodienote über den Taktstrich
        for (const x of rh) expect(Math.floor(x.beat / 4 + 1e-9)).toBe(Math.floor((x.beat + x.duration - 1e-6) / 4));
        const tonic = { C: 60, G: 67, F: 65 }[p.key as 'C' | 'G' | 'F'];
        expect(rh[rh.length - 1].note).toBe(tonic);
        expect(new Set(rh.map((x) => x.finger)).size).toBeLessThanOrEqual(5);
        if (level === 3) expect(p.notes.some((x) => x.hand === 'links')).toBe(true);
        else expect(p.notes.every((x) => x.hand === 'rechts')).toBe(true);
      }
    });
  }

  it('gleicher Tag → gleiches Stück', () => {
    const a = generateSightReading(2, seededRandom(dateSeed('2026-11-30')));
    const b = generateSightReading(2, seededRandom(dateSeed('2026-11-30')));
    expect(a.notes).toEqual(b.notes);
  });
});

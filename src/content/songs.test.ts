import { describe, expect, it } from 'vitest';
import { songs } from './songs';
import { songLength, songParts } from './types';

describe('Lieder', () => {
  for (const song of songs) {
    it(`${song.title}: Takte sind voll, Hände gleich lang, Lage spielbar`, () => {
      const pickup = song.pickup ?? 0;
      const len = songLength(song);
      expect((len - pickup) % song.beatsPerBar).toBe(0);
      const endR = Math.max(...song.right.map((x) => x.beat + x.duration));
      const endL = Math.max(...song.left.map((x) => x.beat + x.duration));
      expect(endR).toBe(endL);
      for (const x of song.right) {
        // Keine Melodienote über einen Taktstrich (einfachere Notenschrift)
        const bar = Math.floor((x.beat - pickup) / song.beatsPerBar + 1e-9);
        expect(x.beat + x.duration).toBeLessThanOrEqual(pickup + (bar + 1) * song.beatsPerBar + 1e-9);
        expect(x.note!).toBeGreaterThanOrEqual(55);
        expect(x.note!).toBeLessThanOrEqual(79);
      }
      expect(song.left.every((x) => x.note! >= 41 && x.note! <= 64)).toBe(true);
      if (song.chords) expect(song.chords.length * song.beatsPerBar + pickup).toBe(len);
      for (const sec of song.sections) expect(sec.to).toBeLessThanOrEqual(len);
      expect(song.level).toBeGreaterThanOrEqual(1);
    });
  }

  it('teilt Hände und Begleitung auf', () => {
    const s = songs[0];
    const r = songParts(s, 'rechts', true, 0, 8);
    expect(r.notes.every((x) => x.hand === 'rechts')).toBe(true);
    expect(r.accompaniment.every((x) => x.hand === 'links')).toBe(true);
    expect(r.accompaniment).toHaveLength(2);
    expect(songParts(s, 'rechts', false).accompaniment).toHaveLength(0);
    const both = songParts(s, 'beide', true, 24, 40);
    expect(both.notes[0].beat).toBe(0);
    expect(both.accompaniment).toHaveLength(0);
  });
});

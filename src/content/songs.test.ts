import { describe, expect, it } from 'vitest';
import { songs } from './songs';
import { songLength, songParts } from './types';

describe('Lieder', () => {
  for (const song of songs) {
    it(`${song.title}: Takte sind voll, Fingersatz vollständig, Hände gleich lang`, () => {
      const len = songLength(song);
      expect(len % song.beatsPerBar).toBe(0);
      const endR = Math.max(...song.right.map((x) => x.beat + x.duration));
      const endL = Math.max(...song.left.map((x) => x.beat + x.duration));
      expect(endR).toBe(endL);
      for (const x of [...song.right, ...song.left]) {
        expect(x.finger).toBeDefined();
        // Keine Note über einen Taktstrich hinweg (einfachere Notenschrift)
        const bar = Math.floor(x.beat / song.beatsPerBar + 1e-9);
        expect(x.beat + x.duration).toBeLessThanOrEqual((bar + 1) * song.beatsPerBar + 1e-9);
      }
      for (const sec of song.sections) {
        expect(sec.from % song.beatsPerBar).toBe(0);
        expect(sec.to).toBeLessThanOrEqual(len);
      }
      // Rechte Hand bleibt in C–A, linke Hand in C–G (C-Position)
      expect(song.right.every((x) => x.note! >= 60 && x.note! <= 69)).toBe(true);
      expect(song.left.every((x) => x.note! >= 48 && x.note! <= 55)).toBe(true);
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

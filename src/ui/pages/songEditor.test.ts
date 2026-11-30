import { describe, expect, it } from 'vitest';
import { buildSong } from './SongEditor';

const base = { title: 'Test', bpb: 4, bpm: 90, key: 'C' as const, pickup: 0, melody: '', chords: '', fingers: '' };

describe('Lied-Editor', () => {
  it('baut ein Lied aus Melodie und Akkorden', () => {
    const r = buildSong({ ...base, melody: 'C4 D4 E4 F4 G4:4', chords: 'C | G' }, 'eigen-1');
    expect(r.error).toBeNull();
    expect(r.song!.right).toHaveLength(5);
    expect(r.song!.left.length).toBeGreaterThan(0);
    expect(r.song!.source!.chords).toBe('C | G');
  });
  it('erklärt unvollständige Takte und falsche Akkordzahl', () => {
    expect(buildSong({ ...base, melody: 'C4 D4 E4' }, 'x').error).toContain('fehlen noch 1 Schläge');
    expect(buildSong({ ...base, melody: 'C4:4 D4:4', chords: 'C' }, 'x').error).toContain('2 Takte');
    expect(buildSong({ ...base, melody: 'X9 C4' }, 'x').error).toBeTruthy();
    expect(buildSong({ ...base, melody: 'C4:4', fingers: '7' }, 'x').error).toContain('Fingersatz');
  });
  it('ohne Akkorde keine linke Hand', () => {
    const r = buildSong({ ...base, melody: 'C4:4' }, 'x');
    expect(r.song!.left).toEqual([]);
    expect(r.song!.chords).toBeUndefined();
  });
});

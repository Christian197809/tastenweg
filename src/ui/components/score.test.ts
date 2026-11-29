import { describe, expect, it } from 'vitest';
import { splitDuration, toMeasures } from './Score';

describe('Takte der Notenschrift', () => {
  it('zerlegt Dauern in darstellbare Notenwerte', () => {
    expect(splitDuration(2.5)).toEqual([2, 0.5]);
    expect(splitDuration(3)).toEqual([3]);
    expect(splitDuration(1.75)).toEqual([1.5, 0.25]);
  });

  it('teilt Noten über den Taktstrich mit Haltebogen', () => {
    const m = toMeasures([{ note: 60, beat: 0, duration: 3 }, { note: 62, beat: 3, duration: 2 }, { note: 64, beat: 5, duration: 3 }], 4, 8);
    expect(m).toHaveLength(2);
    expect(m[0].map((x) => x.beats)).toEqual([3, 1]);
    expect(m[0][1]).toMatchObject({ kind: 'note', tie: true });
    expect(m[1][0]).toMatchObject({ kind: 'note', beats: 1, tie: false });
  });

  it('Auftakt: erster Takt ist kürzer', () => {
    const m = toMeasures([{ note: 55, beat: 0, duration: 1 }, { note: 60, beat: 1, duration: 4 }], 4, 5, 1);
    expect(m[0].map((x) => x.beats)).toEqual([1]);
    expect(m[1].map((x) => x.beats)).toEqual([4]);
  });

  it('3/4-Takt mit Pausen', () => {
    const m = toMeasures([{ note: 60, beat: 1, duration: 2 }], 3, 3);
    expect(m[0].map((x) => x.kind)).toEqual(['rest', 'note']);
  });
});

describe('Akkorde', () => {
  it('fasst gleichzeitige Noten zu einem Akkord zusammen', () => {
    const m = toMeasures(
      [
        { note: 60, beat: 0, duration: 4 },
        { note: 64, beat: 0, duration: 4 },
        { note: 67, beat: 0, duration: 4 },
      ],
      4,
      4,
    );
    expect(m).toHaveLength(1);
    expect(m[0]).toHaveLength(1);
    expect((m[0][0] as { chord: unknown[] }).chord).toHaveLength(3);
  });
});

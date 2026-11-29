import { describe, expect, it } from 'vitest';
import { BEGINNER, beatsToMs, evaluateRhythm, rhythmTip, RHYTHM_PASS, type TimedNote } from './rhythm';

const beat = 1000; // 60 BPM
const exp = (notes: (number | null)[]): TimedNote[] => notes.map((note, i) => ({ note, time: i * beat }));

describe('Rhythmus-Bewertung', () => {
  it('rechnet Schläge in ms um', () => {
    expect(beatsToMs(1, 60)).toBe(1000);
    expect(beatsToMs(0.5, 120)).toBe(250);
  });

  it('wertet genaue Anschläge als genau', () => {
    const ev = evaluateRhythm(exp([60, 62, 64]), [
      { note: 60, time: 10 },
      { note: 62, time: 1000 - 40 },
      { note: 64, time: 2000 + 85 },
    ]);
    expect(ev.counts.genau).toBe(3);
    expect(ev.score).toBe(1);
  });

  it('unterscheidet zu früh und zu spät', () => {
    const ev = evaluateRhythm(exp([60, 60]), [
      { note: 60, time: -150 },
      { note: 60, time: 1000 + 300 },
    ]);
    expect(ev.grades[0].kind).toBe('frueh');
    expect(ev.grades[0].score).toBe(0.7);
    expect(ev.grades[1].kind).toBe('spaet');
    expect(ev.grades[1].score).toBe(0.3);
    expect(ev.meanDeltaMs).toBe(75);
  });

  it('erkennt verpasste Noten und falsche Tasten', () => {
    const ev = evaluateRhythm(exp([60, 62, 64]), [
      { note: 60, time: 0 },
      { note: 65, time: 1010 },
    ]);
    expect(ev.grades.map((g) => g.kind)).toEqual(['genau', 'falsche-taste', 'verpasst']);
    expect(ev.score).toBeCloseTo(1 / 3);
  });

  it('zieht für zusätzliche Töne ab', () => {
    const ev = evaluateRhythm(exp([60, 60]), [
      { note: 60, time: 0 },
      { note: 60, time: 500 },
      { note: 60, time: 1000 },
    ]);
    expect(ev.counts.genau).toBe(2);
    expect(ev.extras).toEqual([1]);
    expect(ev.score).toBeCloseTo(0.75);
  });

  it('Tippübungen akzeptieren jede Taste', () => {
    const ev = evaluateRhythm(exp([null, null]), [
      { note: 30, time: 20 },
      { note: 90, time: 980 },
    ]);
    expect(ev.counts.genau).toBe(2);
  });

  it('noch nicht fällige Noten sind offen, nicht verpasst', () => {
    const ev = evaluateRhythm(exp([60, 62, 64]), [{ note: 60, time: 0 }], BEGINNER, 1100);
    expect(ev.grades.map((g) => g.kind)).toEqual(['genau', 'offen', 'offen']);
    const later = evaluateRhythm(exp([60, 62, 64]), [{ note: 60, time: 0 }], BEGINNER, 1400);
    expect(later.grades[1].kind).toBe('verpasst');
  });

  it('Fenster wird bei schnellen Noten kleiner (Achtel)', () => {
    const fast: TimedNote[] = [
      { note: 60, time: 0 },
      { note: 60, time: 250 },
    ];
    const ev = evaluateRhythm(fast, [{ note: 60, time: 240 }]);
    expect(ev.grades[0].kind).toBe('verpasst');
    expect(ev.grades[1].kind).toBe('genau');
  });

  it('gibt passende Tipps', () => {
    expect(rhythmTip(evaluateRhythm(exp([60]), [{ note: 60, time: 0 }]))).toBe('Perfekt im Takt!');
    const early = evaluateRhythm(exp([60, 60, 60]), [0, 1000, 2000].map((t) => ({ note: 60, time: t - 120 })));
    expect(early.score).toBeGreaterThanOrEqual(RHYTHM_PASS);
    expect(rhythmTip(early)).toContain('voraus');
  });
});

describe('Beide Hände gleichzeitig', () => {
  it('bewertet gleichzeitige Noten unabhängig voneinander', () => {
    const both: TimedNote[] = [
      { note: 48, time: 0 },
      { note: 60, time: 0 },
      { note: 62, time: 1000 },
    ];
    const ev = evaluateRhythm(both, [
      { note: 60, time: 15 },
      { note: 48, time: 40 },
      { note: 62, time: 990 },
    ]);
    expect(ev.counts.genau).toBe(3);
    expect(ev.extras).toHaveLength(0);
  });

  it('fehlt eine Hand, ist nur deren Note verpasst', () => {
    const ev = evaluateRhythm(
      [
        { note: 48, time: 0 },
        { note: 60, time: 0 },
      ],
      [{ note: 60, time: 0 }],
    );
    expect(ev.grades.map((g) => g.kind)).toEqual(['verpasst', 'genau']);
  });
});

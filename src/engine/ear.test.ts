import { describe, expect, it } from 'vitest';
import { ECHO_POOL, fitRatio, intervalQuestion, majorMinorQuestion, makeMotif } from './ear';

function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1103515245 + 12345) % 2 ** 31;
    return s / 2 ** 31;
  };
}

describe('Gehörbildung', () => {
  it('Motive beginnen auf C und machen kleine Schritte', () => {
    for (let i = 0; i < 20; i++) {
      const m = makeMotif(5, seeded(i));
      expect(m).toHaveLength(5);
      expect(m[0]).toBe(60);
      for (let k = 1; k < m.length; k++) {
        expect(ECHO_POOL).toContain(m[k]);
        expect(Math.abs(ECHO_POOL.indexOf(m[k]) - ECHO_POOL.indexOf(m[k - 1]))).toBeLessThanOrEqual(2);
        expect(m[k]).not.toBe(m[k - 1]);
      }
    }
  });

  it('Intervall-Fragen passen zur Antwort', () => {
    const q = intervalQuestion(seeded(3));
    const semis: Record<string, number> = { Sekunde: 2, Terz: 4, Quarte: 5, Quinte: 7, Oktave: 12 };
    expect(q.high - q.low).toBe(semis[q.answer]);
    expect(q.options).toContain(q.answer);
  });

  it('Dur und Moll', () => {
    const r = seeded(9);
    for (let i = 0; i < 10; i++) {
      const q = majorMinorQuestion(r);
      expect(q.notes[1] - q.notes[0]).toBe(q.answer === 'Moll' ? 3 : 4);
      expect(q.notes[2] - q.notes[0]).toBe(7);
    }
  });

  it('passende Töne beim Improvisieren', () => {
    expect(fitRatio([{ note: 64, chordPcs: [] }, { note: 66, chordPcs: [] }, { note: 65, chordPcs: [5, 9, 0] }])).toBeCloseTo(2 / 3);
    expect(fitRatio([])).toBe(0);
  });
});

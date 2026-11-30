import { describe, expect, it } from 'vitest';
import { addTransitions, decayTransitions, drillLesson, hesitations, topTransitions, transitionDrill, transitionsFromGrades } from './drills';
import { rhythm } from '../content/types';

describe('Knackpunkte', () => {
  it('erkennt Zögern relativ zum eigenen Tempo', () => {
    expect(hesitations([600, 700, 650, 3000, 620])).toEqual([3]);
    expect(hesitations([2000, 2100, 2200, 2050])).toEqual([]);
    expect(hesitations([500, 4000])).toEqual([1]);
  });

  it('sammelt Übergänge und baut sie beim Üben ab', () => {
    let t = addTransitions({}, [
      [64, 65],
      [64, 65],
      [60, 67],
    ]);
    expect(t['64>65']).toBe(2);
    t = decayTransitions(t, [[64, 65]]);
    expect(t['64>65']).toBe(1.5);
    expect(topTransitions({ '64>65': 3, '60>72': 5, '62>64': 1 })).toEqual([[64, 65]]);
  });

  it('erzeugt Übungen mit Nachbartönen', () => {
    const d = transitionDrill(64, 65);
    expect(d).toHaveLength(16);
    expect(d.slice(0, 4).map((x) => x.note)).toEqual([64, 65, 64, 65]);
    expect(d.every((x) => x.hand === 'rechts')).toBe(true);
    const l = drillLesson({ '64>65': 3 }, 'drill');
    expect(l?.steps).toHaveLength(2);
    expect(drillLesson({}, 'x')).toBeNull();
  });

  it('liest Übergänge aus der Rhythmus-Auswertung', () => {
    const notes = rhythm('rechts', 'C4 D4 E4 F4');
    const r = transitionsFromGrades(notes, [true, true, false, true]);
    expect(r.bad).toEqual([[62, 64]]);
    expect(r.good).toEqual([
      [60, 62],
      [64, 65],
    ]);
  });
});

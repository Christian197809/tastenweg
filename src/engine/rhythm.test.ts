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

import { classifyVelocity, dynamicThresholds, evaluatePedal, pedalTransitions } from './rhythm';

describe('Dynamik', () => {
  const t = dynamicThresholds(30, 96);

  it('leitet Grenzen aus der Kalibrierung ab', () => {
    expect(t).toEqual({ pMax: 52, fMin: 74 });
    expect(classifyVelocity(20, t)).toBe('p');
    expect(classifyVelocity(60, t)).toBe('mf');
    expect(classifyVelocity(110, t)).toBe('f');
    // Zu kleiner Abstand wird gespreizt
    const tight = dynamicThresholds(60, 62);
    expect(tight.fMin).toBeGreaterThan(tight.pMax);
  });

  it('bewertet zu laut / zu leise und halbiert den Wert', () => {
    const ev = evaluateRhythm(
      [
        { note: 60, time: 0, dyn: 'p' },
        { note: 60, time: 1000, dyn: 'f' },
        { note: 60, time: 2000, dyn: 'p' },
      ],
      [
        { note: 60, time: 0, velocity: 30 },
        { note: 60, time: 1000, velocity: 50 },
        { note: 60, time: 2000, velocity: 100 },
      ],
      { ...BEGINNER, dynamics: t },
    );
    expect(ev.grades.map((g) => g.dynamic)).toEqual(['ok', 'zu-leise', 'zu-laut']);
    expect(ev.dynamicMisses).toBe(2);
    expect(ev.score).toBeCloseTo((1 + 0.5 + 0.5) / 3);
  });
});

describe('Pedal', () => {
  it('erkennt Zustandswechsel mit Hysterese (Halbpedal)', () => {
    const tr = pedalTransitions([
      { time: 0, value: 0 },
      { time: 10, value: 70 },
      { time: 20, value: 50 },
      { time: 30, value: 80 },
      { time: 40, value: 10 },
    ]);
    expect(tr).toEqual([
      { time: 10, down: true },
      { time: 40, down: false },
    ]);
  });

  it('Wechsel nach dem Anschlag ist richtig', () => {
    // Ton bei 0 und 2000: Pedal nach dem Ton runter, vor dem nächsten Wechsel kurz hoch
    const ev = [
      { time: 150, value: 127 },
      { time: 2100, value: 0 },
      { time: 2250, value: 127 },
    ];
    expect(evaluatePedal([0, 2000], ev, 900)).toEqual(['ok', 'ok']);
  });

  it('Wechsel vor dem Anschlag ist zu früh, kein Wechsel fehlt', () => {
    const early = [
      { time: 150, value: 127 },
      { time: 1800, value: 0 },
      { time: 1950, value: 127 },
    ];
    expect(evaluatePedal([0, 2000], early, 900)).toEqual(['ok', 'zu-frueh']);
    expect(evaluatePedal([0], [], 900)).toEqual(['fehlt']);
  });

  it('Pedal-Markierungen zählen in den Gesamtwert', () => {
    const ev = evaluateRhythm([{ note: 60, time: 0 }], [{ note: 60, time: 0 }], BEGINNER, Infinity, {
      marks: [0],
      events: [],
      windowMs: 900,
    });
    expect(ev.pedal).toEqual(['fehlt']);
    expect(ev.score).toBe(0.5);
    expect(rhythmTip(ev)).toContain('Pedal');
  });
});

import { evenness, trendRise } from './rhythm';

describe('Technik', () => {
  const four = (art: 'legato' | 'staccato') => [0, 1000, 2000, 3000].map((t) => ({ note: 60 + t / 500, time: t, art, durationMs: 1000 }));

  it('Legato: verbunden ist ok, abgesetzt nicht', () => {
    const exp = four('legato');
    const played = exp.map((e, i) => ({ note: e.note, time: e.time, offTime: i === 1 ? e.time + 600 : e.time + 1020 }));
    const ev = evaluateRhythm(exp, played);
    expect(ev.grades.map((g) => g.articulation)).toEqual(['ok', 'abgesetzt', 'ok', undefined]);
    expect(ev.articulationMisses).toBe(1);
    expect(ev.grades[1].score).toBeCloseTo(0.6);
  });

  it('Staccato: kurz ist ok, gehalten nicht', () => {
    const exp = four('staccato');
    const played = exp.map((e, i) => ({ note: e.note, time: e.time, offTime: e.time + (i === 2 ? 900 : 200) }));
    const ev = evaluateRhythm(exp, played);
    expect(ev.grades.map((g) => g.articulation)).toEqual(['ok', 'ok', 'zu-lang', 'ok']);
    expect(rhythmTip({ ...ev, articulationMisses: 2, grades: ev.grades.map((g) => ({ ...g, articulation: 'zu-lang' as const })) })).toContain('Staccato');
  });

  it('Crescendo und Diminuendo über eine Ausgleichsgerade', () => {
    expect(trendRise([40, 50, 60, 70])).toBeCloseTo(30);
    expect(trendRise([80, 60, 70, 40])).toBeLessThan(-20);
    const exp = [0, 1, 2, 3, 4].map((i) => ({ note: 60, time: i * 1000 }));
    const loud = (vs: number[]) => vs.map((v, i) => ({ note: 60, time: i * 1000, velocity: v }));
    const ok = evaluateRhythm(exp, loud([40, 50, 62, 70, 85]), BEGINNER, Infinity, undefined, [{ first: 0, last: 4, dir: 'cresc' }]);
    expect(ok.hairpins[0].ok).toBe(true);
    const flat = evaluateRhythm(exp, loud([60, 62, 60, 61, 63]), BEGINNER, Infinity, undefined, [{ first: 0, last: 4, dir: 'cresc' }]);
    expect(flat.hairpins[0].ok).toBe(false);
    expect(flat.score).toBeCloseTo(5 / 6);
    expect(rhythmTip(flat)).toContain('Crescendo');
  });

  it('Gleichmäßigkeit', () => {
    const exp = [0, 1, 2, 3, 4, 5].map((i) => ({ note: 60, time: i * 500 }));
    const even = exp.map((e, i) => ({ note: 60, time: e.time + (i % 2 ? 5 : -5), velocity: 70 + (i % 2) * 3 }));
    expect(evenness(evaluateRhythm(exp, even), even)?.rating).toBe('sehr gleichmäßig');
    const uneven = exp.map((e, i) => ({ note: 60, time: e.time + (i % 2 ? 80 : -80), velocity: i % 2 ? 40 : 100 }));
    expect(evenness(evaluateRhythm(exp, uneven), uneven)?.rating).toBe('noch ungleichmäßig');
  });
});

describe('Akkord in beliebiger Lage', () => {
  it('zählt jede Taste der verlangten Tonklassen', () => {
    const exp = [0, 4, 7].map((pc) => ({ note: null, pcs: [pc], time: 0 }));
    const ev = evaluateRhythm(exp, [
      { note: 52, time: 10 },
      { note: 55, time: 15 },
      { note: 60, time: 20 },
    ]);
    expect(ev.counts.genau).toBe(3);
    const wrong = evaluateRhythm(exp, [
      { note: 53, time: 10 },
      { note: 55, time: 15 },
      { note: 60, time: 20 },
    ]);
    expect(wrong.counts.genau).toBe(2);
  });
});

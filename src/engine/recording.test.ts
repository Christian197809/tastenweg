import { describe, expect, it } from 'vitest';
import { compareToTemplate, formatDuration, noteCount, pairNotes, recordingDuration, trimStart, type RecEvent } from './recording';

describe('Aufnahmen', () => {
  const ev: RecEvent[] = [
    { t: 1000, type: 'on', note: 60, velocity: 70 },
    { t: 1100, type: 'pedal', value: 127 },
    { t: 1500, type: 'off', note: 60 },
    { t: 1600, type: 'on', note: 64, velocity: 90 },
    { t: 1700, type: 'on', note: 60, velocity: 50 },
    { t: 2000, type: 'off', note: 60 },
  ];

  it('bildet Noten mit Dauer, auch bei überlappenden Tönen', () => {
    const notes = pairNotes(ev, 2600);
    expect(notes).toEqual([
      { note: 60, time: 1000, duration: 500, velocity: 70 },
      { note: 64, time: 1600, duration: 1000, velocity: 90 },
      { note: 60, time: 1700, duration: 300, velocity: 50 },
    ]);
  });

  it('schneidet Stille am Anfang ab', () => {
    const t = trimStart(ev, 200);
    expect(t[0]).toMatchObject({ t: 200, type: 'on' });
    expect(recordingDuration(t)).toBe(1200);
    expect(noteCount(t)).toBe(3);
  });

  it('vergleicht mit der Vorlage', () => {
    const tpl = [
      { note: 60, time: 0, duration: 500 },
      { note: 62, time: 500, duration: 500 },
    ];
    const res = compareToTemplate(
      [
        { note: 60, time: 40, duration: 400 },
        { note: 62, time: 650, duration: 400 },
        { note: 65, time: 1000, duration: 400 },
      ],
      tpl,
    );
    expect(res.map((r) => r.state)).toEqual(['genau', 'knapp', 'falsch']);
    expect(compareToTemplate([{ note: 60, time: 0, duration: 1 }])[0].state).toBe('neutral');
  });

  it('formatiert Dauer', () => {
    expect(formatDuration(65_000)).toBe('1:05');
    expect(formatDuration(400)).toBe('0:00');
  });
});

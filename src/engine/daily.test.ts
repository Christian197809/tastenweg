import { describe, expect, it } from 'vitest';
import { allLessons } from '../content';
import { defaultProgress, nextInterval, recordLessonResult, streakDays, todayKey, markDailyDone, type Progress } from '../storage/progress';
import { dueLessons, generateDailyPlan, weakPool } from './daily';

const now = new Date(2026, 10, 29, 9);

function withLessons(count: number, stars = 3, when = new Date(2026, 10, 20)): Progress {
  let p = defaultProgress();
  for (const l of allLessons.slice(0, count)) p = recordLessonResult(p, l.id, stars, stars / 3, {}, when);
  return p;
}

describe('Spaced Repetition', () => {
  it('verdoppelt bei 3 Sternen, hält bei 2, setzt sonst zurück', () => {
    expect(nextInterval(undefined, 3)).toBe(2);
    expect(nextInterval(4, 3)).toBe(8);
    expect(nextInterval(4, 2)).toBe(4);
    expect(nextInterval(8, 1)).toBe(1);
    expect(nextInterval(40, 3)).toBe(60);
  });

  it('setzt den nächsten Termin', () => {
    const p = recordLessonResult(defaultProgress(), 'k1-l1', 3, 1, {}, now);
    expect(p.lessons['k1-l1'].due).toBe('2026-12-01');
    expect(p.lessons['k1-l1'].lastStars).toBe(3);
  });

  it('findet fällige Lektionen, schwache zuerst', () => {
    let p = withLessons(4, 3, new Date(2026, 10, 1));
    p = recordLessonResult(p, allLessons[2].id, 1, 0.6, {}, new Date(2026, 10, 25));
    const due = dueLessons(p, todayKey(now));
    expect(due[0].id).toBe(allLessons[2].id);
    expect(due.length).toBe(4);
  });
});

describe('Tagesplan', () => {
  it('Neuling: Aufwärmen und erste Lektion', () => {
    const plan = generateDailyPlan(defaultProgress(), now);
    expect(plan.items.map((i) => i.kind)).toEqual(['aufwaermen', 'neu']);
    expect(plan.items[1].lessonId).toBe('k1-l1');
    expect(plan.date).toBe('2026-11-29');
  });

  it('Fortgeschritten: Wiederholung, Noten, neue Lektion, Lied – rund 15 Minuten', () => {
    const p = withLessons(30, 3, new Date(2026, 10, 1));
    const plan = generateDailyPlan(p, now);
    const kinds = plan.items.map((i) => i.kind);
    expect(kinds[0]).toBe('aufwaermen');
    expect(kinds).toContain('wiederholung');
    expect(kinds).toContain('noten');
    expect(kinds).toContain('lied');
    const minutes = plan.items.reduce((s, i) => s + i.minutes, 0);
    expect(minutes).toBeGreaterThanOrEqual(10);
    expect(minutes).toBeLessThanOrEqual(22);
  });

  it('Aufwärmen passt sich dem Stand an', () => {
    const early = generateDailyPlan(defaultProgress(), now).items[0].lesson as { steps: { kind: string }[] };
    expect(early.steps.some((s) => s.kind === 'play')).toBe(true);
    const later = generateDailyPlan(withLessons(30), now).items[0].lesson as { steps: { kind: string }[] };
    expect(later.steps.some((s) => s.kind === 'rhythm')).toBe(true);
  });

  it('markiert Bausteine als erledigt', () => {
    let p = defaultProgress();
    p = { ...p, daily: generateDailyPlan(p, now) };
    p = markDailyDone(p, (it) => it.lessonId === 'k1-l1', '2026-11-29');
    expect(p.daily!.items.find((i) => i.kind === 'neu')!.done).toBe(true);
    expect(markDailyDone(p, () => true, '2026-11-30')).toBe(p);
  });

  it('schwache Noten kommen zuerst', () => {
    const p = { ...defaultProgress(), noteMistakes: { '64': 3, '67': 5 } };
    expect(weakPool(p, [60, 62, 64, 65, 67]).slice(0, 2)).toEqual([67, 64]);
  });
});

describe('Tage in Folge', () => {
  it('zählt zusammenhängende Übungstage', () => {
    const practice = { '2026-11-29': 300, '2026-11-28': 600, '2026-11-27': 90, '2026-11-25': 900 };
    expect(streakDays(practice, now)).toBe(3);
    // Heute noch nicht geübt: Serie bis gestern zählt weiter
    expect(streakDays({ '2026-11-28': 600 }, now)).toBe(1);
    expect(streakDays({}, now)).toBe(0);
  });
});

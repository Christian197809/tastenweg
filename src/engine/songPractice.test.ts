import { describe, expect, it } from 'vitest';
import { rhythm } from '../content/types';
import { barScores, mergeBars, nextSongReview, stageReached, STAGES, weakestBar } from './songPractice';
import type { Grade } from './rhythm';

const g = (score: number): Grade => ({ kind: score === 1 ? 'genau' : 'verpasst', score });

describe('Problemstellen je Takt', () => {
  const notes = rhythm('rechts', 'C4 D4 E4 F4 G4:4');
  it('ordnet Bewertungen den Takten zu (mit Abschnitts-Versatz)', () => {
    const r = barScores(notes, [g(1), g(1), g(0), g(0), g(1)], 8, 4);
    expect(r).toEqual({ 2: 0.5, 3: 1 });
  });
  it('mischt neue Durchgänge ein und findet den schwächsten Takt', () => {
    let bars = mergeBars(undefined, { 0: 1, 1: 0.4 }, 4);
    expect(bars).toEqual([1, 0.4, null, null]);
    bars = mergeBars(bars, { 1: 0.8, 2: 0.7 }, 4);
    expect(bars[1]).toBeCloseTo(0.6);
    expect(weakestBar(bars)).toBe(1);
    expect(weakestBar([0.95, null, 1])).toBeNull();
  });
});

describe('Geführte Stufen', () => {
  it('Stufe gilt nur für das ganze Lied, passende Hand und Tempo', () => {
    expect(stageReached(0, { hand: 'rechts', wholeSong: true, tempo: 0.8, score: 0.85 })).toBe(true);
    expect(stageReached(0, { hand: 'rechts', wholeSong: false, tempo: 1, score: 1 })).toBe(false);
    expect(stageReached(0, { hand: 'links', wholeSong: true, tempo: 1, score: 1 })).toBe(false);
    expect(stageReached(3, { hand: 'beide', wholeSong: true, tempo: 0.9, score: 1 })).toBe(false);
    expect(stageReached(3, { hand: 'beide', wholeSong: true, tempo: 1, score: 0.86 })).toBe(true);
    expect(STAGES).toHaveLength(4);
  });
});

describe('Lieder wiederholen', () => {
  const add = (n: number) => `+${n}`;
  it('verlängert bei gutem Ergebnis, setzt bei schlechtem zurück', () => {
    expect(nextSongReview(undefined, 0.95, 'heute', add)).toEqual({ interval: 3, due: '+3' });
    expect(nextSongReview({ interval: 4, due: 'x' }, 0.95, 'heute', add).interval).toBe(8);
    expect(nextSongReview({ interval: 4, due: 'x' }, 0.8, 'heute', add).interval).toBe(4);
    expect(nextSongReview({ interval: 4, due: 'x' }, 0.5, 'heute', add).interval).toBe(1);
  });
});

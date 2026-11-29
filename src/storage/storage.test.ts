import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { defaultSettings, latencyFromMeasurement, normalizeSettings } from './settings';
import { addPracticeSeconds, defaultProgress, normalizeProgress, recordLessonResult, todayKey } from './progress';
import { BackupError, buildBackup, parseBackup } from './backup';
import { createStore } from './store';

describe('Einstellungen', () => {
  it('ergänzt fehlende Werte und verwirft ungültige', () => {
    const s = normalizeSettings({ soundTarget: 'lautsprecher', latencyMs: -5, controlKeys: { next: 200 } });
    expect(s.soundTarget).toBe('lautsprecher');
    expect(s.latencyMs).toBe(0);
    expect(s.controlKeys).toEqual(defaultSettings().controlKeys);
    expect(normalizeSettings('Unsinn')).toEqual(defaultSettings());
  });

  it('verrechnet nur positive Latenz (Vorauseilen ist keine Technik-Verzögerung)', () => {
    expect(latencyFromMeasurement(-37)).toBe(0);
    expect(latencyFromMeasurement(42.4)).toBe(42);
    expect(latencyFromMeasurement(900)).toBe(250);
    expect(latencyFromMeasurement(NaN)).toBe(0);
  });
});

describe('Fortschritt', () => {
  it('behält das beste Ergebnis und zählt Versuche', () => {
    let p = recordLessonResult(defaultProgress(), 'k1-l1', 3, 1, { 62: 1 });
    p = recordLessonResult(p, 'k1-l1', 1, 0.6, { 62: 2 });
    expect(p.lessons['k1-l1'].stars).toBe(3);
    expect(p.lessons['k1-l1'].bestAccuracy).toBe(1);
    expect(p.lessons['k1-l1'].attempts).toBe(2);
    expect(p.noteMistakes['62']).toBe(3);
  });

  it('summiert Übungszeit pro Tag', () => {
    const d = new Date(2026, 10, 29, 10);
    let p = addPracticeSeconds(defaultProgress(), 60, d);
    p = addPracticeSeconds(p, 30, d);
    expect(p.practice[todayKey(d)]).toBe(90);
  });

  it('repariert kaputte Daten', () => {
    const p = normalizeProgress({ lessons: { a: { stars: 7, bestAccuracy: 2 }, b: 'x' }, practice: { x: -1, y: 5 } });
    expect(p.lessons.a.stars).toBe(3);
    expect(p.lessons.a.bestAccuracy).toBe(1);
    expect(p.lessons.b).toBeUndefined();
    expect(p.practice).toEqual({ y: 5 });
  });
});

describe('Sicherung', () => {
  it('exportiert und importiert verlustfrei', () => {
    const settings = { ...defaultSettings(), setupDone: true, latencyMs: 12 };
    const progress = recordLessonResult(defaultProgress(), 'k1-l1', 2, 0.9, {});
    const text = JSON.stringify(buildBackup(settings, progress));
    const back = parseBackup(text);
    expect(back.settings).toEqual(settings);
    expect(back.progress).toEqual(progress);
  });

  it('lehnt fremde oder kaputte Dateien verständlich ab', () => {
    expect(() => parseBackup('kein json')).toThrow(BackupError);
    expect(() => parseBackup('{"app":"andere"}')).toThrow('keine Tastenweg-Sicherung');
    expect(() => parseBackup('{"app":"tastenweg","format":2}')).toThrow('neueren');
  });
});

describe('Speicher', () => {
  it('speichert in IndexedDB und lädt wieder', async () => {
    const a = createStore('test-key', () => ({ x: 1 }), (r) => r as { x: number });
    a.set({ x: 5 });
    await new Promise((r) => setTimeout(r, 20));
    const b = createStore('test-key', () => ({ x: 1 }), (r) => r as { x: number });
    await b.load();
    expect(b.get()).toEqual({ x: 5 });
  });
});

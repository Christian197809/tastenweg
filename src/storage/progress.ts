import { createStore, isObject } from './store';

export interface LessonProgress {
  stars: number; // 0–3, bestes Ergebnis
  bestAccuracy: number; // 0–1
  attempts: number;
  lastPlayed: string; // ISO-Datum
}

export interface Progress {
  lessons: Record<string, LessonProgress>;
  /** Übungszeit in Sekunden pro Tag (YYYY-MM-DD, lokale Zeit). */
  practice: Record<string, number>;
  /** Fehler pro Note (für spätere Wiederholung schwacher Stellen). */
  noteMistakes: Record<string, number>;
  /** Liederbuch: bestes Ergebnis je „liedId:hand:abschnitt“ (0–1). */
  songs: Record<string, number>;
}

export function defaultProgress(): Progress {
  return { lessons: {}, practice: {}, noteMistakes: {}, songs: {} };
}

function numRecord(raw: unknown): Record<string, number> {
  const out: Record<string, number> = {};
  if (!isObject(raw)) return out;
  for (const [k, v] of Object.entries(raw)) if (typeof v === 'number' && Number.isFinite(v) && v >= 0) out[k] = v;
  return out;
}

export function normalizeProgress(raw: unknown): Progress {
  const p = defaultProgress();
  if (!isObject(raw)) return p;
  if (isObject(raw.lessons)) {
    for (const [id, v] of Object.entries(raw.lessons)) {
      if (!isObject(v)) continue;
      p.lessons[id] = {
        stars: typeof v.stars === 'number' ? Math.max(0, Math.min(3, Math.round(v.stars))) : 0,
        bestAccuracy: typeof v.bestAccuracy === 'number' ? Math.max(0, Math.min(1, v.bestAccuracy)) : 0,
        attempts: typeof v.attempts === 'number' ? Math.max(0, Math.round(v.attempts)) : 0,
        lastPlayed: typeof v.lastPlayed === 'string' ? v.lastPlayed : new Date(0).toISOString(),
      };
    }
  }
  p.practice = numRecord(raw.practice);
  p.noteMistakes = numRecord(raw.noteMistakes);
  p.songs = Object.fromEntries(Object.entries(numRecord(raw.songs)).map(([k, v]) => [k, Math.min(1, v)]));
  return p;
}

export const progressStore = createStore<Progress>('progress', defaultProgress, normalizeProgress);

export function todayKey(d = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Ergebnis einer Lektion eintragen; das beste Ergebnis bleibt erhalten. */
export function recordLessonResult(
  p: Progress,
  lessonId: string,
  stars: number,
  accuracy: number,
  mistakes: Record<number, number>,
  now = new Date(),
): Progress {
  const prev = p.lessons[lessonId];
  const noteMistakes = { ...p.noteMistakes };
  for (const [note, n] of Object.entries(mistakes)) noteMistakes[note] = (noteMistakes[note] ?? 0) + n;
  return {
    ...p,
    noteMistakes,
    lessons: {
      ...p.lessons,
      [lessonId]: {
        stars: Math.max(prev?.stars ?? 0, stars),
        bestAccuracy: Math.max(prev?.bestAccuracy ?? 0, accuracy),
        attempts: (prev?.attempts ?? 0) + 1,
        lastPlayed: now.toISOString(),
      },
    },
  };
}

/** Notenlese-Trainer: Fehler zählen hoch, Treffer bauen sie langsam ab. */
export function adjustNoteMistake(p: Progress, note: number, correct: boolean): Progress {
  const key = String(note);
  const cur = p.noteMistakes[key] ?? 0;
  const next = correct ? Math.max(0, cur - 0.5) : cur + 1;
  return { ...p, noteMistakes: { ...p.noteMistakes, [key]: next } };
}

export function recordSongResult(p: Progress, key: string, score: number): Progress {
  return { ...p, songs: { ...p.songs, [key]: Math.max(p.songs[key] ?? 0, Math.max(0, Math.min(1, score))) } };
}

export function addPracticeSeconds(p: Progress, seconds: number, now = new Date()): Progress {
  const key = todayKey(now);
  return { ...p, practice: { ...p.practice, [key]: (p.practice[key] ?? 0) + seconds } };
}

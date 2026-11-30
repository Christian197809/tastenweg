import { createStore, isObject } from './store';

export interface LessonProgress {
  stars: number; // 0–3, bestes Ergebnis
  bestAccuracy: number; // 0–1
  attempts: number;
  lastPlayed: string; // ISO-Datum
  /** Wiederholung (Spaced Repetition): Abstand in Tagen und nächster Termin (YYYY-MM-DD). */
  interval: number;
  due: string;
  /** Sterne beim letzten Durchgang (nicht das Bestergebnis). */
  lastStars: number;
}

/** Eine Tagesübung: geplante Bausteine und was davon erledigt ist. */
export interface DailyPlan {
  date: string;
  items: DailyItem[];
}

export interface DailyItem {
  id: string;
  kind: 'aufwaermen' | 'gezielt' | 'wiederholung' | 'noten' | 'blattspiel' | 'neu' | 'lied';
  title: string;
  detail: string;
  minutes: number;
  /** Lektion aus dem Lernpfad … */
  lessonId?: string;
  /** … oder ein Lied aus dem Liederbuch … */
  songId?: string;
  /** … oder eine eigens erzeugte Übung (als Lektion gespeichert). */
  lesson?: unknown;
  done: boolean;
}

export interface Progress {
  lessons: Record<string, LessonProgress>;
  /** Übungszeit in Sekunden pro Tag (YYYY-MM-DD, lokale Zeit). */
  practice: Record<string, number>;
  /** Fehler pro Note (für spätere Wiederholung schwacher Stellen). */
  noteMistakes: Record<string, number>;
  /** Liederbuch: bestes Ergebnis je „liedId:hand:abschnitt“ (0–1). */
  songs: Record<string, number>;
  daily: DailyPlan | null;
  /** Ergebnis je Takt („liedId:hand“ → Wert 0–1 oder null = noch nicht gespielt). */
  songBars: Record<string, (number | null)[]>;
  /** Geführtes Üben: erreichte Stufe je Lied (0–4, 4 = gelernt). */
  songStage: Record<string, number>;
  /** Wiederholung gelernter Lieder. */
  songReview: Record<string, { interval: number; due: string }>;
  /** Schwierige Übergänge „von>nach“ (MIDI) mit Gewicht – für gezielte Übungen. */
  transitions: Record<string, number>;
}

export function defaultProgress(): Progress {
  return { lessons: {}, practice: {}, noteMistakes: {}, songs: {}, daily: null, songBars: {}, songStage: {}, songReview: {}, transitions: {} };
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
        interval: typeof v.interval === 'number' && v.interval >= 1 ? Math.round(v.interval) : 1,
        due: typeof v.due === 'string' ? v.due : todayKey(),
        lastStars: typeof v.lastStars === 'number' ? v.lastStars : typeof v.stars === 'number' ? v.stars : 0,
      };
    }
  }
  p.practice = numRecord(raw.practice);
  p.noteMistakes = numRecord(raw.noteMistakes);
  p.transitions = numRecord(raw.transitions);
  if (isObject(raw.daily) && typeof raw.daily.date === 'string' && Array.isArray(raw.daily.items)) {
    p.daily = {
      date: raw.daily.date,
      items: raw.daily.items.filter(isObject).map((it) => ({
        id: String(it.id),
        kind: (['aufwaermen', 'gezielt', 'wiederholung', 'noten', 'blattspiel', 'neu', 'lied'].includes(String(it.kind)) ? it.kind : 'neu') as DailyItem['kind'],
        title: String(it.title ?? ''),
        detail: String(it.detail ?? ''),
        minutes: typeof it.minutes === 'number' ? it.minutes : 3,
        lessonId: typeof it.lessonId === 'string' ? it.lessonId : undefined,
        songId: typeof it.songId === 'string' ? it.songId : undefined,
        lesson: it.lesson,
        done: it.done === true,
      })),
    };
  }
  if (isObject(raw.songBars)) {
    for (const [k, v] of Object.entries(raw.songBars)) {
      if (Array.isArray(v)) p.songBars[k] = v.map((x) => (typeof x === 'number' ? Math.max(0, Math.min(1, x)) : null));
    }
  }
  p.songStage = Object.fromEntries(Object.entries(numRecord(raw.songStage)).map(([k, v]) => [k, Math.min(4, Math.round(v))]));
  if (isObject(raw.songReview)) {
    for (const [k, v] of Object.entries(raw.songReview)) {
      if (isObject(v) && typeof v.interval === 'number' && typeof v.due === 'string') p.songReview[k] = { interval: v.interval, due: v.due };
    }
  }
  p.songs = Object.fromEntries(Object.entries(numRecord(raw.songs)).map(([k, v]) => [k, Math.min(1, v)]));
  return p;
}

export const progressStore = createStore<Progress>('progress', defaultProgress, normalizeProgress);

/**
 * Wiederholungsabstand (vereinfachtes Leitner-System):
 * 3 Sterne → Abstand verdoppeln, 2 Sterne → gleich lassen, sonst morgen wieder.
 */
export function nextInterval(prev: number | undefined, stars: number): number {
  const p = prev ?? 1;
  if (stars >= 3) return Math.min(60, Math.max(2, p * 2));
  if (stars === 2) return Math.max(1, p);
  return 1;
}

export function addDays(d: Date, days: number): string {
  const x = new Date(d);
  x.setDate(x.getDate() + days);
  return todayKey(x);
}

/** Tage in Folge mit mindestens `minSeconds` Übung (heute zählt, sobald geübt wurde). */
export function streakDays(practice: Record<string, number>, today = new Date(), minSeconds = 60): number {
  let streak = 0;
  const d = new Date(today);
  if ((practice[todayKey(d)] ?? 0) < minSeconds) d.setDate(d.getDate() - 1);
  while ((practice[todayKey(d)] ?? 0) >= minSeconds) {
    streak++;
    d.setDate(d.getDate() - 1);
  }
  return streak;
}

export function markDailyDone(p: Progress, match: (it: DailyItem) => boolean, today = todayKey()): Progress {
  if (!p.daily || p.daily.date !== today) return p;
  if (!p.daily.items.some((it) => !it.done && match(it))) return p;
  return { ...p, daily: { ...p.daily, items: p.daily.items.map((it) => (match(it) ? { ...it, done: true } : it)) } };
}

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
  const interval = nextInterval(prev?.interval, stars);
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
        interval,
        due: addDays(now, interval),
        lastStars: stars,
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

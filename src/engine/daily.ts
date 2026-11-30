import { allLessons, currentLesson } from '../content';
import { songs } from '../content/songs';
import { n, rhythm, seq, view, type Lesson, type Step } from '../content/types';
import type { DailyItem, DailyPlan, Progress } from '../storage/progress';
import { todayKey } from '../storage/progress';
import { drillLesson } from './drills';
import { dateSeed, generateSightReading, seededRandom } from './sightReading';

/**
 * Tagesübung (~15 Minuten): Aufwärmen → Wiederholung fälliger Lektionen
 * (Spaced Repetition) → Noten lesen (schwache Noten) → neue Lektion → Lied.
 */

const TARGET_MINUTES = 15;
const done = (p: Progress, id: string) => (p.lessons[id]?.stars ?? 0) >= 1;

function warmup(p: Progress, date: string): Lesson {
  const steps: Step[] = [
    {
      kind: 'info',
      title: 'Aufwärmen',
      text: 'Hände locker ausschütteln, Schultern fallen lassen. Dann fünf Finger rauf und runter – ganz entspannt.',
    },
  ];
  const rhythmKnown = done(p, 'k3-l2');
  const leftKnown = done(p, 'k2-l4');
  const bothKnown = done(p, 'k5-l2');
  if (rhythmKnown) {
    steps.push({
      kind: 'rhythm',
      instruction: 'Rechts: C D E F G F E D C – gleichmäßig im Takt.',
      bpm: 72,
      notes: rhythm('rechts', 'C4 D4 E4 F4 G4 F4 E4 D4 C4:4', [1, 2, 3, 4, 5, 4, 3, 2, 1]),
      view: view('C4', 'C5'),
    });
    if (bothKnown) {
      steps.push({
        kind: 'rhythm',
        instruction: 'Beide Hände in Gegenbewegung.',
        bpm: 66,
        notes: [
          ...rhythm('rechts', 'C4 D4 E4 F4 G4:4', [1, 2, 3, 4, 5]),
          ...rhythm('links', 'G3 F3 E3 D3 C3:4', [1, 2, 3, 4, 5]),
        ].sort((a, b) => a.beat - b.beat),
        view: view('C3', 'C5'),
      });
    } else if (leftKnown) {
      steps.push({
        kind: 'rhythm',
        instruction: 'Links: C D E F G F E D C.',
        bpm: 66,
        notes: rhythm('links', 'C3 D3 E3 F3 G3 F3 E3 D3 C3:4', [5, 4, 3, 2, 1, 2, 3, 4, 5]),
        view: view('C3', 'C4'),
      });
    }
  } else {
    steps.push({
      kind: 'play',
      instruction: 'Rechts: C D E F G F E D C.',
      notes: seq('rechts', 'C4 D4 E4 F4 G4 F4 E4 D4 C4', [1, 2, 3, 4, 5, 4, 3, 2, 1]),
      view: view('C4', 'C5'),
    });
    if (leftKnown) {
      steps.push({
        kind: 'play',
        instruction: 'Links: C D E F G F E D C.',
        notes: seq('links', 'C3 D3 E3 F3 G3 F3 E3 D3 C3', [5, 4, 3, 2, 1, 2, 3, 4, 5]),
        view: view('C3', 'C4'),
      });
    }
  }
  if (done(p, 'k9-l5')) {
    steps.push({
      kind: 'rhythm',
      instruction: 'Fingerübung: 1-3-2-4-3-5, legato und gleichmäßig.',
      bpm: 72,
      notes: rhythm('rechts', 'C4@leg E4@leg D4@leg F4@leg E4@leg G4@leg F4@leg D4@leg E4@leg C4@leg D4@leg C4', [1, 3, 2, 4, 3, 5, 4, 2, 3, 1, 2, 1]),
      view: view('C4', 'C5'),
      even: true,
    });
  }
  return { id: `heute-${date}-aufwaermen`, title: 'Aufwärmen', summary: 'Fünf Finger locker machen', minutes: 2, steps };
}

const TREBLE = 'C4 D4 E4 F4 G4 A4 H4 C5'.split(' ').map(n);
const BASS = 'C3 D3 E3 F3 G3'.split(' ').map(n);

/** Schwächste Noten zuerst, aufgefüllt mit bekannten Noten. */
export function weakPool(p: Progress, range: number[], size = 5): number[] {
  const weak = range
    .filter((x) => (p.noteMistakes[String(x)] ?? 0) > 0)
    .sort((a, b) => (p.noteMistakes[String(b)] ?? 0) - (p.noteMistakes[String(a)] ?? 0));
  const pool = [...weak.slice(0, size)];
  for (const x of range) if (pool.length < Math.max(4, size) && !pool.includes(x)) pool.push(x);
  return pool;
}

function reading(p: Progress, date: string): Lesson | null {
  if (!done(p, 'k4-l2')) return null;
  const steps: Step[] = [
    { kind: 'read', instruction: 'Violinschlüssel – deine schwierigsten Noten zuerst.', pool: weakPool(p, TREBLE), count: 8, clef: 'treble', view: view('C4', 'C5') },
  ];
  if (done(p, 'k4-l5')) {
    steps.push({ kind: 'read', instruction: 'Bassschlüssel.', pool: weakPool(p, BASS, 4), count: 6, clef: 'bass', view: view('C3', 'C4') });
  }
  return { id: `heute-${date}-noten`, title: 'Noten lesen', summary: 'Schwache Noten wiederholen', minutes: 3, steps };
}

/** Fällige Lektionen: Termin erreicht, schwächste und am längsten überfällige zuerst. */
export function dueLessons(p: Progress, today: string, exclude?: string): Lesson[] {
  return allLessons
    .filter((l) => l.id !== exclude && done(p, l.id) && (p.lessons[l.id]?.due ?? today) <= today)
    .sort((a, b) => {
      const pa = p.lessons[a.id]!;
      const pb = p.lessons[b.id]!;
      return pa.lastStars - pb.lastStars || pa.due.localeCompare(pb.due);
    });
}

function songItem(p: Progress, today: string): DailyItem | null {
  const canBoth = done(p, 'k5-l4');
  const canRight = done(p, 'k2-l3');
  if (!canRight) return null;
  // 1. Gelernte Lieder, die zur Wiederholung fällig sind
  const due = songs
    .filter((s) => (p.songStage[s.id] ?? 0) >= 4 && (p.songReview[s.id]?.due ?? today) <= today)
    .sort((a, b) => (p.songReview[a.id]?.due ?? '').localeCompare(p.songReview[b.id]?.due ?? ''))[0];
  if (due) return { id: 'lied', kind: 'lied', title: due.title, detail: 'Gelerntes Lied wiederholen – beide Hände im Tempo', minutes: 3, songId: due.id, done: false };
  // 2. Lied, das gerade Schritt für Schritt gelernt wird
  const inProgress = songs.find((s) => (p.songStage[s.id] ?? 0) > 0 && (p.songStage[s.id] ?? 0) < 4);
  if (inProgress) {
    const st = p.songStage[inProgress.id];
    return { id: 'lied', kind: 'lied', title: inProgress.title, detail: `Weiter lernen: Stufe ${st + 1} von 4`, minutes: 4, songId: inProgress.id, done: false };
  }
  const hand = canBoth ? 'beide' : 'rechts';
  const pick = [...songs].sort((a, b) => (p.songs[`${a.id}:${hand}:alle`] ?? 0) - (p.songs[`${b.id}:${hand}:alle`] ?? 0))[0];
  return {
    id: 'lied',
    kind: 'lied',
    title: pick.title,
    detail: canBoth ? 'Beide Hände – gern erst Teil 1 in Schleife' : 'Rechte Hand, die App spielt links dazu',
    minutes: 4,
    songId: pick.id,
    done: false,
  };
}

export function generateDailyPlan(p: Progress, now = new Date()): DailyPlan {
  const date = todayKey(now);
  const stars = Object.fromEntries(Object.entries(p.lessons).map(([id, l]) => [id, l.stars]));
  const items: DailyItem[] = [];

  const w = warmup(p, date);
  items.push({ id: 'aufwaermen', kind: 'aufwaermen', title: 'Aufwärmen', detail: 'Fünf Finger locker machen', minutes: 2, lesson: w, done: false });

  const drill = drillLesson(p.transitions ?? {}, `heute-${date}-gezielt`);
  if (drill) items.push({ id: 'gezielt', kind: 'gezielt', title: 'Gezielt üben', detail: 'Deine schwierigsten Übergänge', minutes: 3, lesson: drill, done: false });

  const next = currentLesson(stars);
  const isNew = (stars[next.id] ?? 0) < 1;

  const read = reading(p, date);
  if (read) items.push({ id: 'noten', kind: 'noten', title: 'Noten lesen', detail: 'Deine schwierigsten Noten', minutes: 3, lesson: read, done: false });

  if (done(p, 'k4-l4')) {
    const level = done(p, 'k13-l5') ? 3 : done(p, 'k12-l2') ? 2 : 1;
    const piece = generateSightReading(level, seededRandom(dateSeed(date)), 1);
    const lesson: Lesson = {
      id: `heute-${date}-blattspiel`,
      title: 'Blattspiel',
      summary: 'Ein neues Stück vom Blatt',
      minutes: 2,
      steps: [
        { kind: 'info', title: 'Vom Blatt', text: 'Ein Stück, das du noch nie gesehen hast. Lies es zuerst still: Tonart, Takt, höchster und tiefster Ton. Dann spiel es einmal durch – ohne anzuhalten.' },
        { kind: 'rhythm', instruction: 'Heutiges Blattspiel', bpm: piece.bpm, notes: piece.notes, key: piece.key, notation: true, view: piece.notes.some((x) => x.hand === 'links') ? { low: 41, high: 77 } : { low: 60, high: 77 } },
      ],
    };
    items.push({ id: 'blattspiel', kind: 'blattspiel', title: 'Blattspiel', detail: `Neues Stück, Stufe ${level}`, minutes: 2, lesson, done: false });
  }

  const song = songItem(p, date);
  const fixed = items.reduce((s, it) => s + it.minutes, 0) + (isNew ? next.minutes : 0) + (song?.minutes ?? 0);

  // Wiederholung füllt die restliche Zeit (höchstens 2 Lektionen)
  let budget = TARGET_MINUTES - fixed;
  for (const l of dueLessons(p, date, next.id).slice(0, 2)) {
    if (budget < 2 && items.some((it) => it.kind === 'wiederholung')) break;
    items.push({
      id: `wdh-${l.id}`,
      kind: 'wiederholung',
      title: l.title,
      detail: `zuletzt ${p.lessons[l.id]?.lastStars ?? 0} von 3 Sternen`,
      minutes: l.minutes,
      lessonId: l.id,
      done: false,
    });
    budget -= l.minutes;
  }

  if (isNew) items.push({ id: 'neu', kind: 'neu', title: next.title, detail: `Neue Lektion · ${next.summary}`, minutes: next.minutes, lessonId: next.id, done: false });
  if (song) items.push(song);

  // Reihenfolge: Aufwärmen, Wiederholung, Noten, Neu, Lied
  const order: DailyItem['kind'][] = ['aufwaermen', 'gezielt', 'wiederholung', 'noten', 'blattspiel', 'neu', 'lied'];
  items.sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind));
  return { date, items };
}

/** Übung der Tagesübung als Lektion (für die Lektions-Seite). */
export function dailyLesson(p: Progress, id: string): Lesson | null {
  const it = p.daily?.items.find((x) => (x.lesson as Lesson | undefined)?.id === id);
  return (it?.lesson as Lesson | undefined) ?? null;
}

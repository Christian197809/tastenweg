import { chapter1 } from './chapter1';
import { chapter2 } from './chapter2';
import type { Chapter, Lesson } from './types';

const soon = (number: number, title: string, summary: string): Chapter => ({
  id: `k${number}`,
  number,
  title,
  summary,
  lessons: [],
  comingSoon: true,
});

export const chapters: Chapter[] = [
  chapter1,
  chapter2,
  soon(3, 'Rhythmus', 'Grundschlag, Viertel, Halbe, Ganze – mit Metronom'),
  soon(4, 'Noten lesen', 'Vom Notennamen zum Notensystem'),
  soon(5, 'Beide Hände', 'Erst abwechselnd, dann gleichzeitig'),
  soon(6, 'Dynamik & Pedal', 'Leise, laut und das Haltepedal'),
  soon(7, 'Erste Stücke', 'Alle meine Entchen, Ode an die Freude und mehr'),
  soon(8, 'Weiter geht’s', 'Positionswechsel, Tonleiter, Akkorde'),
];

/** Alle Lektionen in Lernreihenfolge. */
export const allLessons: Lesson[] = chapters.flatMap((c) => c.lessons);

export function findLesson(id: string): { lesson: Lesson; chapter: Chapter; index: number } | null {
  for (const chapter of chapters) {
    const i = chapter.lessons.findIndex((l) => l.id === id);
    if (i >= 0) return { lesson: chapter.lessons[i], chapter, index: i };
  }
  return null;
}

export function nextLesson(id: string): Lesson | null {
  const i = allLessons.findIndex((l) => l.id === id);
  return i >= 0 ? (allLessons[i + 1] ?? null) : null;
}

/** Mindestens ein Stern in der vorigen Lektion schaltet die nächste frei. */
export function isUnlocked(id: string, stars: Record<string, number>): boolean {
  const i = allLessons.findIndex((l) => l.id === id);
  if (i <= 0) return i === 0;
  return (stars[allLessons[i - 1].id] ?? 0) >= 1;
}

/** Erste Lektion, die noch keinen Stern hat (oder die letzte). */
export function currentLesson(stars: Record<string, number>): Lesson {
  return allLessons.find((l) => (stars[l.id] ?? 0) < 1) ?? allLessons[allLessons.length - 1];
}

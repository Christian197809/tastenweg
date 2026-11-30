import { chapter1 } from './chapter1';
import { chapter2 } from './chapter2';
import { chapter3 } from './chapter3';
import { chapter4 } from './chapter4';
import { chapter5 } from './chapter5';
import { chapter6 } from './chapter6';
import { chapter7 } from './chapter7';
import { chapter8 } from './chapter8';
import { chapter9 } from './chapter9';
import { chapter10 } from './chapter10';
import { chapter11 } from './chapter11';
import { chapter12 } from './chapter12';
import { chapter13 } from './chapter13';
import { chapter14 } from './chapter14';
import { chapter15 } from './chapter15';
import { chapter16 } from './chapter16';
import { chapter17 } from './chapter17';
import type { Chapter, Lesson } from './types';

export const chapters: Chapter[] = [
  chapter1,
  chapter2,
  chapter3,
  chapter4,
  chapter5,
  chapter6,
  chapter7,
  chapter8,
  chapter9,
  chapter10,
  chapter11,
  chapter12,
  chapter13,
  chapter14,
  chapter15,
  chapter16,
  chapter17,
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

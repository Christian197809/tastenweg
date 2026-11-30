import { useEffect, useRef } from 'preact/hooks';

/** Übungszeit seit der letzten Pause (für die Pausen-Erinnerung). */
let sinceBreak = 0;
const breakSubs = new Set<(s: number) => void>();
export function secondsSinceBreak(): number {
  return sinceBreak;
}
export function setSecondsSinceBreak(s: number): void {
  sinceBreak = s;
  breakSubs.forEach((cb) => cb(sinceBreak));
}
export function onBreakCounter(cb: (s: number) => void): () => void {
  breakSubs.add(cb);
  return () => breakSubs.delete(cb);
}
import { addPracticeSeconds, progressStore } from '../storage/progress';

/**
 * Zählt Übungszeit, solange `active` ist und die Seite sichtbar ist.
 * Wird alle 30 s und beim Verlassen gespeichert.
 */
export function usePracticeTimer(active: boolean): void {
  const activeRef = useRef(active);
  activeRef.current = active;
  useEffect(() => {
    let seconds = 0;
    const flush = () => {
      if (seconds > 0) {
        const add = seconds;
        seconds = 0;
        progressStore.set((p) => addPracticeSeconds(p, add));
      }
    };
    const tick = setInterval(() => {
      if (activeRef.current && document.visibilityState === 'visible') {
        seconds += 5;
        setSecondsSinceBreak(sinceBreak + 5);
      }
      if (seconds >= 30) flush();
    }, 5000);
    return () => {
      clearInterval(tick);
      flush();
    };
  }, []);
}

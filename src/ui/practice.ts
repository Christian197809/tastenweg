import { useEffect, useRef } from 'preact/hooks';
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
      if (activeRef.current && document.visibilityState === 'visible') seconds += 5;
      if (seconds >= 30) flush();
    }, 5000);
    return () => {
      clearInterval(tick);
      flush();
    };
  }, []);
}

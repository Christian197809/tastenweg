import { useEffect, useState } from 'preact/hooks';

/**
 * Hält den Bildschirm wach, solange `active` true ist (Screen Wake Lock API).
 * Wird nach dem Zurückkehren in den Tab automatisch neu angefordert.
 * Rückgabe: ob die Sperre aktiv ist (false = Browser unterstützt es nicht).
 */
export function useWakeLock(active: boolean): boolean | null {
  const [held, setHeld] = useState<boolean | null>(null);

  useEffect(() => {
    if (!active) return;
    const wl = (navigator as Navigator & { wakeLock?: { request(t: 'screen'): Promise<WakeLockSentinel> } }).wakeLock;
    if (!wl) {
      setHeld(false);
      return;
    }
    let sentinel: WakeLockSentinel | null = null;
    let cancelled = false;
    const request = async () => {
      try {
        sentinel = await wl.request('screen');
        if (cancelled) {
          void sentinel.release();
          return;
        }
        setHeld(true);
        sentinel.addEventListener('release', () => setHeld(false));
      } catch {
        setHeld(false);
      }
    };
    const onVisible = () => {
      if (document.visibilityState === 'visible' && (!sentinel || sentinel.released)) void request();
    };
    void request();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisible);
      void sentinel?.release().catch(() => undefined);
    };
  }, [active]);

  return held;
}

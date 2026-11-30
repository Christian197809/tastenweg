import { useEffect, useState } from 'preact/hooks';
import { onBreakCounter, setSecondsSinceBreak } from '../practice';
import { useStore } from '../../storage/store';
import { settingsStore } from '../../storage/settings';

const LIMIT = 20 * 60;
const SNOOZE = 10 * 60;
const EXERCISES = [
  'Hände locker ausschütteln – wie nasse Hände trocknen.',
  'Finger weit spreizen, dann eine lockere Faust – fünfmal.',
  'Schultern dreimal nach hinten kreisen, dann fallen lassen.',
  'Handgelenke langsam in beide Richtungen kreisen.',
  'Aufstehen, kurz strecken, tief durchatmen.',
];

/** Erinnert nach 20 Minuten Üben an eine kurze Lockerungspause (gegen Verspannungen). */
export function BreakReminder() {
  const settings = useStore(settingsStore);
  const [due, setDue] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);

  useEffect(() => onBreakCounter((s) => setDue(s >= LIMIT)), []);
  useEffect(() => {
    if (countdown === null) return;
    if (countdown <= 0) {
      setCountdown(null);
      setSecondsSinceBreak(0);
      setDue(false);
      return;
    }
    const t = setTimeout(() => setCountdown((c) => (c === null ? null : c - 1)), 1000);
    return () => clearTimeout(t);
  }, [countdown]);

  if (!settings.breakReminder || (!due && countdown === null)) return null;
  const step = countdown === null ? 0 : Math.min(EXERCISES.length - 1, Math.floor((60 - countdown) / 12));

  return (
    <div class="overlay" role="dialog" aria-modal="true" aria-label="Pause">
      <div class="glass card stack-v overlay-card">
        {countdown === null ? (
          <>
            <h2 class="t-title">Zeit für eine Minute Pause</h2>
            <div class="t-body">Du übst seit 20 Minuten – super! Eine kurze Lockerung beugt Verspannungen vor, danach geht es leichter weiter.</div>
            <div class="button-row">
              <button class="btn btn-primary" onClick={() => setCountdown(60)}>
                Pause machen (1 Min.)
              </button>
              <button
                class="btn glass"
                onClick={() => {
                  setSecondsSinceBreak(LIMIT - SNOOZE);
                  setDue(false);
                }}
              >
                Später
              </button>
            </div>
          </>
        ) : (
          <>
            <h2 class="t-title num">{countdown} s</h2>
            <ol class="break-list">
              {EXERCISES.map((e, i) => (
                <li key={e} class={i === step ? 'is-current' : i < step ? 'is-done' : ''}>
                  {e}
                </li>
              ))}
            </ol>
            <button class="btn glass" onClick={() => setCountdown(0)}>
              Fertig
            </button>
          </>
        )}
      </div>
    </div>
  );
}

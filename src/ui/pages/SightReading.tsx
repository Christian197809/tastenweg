import { useMemo, useRef, useState } from 'preact/hooks';
import { generateSightReading } from '../../engine/sightReading';
import type { Step } from '../../content/types';
import { useControlAction, type ControlAction } from '../../input/inputBus';
import { profileLocalKey } from '../../storage/profiles';
import { RhythmStep } from '../components/RhythmStep';
import { fmtPercent } from '../nav';
import { usePracticeTimer } from '../practice';

const STATS_KEY = 'tw-blattspiel';

interface Stats {
  count: number;
  sumFirst: number;
}

function loadStats(): Record<string, Stats> {
  try {
    return JSON.parse(localStorage.getItem(profileLocalKey(STATS_KEY)) ?? '{}');
  } catch {
    return {};
  }
}

const LEVELS = [
  { id: 1, label: 'Stufe 1', text: 'C-Position, Viertel und Halbe, 4 Takte' },
  { id: 2, label: 'Stufe 2', text: 'Achtel, Punktierte, C- oder G-Dur, 8 Takte' },
  { id: 3, label: 'Stufe 3', text: 'Mit linker Hand, auch F-Dur' },
];

export function SightReadingPage() {
  const [level, setLevel] = useState(1);
  const [num, setNum] = useState(1);
  const [attempts, setAttempts] = useState(0);
  const [stats, setStats] = useState(loadStats);
  const actionRef = useRef<((a: ControlAction) => boolean) | null>(null);
  usePracticeTimer(true);
  useControlAction((a) => void actionRef.current?.(a), []);

  const piece = useMemo(() => generateSightReading(level, Math.random, num), [level, num]);
  const step = useMemo<Extract<Step, { kind: 'rhythm' }>>(
    () => ({
      kind: 'rhythm',
      instruction: piece.title,
      bpm: piece.bpm,
      beatsPerBar: piece.beatsPerBar,
      notes: piece.notes,
      key: piece.key,
      notation: true,
      view: piece.notes.some((x) => x.hand === 'links') ? { low: 41, high: 77 } : { low: 60, high: 77 },
    }),
    [piece],
  );

  const onResult = (score: number) => {
    if (attempts === 0) {
      const cur = stats[level] ?? { count: 0, sumFirst: 0 };
      const next = { ...stats, [level]: { count: cur.count + 1, sumFirst: cur.sumFirst + score } };
      setStats(next);
      try {
        localStorage.setItem(profileLocalKey(STATS_KEY), JSON.stringify(next));
      } catch {
        /* egal */
      }
    }
    setAttempts((a) => a + 1);
  };

  const s = stats[level];
  return (
    <>
      <div class="page-title">
        <h1>Blattspiel</h1>
        <div class="t-micro">Jedes Mal ein neues, unbekanntes Stück. Zählt wird der erste Versuch – genau wie beim echten Vom-Blatt-Spielen.</div>
      </div>
      <div class="statusbar">
        <div>
          <div class="segmented glass" role="group" aria-label="Stufe">
            {LEVELS.map((l) => (
              <button
                key={l.id}
                aria-pressed={level === l.id}
                onClick={() => {
                  setLevel(l.id);
                  setAttempts(0);
                }}
              >
                {l.label}
              </button>
            ))}
          </div>
          <span class="chip">{LEVELS.find((l) => l.id === level)!.text}</span>
        </div>
        <div>
          {s && (
            <span class="chip num">
              {s.count} Stücke · Ø erster Versuch {fmtPercent(s.sumFirst / s.count)}
            </span>
          )}
          <button
            class="btn glass"
            onClick={() => {
              setNum((n) => n + 1);
              setAttempts(0);
            }}
          >
            Neues Stück
          </button>
        </div>
      </div>
      <div class="t-micro">
        Tipp: Vor dem Start 30 Sekunden still lesen – Tonart, Takt, höchster und tiefster Ton, schwierige Rhythmen. {attempts > 0 ? `Versuch ${attempts + 1}.` : 'Erster Versuch.'}
      </div>
      <RhythmStep key={`${level}:${num}`} step={step} notation complete={false} actionRef={actionRef} onResult={onResult} recordingTitle={piece.title} />
    </>
  );
}

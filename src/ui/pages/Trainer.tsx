import { useEffect, useRef, useState } from 'preact/hooks';
import { n } from '../../content/types';
import { readTargets } from '../../engine/lessonRun';
import { noteName } from '../../midi/notes';
import { onNote, useActiveNotes, useControlAction } from '../../input/inputBus';
import { useStore } from '../../storage/store';
import { settingsStore } from '../../storage/settings';
import { adjustNoteMistake, progressStore } from '../../storage/progress';
import { Score, type Clef } from '../components/Score';
import { Keyboard } from '../components/Keyboard';
import { IconPlay, IconRepeat } from '../components/icons';
import { describeKey, fmtPercent } from '../nav';
import { usePracticeTimer } from '../practice';
import { profileLocalKey } from '../../storage/profiles';

/** Stufen des Notenlese-Trainers – vom Leichten zum Schweren. */
const LEVELS: { id: string; label: string; clef: Clef | 'beide'; notes: string }[] = [
  { id: 'v1', label: 'Violin C–G', clef: 'treble', notes: 'C4 D4 E4 F4 G4' },
  { id: 'v2', label: 'Violin C–C', clef: 'treble', notes: 'C4 D4 E4 F4 G4 A4 H4 C5' },
  { id: 'v3', label: 'Violin bis G5', clef: 'treble', notes: 'C4 D4 E4 F4 G4 A4 H4 C5 D5 E5 F5 G5' },
  { id: 'b1', label: 'Bass C–G', clef: 'bass', notes: 'C3 D3 E3 F3 G3' },
  { id: 'b2', label: 'Bass F–C', clef: 'bass', notes: 'F2 G2 A2 H2 C3 D3 E3 F3 G3 A3 H3 C4' },
  { id: 'mix', label: 'Gemischt', clef: 'beide', notes: 'C3 D3 E3 F3 G3 A3 H3 C4 D4 E4 F4 G4 A4 H4 C5' },
];
const ROUND = 20;
const BEST_KEY = 'tw-trainer-best';

type Phase = 'bereit' | 'laeuft' | 'fertig';

function loadBest(): Record<string, number> {
  try {
    return JSON.parse(localStorage.getItem(profileLocalKey(BEST_KEY)) ?? '{}');
  } catch {
    return {};
  }
}

export function TrainerPage() {
  const settings = useStore(settingsStore);
  const active = useActiveNotes();
  const [levelId, setLevelId] = useState('v1');
  const [phase, setPhase] = useState<Phase>('bereit');
  const [targets, setTargets] = useState<number[]>([]);
  const [pos, setPos] = useState(0);
  const [right, setRight] = useState(0);
  const [wrong, setWrong] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [misses, setMisses] = useState(0);
  const [showName, setShowName] = useState(false);
  const [flash, setFlash] = useState<{ ok: boolean; text: string; id: number } | null>(null);
  const [wrongKey, setWrongKey] = useState<number | null>(null);
  const [best, setBest] = useState(loadBest);
  const times = useRef<number[]>([]);
  const shownAt = useRef(0);
  usePracticeTimer(phase === 'laeuft');
  const level = LEVELS.find((l) => l.id === levelId)!;
  const pool = level.notes.split(' ').map(n);
  const target = targets[pos];
  const clef: Clef = level.clef === 'beide' ? (target !== undefined && target < 60 ? 'bass' : 'treble') : level.clef;

  const start = () => {
    const mistakes = progressStore.get().noteMistakes;
    setTargets(readTargets(pool, ROUND, Math.random, (x) => 1 + Math.min(3, (mistakes[String(x)] ?? 0) * 0.5)));
    setPos(0);
    setRight(0);
    setWrong(0);
    setStreak(0);
    setBestStreak(0);
    setMisses(0);
    setShowName(false);
    setFlash(null);
    times.current = [];
    shownAt.current = performance.now();
    setPhase('laeuft');
  };

  useEffect(() => {
    shownAt.current = performance.now();
  }, [pos]);

  useEffect(
    () =>
      onNote((e) => {
        if (e.type !== 'noteon' || phase !== 'laeuft' || target === undefined) return;
        const id = Date.now();
        if (e.note === target) {
          times.current.push(performance.now() - shownAt.current);
          progressStore.set((p) => adjustNoteMistake(p, target, misses === 0));
          setRight((r) => r + (misses === 0 ? 1 : 0));
          setStreak((s) => {
            const next = misses === 0 ? s + 1 : 0;
            setBestStreak((b) => Math.max(b, next));
            return next;
          });
          setFlash({ ok: true, text: `Richtig – ${noteName(target)}`, id });
          setMisses(0);
          setShowName(false);
          if (pos + 1 >= targets.length) finish();
          else setPos((p) => p + 1);
        } else {
          if (misses === 0) {
            setWrong((w) => w + 1);
            progressStore.set((p) => adjustNoteMistake(p, target, false));
          }
          setMisses((m) => m + 1);
          setStreak(0);
          setWrongKey(e.note);
          setTimeout(() => setWrongKey(null), 600);
          const sameName = e.note % 12 === target % 12;
          setFlash({ ok: false, text: sameName ? 'Richtiger Name, andere Oktave' : `Das war ${noteName(e.note)}`, id });
        }
      }),
    [phase, target, misses, pos, targets.length],
  );

  const finish = () => {
    setPhase('fertig');
  };

  // Bestwert speichern
  useEffect(() => {
    if (phase !== 'fertig') return;
    const score = right / ROUND;
    if (score > (best[levelId] ?? 0)) {
      const next = { ...best, [levelId]: score };
      setBest(next);
      try {
        localStorage.setItem(profileLocalKey(BEST_KEY), JSON.stringify(next));
      } catch {
        /* egal */
      }
    }
  }, [phase]);

  useControlAction(
    (a) => {
      if (a === 'next' && phase !== 'laeuft') start();
      if (a === 'repeat') start();
      if (a === 'pause' && phase === 'laeuft') setPhase('bereit');
    },
    [phase, levelId],
  );

  const avg = times.current.length ? times.current.reduce((x, y) => x + y, 0) / times.current.length / 1000 : 0;
  const low = Math.floor(Math.min(...pool) / 12) * 12;
  const high = Math.ceil((Math.max(...pool) + 1) / 12) * 12;

  return (
    <>
      <div class="page-title">
        <h1>Notenlese-Trainer</h1>
        <div class="t-micro">Note sehen, Taste spielen. Noten, die dir schwerfallen, kommen öfter dran.</div>
      </div>

      <div class="statusbar">
        <div>
          <div class="segmented glass trainer-levels" role="group" aria-label="Stufe">
            {LEVELS.map((l) => (
              <button key={l.id} aria-pressed={levelId === l.id} disabled={phase === 'laeuft'} onClick={() => setLevelId(l.id)}>
                {l.label}
              </button>
            ))}
          </div>
        </div>
        <div>
          {best[levelId] !== undefined && <span class="chip">Bestwert {fmtPercent(best[levelId])}</span>}
        </div>
      </div>

      <section class="glass card stack-v trainer-card">
        {phase === 'laeuft' && target !== undefined ? (
          <>
            <div class="card-head">
              <span class="t-micro num">
                {pos + 1} von {ROUND}
              </span>
              <span class="t-micro num">
                {right} richtig · {wrong} daneben · Serie {streak}
              </span>
            </div>
            <div class="trainer-note">
              <Score notes={[{ note: target }]} clef={clef} scale={2.6} />
            </div>
            <div class="trainer-feedback">
              {flash && (
                <span class={`chip feedback-chip ${flash.ok ? 'chip-pos' : 'chip-neg'}`} key={flash.id}>
                  {flash.text}
                </span>
              )}
              {showName && <span class="chip feedback-chip">Das ist ein {noteName(target)}</span>}
            </div>
            <div class="button-row">
              <button class="btn glass" onClick={() => setShowName(true)} disabled={showName}>
                Name zeigen
              </button>
              <button class="btn glass" onClick={() => setPhase('bereit')}>
                Beenden
              </button>
            </div>
          </>
        ) : phase === 'fertig' ? (
          <div class="stack-v">
            <h2 class="t-title">Runde geschafft</h2>
            <div class="grid-kpi">
              <div class="glass tile">
                <span class="t-caption">Auf Anhieb richtig</span>
                <span class="t-metric num">
                  {right} / {ROUND}
                </span>
                <span class="t-micro num">{fmtPercent(right / ROUND)}</span>
              </div>
              <div class="glass tile">
                <span class="t-caption">Längste Serie</span>
                <span class="t-metric num">{bestStreak}</span>
              </div>
              <div class="glass tile">
                <span class="t-caption">Ø Zeit pro Note</span>
                <span class="t-metric num">{avg.toLocaleString('de-DE', { maximumFractionDigits: 1 })} s</span>
              </div>
            </div>
            <div class="t-body">
              {right >= 18 ? 'Stark! Probier die nächste Stufe.' : right >= 12 ? 'Gut – noch eine Runde, dann sitzt es.' : 'Lass dir Zeit – Genauigkeit vor Tempo.'}
            </div>
            <div class="button-row">
              <button class="btn btn-primary" onClick={start}>
                <IconRepeat /> Nochmal
              </button>
            </div>
          </div>
        ) : (
          <div class="stack-v">
            <h2 class="t-headline">{level.label}</h2>
            <div class="trainer-note">
              <Score notes={pool.slice(0, 8).map((x) => ({ note: x }))} clef={level.clef === 'beide' ? 'treble' : level.clef} />
            </div>
            <div class="t-body">
              {ROUND} Noten. Spiel jeweils genau die Taste, die du siehst – in der richtigen Oktave. Wenn du nicht weiterweißt:
              „Name zeigen“.
            </div>
            <div class="button-row">
              <button class="btn btn-primary btn-lg" onClick={start}>
                <IconPlay /> Start
              </button>
            </div>
            {settings.controlKeysEnabled && <div class="t-micro">Am Klavier: {describeKey(settings.controlKeys.next)} = Start</div>}
          </div>
        )}
      </section>

      <Keyboard
        size="large"
        interactive
        active={active}
        low={low}
        high={high}
        wrong={wrongKey}
        marked={phase === 'laeuft' && misses >= 2 && target !== undefined ? new Set([target]) : undefined}
        labels={phase === 'laeuft' ? 'c' : settings.showAllNames ? 'white' : 'c'}
      />
    </>
  );
}

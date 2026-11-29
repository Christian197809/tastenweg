import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { Step } from '../../content/types';
import { evaluateRhythm, rhythmTip, RHYTHM_PASS, type RhythmEvaluation, type TimedNote } from '../../engine/rhythm';
import { click, clickDelayMs, stopMetronomeClicks, unlockMetronome } from '../../audio/metronome';
import { playNote, prepareOutput, stopAll } from '../../audio/output';
import { onNote, useActiveNotes, type ControlAction } from '../../input/inputBus';
import { useStore } from '../../storage/store';
import { settingsStore } from '../../storage/settings';
import { Keyboard } from './Keyboard';
import { FallingNotes, type FallingNote, type FallingState } from './FallingNotes';
import { Score, type ScoreNoteState } from './Score';
import { IconEar, IconPlay, IconRepeat } from './icons';
import { fmtPercent } from '../nav';

type RhythmStepData = Extract<Step, { kind: 'rhythm' }>;
type Phase = 'bereit' | 'laeuft' | 'auswertung' | 'demo';

const TEMPI = [0.5, 0.75, 1];

interface Props {
  step: RhythmStepData;
  /** Ergebnis eines gewerteten Durchgangs. */
  onResult: (score: number, notes: number) => void;
  /** Hier hängt die Komponente ihre Reaktion auf Steuertasten ein (true = erledigt). */
  actionRef: { current: ((a: ControlAction) => boolean) | null };
  complete: boolean;
  /** Notenschrift statt fallender Noten. */
  notation: boolean;
}

export function RhythmStep({ step, onResult, actionRef, complete, notation }: Props) {
  const settings = useStore(settingsStore);
  const active = useActiveNotes();
  const [tempo, setTempo] = useState(1);
  const [phase, setPhase] = useState<Phase>('bereit');
  const [startAt, setStartAt] = useState<number | null>(null);
  const [evaluation, setEvaluation] = useState<RhythmEvaluation | null>(null);
  const [hint, setHint] = useState<{ text: string; kind: 'pos' | 'warn' | 'neg'; id: number } | null>(null);
  const [beatLabel, setBeatLabel] = useState('');
  const played = useRef<{ note: number; time: number }[]>([]);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const phaseRef = useRef(phase);
  phaseRef.current = phase;

  const bpb = step.beatsPerBar ?? 4;
  const bpm = step.bpm * tempo;
  const beatMs = 60000 / bpm;
  const countIn = (step.countInBars ?? 1) * bpb;
  const totalBeats = Math.ceil(Math.max(...step.notes.map((x) => x.beat + x.duration)) / bpb) * bpb;

  const lowHigh = useMemo(() => {
    if (step.view) return { low: step.view.low, high: step.view.high };
    const ns = step.notes.filter((x) => x.note !== null).map((x) => x.note as number);
    if (!ns.length) return { low: 48, high: 72 };
    return { low: Math.min(...ns) - 2, high: Math.max(...ns) + 2 };
  }, [step]);

  const expectedRef = useRef<TimedNote[]>([]);

  const clearTimers = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };

  const stop = (to: Phase = 'bereit') => {
    clearTimers();
    stopAll();
    stopMetronomeClicks();
    setPhase(to);
    setBeatLabel('');
  };

  useEffect(() => () => stop(), []);
  // Neuer Schritt: zurücksetzen
  useEffect(() => {
    stop();
    setEvaluation(null);
    setStartAt(null);
    setHint(null);
  }, [step]);

  const start = async (demo: boolean) => {
    stop();
    unlockMetronome();
    if (demo) await prepareOutput().catch(() => undefined);
    const t0 = performance.now() + 350;
    const begin = t0 + countIn * beatMs;
    const delay = clickDelayMs();
    expectedRef.current = step.notes.map((x) => ({ note: x.note, time: x.beat * beatMs + delay }));
    played.current = [];
    for (let b = -countIn; b < totalBeats; b++) click(begin + b * beatMs, ((b % bpb) + bpb) % bpb === 0);
    if (demo) {
      for (const x of step.notes) {
        playNote(x.note ?? 72, { at: begin + x.beat * beatMs, durationMs: x.duration * beatMs * 0.9, velocity: x.note === null ? 50 : 80 });
      }
    }
    // Zähler fürs Einzählen
    for (let b = -countIn; b < 0; b++) {
      const label = String(b + countIn + 1);
      timers.current.push(setTimeout(() => setBeatLabel(label), begin + b * beatMs + delay - performance.now()));
    }
    timers.current.push(setTimeout(() => setBeatLabel(''), begin + delay - performance.now()));
    timers.current.push(
      setTimeout(() => {
        if (demo) {
          setPhase('bereit');
          return;
        }
        const ev = evaluateRhythm(expectedRef.current, played.current);
        setEvaluation(ev);
        setPhase('auswertung');
        onResult(ev.score, step.notes.length);
      }, begin + totalBeats * beatMs + 450 - performance.now()),
    );
    setEvaluation(null);
    setHint(null);
    setStartAt(begin);
    setPhase(demo ? 'demo' : 'laeuft');
  };

  // Gespielte Noten sammeln und sofort einordnen
  useEffect(
    () =>
      onNote((e) => {
        if (e.type !== 'noteon' || phaseRef.current !== 'laeuft' || startAt === null) return;
        played.current.push({ note: e.note, time: e.time - startAt });
        const idx = played.current.length - 1;
        const ev = evaluateRhythm(expectedRef.current, played.current, undefined, performance.now() - startAt);
        setEvaluation(ev);
        const g = ev.grades.find((x) => x.playedIndex === idx);
        const id = Date.now();
        if (!g) setHint({ text: 'Extra-Ton', kind: 'warn', id });
        else if (g.kind === 'genau') setHint({ text: 'Genau!', kind: 'pos', id });
        else if (g.kind === 'frueh') setHint({ text: 'Etwas zu früh', kind: 'warn', id });
        else if (g.kind === 'spaet') setHint({ text: 'Etwas zu spät', kind: 'warn', id });
        else if (g.kind === 'falsche-taste') setHint({ text: 'Andere Taste', kind: 'neg', id });
      }),
    [startAt],
  );

  // Verpasste Noten während des Spiels rot färben
  useEffect(() => {
    if (phase !== 'laeuft' || startAt === null) return;
    const t = setInterval(() => setEvaluation(evaluateRhythm(expectedRef.current, played.current, undefined, performance.now() - startAt)), 150);
    return () => clearInterval(t);
  }, [phase, startAt]);

  // Steuertasten
  actionRef.current = (a) => {
    const p = phaseRef.current;
    if (a === 'pause') {
      if (p === 'laeuft' || p === 'demo') stop();
      return false; // Lektion zeigt zusätzlich die Pause
    }
    if (a === 'repeat') {
      void start(false);
      return true;
    }
    if (a === 'next') {
      if (p === 'laeuft' || p === 'demo') return true;
      if (complete && (p === 'auswertung' || p === 'bereit')) return false; // weiter zum nächsten Schritt
      void start(false);
      return true;
    }
    return false;
  };

  const fallingNotes: FallingNote[] = step.notes.map((x, i) => {
    const g = evaluation?.grades[i];
    let state: FallingState = 'offen';
    if (g && phase !== 'demo') {
      if (g.kind === 'genau') state = 'genau';
      else if (g.kind === 'frueh' || g.kind === 'spaet') state = 'knapp';
      else if (g.kind === 'verpasst' || g.kind === 'falsche-taste') state = 'falsch';
    }
    return { note: x.note, time: x.beat * beatMs, durationMs: x.duration * beatMs, finger: settings.showFingers ? x.finger : undefined, state };
  });

  // Nächste Taste(n) markieren
  const [nowMs, setNowMs] = useState(0);
  useEffect(() => {
    if ((phase !== 'laeuft' && phase !== 'demo') || startAt === null) return;
    const t = setInterval(() => setNowMs(performance.now() - startAt), 60);
    return () => clearInterval(t);
  }, [phase, startAt]);
  const upcoming = new Set<number>();
  const fingers: Record<number, number> = {};
  const running = phase === 'laeuft' || phase === 'demo';
  step.notes.forEach((x, i) => {
    if (x.note === null) return;
    const t = x.beat * beatMs;
    const graded = evaluation?.grades[i] && evaluation.grades[i].kind !== 'offen';
    const soon = running ? t - nowMs < beatMs * 0.9 && t - nowMs > -beatMs * 0.4 : i === 0;
    if (soon && !graded) {
      upcoming.add(x.note);
      if (x.finger && settings.showFingers) fingers[x.note] = x.finger;
    }
  });

  const passed = evaluation ? evaluation.score >= RHYTHM_PASS : false;

  return (
    <div class="stack-v rhythm-step">
      <div class="rhythm-stage">
        {notation && step.notes.every((x) => x.note !== null) && (
          <div class="glass card score-card">
            <Score
              beatsPerBar={bpb}
              notes={step.notes.map((x, i) => {
                const st = fallingNotes[i].state;
                const t = x.beat * beatMs;
                const isCurrent = running && st === 'offen' && t - nowMs < beatMs * 0.9 && t - nowMs > -beatMs * 0.5;
                const state: ScoreNoteState = st === 'genau' || st === 'knapp' ? 'done' : st === 'falsch' ? 'wrong' : isCurrent ? 'current' : 'normal';
                return { note: x.note as number, duration: x.duration, beat: x.beat, state };
              })}
            />
          </div>
        )}
        {(!notation || step.notes.some((x) => x.note === null)) && settings.showFallingNotes && (
          <FallingNotes
            notes={fallingNotes}
            low={lowHigh.low}
            high={lowHigh.high}
            startAt={running ? startAt : null}
            previewMs={phase === 'auswertung' ? totalBeats * beatMs * 0.25 : -countIn * beatMs * 0.5}
            beatMs={beatMs}
            beatsPerBar={bpb}
          />
        )}
        {beatLabel && (
          <div class="count-in" aria-live="assertive">
            {beatLabel}
          </div>
        )}
        {hint && running && phase === 'laeuft' && (
          <div class={`rhythm-hint chip chip-${hint.kind}`} key={hint.id}>
            {hint.text}
          </div>
        )}
      </div>
      <Keyboard
        size="large"
        interactive
        active={active}
        low={lowHigh.low}
        high={lowHigh.high}
        marked={upcoming}
        fingers={fingers}
        labels={settings.showAllNames ? 'white' : 'c'}
      />

      {phase === 'auswertung' && evaluation && (
        <div class="rhythm-result stack-v">
          <div class="statusbar">
            <div>
              <span class={`chip ${passed ? 'chip-pos' : 'chip-warn'}`}>
                {passed ? 'Bestanden' : 'Noch nicht bestanden'} · {fmtPercent(evaluation.score)}
              </span>
              <span class="chip chip-pos">{evaluation.counts.genau} genau</span>
              <span class="chip chip-warn">{evaluation.counts.frueh + evaluation.counts.spaet} knapp</span>
              <span class="chip chip-neg">{evaluation.counts.verpasst + evaluation.counts['falsche-taste']} daneben</span>
            </div>
          </div>
          <div class="t-body">{rhythmTip(evaluation)}</div>
        </div>
      )}

      <div class="lesson-controls">
        <div class="button-row">
          <div class="segmented glass" role="group" aria-label="Tempo">
            {TEMPI.map((t) => (
              <button key={t} aria-pressed={tempo === t} disabled={running} onClick={() => setTempo(t)}>
                {Math.round(t * 100)} %
              </button>
            ))}
          </div>
          <span class="t-micro num">{Math.round(bpm)} BPM</span>
          <button class="btn glass" onClick={() => void start(true)} disabled={running}>
            <IconEar /> Vorspielen
          </button>
        </div>
        {running ? (
          <button class="btn glass" onClick={() => stop()}>
            Stopp
          </button>
        ) : (
          <button class={`btn ${complete ? 'glass' : 'btn-primary'}`} onClick={() => void start(false)}>
            {phase === 'auswertung' ? <IconRepeat /> : <IconPlay />} {phase === 'auswertung' ? 'Nochmal' : 'Start'}
          </button>
        )}
      </div>
    </div>
  );
}

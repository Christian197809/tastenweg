import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { RhythmNote, Step } from '../../content/types';
import type { JSX } from 'preact';
import {
  BEGINNER,
  DEFAULT_THRESHOLDS,
  dynamicThresholds,
  evaluateRhythm,
  rhythmTip,
  RHYTHM_PASS,
  type PedalEvent,
  type Hairpin,
  evenness as computeEvenness,
  type RhythmEvaluation,
  type RhythmOptions,
  type TimedNote,
} from '../../engine/rhythm';
import { click, clickDelayMs, stopMetronomeClicks, unlockMetronome } from '../../audio/metronome';
import { playNote, prepareOutput, stopAll } from '../../audio/output';
import { onNote, onPedal, useActiveNotes, type ControlAction } from '../../input/inputBus';
import { useStore } from '../../storage/store';
import { settingsStore } from '../../storage/settings';
import { Keyboard } from './Keyboard';
import { FallingNotes, type FallingNote, type FallingState } from './FallingNotes';
import { Score, type ScoreNoteState } from './Score';
import { PianoRoll } from './PianoRoll';
import { hiddenNotes } from '../../engine/songPractice';
import { compareToTemplate, pairNotes, recordingDuration, type RecEvent, type RollNote } from '../../engine/recording';
import { addRecording, defaultTitle, newId } from '../../storage/recordings';
import { progressStore } from '../../storage/progress';
import { addTransitions, decayTransitions, transitionsFromGrades } from '../../engine/drills';
import { playEvents, stopPlayback } from '../../audio/playback';
import { IconEar, IconPlay, IconRepeat } from './icons';
import { fmtPercent } from '../nav';

type RhythmStepData = Extract<Step, { kind: 'rhythm' }>;
type Phase = 'bereit' | 'laeuft' | 'auswertung' | 'demo';


interface Props {
  step: RhythmStepData;
  /** Ergebnis eines gewerteten Durchgangs. */
  onResult: (score: number, notes: number, ev: RhythmEvaluation, tempo: number) => void;
  /** Hier hängt die Komponente ihre Reaktion auf Steuertasten ein (true = erledigt). */
  actionRef: { current: ((a: ControlAction) => boolean) | null };
  complete: boolean;
  /** Notenschrift statt fallender Noten. */
  notation: boolean;
  /** Begleitung, die die App spielt (überschreibt step.accompaniment). */
  accompaniment?: RhythmNote[];
  /** Nach der Auswertung automatisch neu starten (Abschnitt in Schleife). */
  loop?: boolean;
  /** Zusätzliche Bedienelemente (z. B. Hand-/Abschnittswahl im Liederbuch). */
  extraControls?: JSX.Element;
  /** Startwert fürs Tempo (0,5–1). */
  initialTempo?: number;
  /** Tempo-Treppe: nach jedem Durchgang ≥ 90 % schneller, < 70 % langsamer (mit Schleife sinnvoll). */
  tempoRamp?: boolean;
  /** Titel für gespeicherte Aufnahmen. */
  recordingTitle?: string;
  /** Herkunft für gespeicherte Aufnahmen, z. B. „lied:ode:rechts“. */
  recordingSource?: string;
  /** Auswendig-Stufe 0–3: Noten werden schrittweise ausgeblendet. */
  memorize?: number;
}

export function RhythmStep({
  step,
  onResult,
  actionRef,
  complete,
  notation,
  accompaniment: accIn,
  loop = false,
  extraControls,
  initialTempo = 1,
  tempoRamp = false,
  recordingTitle,
  recordingSource,
  memorize = 0,
}: Props) {
  const hidden = hiddenNotes(step.notes, memorize, step.beatsPerBar ?? 4, step.pickup ?? 0);
  const recEvents = useRef<RecEvent[]>([]);
  const [showCompare, setShowCompare] = useState(false);
  const [saved, setSaved] = useState<string | null>(null);
  const [listenStart, setListenStart] = useState<number | null>(null);
  const accompaniment = accIn ?? step.accompaniment ?? [];
  const loopRef = useRef(loop);
  loopRef.current = loop;
  const settings = useStore(settingsStore);
  const active = useActiveNotes();
  const [tempo, setTempoState] = useState(initialTempo);
  const tempoRef = useRef(initialTempo);
  const setTempo = (t: number) => {
    tempoRef.current = t;
    setTempoState(t);
  };
  const rampRef = useRef(tempoRamp);
  rampRef.current = tempoRamp;
  const [rampNote, setRampNote] = useState<string | null>(null);
  const startRef = useRef<(demo: boolean) => Promise<void>>(async () => undefined);
  const [phase, setPhase] = useState<Phase>('bereit');
  const [startAt, setStartAt] = useState<number | null>(null);
  const [evaluation, setEvaluation] = useState<RhythmEvaluation | null>(null);
  const [hint, setHint] = useState<{ text: string; kind: 'pos' | 'warn' | 'neg'; id: number } | null>(null);
  const [beatLabel, setBeatLabel] = useState('');
  const played = useRef<{ note: number; time: number; velocity: number; offTime?: number }[]>([]);
  const pedalEvents = useRef<PedalEvent[]>([]);
  const [pedalValue, setPedalValue] = useState(0);
  const pedalMarksRef = useRef<number[]>([]);
  const hasPedal = step.notes.some((x) => x.pedal);
  const hasDyn = step.notes.some((x) => x.dyn);
  const opts: RhythmOptions = {
    ...BEGINNER,
    dynamics: settings.dynamics ? dynamicThresholds(settings.dynamics.soft, settings.dynamics.loud) : DEFAULT_THRESHOLDS,
  };
  const optsRef = useRef(opts);
  optsRef.current = opts;
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const phaseRef = useRef(phase);
  phaseRef.current = phase;

  const bpb = step.beatsPerBar ?? 4;
  const bpm = step.bpm * tempo;
  const beatMs = 60000 / bpm;
  const countIn = (step.countInBars ?? 1) * bpb;
  const allNotes = [...step.notes, ...accompaniment];
  const pickup = step.pickup ?? 0;
  const endBeat = Math.max(...allNotes.map((x) => x.beat + x.duration));
  const totalBeats = pickup + Math.ceil((endBeat - pickup) / bpb - 1e-9) * bpb;

  const lowHigh = useMemo(() => {
    if (step.view) return { low: step.view.low, high: step.view.high };
    const ns = allNotes.filter((x) => x.note !== null).map((x) => x.note as number);
    if (!ns.length) return { low: 48, high: 72 };
    return { low: Math.floor(Math.min(...ns) / 12) * 12, high: Math.max(Math.ceil((Math.max(...ns) + 1) / 12) * 12, Math.min(...ns) + 12) };
  }, [step, accompaniment]);

  const expectedRef = useRef<TimedNote[]>([]);
  const hairpinsRef = useRef<Hairpin[]>([]);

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
    if (demo || accompaniment.length) await prepareOutput().catch(() => undefined);
    // Tempo immer frisch lesen (Tempo-Treppe ändert es zwischen zwei Durchgängen)
    const beatMs = 60000 / (step.bpm * tempoRef.current);
    const t0 = performance.now() + 350;
    const begin = t0 + countIn * beatMs;
    const delay = clickDelayMs();
    expectedRef.current = step.notes.map((x) => ({
      note: x.note,
      time: x.beat * beatMs + delay,
      dyn: x.dyn,
      art: x.art,
      durationMs: x.duration * beatMs,
    }));
    hairpinsRef.current = (step.hairpins ?? [])
      .map((h) => {
        const idx = step.notes.map((x, i) => ({ x, i })).filter(({ x }) => x.beat >= h.from - 1e-6 && x.beat <= h.to + 1e-6);
        return idx.length ? { first: idx[0].i, last: idx[idx.length - 1].i, dir: h.dir } : null;
      })
      .filter((h): h is Hairpin => h !== null);
    pedalMarksRef.current = step.notes.filter((x) => x.pedal).map((x) => x.beat * beatMs + delay);
    played.current = [];
    pedalEvents.current = [];
    recEvents.current = [];
    setSaved(null);
    setListenStart(null);
    stopPlayback();
    for (let b = -countIn; b < totalBeats; b++) click(begin + b * beatMs, ((((b - pickup) % bpb) + bpb) % bpb) === 0);
    for (const x of accompaniment) {
      if (x.note !== null) playNote(x.note, { at: begin + x.beat * beatMs, durationMs: x.duration * beatMs * 0.95, velocity: 62, accompaniment: true });
    }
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
        const ev = evaluateRhythm(expectedRef.current, played.current, optsRef.current, Infinity, {
          marks: pedalMarksRef.current,
          events: pedalEvents.current,
          windowMs: Math.min(1200, beatMs * 1.5),
        }, hairpinsRef.current);
        setEvaluation(ev);
        setPhase('auswertung');
        onResult(ev.score, step.notes.length, ev, tempoRef.current);
        // Schwierige Übergänge merken (für „Gezielt üben“)
        {
          const tr = transitionsFromGrades(step.notes, ev.grades.map((g) => g.score >= 0.7));
          if (tr.bad.length || tr.good.length)
            progressStore.set((p) => ({ ...p, transitions: decayTransitions(addTransitions(p.transitions, tr.bad), tr.good) }));
        }
        if (rampRef.current) {
          const t = tempoRef.current;
          const next = ev.score >= 0.9 ? Math.min(1, t + 0.1) : ev.score < 0.7 ? Math.max(0.5, t - 0.1) : t;
          const rounded = Math.round(next * 20) / 20;
          setTempo(rounded);
          setRampNote(
            rounded > t ? `Tempo-Treppe: schneller – jetzt ${Math.round(rounded * 100)} %` : rounded < t ? `Tempo-Treppe: etwas langsamer – jetzt ${Math.round(rounded * 100)} %` : `Tempo-Treppe: bleibt bei ${Math.round(rounded * 100)} %`,
          );
        } else setRampNote(null);
        if (loopRef.current) {
          timers.current.push(
            setTimeout(() => {
              if (loopRef.current && phaseRef.current === 'auswertung') void startRef.current(false);
            }, 1800),
          );
        }
      }, begin + totalBeats * beatMs + 450 - performance.now()),
    );
    setEvaluation(null);
    setHint(null);
    setStartAt(begin);
    setPhase(demo ? 'demo' : 'laeuft');
  };

  startRef.current = start;

  // Gespielte Noten sammeln und sofort einordnen
  useEffect(
    () =>
      onNote((e) => {
        if (phaseRef.current !== 'laeuft' || startAt === null) return;
        // Für „Anhören“/„Vergleich“ alles mitschreiben (eine Schlaglänge Vorlauf)
        const rt = e.time - startAt + beatMs;
        recEvents.current.push(e.type === 'noteon' ? { t: rt, type: 'on', note: e.note, velocity: e.velocity } : { t: rt, type: 'off', note: e.note });
        if (e.type !== 'noteon') {
          // Loslassen merken (für Legato/Staccato)
          for (let k = played.current.length - 1; k >= 0; k--) {
            const p = played.current[k];
            if (p.note === e.note && p.offTime === undefined) {
              p.offTime = e.time - startAt;
              break;
            }
          }
          return;
        }
        played.current.push({ note: e.note, time: e.time - startAt, velocity: e.velocity });
        const idx = played.current.length - 1;
        const ev = evaluateRhythm(expectedRef.current, played.current, optsRef.current, performance.now() - startAt);
        setEvaluation(ev);
        const g = ev.grades.find((x) => x.playedIndex === idx);
        const id = Date.now();
        if (!g) setHint({ text: 'Extra-Ton', kind: 'warn', id });
        else if (g.dynamic === 'zu-laut') setHint({ text: 'Zu laut', kind: 'warn', id });
        else if (g.dynamic === 'zu-leise') setHint({ text: 'Zu leise', kind: 'warn', id });
        else if (g.kind === 'genau') setHint({ text: 'Genau!', kind: 'pos', id });
        else if (g.kind === 'frueh') setHint({ text: 'Etwas zu früh', kind: 'warn', id });
        else if (g.kind === 'spaet') setHint({ text: 'Etwas zu spät', kind: 'warn', id });
        else if (g.kind === 'falsche-taste') setHint({ text: 'Andere Taste', kind: 'neg', id });
      }),
    [startAt],
  );

  // Pedal mitschreiben
  useEffect(
    () =>
      onPedal((value, time) => {
        setPedalValue(value);
        if (phaseRef.current === 'laeuft' && startAt !== null) {
          pedalEvents.current.push({ time: time - startAt, value });
          recEvents.current.push({ t: time - startAt + beatMs, type: 'pedal', value });
        }
      }),
    [startAt],
  );

  // Verpasste Noten während des Spiels rot färben
  useEffect(() => {
    if (phase !== 'laeuft' || startAt === null) return;
    const t = setInterval(() => setEvaluation(evaluateRhythm(expectedRef.current, played.current, optsRef.current, performance.now() - startAt)), 150);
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
    return {
      note: x.note,
      time: x.beat * beatMs,
      durationMs: x.duration * beatMs,
      finger: settings.showFingers ? x.finger : undefined,
      state,
      dyn: x.dyn,
      staccato: x.art === 'staccato',
    };
  });
  const fallingAll: FallingNote[] = [
    ...accompaniment.map((x): FallingNote => ({ note: x.note, time: x.beat * beatMs, durationMs: x.duration * beatMs, state: 'begleitung' })),
    // Ausgeblendete Noten erscheinen erst, wenn sie gespielt (bewertet) sind
    ...fallingNotes.filter((f, i) => !hidden[i] || f.state !== 'offen'),
  ];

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
    if (soon && !graded && !hidden[i]) {
      upcoming.add(x.note);
      if (x.finger && settings.showFingers) fingers[x.note] = x.finger;
    }
  });

  const passed = evaluation ? evaluation.score >= RHYTHM_PASS : false;

  /** Vorlage als Pianorolle, im selben Zeitraster wie die Aufnahme (eine Schlaglänge Vorlauf). */
  const templateRoll = (): RollNote[] =>
    step.notes.filter((x) => x.note !== null).map((x) => ({ note: x.note as number, time: x.beat * beatMs + beatMs, duration: x.duration * beatMs }));

  const saveTake = (): string => {
    const ev = recEvents.current.filter((e) => e.t >= 0);
    const id = newId();
    addRecording({
      id,
      title: defaultTitle(recordingTitle ?? step.instruction.slice(0, 40)),
      createdAt: new Date().toISOString(),
      durationMs: recordingDuration(ev),
      events: ev,
      source: recordingSource,
      template: templateRoll(),
    });
    return id;
  };

  return (
    <div class="stack-v rhythm-step">
      {hasPedal && (
        <div class="pedal-row" aria-live="polite">
          <span class="t-caption">Haltepedal</span>
          <div class="bar pedal-bar" role="img" aria-label={`Pedal ${pedalValue} von 127`}>
            <span style={{ width: `${(pedalValue / 127) * 100}%` }} />
          </div>
          <span class={`chip chip-sm ${pedalValue >= 64 ? 'chip-pos' : ''}`}>{pedalValue >= 64 ? 'unten' : pedalValue > 8 ? 'halb' : 'oben'}</span>
        </div>
      )}
      <div class="rhythm-stage">
        {step.chordChart && (
          <div class="glass card chord-chart" aria-live="polite">
            {step.chordChart.map((c, i) => {
              const bar = running ? Math.floor((nowMs / beatMs - pickup) / bpb) : -1;
              return (
                <div key={i} class={`chord-chart-bar${bar === i ? ' is-current' : ''}${bar > i ? ' is-past' : ''}`}>
                  <span class="t-micro num">{i + 1}</span>
                  <span class="chord-chart-name">{c}</span>
                </div>
              );
            })}
          </div>
        )}
        {!step.hideNotes && notation && allNotes.every((x) => x.note !== null) && (
          <div class="glass card score-card">
            <Score
              beatsPerBar={bpb}
              keySig={step.key}
              preferFlats={step.preferFlats}
              pickup={pickup}
              notes={[
                ...step.notes.flatMap((x, i) => {
                  if (hidden[i] && fallingNotes[i].state === 'offen') return [];
                  const st = fallingNotes[i].state;
                  const t = x.beat * beatMs;
                  const isCurrent = running && st === 'offen' && t - nowMs < beatMs * 0.9 && t - nowMs > -beatMs * 0.5;
                  const state: ScoreNoteState = st === 'genau' || st === 'knapp' ? 'done' : st === 'falsch' ? 'wrong' : isCurrent ? 'current' : 'normal';
                  const hp = step.hairpins?.find((h) => Math.abs(h.from - x.beat) < 1e-6);
                  return [{
                    note: x.note as number,
                    duration: x.duration,
                    beat: x.beat,
                    state,
                    staff: staffOf(x),
                    dyn: x.dyn,
                    pedal: !!x.pedal,
                    staccato: x.art === 'staccato',
                    text: hp ? (hp.dir === 'cresc' ? 'cresc.' : 'dim.') : undefined,
                  }];
                }),
                ...accompaniment.map((x) => ({ note: x.note as number, duration: x.duration, beat: x.beat, state: 'begleitung' as const, staff: staffOf(x) })),
              ]}
            />
          </div>
        )}
        {!step.hideNotes && (!notation || allNotes.some((x) => x.note === null)) && settings.showFallingNotes && (
          <FallingNotes
            notes={fallingAll}
            pedalMarks={step.notes.filter((x) => x.pedal).map((x) => x.beat * beatMs)}
            low={lowHigh.low}
            high={lowHigh.high}
            startAt={running ? startAt : null}
            previewMs={phase === 'auswertung' ? totalBeats * beatMs * 0.25 : -countIn * beatMs * 0.5}
            beatMs={beatMs}
            beatsPerBar={bpb}
            barOffset={pickup}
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
              {hasDyn && (
                <span class={`chip ${evaluation.dynamicMisses ? 'chip-warn' : 'chip-pos'}`}>
                  Lautstärke {step.notes.filter((x) => x.dyn).length - evaluation.dynamicMisses} von {step.notes.filter((x) => x.dyn).length}
                </span>
              )}
              {step.notes.some((x) => x.art) && (
                <span class={`chip ${evaluation.articulationMisses ? 'chip-warn' : 'chip-pos'}`}>
                  {step.notes.some((x) => x.art === 'staccato') && !step.notes.some((x) => x.art === 'legato') ? 'Staccato' : step.notes.some((x) => x.art === 'staccato') ? 'Anschlag' : 'Legato'}{' '}
                  {step.notes.filter((x) => x.art).length - evaluation.articulationMisses} von {step.notes.filter((x) => x.art).length}
                </span>
              )}
              {evaluation.hairpins.map((h, i) => (
                <span key={i} class={`chip ${h.ok ? 'chip-pos' : 'chip-warn'}`}>
                  {h.dir === 'cresc' ? 'Crescendo' : 'Diminuendo'} {h.ok ? 'gelungen' : 'zu schwach'} ({h.rise > 0 ? '+' : '−'}
                  {Math.abs(Math.round(h.rise))})
                </span>
              ))}
              {step.even &&
                (() => {
                  const e = computeEvenness(evaluation, played.current);
                  return e ? (
                    <span class={`chip ${e.rating === 'noch ungleichmäßig' ? 'chip-warn' : 'chip-pos'}`}>
                      {e.rating}: Lautstärke ±{Math.round(e.velocitySd)}, Timing ±{Math.round(e.timingSd)} ms
                    </span>
                  ) : null;
                })()}
              {evaluation.pedal.length > 0 && (
                <span class={`chip ${evaluation.pedal.every((x) => x === 'ok') ? 'chip-pos' : 'chip-warn'}`}>
                  Pedal {evaluation.pedal.filter((x) => x === 'ok').length} von {evaluation.pedal.length}
                </span>
              )}
            </div>
          </div>
          <div class="t-body">{rhythmTip(evaluation)}</div>
          {rampNote && <div class="t-micro">{rampNote}</div>}
          {recEvents.current.some((e) => e.type === 'on') && (
            <div class="button-row">
              {listenStart !== null ? (
                <button class="btn btn-sm glass" onClick={() => { stopPlayback(); setListenStart(null); }}>
                  Stopp
                </button>
              ) : (
                <button
                  class="btn btn-sm glass"
                  onClick={async () => {
                    const { startAt: s0, done } = await playEvents(recEvents.current.filter((e) => e.t >= 0));
                    setListenStart(s0);
                    await done;
                    setListenStart(null);
                  }}
                >
                  Anhören
                </button>
              )}
              <button class="btn btn-sm glass" onClick={() => setShowCompare((v) => !v)}>
                {showCompare ? 'Vergleich ausblenden' : 'Mit Vorlage vergleichen'}
              </button>
              <button class="btn btn-sm glass" disabled={!!saved} onClick={() => setSaved(saveTake())}>
                {saved ? 'Gespeichert' : 'Aufnahme speichern'}
              </button>
              {saved && <a class="btn btn-sm glass" href={`#/aufnahme/${saved}`}>Öffnen</a>}
            </div>
          )}
          {showCompare && (
            <PianoRoll
              played={compareToTemplate(pairNotes(recEvents.current.filter((e) => e.t >= 0)), templateRoll())}
              template={templateRoll()}
              playheadStart={listenStart}
              height={220}
            />
          )}
        </div>
      )}

      {extraControls}
      <div class="lesson-controls">
        <div class="button-row">
          <label class="tempo-control">
            <span class="t-caption">Tempo</span>
            <input
              class="slider tempo-slider"
              type="range"
              min={50}
              max={100}
              step={5}
              value={Math.round(tempo * 100)}
              disabled={running}
              aria-label="Tempo in Prozent"
              onInput={(e) => setTempo(Number((e.currentTarget as HTMLInputElement).value) / 100)}
            />
            <span class="t-label num tempo-value">{Math.round(tempo * 100)} %</span>
          </label>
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

/** Linke Hand im Bassschlüssel, rechte im Violinschlüssel; sonst nach Tonhöhe. */
function staffOf(x: RhythmNote): 'treble' | 'bass' {
  if (x.hand === 'links') return 'bass';
  if (x.hand === 'rechts') return 'treble';
  return (x.note ?? 60) < 60 ? 'bass' : 'treble';
}

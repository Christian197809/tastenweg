import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { findLesson, nextLesson } from '../../content';
import type { KeyboardView, Lesson, Step } from '../../content/types';
import {
  markComplete,
  withTargets,
  applyRhythmResult,
  answerQuiz,
  claimedNotes,
  currentStep,
  handleNote,
  isStepComplete,
  nextStep,
  restartStep,
  runProgress,
  runResult,
  startRun,
  type RunState,
} from '../../engine/lessonRun';
import { accepts } from '../../engine/lessonRun';
import { onNote, setClaimedNotes, useActiveNotes, useControlAction, type ControlAction } from '../../input/inputBus';
import { RHYTHM_PASS } from '../../engine/rhythm';
import { RhythmStep } from '../components/RhythmStep';
import { Score } from '../components/Score';
import { DynamicsCalibration, PedalPress } from '../components/DynamicsSteps';
import { evenSequence, playSequence, stopAll } from '../../audio/output';
import { noteName } from '../../midi/notes';
import { useStore } from '../../storage/store';
import { settingsStore } from '../../storage/settings';
import { markDailyDone, progressStore, recordLessonResult } from '../../storage/progress';
import { dailyLesson } from '../../engine/daily';
import { addTransitions, decayTransitions, drillLesson, hesitations } from '../../engine/drills';
import { usePracticeTimer } from '../practice';
import { Keyboard } from '../components/Keyboard';
import { Illustration } from '../components/Illustration';
import { IconArrowRight, IconClose, IconEar, IconPause, IconRepeat, IconStar } from '../components/icons';
import { useWakeLock, WakeHint } from '../wakeLock';
import { describeKey, fmtPercent, navigate } from '../nav';

const DEFAULT_VIEW: KeyboardView = { low: 48, high: 84 };
const AUTO_ADVANCE_MS = 1300;

export function LessonPage({ id, fromDaily = false }: { id: string; fromDaily?: boolean }) {
  const progress = useStore(progressStore);
  const found = findLesson(id);
  const daily = found ? null : id === 'heute-gezielt' ? drillLesson(progress.transitions, 'heute-gezielt') : dailyLesson(progress, id);
  if (!found && !daily) {
    return (
      <section class="glass card stack-v">
        <h2 class="t-headline">{id === 'heute-gezielt' ? 'Noch keine Knackpunkte' : 'Lektion nicht gefunden'}</h2>
        {id === 'heute-gezielt' && (
          <div class="t-body">Spiel ein paar Lektionen oder Lieder – Übergänge, bei denen du zögerst oder danebengreifst, erscheinen dann hier als gezielte Übung.</div>
        )}
        <a class="btn glass" href={fromDaily ? '#/' : '#/lernpfad'}>
          {fromDaily ? 'Zur Tagesübung' : 'Zum Lernpfad'}
        </a>
      </section>
    );
  }
  // key: bei Wechsel der Lektion alles neu starten
  if (daily) return <LessonRunner key={id} lesson={daily} headline="Tagesübung" fromDaily />;
  return (
    <LessonRunner
      key={id}
      lesson={found!.lesson}
      headline={`Kapitel ${found!.chapter.number} · ${found!.chapter.title} · Lektion ${found!.index + 1}`}
      fromDaily={fromDaily}
    />
  );
}

function LessonRunner({ lesson, headline, fromDaily }: { lesson: Lesson; headline: string; fromDaily: boolean }) {
  const settings = useStore(settingsStore);
  const [run, setRun] = useState<RunState>(startRun);
  const runRef = useRef(run);
  runRef.current = run;
  const lastCorrect = useRef<number | null>(null);
  const gaps = useRef<{ i: number; gap: number }[]>([]);
  const badPairs = useRef<[number, number][]>([]);
  const [hesitant, setHesitant] = useState<string[]>([]);
  const [paused, setPaused] = useState(false);
  const [demoIndex, setDemoIndex] = useState<number | null>(null);
  const [showTargets, setShowTargets] = useState(false);
  const [wrongNote, setWrongNote] = useState<number | null>(null);
  const active = useActiveNotes();
  const step = currentStep(lesson, run);
  const complete = isStepComplete(lesson, run);
  const demoing = demoIndex !== null;
  const blocked = paused || demoing || run.finished;
  const rhythmAction = useRef<((a: ControlAction) => boolean) | null>(null);
  const blockedRef = useRef(blocked);
  blockedRef.current = blocked;
  const wakeHeld = useWakeLock(!paused && !run.finished);

  // Gespielte Noten auswerten
  useEffect(
    () =>
      onNote((e) => {
        if (e.type !== 'noteon' || blockedRef.current) return;
        // Zögern und falsche Übergänge im Wartemodus mitschreiben
        const cur = runRef.current;
        const st = currentStep(lesson, cur);
        if (st.kind === 'play' && !cur.step.complete) {
          const expected = st.notes[cur.step.pos];
          if (e.note === expected.note) {
            if (cur.step.pos > 0 && lastCorrect.current !== null) gaps.current.push({ i: cur.step.pos, gap: e.time - lastCorrect.current });
            lastCorrect.current = e.time;
          } else if (cur.step.pos > 0) {
            badPairs.current.push([st.notes[cur.step.pos - 1].note, expected.note]);
          }
        }
        setRun((s) => handleNote(lesson, s, e.note));
      }),
    [lesson],
  );

  // Nach einem Spielschritt: Zögern auswerten, Übergänge merken
  useEffect(() => {
    if (step.kind !== 'play' || !run.step.complete) return;
    const idx = hesitations(gaps.current.map((g) => g.gap));
    const slow = idx.map((k) => gaps.current[k].i).map((i) => [step.notes[i - 1].note, step.notes[i].note] as [number, number]);
    const good = step.notes.slice(1).map((x, i) => [step.notes[i].note, x.note] as [number, number]);
    const bad = [...badPairs.current, ...slow];
    if (slow.length) setHesitant((h) => [...h, ...slow.map(([a, b]) => `${noteName(a)} → ${noteName(b)}`)]);
    progressStore.set((p) => ({ ...p, transitions: decayTransitions(addTransitions(p.transitions, bad), good.filter((g) => !bad.some((b) => b[0] === g[0] && b[1] === g[1]))) }));
    gaps.current = [];
    badPairs.current = [];
    lastCorrect.current = null;
  }, [run.step.complete, run.stepIndex]);
  useEffect(() => {
    gaps.current = [];
    badPairs.current = [];
    lastCorrect.current = null;
  }, [run.stepIndex]);

  // Steuertasten, die die Aufgabe selbst braucht, gelten als Noten
  useEffect(() => {
    setClaimedNotes(run.finished ? null : claimedNotes(step));
    return () => setClaimedNotes(null);
  }, [step, run.finished]);

  // Falsche Taste kurz rot zeigen
  useEffect(() => {
    if (run.feedback?.kind !== 'falsch' || run.feedback.note === undefined) return;
    setWrongNote(run.feedback.note);
    const t = setTimeout(() => setWrongNote(null), 700);
    return () => clearTimeout(t);
  }, [run.feedback?.id]);

  // Nach einer gelösten Aufgabe automatisch weiter
  useEffect(() => {
    // Rhythmus: Auswertung stehen lassen, weiter mit „Weiter“
    if (!run.step.complete || step.kind === 'info' || step.kind === 'rhythm' || step.kind === 'dynamics-calibration' || paused) return;
    const t = setTimeout(() => setRun((s) => nextStep(lesson, s)), AUTO_ADVANCE_MS);
    return () => clearTimeout(t);
  }, [run.step.complete, run.stepIndex, paused]);

  useEffect(() => setShowTargets(false), [run.stepIndex]);
  // Lese-Schritte: Zielnoten auswürfeln
  useEffect(() => {
    if (step.kind === 'read' && !run.step.targets.length && !run.finished) setRun((s) => withTargets(lesson, s));
  }, [run.stepIndex, run.step.targets.length, run.finished]);
  const forcedNotation = (step.kind === 'play' || step.kind === 'rhythm') && !!step.notation;
  const notation = forcedNotation || ((step.kind === 'play' || step.kind === 'rhythm') && settings.notationView === 'noten');
  const helpVisible = !notation || run.step.missesHere >= 2;
  useEffect(() => () => stopAll(), []);

  // Übungszeit mitzählen (nur ohne Pause und bei sichtbarer Seite)
  usePracticeTimer(!blocked);

  // Ergebnis speichern
  const result = useMemo(() => (run.finished ? runResult(run) : null), [run.finished]);
  useEffect(() => {
    if (!result) return;
    if (lesson.id.startsWith('heute-')) {
      // Eigens erzeugte Übung der Tagesübung: nur als erledigt markieren
      progressStore.set((p) => markDailyDone(p, (it) => (it.lesson as Lesson | undefined)?.id === lesson.id));
      return;
    }
    progressStore.set((p) => {
      const q = recordLessonResult(p, lesson.id, result.stars, result.accuracy, run.mistakes);
      return result.stars >= 1 ? markDailyDone(q, (it) => it.lessonId === lesson.id) : q;
    });
  }, [result]);

  const next = fromDaily ? null : nextLesson(lesson.id);
  const goNext = () => {
    if (run.finished) {
      if (result && result.stars >= 1 && fromDaily) navigate('/');
      else if (result && result.stars >= 1 && next) navigate(`/lektion/${next.id}`);
      else if (result && result.stars >= 1) navigate('/lernpfad');
      else retryLesson();
      return;
    }
    setRun((s) => nextStep(lesson, s));
  };
  const retryLesson = () => {
    stopAll();
    setDemoIndex(null);
    setRun(startRun());
  };
  const repeat = () => {
    if (run.finished) return retryLesson();
    stopAll();
    setDemoIndex(null);
    setRun((s) => restartStep(s));
  };

  useControlAction(
    (a) => {
      if (step.kind === 'rhythm' && !run.finished && !paused && rhythmAction.current?.(a)) return;
      if (a === 'pause') return setPaused((p) => !p);
      if (paused) {
        if (a === 'next') setPaused(false);
        return;
      }
      if (a === 'repeat') repeat();
      if (a === 'next') goNext();
    },
    [paused, run, result, demoing, step],
  );

  const demo = async () => {
    if (step.kind !== 'play' || demoing) return;
    setRun((s) => restartStep(s));
    setDemoIndex(-1);
    await playSequence(evenSequence(step.notes.map((x) => x.note), step.demoBpm ?? 80), (i) => setDemoIndex(i));
    setDemoIndex(null);
  };

  const keys = settings.controlKeys;

  if (run.finished && result) {
    return <ResultView lesson={lesson} result={result} hasNext={!!next} fromDaily={fromDaily} hesitant={hesitant} onRetry={retryLesson} onNext={goNext} />;
  }

  return (
    <div class="lesson stack-v">
      <div class="lesson-head">
        <div class="stack-v lesson-title">
          <span class="t-micro">{headline}</span>
          <h1 class="t-title">{lesson.title}</h1>
        </div>
        <div class="actions">
          <button class="btn btn-icon glass" aria-label="Pause" onClick={() => setPaused(true)}>
            <IconPause />
          </button>
          <a class="btn btn-icon glass" aria-label="Lektion verlassen" href={fromDaily ? '#/' : '#/lernpfad'}>
            <IconClose />
          </a>
        </div>
      </div>

      <div class="progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(runProgress(lesson, run) * 100)}>
        <span style={{ width: `${runProgress(lesson, run) * 100}%` }} />
      </div>
      <div class="t-micro num">
        Schritt {run.stepIndex + 1} von {lesson.steps.length}
      </div>

      <section class="glass card stack-v lesson-card" aria-live="polite">
        <StepBody
          step={step}
          run={run}
          notation={notation}
          demoIndex={demoIndex}
          onAnswer={(i) => setRun((s) => answerQuiz(lesson, s, i))}
          onDone={() => setRun((s) => markComplete(lesson, s))}
        />
        {step.kind !== 'rhythm' && <FeedbackLine run={run} />}
      </section>

      {step.kind === 'rhythm' && (
        <RhythmStep
          step={step}
          notation={notation}
          complete={run.step.complete}
          actionRef={rhythmAction}
          onResult={(score, count) => setRun((s) => applyRhythmResult(lesson, s, score, count, RHYTHM_PASS))}
        />
      )}

      {stepView(step) && (
        <Keyboard
          size="large"
          interactive
          active={active}
          low={stepView(step)!.low}
          high={stepView(step)!.high}
          marked={helpVisible || demoing ? markedKeys(step, run, demoIndex, showTargets) : undefined}
          done={doneKeys(step, run)}
          wrong={wrongNote}
          fingers={settings.showFingers && (helpVisible || demoing) ? fingerMap(step, run, demoIndex) : undefined}
          labels={settings.showAllNames && step.kind !== 'read' && !notation ? 'white' : 'c'}
        />
      )}

      <div class="lesson-controls">
        <div class="button-row">
          {(step.kind === 'play' || step.kind === 'rhythm') && !forcedNotation && (
            <div class="segmented glass" role="group" aria-label="Ansicht">
              <button aria-pressed={!notation} onClick={() => settingsStore.set((x) => ({ ...x, notationView: 'tasten' }))}>
                Tasten
              </button>
              <button aria-pressed={notation} onClick={() => settingsStore.set((x) => ({ ...x, notationView: 'noten' }))}>
                Noten
              </button>
            </div>
          )}
          {step.kind === 'play' && (
            <button class="btn glass" onClick={demo} disabled={demoing}>
              <IconEar /> {demoing ? 'Hör zu …' : 'Vorspielen'}
            </button>
          )}
          {step.kind === 'find' && !complete && (
            <button class="btn glass" onClick={() => setShowTargets((v) => !v)}>
              {showTargets ? 'Tipp ausblenden' : 'Tipp zeigen'}
            </button>
          )}
          {(step.kind === 'play' || step.kind === 'find' || step.kind === 'read') && (
            <button class="btn glass" onClick={repeat}>
              <IconRepeat /> Wiederholen
            </button>
          )}
        </div>
        <button class="btn btn-primary" onClick={goNext} disabled={!complete}>
          Weiter <IconArrowRight />
        </button>
      </div>

      <WakeHint show={wakeHeld === false} />
      {settings.controlKeysEnabled && (
        <div class="t-micro key-hints">
          Am Klavier: {describeKey(keys.repeat)} = Wiederholen · {describeKey(keys.next)} = Weiter · {describeKey(keys.pause)} = Pause
        </div>
      )}

      {paused && (
        <div class="overlay" role="dialog" aria-modal="true" aria-label="Pause">
          <div class="glass card stack-v overlay-card">
            <h2 class="t-title">Pause</h2>
            <div class="t-body">Atme kurz durch und lockere die Hände.</div>
            <div class="button-row">
              <button class="btn btn-primary" onClick={() => setPaused(false)}>
                Weiter üben
              </button>
              <a class="btn glass" href={fromDaily ? '#/' : '#/lernpfad'}>
                {fromDaily ? 'Zur Tagesübung' : 'Zum Lernpfad'}
              </a>
            </div>
            {settings.controlKeysEnabled && <div class="t-micro">Am Klavier: {describeKey(keys.next)} = weiter üben</div>}
          </div>
        </div>
      )}
    </div>
  );
}

// -----------------------------------------------------------------------------

function StepBody({
  step,
  run,
  notation,
  demoIndex,
  onAnswer,
  onDone,
}: {
  step: Step;
  run: RunState;
  notation: boolean;
  demoIndex: number | null;
  onAnswer: (i: number) => void;
  onDone: () => void;
}) {
  if (step.kind === 'info') {
    return (
      <div class="step-info">
        <div class="stack-v">
          <h2 class="step-title">{step.title}</h2>
          <p class="step-text">{step.text}</p>
        </div>
        {step.illustration && <Illustration kind={step.illustration} />}
      </div>
    );
  }
  if (step.kind === 'quiz') {
    return (
      <div class="stack-v">
        <h2 class="step-title">{step.question}</h2>
        {step.notes && !step.hideNotes && (
          <div class="quiz-score">
            <Score
              notes={step.chord ? step.notes.map((n) => ({ note: n, beat: 0, duration: 4 })) : step.notes.map((n) => ({ note: n }))}
              clef={step.clef}
              keySig={step.key}
              timeSignature={false}
              scale={1.8}
            />
          </div>
        )}
        {step.notes && step.playable && (
          <div class="button-row">
            <button
              class="btn glass"
              onClick={() =>
                void playSequence(step.notes!.map((n, i) => ({ note: n, time: step.chord ? 0 : i * 700, durationMs: step.chord ? 1500 : 650 })))
              }
            >
              <IconEar /> Anhören
            </button>
          </div>
        )}
        <div class="quiz-options">
          {step.options.map((o, i) => {
            const wrong = run.step.wrongOptions.includes(i);
            const right = run.step.complete && i === step.answer;
            return (
              <button
                key={i}
                class={`btn glass quiz-option${wrong ? ' is-wrong' : ''}${right ? ' is-right' : ''}`}
                disabled={wrong || run.step.complete}
                onClick={() => onAnswer(i)}
              >
                {o}
              </button>
            );
          })}
        </div>
      </div>
    );
  }
  if (step.kind === 'rhythm') {
    return (
      <div class="stack-v">
        <h2 class="step-title">{step.instruction}</h2>
        <span class="t-caption">Tippe auf „Start“ oder drück die Weiter-Taste. Erst kommt ein Takt zum Einzählen.</span>
      </div>
    );
  }
  if (step.kind === 'read') {
    const target = run.step.targets[Math.min(run.step.pos, run.step.targets.length - 1)];
    return (
      <div class="read-step">
        <div class="stack-v">
          <h2 class="step-title">{step.instruction}</h2>
          <div class="find-count num">
            {Math.min(run.step.pos + (run.step.complete ? 0 : 1), step.count)} von {step.count}
          </div>
          {run.step.missesHere >= 2 && target !== undefined && <div class="t-caption">Tipp: Die gesuchte Taste ist jetzt blau markiert.</div>}
        </div>
        {target !== undefined && (
          <div class="read-note">
            <Score notes={[{ note: target, state: run.step.complete ? 'done' : 'normal' }]} clef={step.clef} keySig={step.key} preferFlats={step.preferFlats} scale={2.2} />
          </div>
        )}
      </div>
    );
  }
  if (step.kind === 'find') {
    return (
      <div class="stack-v">
        <h2 class="step-title">{step.instruction}</h2>
        {step.count > 1 && (
          <div class="find-count num">
            {run.step.found.length} von {step.count}
          </div>
        )}
      </div>
    );
  }
  if (step.kind === 'dynamics-calibration') {
    return (
      <div class="stack-v">
        <h2 class="step-title">{step.instruction}</h2>
        <DynamicsCalibration key={run.stepIndex} onDone={onDone} />
      </div>
    );
  }
  if (step.kind === 'pedal-press') {
    return (
      <div class="stack-v">
        <h2 class="step-title">{step.instruction}</h2>
        <PedalPress key={run.stepIndex} count={step.count} onDone={onDone} />
      </div>
    );
  }
  // play
  const showNames = step.showNames !== false && !notation;
  const current = demoIndex !== null ? demoIndex : run.step.pos;
  return (
    <div class="stack-v">
      <h2 class="step-title">{step.instruction}</h2>
      {notation && (
        <Score
          keySig={step.key}
          preferFlats={step.preferFlats}
          notes={step.notes.map((x, i) => ({
            note: x.note,
            staff: x.hand === 'links' ? 'bass' : x.hand === 'rechts' ? 'treble' : undefined,
            state: demoIndex === null && i < run.step.pos ? 'done' : i === current ? 'current' : 'normal',
          }))}
        />
      )}
      {showNames && (
        <ol class="note-chips">
          {step.notes.map((x, i) => {
            const state = demoIndex !== null ? (i === demoIndex ? 'is-current' : '') : i < run.step.pos ? 'is-done' : i === run.step.pos ? 'is-current' : '';
            return (
              <li key={i} class={`note-chip ${state}`}>
                <span class="note-chip-name">{noteName(x.note).replace(/\d+$/, '')}</span>
                {x.finger && <span class="note-chip-finger">{x.finger}</span>}
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}

function FeedbackLine({ run }: { run: RunState }) {
  const f = run.feedback;
  if (!f) return <div class="feedback feedback-empty" />;
  const cls = f.kind === 'falsch' ? 'chip-neg' : f.kind === 'schon' ? 'chip-warn' : 'chip-pos';
  return (
    <div class="feedback" key={f.id}>
      <span class={`chip feedback-chip ${cls}`}>{f.message}</span>
    </div>
  );
}

function stepView(step: Step): KeyboardView | null {
  if (step.kind === 'quiz' || step.kind === 'rhythm' || step.kind === 'pedal-press') return null;
  if (step.kind === 'dynamics-calibration') return { low: 48, high: 72 };
  if (step.kind === 'info') return step.view ?? null;
  if (step.kind === 'read' && !step.view) {
    return { low: Math.floor(Math.min(...step.pool) / 12) * 12, high: Math.ceil((Math.max(...step.pool) + 1) / 12) * 12 };
  }
  return step.view ?? DEFAULT_VIEW;
}

function markedKeys(step: Step, run: RunState, demoIndex: number | null, showTargets: boolean): Set<number> {
  const out = new Set<number>();
  if (step.kind === 'info') step.view?.marked?.forEach((k) => out.add(k));
  if (step.kind === 'play' && !run.step.complete) {
    const idx = demoIndex !== null ? demoIndex : run.step.pos;
    const x = step.notes[idx];
    if (x) out.add(x.note);
  }
  if (step.kind === 'read' && run.step.missesHere >= 2) {
    const t = run.step.targets[run.step.pos];
    if (t !== undefined) out.add(t);
  }
  if (step.kind === 'find' && showTargets) {
    const v = step.view ?? DEFAULT_VIEW;
    for (let k = v.low; k <= v.high; k++) if (accepts(step.accept, k) && !run.step.foundNotes.includes(k)) out.add(k);
  }
  return out;
}

function doneKeys(step: Step, run: RunState): Set<number> {
  if (step.kind === 'find' && step.showFound !== false) return new Set(run.step.foundNotes);
  return new Set();
}

function fingerMap(step: Step, run: RunState, demoIndex: number | null): Record<number, number> | undefined {
  if (step.kind === 'info') return step.view?.fingers;
  if (step.kind !== 'play') return undefined;
  if (step.view?.fingers) return step.view.fingers;
  const idx = demoIndex !== null && demoIndex >= 0 ? demoIndex : run.step.pos;
  const x = step.notes[idx];
  return x?.finger ? { [x.note]: x.finger } : undefined;
}

// -----------------------------------------------------------------------------

const PRAISE = [
  'Kein Problem – Wiederholen macht den Meister.',
  'Geschafft! Mit etwas Übung wird’s noch sicherer.',
  'Sehr gut – fast fehlerfrei.',
  'Perfekt gespielt!',
];

function ResultView(props: {
  lesson: Lesson;
  result: ReturnType<typeof runResult>;
  hasNext: boolean;
  fromDaily: boolean;
  hesitant: string[];
  onRetry: () => void;
  onNext: () => void;
}) {
  const { lesson, result, hasNext, fromDaily, hesitant, onRetry, onNext } = props;
  const nextLabel = fromDaily ? 'Zurück zur Tagesübung' : hasNext ? 'Nächste Lektion' : 'Zum Lernpfad';
  const keys = settingsStore.get().controlKeys;
  const passed = result.stars >= 1;
  return (
    <section class="glass card stack-v result-card">
      <span class="t-micro">{lesson.title}</span>
      <h1 class="t-title">{passed ? 'Lektion geschafft' : 'Fast geschafft'}</h1>
      <div class="stars" role="img" aria-label={`${result.stars} von 3 Sternen`}>
        {[1, 2, 3].map((i) => (
          <span key={i} class={i <= result.stars ? 'star is-on' : 'star'}>
            <IconStar filled={i <= result.stars} size={48} />
          </span>
        ))}
      </div>
      <div class="t-body">{PRAISE[result.stars]}</div>
      <div class="grid-kpi">
        <div class="glass tile">
          <span class="t-caption">Genauigkeit</span>
          <span class="t-metric num">{fmtPercent(result.accuracy)}</span>
          <span class="t-micro num">
            {result.correct} richtig · {result.wrong} daneben
          </span>
        </div>
      </div>
      {!passed && <div class="t-micro">Ab 60 % Genauigkeit (1 Stern) wird die nächste Lektion frei.</div>}
      {hesitant.length > 0 && (
        <div class="banner banner-info">
          <span class="t-micro">
            Hier hast du kurz gezögert: {[...new Set(hesitant)].slice(0, 4).join(', ')}. Diese Stellen kommen als „Gezielt üben“ in deine
            Tagesübung.
          </span>
        </div>
      )}
      <div class="button-row">
        <button class="btn btn-primary" onClick={passed ? onNext : onRetry}>
          {passed ? nextLabel : 'Nochmal versuchen'} <IconArrowRight />
        </button>
        {passed && (
          <button class="btn glass" onClick={onRetry}>
            <IconRepeat /> Nochmal
          </button>
        )}
        {!fromDaily && (
          <a class="btn glass" href="#/lernpfad">
            Zum Lernpfad
          </a>
        )}
      </div>
      <div class="t-micro">
        Am Klavier: {describeKey(keys.next)} = {passed ? nextLabel.toLowerCase() : 'nochmal'} · {describeKey(keys.repeat)} = nochmal
      </div>
    </section>
  );
}

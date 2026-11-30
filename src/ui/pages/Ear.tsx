import { useEffect, useRef, useState } from 'preact/hooks';
import { intervalQuestion, majorMinorQuestion, makeMotif, type ChordQuestion, type IntervalQuestion } from '../../engine/ear';
import { playSequence, stopAll } from '../../audio/output';
import { noteName } from '../../midi/notes';
import { onNote, useActiveNotes, useControlAction } from '../../input/inputBus';
import { useStore } from '../../storage/store';
import { settingsStore } from '../../storage/settings';
import { profileLocalKey } from '../../storage/profiles';
import { Keyboard } from '../components/Keyboard';
import { IconEar, IconPlay, IconRepeat } from '../components/icons';
import { describeKey, fmtPercent } from '../nav';
import { usePracticeTimer } from '../practice';

type Mode = 'nachspielen' | 'intervalle' | 'durmoll';
const ROUND = 10;
const BEST_KEY = 'tw-gehoer-best';

const MODES: { id: Mode; label: string; text: string }[] = [
  { id: 'nachspielen', label: 'Nachspielen', text: 'Die App spielt ein kurzes Motiv, das immer auf C beginnt. Spiel es nach.' },
  { id: 'intervalle', label: 'Intervalle', text: 'Zwei Töne nacheinander – wie groß ist der Abstand?' },
  { id: 'durmoll', label: 'Dur oder Moll', text: 'Ein Akkord erklingt – hell (Dur) oder dunkel (Moll)?' },
];

function loadBest(): Record<string, number> {
  try {
    return JSON.parse(localStorage.getItem(profileLocalKey(BEST_KEY)) ?? '{}');
  } catch {
    return {};
  }
}

export function EarPage() {
  const settings = useStore(settingsStore);
  const active = useActiveNotes();
  const [mode, setMode] = useState<Mode>('nachspielen');
  const [length, setLength] = useState(3);
  const [phase, setPhase] = useState<'bereit' | 'laeuft' | 'fertig'>('bereit');
  const [round, setRound] = useState(0);
  const [score, setScore] = useState(0);
  const [firstTry, setFirstTry] = useState(true);
  const [motif, setMotif] = useState<number[]>([]);
  const [pos, setPos] = useState(0);
  const [misses, setMisses] = useState(0);
  const [iq, setIq] = useState<IntervalQuestion | null>(null);
  const [cq, setCq] = useState<ChordQuestion | null>(null);
  const [answered, setAnswered] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string; id: number } | null>(null);
  const [listening, setListening] = useState(false);
  const [best, setBest] = useState(loadBest);
  const listeningRef = useRef(false);
  usePracticeTimer(phase === 'laeuft');
  const bestKey = mode === 'nachspielen' ? `${mode}-${length}` : mode;

  const play = async (notes: number[], chord = false) => {
    listeningRef.current = true;
    setListening(true);
    await playSequence(notes.map((n, i) => ({ note: n, time: chord ? 0 : i * 650, durationMs: chord ? 1400 : 600, velocity: 85 })));
    listeningRef.current = false;
    setListening(false);
  };

  const newTask = (r: number) => {
    setRound(r);
    setFirstTry(true);
    setAnswered([]);
    setMisses(0);
    setPos(0);
    setFeedback(null);
    if (mode === 'nachspielen') {
      const m = makeMotif(length, Math.random);
      setMotif(m);
      setTimeout(() => void play(m), 500);
    } else if (mode === 'intervalle') {
      const q = intervalQuestion(Math.random);
      setIq(q);
      setTimeout(() => void play([q.low, q.high]), 400);
    } else {
      const q = majorMinorQuestion(Math.random);
      setCq(q);
      setTimeout(() => void play(q.notes, true), 400);
    }
  };

  const start = () => {
    setScore(0);
    setPhase('laeuft');
    newTask(1);
  };

  const finishTask = (wasFirst: boolean) => {
    const nextScore = score + (wasFirst ? 1 : 0);
    setScore(nextScore);
    setTimeout(() => {
      if (round >= ROUND) {
        setPhase('fertig');
        const ratio = nextScore / ROUND;
        if (ratio > (best[bestKey] ?? 0)) {
          const nb = { ...best, [bestKey]: ratio };
          setBest(nb);
          try {
            localStorage.setItem(profileLocalKey(BEST_KEY), JSON.stringify(nb));
          } catch {
            /* egal */
          }
        }
      } else newTask(round + 1);
    }, 1300);
  };

  const replay = () => {
    if (mode === 'nachspielen') {
      setPos(0);
      void play(motif);
    } else if (mode === 'intervalle' && iq) void play([iq.low, iq.high]);
    else if (cq) void play(cq.notes, true);
  };

  // Nachspielen: gespielte Töne prüfen
  useEffect(
    () =>
      onNote((e) => {
        if (e.type !== 'noteon' || mode !== 'nachspielen' || phase !== 'laeuft' || listeningRef.current || pos >= motif.length) return;
        const id = Date.now();
        if (e.note === motif[pos]) {
          const p = pos + 1;
          setPos(p);
          if (p >= motif.length) {
            setFeedback({ ok: true, text: firstTry ? 'Richtig – auf Anhieb!' : 'Richtig!', id });
            finishTask(firstTry);
          }
        } else {
          setFirstTry(false);
          setMisses((m) => m + 1);
          setPos(0);
          setFeedback({ ok: false, text: `Das war ${noteName(e.note)}. Nochmal von vorn – hör genau hin.`, id });
          setTimeout(() => void play(motif), 900);
        }
      }),
    [mode, phase, pos, motif, firstTry, round, score],
  );

  const answer = (opt: string) => {
    const right = mode === 'intervalle' ? iq?.answer : cq?.answer;
    if (!right || answered.includes(opt)) return;
    const id = Date.now();
    if (opt === right) {
      setFeedback({ ok: true, text: firstTry ? 'Richtig – auf Anhieb!' : 'Richtig!', id });
      setAnswered((a) => [...a, opt]);
      finishTask(firstTry);
    } else {
      setFirstTry(false);
      setAnswered((a) => [...a, opt]);
      setFeedback({ ok: false, text: 'Nicht ganz – hör noch einmal.', id });
      replay();
    }
  };

  useEffect(() => () => stopAll(), []);
  useControlAction(
    (a) => {
      if (a === 'next' && phase !== 'laeuft') start();
      else if (a === 'next' || a === 'repeat') replay();
    },
    [phase, mode, motif, iq, cq, length],
  );

  const options = mode === 'intervalle' ? (iq?.options ?? []) : ['Dur', 'Moll'];
  const right = mode === 'intervalle' ? iq?.answer : cq?.answer;
  const reveal = mode === 'nachspielen' && misses >= 3;

  return (
    <>
      <div class="page-title">
        <h1>Gehörbildung</h1>
        <div class="t-micro">Hören, erkennen, nachspielen – das Ohr trainieren wie die Finger.</div>
      </div>
      <div class="statusbar">
        <div>
          <div class="segmented glass" role="group" aria-label="Übung">
            {MODES.map((m) => (
              <button key={m.id} aria-pressed={mode === m.id} disabled={phase === 'laeuft'} onClick={() => setMode(m.id)}>
                {m.label}
              </button>
            ))}
          </div>
          {mode === 'nachspielen' && (
            <div class="segmented glass" role="group" aria-label="Länge">
              {[3, 4, 5].map((l) => (
                <button key={l} aria-pressed={length === l} disabled={phase === 'laeuft'} onClick={() => setLength(l)}>
                  {l} Töne
                </button>
              ))}
            </div>
          )}
        </div>
        <div>{best[bestKey] !== undefined && <span class="chip">Bestwert {fmtPercent(best[bestKey])}</span>}</div>
      </div>
      <section class="glass card stack-v">
        {phase === 'bereit' && (
          <>
            <div class="t-body">{MODES.find((m) => m.id === mode)!.text}</div>
            <div class="button-row">
              <button class="btn btn-primary btn-lg" onClick={start}>
                <IconPlay /> Start ({ROUND} Aufgaben)
              </button>
            </div>
            {settings.controlKeysEnabled && <div class="t-micro">Am Klavier: {describeKey(settings.controlKeys.next)} = Start / nochmal anhören</div>}
          </>
        )}
        {phase === 'laeuft' && (
          <>
            <div class="card-head">
              <span class="t-micro num">
                Aufgabe {round} von {ROUND}
              </span>
              <span class="t-micro num">{score} auf Anhieb richtig</span>
            </div>
            <div class="ear-task">
              <span class={`ear-dot${listening ? ' is-on' : ''}`} aria-hidden="true" />
              <span class="t-headline">
                {listening ? 'Hör zu …' : mode === 'nachspielen' ? (pos > 0 ? `${pos} von ${motif.length} Tönen` : 'Jetzt du – beginne auf C') : 'Was hast du gehört?'}
              </span>
            </div>
            {mode !== 'nachspielen' && (
              <div class="quiz-options">
                {options.map((o) => (
                  <button
                    key={o}
                    class={`btn glass quiz-option${answered.includes(o) && o !== right ? ' is-wrong' : ''}${answered.includes(o) && o === right ? ' is-right' : ''}`}
                    disabled={listening || answered.includes(o) || answered.includes(right ?? '')}
                    onClick={() => answer(o)}
                  >
                    {o}
                  </button>
                ))}
              </div>
            )}
            <div class="feedback">
              {feedback && (
                <span class={`chip feedback-chip ${feedback.ok ? 'chip-pos' : 'chip-neg'}`} key={feedback.id}>
                  {feedback.text}
                </span>
              )}
            </div>
            <div class="button-row">
              <button class="btn glass" onClick={replay} disabled={listening}>
                <IconEar /> Nochmal anhören
              </button>
              <button class="btn glass" onClick={() => setPhase('bereit')}>
                Beenden
              </button>
            </div>
          </>
        )}
        {phase === 'fertig' && (
          <div class="stack-v">
            <h2 class="t-title">
              {score} von {ROUND} auf Anhieb
            </h2>
            <div class="t-body">
              {score >= 9 ? 'Super Ohr! Probier die nächste Stufe.' : score >= 6 ? 'Gut – mit etwas Übung wird es sicherer.' : 'Hören braucht Zeit. Jeden Tag ein paar Minuten wirkt Wunder.'}
            </div>
            <div class="button-row">
              <button class="btn btn-primary" onClick={start}>
                <IconRepeat /> Nochmal
              </button>
            </div>
          </div>
        )}
      </section>
      {mode === 'nachspielen' && (
        <Keyboard
          size="large"
          interactive
          active={active}
          low={60}
          high={72}
          marked={new Set(reveal ? motif.slice(pos, pos + 1) : phase === 'laeuft' && pos === 0 ? [60] : [])}
          labels={settings.showAllNames ? 'white' : 'c'}
        />
      )}
    </>
  );
}

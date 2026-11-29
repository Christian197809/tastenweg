import { noteName } from '../midi/notes';
import type { Accept, Lesson, Step } from '../content/types';

/**
 * Übungs-Engine für den Wartemodus. Reine Funktionen: Zustand rein,
 * neuer Zustand raus – dadurch gut testbar und unabhängig von der Oberfläche.
 */

export type FeedbackKind = 'richtig' | 'falsch' | 'schon' | 'geschafft';

export interface Feedback {
  kind: FeedbackKind;
  message: string;
  /** Gespielte Note (für Hervorhebung auf der Klaviatur). */
  note?: number;
  /** Fortlaufende Nummer, damit gleiche Rückmeldungen erneut animiert werden. */
  id: number;
}

export interface StepProgress {
  /** Gefundene Treffer (Schlüssel je nach distinctBy). */
  found: string[];
  /** Gefundene Noten (zur Anzeige). */
  foundNotes: number[];
  /** Position in der Notenfolge (play). */
  pos: number;
  complete: boolean;
  /** Quiz: falsch beantwortete Optionen. */
  wrongOptions: number[];
  /** Lese-Schritt: zufällig gewählte Zielnoten. */
  targets: number[];
  /** Fehlversuche bei der aktuellen Zielnote (für Hilfe). */
  missesHere: number;
}

export interface RunState {
  stepIndex: number;
  step: StepProgress;
  correct: number;
  wrong: number;
  /** Fehler pro erwarteter Note (für spätere Wiederholung). */
  mistakes: Record<number, number>;
  feedback: Feedback | null;
  finished: boolean;
}

const emptyStep = (): StepProgress => ({ found: [], foundNotes: [], pos: 0, complete: false, wrongOptions: [], targets: [], missesHere: 0 });

/** Zufällige Zielnoten ohne direkte Wiederholung; weights erhöht die Chance schwacher Noten. */
export function readTargets(pool: number[], count: number, rand: () => number = Math.random, weights?: (note: number) => number): number[] {
  const out: number[] = [];
  for (let i = 0; i < count; i++) {
    const options = pool.length > 1 ? pool.filter((x) => x !== out[i - 1]) : pool;
    const w = options.map((x) => Math.max(0.1, weights ? weights(x) : 1));
    let r = rand() * w.reduce((a, b) => a + b, 0);
    let pick = options[options.length - 1];
    for (let k = 0; k < options.length; k++) {
      r -= w[k];
      if (r <= 0) {
        pick = options[k];
        break;
      }
    }
    out.push(pick);
  }
  return out;
}

/** Lese-Schritt vorbereiten (Zielnoten festlegen), falls noch nicht geschehen. */
export function withTargets(lesson: Lesson, s: RunState, rand: () => number = Math.random): RunState {
  const step = currentStep(lesson, s);
  if (step.kind !== 'read' || s.step.targets.length) return s;
  return { ...s, step: { ...s.step, targets: readTargets(step.pool, step.count, rand) } };
}

export function startRun(): RunState {
  return { stepIndex: 0, step: emptyStep(), correct: 0, wrong: 0, mistakes: {}, feedback: null, finished: false };
}

export function currentStep(lesson: Lesson, s: RunState): Step {
  return lesson.steps[Math.min(s.stepIndex, lesson.steps.length - 1)];
}

/** Infos sind sofort „erledigt“; alles andere erst nach Erfüllen der Aufgabe. */
export function isStepComplete(lesson: Lesson, s: RunState): boolean {
  return currentStep(lesson, s).kind === 'info' || s.step.complete;
}

export function accepts(accept: Accept, note: number): boolean {
  if ('any' in accept) return true;
  if ('notes' in accept) return accept.notes.includes(note);
  return accept.pitchClasses.includes(note % 12);
}

/** Noten, die eine Aufgabe ausdrücklich verlangt (Steuertasten treten dann zurück). */
export function claimedNotes(step: Step): (note: number) => boolean {
  if (step.kind === 'play') {
    const set = new Set(step.notes.map((x) => x.note));
    return (note) => set.has(note);
  }
  if (step.kind === 'read') {
    const set = new Set(step.pool);
    return (note) => set.has(note);
  }
  if (step.kind === 'rhythm') {
    const set = new Set(step.notes.filter((x) => x.note !== null).map((x) => x.note as number));
    return (note) => set.has(note);
  }
  if (step.kind === 'find' && !('any' in step.accept)) {
    const accept = step.accept;
    return (note) => accepts(accept, note);
  }
  return () => false;
}

let feedbackId = 0;
const fb = (kind: FeedbackKind, message: string, note?: number): Feedback => ({ kind, message, note, id: ++feedbackId });

function addMistake(m: Record<number, number>, note: number): Record<number, number> {
  return { ...m, [note]: (m[note] ?? 0) + 1 };
}

/** Eine gespielte Note (Note On) auswerten. */
export function handleNote(lesson: Lesson, s: RunState, note: number): RunState {
  if (s.finished) return s;
  const step = currentStep(lesson, s);
  if (s.step.complete) return s;

  if (step.kind === 'play') {
    const expected = step.notes[s.step.pos];
    if (note === expected.note) {
      const pos = s.step.pos + 1;
      const complete = pos >= step.notes.length;
      return {
        ...s,
        correct: s.correct + 1,
        step: { ...s.step, pos, complete, missesHere: 0 },
        feedback: complete ? fb('geschafft', 'Geschafft!', note) : fb('richtig', 'Richtig!', note),
      };
    }
    return {
      ...s,
      wrong: s.wrong + 1,
      mistakes: addMistake(s.mistakes, expected.note),
      step: { ...s.step, missesHere: s.step.missesHere + 1 },
      feedback: fb('falsch', `Das war ${noteName(note)} – gesucht ist ${noteName(expected.note)}.`, note),
    };
  }

  if (step.kind === 'read') {
    const expected = s.step.targets[s.step.pos];
    if (expected === undefined) return s;
    if (note === expected) {
      const pos = s.step.pos + 1;
      const complete = pos >= s.step.targets.length;
      return {
        ...s,
        correct: s.correct + 1,
        step: { ...s.step, pos, complete, missesHere: 0 },
        feedback: complete ? fb('geschafft', 'Geschafft!', note) : fb('richtig', `Richtig – das war ${noteName(note)}!`, note),
      };
    }
    const sameName = note % 12 === expected % 12;
    return {
      ...s,
      wrong: s.wrong + 1,
      mistakes: addMistake(s.mistakes, expected),
      step: { ...s.step, missesHere: s.step.missesHere + 1 },
      feedback: fb(
        'falsch',
        sameName ? `Richtiger Name, aber falsche Oktave – such das ${noteName(expected)}.` : `Das war ${noteName(note)}. Schau nochmal genau hin.`,
        note,
      ),
    };
  }

  if (step.kind === 'find') {
    if (!accepts(step.accept, note)) {
      return {
        ...s,
        wrong: s.wrong + 1,
        feedback: fb('falsch', step.hint ? `Das war ${noteName(note)}. ${step.hint}` : `Das war ${noteName(note)}.`, note),
      };
    }
    const key = step.distinctBy === 'octave' ? `o${Math.floor(note / 12)}` : `n${note}`;
    if (s.step.found.includes(key)) {
      return { ...s, feedback: fb('schon', 'Die hattest du schon – such eine andere.', note) };
    }
    const found = [...s.step.found, key];
    const complete = found.length >= step.count;
    const left = step.count - found.length;
    return {
      ...s,
      correct: s.correct + 1,
      step: { ...s.step, found, foundNotes: [...s.step.foundNotes, note], complete },
      feedback: complete
        ? fb('geschafft', 'Geschafft!', note)
        : fb('richtig', step.count > 1 ? `Richtig! Noch ${left}.` : 'Richtig!', note),
    };
  }

  return s; // info/quiz: Tasten werden ignoriert
}

export function answerQuiz(lesson: Lesson, s: RunState, option: number): RunState {
  const step = currentStep(lesson, s);
  if (step.kind !== 'quiz' || s.step.complete || s.step.wrongOptions.includes(option)) return s;
  if (option === step.answer) {
    return {
      ...s,
      correct: s.correct + 1,
      step: { ...s.step, complete: true },
      feedback: fb('geschafft', step.explain ? `Richtig! ${step.explain}` : 'Richtig!'),
    };
  }
  return {
    ...s,
    wrong: s.wrong + 1,
    step: { ...s.step, wrongOptions: [...s.step.wrongOptions, option] },
    feedback: fb('falsch', 'Nicht ganz – versuch es noch einmal.'),
  };
}

/**
 * Ergebnis eines Rhythmus-Durchgangs übernehmen. Jeder Durchgang zählt:
 * score × Notenzahl als richtig, der Rest als daneben.
 */
export function applyRhythmResult(lesson: Lesson, s: RunState, score: number, notes: number, pass: number): RunState {
  const step = currentStep(lesson, s);
  if (step.kind !== 'rhythm' || s.step.complete) return s;
  const good = Math.round(Math.max(0, Math.min(1, score)) * notes);
  const passed = score >= pass;
  return {
    ...s,
    correct: s.correct + good,
    wrong: s.wrong + (notes - good),
    step: { ...s.step, complete: passed },
    feedback: passed ? fb('geschafft', 'Geschafft!') : fb('falsch', 'Noch nicht ganz – versuch es nochmal.'),
  };
}

/** Schritte, die die Oberfläche selbst prüft (Kalibrierung, Pedal), als erledigt markieren. */
export function markComplete(lesson: Lesson, s: RunState): RunState {
  const step = currentStep(lesson, s);
  if ((step.kind !== 'dynamics-calibration' && step.kind !== 'pedal-press') || s.step.complete) return s;
  return { ...s, step: { ...s.step, complete: true }, feedback: fb('geschafft', 'Geschafft!') };
}

/** Zum nächsten Schritt – nur wenn der aktuelle erledigt ist. */
export function nextStep(lesson: Lesson, s: RunState): RunState {
  if (s.finished || !isStepComplete(lesson, s)) return s;
  if (s.stepIndex + 1 >= lesson.steps.length) return { ...s, finished: true, feedback: null };
  return { ...s, stepIndex: s.stepIndex + 1, step: emptyStep(), feedback: null };
}

/** Aktuellen Schritt neu beginnen (Zähler für richtig/falsch bleiben). */
export function restartStep(s: RunState): RunState {
  if (s.finished) return s;
  return { ...s, step: emptyStep(), feedback: null };
}

export interface RunResult {
  accuracy: number;
  stars: number;
  correct: number;
  wrong: number;
}

export function starsFor(accuracy: number): number {
  if (accuracy >= 0.95) return 3;
  if (accuracy >= 0.8) return 2;
  if (accuracy >= 0.6) return 1;
  return 0;
}

export function runResult(s: RunState): RunResult {
  const total = s.correct + s.wrong;
  const accuracy = total === 0 ? 1 : s.correct / total;
  return { accuracy, stars: starsFor(accuracy), correct: s.correct, wrong: s.wrong };
}

/** Fortschritt der Lektion 0–1 (für den Balken). */
export function runProgress(lesson: Lesson, s: RunState): number {
  if (s.finished) return 1;
  const done = s.stepIndex + (isStepComplete(lesson, s) ? 1 : 0);
  return done / lesson.steps.length;
}

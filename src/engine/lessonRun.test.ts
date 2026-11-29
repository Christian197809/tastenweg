import { describe, expect, it } from 'vitest';
import { n, seq, type Lesson } from '../content/types';
import { allLessons, chapters, currentLesson, isUnlocked, nextLesson } from '../content';
import { HIGHEST_KEY, LOWEST_KEY } from '../midi/notes';
import {
  answerQuiz,
  claimedNotes,
  handleNote,
  isStepComplete,
  nextStep,
  readTargets,
  restartStep,
  withTargets,
  runProgress,
  runResult,
  startRun,
  starsFor,
} from './lessonRun';

const lesson: Lesson = {
  id: 'test',
  title: 'Test',
  summary: '',
  minutes: 1,
  steps: [
    { kind: 'info', title: 'Hallo', text: 'Los geht’s' },
    { kind: 'play', instruction: 'C D E', notes: seq('rechts', 'C4 D4 E4', [1, 2, 3]) },
    { kind: 'find', instruction: 'Alle Cs', accept: { pitchClasses: [0] }, count: 2 },
    { kind: 'find', instruction: '2er-Gruppen', accept: { pitchClasses: [1, 3] }, count: 2, distinctBy: 'octave' },
    { kind: 'quiz', question: '?', options: ['a', 'b'], answer: 1 },
  ],
};

function playAll(s: ReturnType<typeof startRun>, notes: number[]) {
  return notes.reduce((st, note) => handleNote(lesson, st, note), s);
}

describe('Wartemodus', () => {
  it('Info-Schritte sind sofort erledigt', () => {
    const s = startRun();
    expect(isStepComplete(lesson, s)).toBe(true);
    expect(nextStep(lesson, s).stepIndex).toBe(1);
  });

  it('wartet auf die richtige Note und zählt Fehler', () => {
    let s = nextStep(lesson, startRun());
    s = handleNote(lesson, s, n('C4'));
    expect(s.step.pos).toBe(1);
    s = handleNote(lesson, s, n('F4'));
    expect(s.step.pos).toBe(1);
    expect(s.feedback?.kind).toBe('falsch');
    expect(s.feedback?.message).toBe('Das war F4 – gesucht ist D4.');
    expect(s.mistakes[n('D4')]).toBe(1);
    s = playAll(s, [n('D4'), n('E4')]);
    expect(s.step.complete).toBe(true);
    expect(s.feedback?.kind).toBe('geschafft');
    expect(s.correct).toBe(3);
    expect(s.wrong).toBe(1);
  });

  it('lässt nicht weiter, bevor die Aufgabe erledigt ist', () => {
    const s = nextStep(lesson, startRun());
    expect(nextStep(lesson, s)).toBe(s);
  });

  it('ignoriert Noten nach Abschluss eines Schritts', () => {
    let s = playAll(nextStep(lesson, startRun()), [n('C4'), n('D4'), n('E4')]);
    const before = s;
    s = handleNote(lesson, s, n('A0'));
    expect(s).toBe(before);
  });

  it('Suchaufgaben zählen verschiedene Treffer', () => {
    let s = startRun();
    s = { ...s, stepIndex: 2 };
    s = handleNote(lesson, s, n('C4'));
    s = handleNote(lesson, s, n('C4'));
    expect(s.feedback?.kind).toBe('schon');
    expect(s.step.found).toHaveLength(1);
    s = handleNote(lesson, s, n('D4'));
    expect(s.feedback?.kind).toBe('falsch');
    s = handleNote(lesson, s, n('C6'));
    expect(s.step.complete).toBe(true);
    expect(s.step.foundNotes).toEqual([n('C4'), n('C6')]);
  });

  it('Gruppen zählen pro Oktave', () => {
    let s = { ...startRun(), stepIndex: 3 };
    s = handleNote(lesson, s, n('Cis4'));
    s = handleNote(lesson, s, n('Dis4'));
    expect(s.feedback?.kind).toBe('schon');
    s = handleNote(lesson, s, n('Dis5'));
    expect(s.step.complete).toBe(true);
  });

  it('Quiz: falsche Antwort zählt, richtige schließt ab', () => {
    let s = { ...startRun(), stepIndex: 4 };
    s = answerQuiz(lesson, s, 0);
    expect(s.wrong).toBe(1);
    expect(s.step.complete).toBe(false);
    s = answerQuiz(lesson, s, 0);
    expect(s.wrong).toBe(1); // dieselbe falsche Antwort zählt nicht doppelt
    s = answerQuiz(lesson, s, 1);
    expect(s.step.complete).toBe(true);
    s = nextStep(lesson, s);
    expect(s.finished).toBe(true);
    expect(runProgress(lesson, s)).toBe(1);
  });

  it('Neustart eines Schritts setzt nur den Schritt zurück', () => {
    let s = handleNote(lesson, nextStep(lesson, startRun()), n('C4'));
    s = restartStep(s);
    expect(s.step.pos).toBe(0);
    expect(s.correct).toBe(1);
  });

  it('Steuertasten treten zurück, wenn die Aufgabe die Taste verlangt', () => {
    const allCs = claimedNotes(lesson.steps[2]);
    expect(allCs(n('C1'))).toBe(true);
    expect(allCs(n('A0'))).toBe(false);
    expect(claimedNotes(lesson.steps[0])(n('C1'))).toBe(false);
  });
});

describe('Sterne', () => {
  it('vergibt Sterne nach Genauigkeit', () => {
    expect(starsFor(1)).toBe(3);
    expect(starsFor(0.95)).toBe(3);
    expect(starsFor(0.85)).toBe(2);
    expect(starsFor(0.6)).toBe(1);
    expect(starsFor(0.5)).toBe(0);
  });
  it('ohne Fehler drei Sterne', () => {
    expect(runResult({ ...startRun(), correct: 10 }).stars).toBe(3);
    expect(runResult({ ...startRun(), correct: 7, wrong: 3 }).stars).toBe(1);
  });
});

describe('Lerninhalte', () => {
  it('haben eindeutige IDs und gültige Noten', () => {
    const ids = new Set<string>();
    for (const l of allLessons) {
      expect(ids.has(l.id)).toBe(false);
      ids.add(l.id);
      expect(l.steps.length).toBeGreaterThan(0);
      for (const st of l.steps) {
        if (st.kind === 'play') {
          expect(st.notes.length).toBeGreaterThan(0);
          for (const x of st.notes) {
            expect(x.note).toBeGreaterThanOrEqual(LOWEST_KEY);
            expect(x.note).toBeLessThanOrEqual(HIGHEST_KEY);
            if (st.view) {
              expect(x.note).toBeGreaterThanOrEqual(st.view.low);
              expect(x.note).toBeLessThanOrEqual(st.view.high);
            }
          }
        }
        if (st.kind === 'quiz') expect(st.answer).toBeLessThan(st.options.length);
        if (st.kind === 'find' && 'pitchClasses' in st.accept) {
          // Die verlangte Anzahl muss auf 88 Tasten erreichbar sein.
          const pcs = st.accept.pitchClasses;
          const keys = new Set<string>();
          for (let k = LOWEST_KEY; k <= HIGHEST_KEY; k++)
            if (pcs.includes(k % 12)) keys.add(st.distinctBy === 'octave' ? `o${Math.floor(k / 12)}` : `n${k}`);
          expect(keys.size).toBeGreaterThanOrEqual(st.count);
        }
      }
    }
  });

  it('Kapitel 1 und 2 sind gefüllt', () => {
    expect(chapters[0].lessons.length).toBeGreaterThanOrEqual(5);
    expect(chapters[1].lessons.length).toBeGreaterThanOrEqual(5);
  });

  it('schaltet Lektionen der Reihe nach frei', () => {
    const [a, b, c] = allLessons;
    expect(isUnlocked(a.id, {})).toBe(true);
    expect(isUnlocked(b.id, {})).toBe(false);
    expect(isUnlocked(b.id, { [a.id]: 1 })).toBe(true);
    expect(isUnlocked(c.id, { [a.id]: 3, [b.id]: 0 })).toBe(false);
    expect(currentLesson({ [a.id]: 2 }).id).toBe(b.id);
    expect(nextLesson(a.id)?.id).toBe(b.id);
  });
});

describe('Lese-Schritt', () => {
  const readLesson: Lesson = {
    id: 'read',
    title: 'Lesen',
    summary: '',
    minutes: 1,
    steps: [{ kind: 'read', instruction: 'Lies', pool: [n('C4'), n('D4'), n('E4')], count: 4 }],
  };

  it('wählt Zielnoten ohne direkte Wiederholung', () => {
    let i = 0;
    const seqRand = () => [0, 0, 0.99, 0.5][i++ % 4];
    const t = readTargets([60, 62, 64], 4, seqRand);
    expect(t).toHaveLength(4);
    for (let k = 1; k < t.length; k++) expect(t[k]).not.toBe(t[k - 1]);
  });

  it('bevorzugt schwache Noten', () => {
    const t = readTargets([60, 62], 200, Math.random, (x) => (x === 62 ? 9 : 1));
    // Ohne Wiederholungsverbot wäre 62 viel häufiger; mit Verbot wechseln sie sich trotzdem ab.
    expect(t.filter((x) => x === 62).length).toBeGreaterThanOrEqual(t.filter((x) => x === 60).length);
  });

  it('wertet gelesene Noten aus und hilft bei falscher Oktave', () => {
    let s = withTargets(readLesson, startRun(), () => 0);
    expect(s.step.targets).toHaveLength(4);
    const first = s.step.targets[0];
    s = handleNote(readLesson, s, first + 12);
    expect(s.feedback?.message).toContain('falsche Oktave');
    expect(s.step.missesHere).toBe(1);
    s = handleNote(readLesson, s, first);
    expect(s.step.pos).toBe(1);
    expect(s.step.missesHere).toBe(0);
    for (const t of s.step.targets.slice(1)) s = handleNote(readLesson, s, t);
    expect(s.step.complete).toBe(true);
    expect(withTargets(readLesson, s)).toBe(s);
  });
});

describe('Zusätze im Rhythmus-Format', () => {
  it('liest Dynamik und Pedal', async () => {
    const { rhythm } = await import('../content/types');
    const r = rhythm('rechts', 'C4:2@p@ped P:1 E4@f');
    expect(r[0]).toMatchObject({ dyn: 'p', pedal: 'wechsel', duration: 2 });
    expect(r[1]).toMatchObject({ dyn: 'f', beat: 3 });
    expect(() => rhythm('rechts', 'C4@xx')).toThrow();
  });
});

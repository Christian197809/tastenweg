import { chordSpans, chordTargets, parseChordLine } from '../engine/accompaniment';
import { view, type Chapter, type Step } from './types';
import { findSong } from './songs';

/** Rhythmus-Schritt: nach Akkordsymbolen begleiten (Grundton oder ganzer Akkord in beliebiger Lage). */
export function symbolStep(instruction: string, line: string, mode: 'bass' | 'akkord', bpm: number, melodyFrom?: string): Step {
  const bars = parseChordLine(line);
  const song = melodyFrom ? findSong(melodyFrom) : undefined;
  return {
    kind: 'rhythm',
    instruction,
    bpm,
    beatsPerBar: song?.beatsPerBar ?? 4,
    notes: chordTargets(chordSpans(bars, song?.beatsPerBar ?? 4), mode),
    accompaniment: song?.right,
    chordChart: bars.map((b) => b.join(' ')),
    hideNotes: true,
    view: view('C2', 'C5'),
  };
}

const mary = findSong('mary')!;
const jingle = findSong('jingle')!;

export const chapter15: Chapter = {
  id: 'k15',
  number: 15,
  title: 'Begleiten nach Akkordsymbolen',
  summary: 'Lieder begleiten, wenn nur C, F, G darübersteht',
  lessons: [
    {
      id: 'k15-l1',
      title: 'Akkordsymbole lesen',
      summary: 'Was C, Am und G7 bedeuten',
      minutes: 4,
      steps: [
        {
          kind: 'info',
          title: 'Ein Buchstabe – ein Akkord',
          text: 'In Liederbüchern steht über der Melodie oft nur ein Symbol: C, F, G, Am. Der Buchstabe ist der Grundton. Großbuchstabe allein = Dur, „m“ dahinter = Moll, „7“ = mit Septime. Achtung: „B“ ist im Deutschen B-Dur, „H“ ist H-Dur.',
        },
        { kind: 'quiz', question: 'Welche Töne hat der C-Akkord?', options: ['C – E – G', 'C – F – A', 'C – Es – G'], answer: 0 },
        { kind: 'quiz', question: 'Welche Töne hat F?', options: ['F – A – C', 'F – As – C', 'F – G – A'], answer: 0 },
        { kind: 'quiz', question: 'Welche Töne hat G?', options: ['G – H – D', 'G – B – D', 'G – A – H'], answer: 0 },
        { kind: 'quiz', question: 'Was bedeutet „Am“?', options: ['A-Dur', 'a-Moll: A – C – E', 'A mit Septime'], answer: 1 },
        { kind: 'quiz', question: 'Was ist der Grundton von „G7“?', options: ['G', 'F', 'D'], answer: 0, explain: 'G7 = G – H – D plus die Septime F.' },
      ],
    },
    {
      id: 'k15-l2',
      title: 'Grundtöne nach Symbolen',
      summary: 'Links den Grundton jedes Akkords',
      minutes: 4,
      steps: [
        {
          kind: 'info',
          title: 'Die einfachste Begleitung',
          text: 'Spiel links zu jedem Symbol nur seinen Grundton – in welcher Oktave, ist egal. Es gibt keine fallenden Noten: Lies die Symbole, der aktuelle Takt leuchtet.',
        },
        symbolStep('Grundtöne: C – F – G – C, je ein Takt.', 'C | F | G | C', 'bass', 60),
        symbolStep('Etwas länger: C – Am – F – G – C – F – G – C.', 'C | Am | F | G | C | F | G | C', 'bass', 66),
      ],
    },
    {
      id: 'k15-l3',
      title: 'Akkorde greifen',
      summary: 'Drei Töne – in jeder Lage',
      minutes: 5,
      steps: [
        {
          kind: 'info',
          title: 'Kurze Wege',
          text: 'Jetzt den ganzen Akkord, alle drei Töne zusammen. Jede Lage zählt – nimm die, für die deine Hand am wenigsten springen muss: C-E-G → C-F-A → H-D-G → C-E-G.',
        },
        symbolStep('Akkorde: C – F – G – C.', 'C | F | G | C', 'akkord', 56),
        symbolStep('Mit Moll: C – Am – F – G.', 'C | Am | F | G', 'akkord', 56),
      ],
    },
    {
      id: 'k15-l4',
      title: 'Ein Lied begleiten',
      summary: 'Die App singt, du begleitest',
      minutes: 5,
      steps: [
        {
          kind: 'info',
          title: 'Wie in der Familie',
          text: 'Die App spielt die Melodie von „Mary hatte ein kleines Lamm“, du begleitest nach den Symbolen. Erst Grundtöne, dann Akkorde.',
        },
        symbolStep('Grundtöne zur Melodie.', mary.chords!.join(' | '), 'bass', 80, 'mary'),
        symbolStep('Akkorde zur Melodie.', mary.chords!.join(' | '), 'akkord', 76, 'mary'),
      ],
    },
    {
      id: 'k15-l5',
      title: 'Abschluss: Jingle Bells begleiten',
      summary: '16 Takte nach Symbolen',
      minutes: 6,
      steps: [
        symbolStep('Jingle Bells – Akkorde nach Symbolen, die App spielt die Melodie.', jingle.chords!.join(' | '), 'akkord', 96, 'jingle'),
        {
          kind: 'info',
          title: 'Im Liederbuch weiter',
          text: 'Im Liederbuch kannst du bei jedem Lied mit Akkorden die linke Hand umschalten: Basston, Akkorde, Bass–Akkord, Um-pa-pa (3/4) oder Arpeggio. So klingt dasselbe Lied jedes Mal anders.',
        },
      ],
    },
  ],
};

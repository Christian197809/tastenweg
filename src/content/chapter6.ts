import { n, rhythm, view, type Chapter, type Finger } from './types';
import { both } from './chapter5';

const rhView = view('C4', 'C5', { fingers: { [n('C4')]: 1, [n('D4')]: 2, [n('E4')]: 3, [n('F4')]: 4, [n('G4')]: 5 } as Record<number, Finger> });

export const chapter6: Chapter = {
  id: 'k6',
  number: 6,
  title: 'Dynamik & Pedal',
  summary: 'Leise und laut spielen, das Haltepedal richtig wechseln',
  lessons: [
    {
      id: 'k6-l1',
      title: 'Leise und laut',
      summary: 'Wie fest du anschlägst, so laut klingt es',
      minutes: 4,
      steps: [
        {
          kind: 'info',
          title: 'Anschlag',
          text: 'Beim Klavier bestimmt die Geschwindigkeit, mit der du die Taste drückst, die Lautstärke. Langsam und zart = leise. Schnell und kräftig = laut. Das Klavier misst das bei jedem Ton.',
        },
        {
          kind: 'dynamics-calibration',
          instruction: 'Zeig mir deinen Anschlag: erst 4 Töne ganz leise, dann 4 Töne ganz laut.',
        },
        {
          kind: 'rhythm',
          instruction: 'Viermal leise, dann viermal laut – immer das C.',
          bpm: 60,
          notes: rhythm('rechts', 'C4@p C4@p C4@p C4@p C4@f C4@f C4@f C4@f', [1, 1, 1, 1, 1, 1, 1, 1]),
          view: rhView,
        },
      ],
    },
    {
      id: 'k6-l2',
      title: 'p, mf und f',
      summary: 'Die Zeichen für die Lautstärke',
      minutes: 4,
      steps: [
        {
          kind: 'info',
          title: 'Dynamik-Zeichen',
          text: 'In den Noten steht die Lautstärke als Abkürzung aus dem Italienischen: p = piano (leise), mf = mezzoforte (mittel), f = forte (laut).',
        },
        { kind: 'quiz', question: 'Was bedeutet p?', options: ['leise', 'laut', 'langsam'], answer: 0 },
        { kind: 'quiz', question: 'Was bedeutet f?', options: ['leise', 'mittel', 'laut'], answer: 2 },
        {
          kind: 'rhythm',
          instruction: 'Echo: C D E laut – dann wie ein Echo leise.',
          bpm: 66,
          notes: rhythm('rechts', 'C4@f D4@f E4:2@f C4@p D4@p E4:2@p', [1, 2, 3, 1, 2, 3]),
          view: rhView,
        },
        {
          kind: 'rhythm',
          instruction: 'Lauter werden: leise – mittel – laut.',
          bpm: 66,
          notes: rhythm('rechts', 'C4@p D4@p E4@mf F4@mf G4:4@f', [1, 2, 3, 4, 5]),
          view: rhView,
        },
      ],
    },
    {
      id: 'k6-l3',
      title: 'Ein Lied mit Gefühl',
      summary: 'Ode an die Freude – erst mittel, dann leise',
      minutes: 5,
      steps: [
        {
          kind: 'info',
          title: 'Musik lebt von Lautstärke',
          text: 'Derselbe Satz klingt ganz anders, wenn du ihn leise spielst. Spiel den ersten Teil mittel (mf) und die Wiederholung leise (p).',
        },
        {
          kind: 'rhythm',
          instruction: 'Ode an die Freude, Teil 1: mittel laut (mf).',
          bpm: 80,
          notes: rhythm(
            'rechts',
            'E4@mf E4@mf F4@mf G4@mf G4@mf F4@mf E4@mf D4@mf C4@mf C4@mf D4@mf E4@mf E4:1.5@mf D4:0.5@mf D4:2@mf',
            [3, 3, 4, 5, 5, 4, 3, 2, 1, 1, 2, 3, 3, 2, 2],
          ),
          view: rhView,
        },
        {
          kind: 'rhythm',
          instruction: 'Und jetzt leise (p) – wie ein Echo.',
          bpm: 80,
          notes: rhythm(
            'rechts',
            'E4@p E4@p F4@p G4@p G4@p F4@p E4@p D4@p C4@p C4@p D4@p E4@p D4:1.5@p C4:0.5@p C4:2@p',
            [3, 3, 4, 5, 5, 4, 3, 2, 1, 1, 2, 3, 2, 1, 1],
          ),
          view: rhView,
        },
      ],
    },
    {
      id: 'k6-l4',
      title: 'Das Haltepedal',
      summary: 'Rechter Fuß, Ferse am Boden',
      minutes: 3,
      steps: [
        {
          kind: 'info',
          title: 'Das rechte Pedal',
          text: 'Das rechte Pedal heißt Haltepedal. Solange es unten ist, klingen alle Töne weiter – auch wenn du die Tasten loslässt. Die Ferse bleibt am Boden, du drückst nur mit dem Fußballen.',
          illustration: 'sitzen',
        },
        { kind: 'pedal-press', instruction: 'Drück das Pedal 3-mal ganz runter und lass es wieder ganz los.', count: 3 },
        {
          kind: 'info',
          title: 'Hör mal',
          text: 'Drück das Pedal und halte es. Spiel dann C, E und G nacheinander und lass die Tasten los – alle drei klingen weiter. Lass das Pedal los: Stille.',
          view: view('C4', 'C5', { marked: [n('C4'), n('E4'), n('G4')] }),
        },
      ],
    },
    {
      id: 'k6-l5',
      title: 'Pedal wechseln',
      summary: 'Erst der Ton, dann das Pedal',
      minutes: 5,
      steps: [
        {
          kind: 'info',
          title: 'Der Trick: erst spielen, dann treten',
          text: 'Wenn du das Pedal gleichzeitig mit der Taste wechselst, gibt es eine Lücke oder es verschwimmt. Richtig ist: Ton anschlagen – dann Fuß kurz hoch und sofort wieder runter. Der neue Ton wird vom Pedal „aufgefangen“.',
        },
        {
          kind: 'rhythm',
          instruction: 'Nach jedem Ton Pedal wechseln (gestrichelte Linie): C – F – G – C.',
          bpm: 52,
          notes: rhythm('rechts', 'C4:2@ped F4:2@ped G4:2@ped C4:2@ped', [1, 4, 5, 1]),
          view: rhView,
        },
        {
          kind: 'rhythm',
          instruction: 'Linke Hand mit Pedal: C – F – G – C, jeder Ton einen ganzen Takt.',
          bpm: 60,
          notes: rhythm('links', 'C3:4@ped F3:4@ped G3:4@ped C3:4@ped', [5, 2, 1, 5]),
          view: view('C3', 'C4'),
        },
      ],
    },
    {
      id: 'k6-l6',
      title: 'Melodie mit Pedal',
      summary: 'Ode an die Freude, links mit Pedal',
      minutes: 5,
      steps: [
        {
          kind: 'info',
          title: 'Alles zusammen',
          text: 'Die linke Hand spielt zu jedem Takt einen langen Ton – danach wechselst du das Pedal. Die rechte Hand spielt die Melodie darüber. Nimm dir Zeit: 75 % Tempo ist völlig in Ordnung.',
        },
        {
          kind: 'rhythm',
          instruction: 'Ode an die Freude, Teil 1 – beide Hände, Pedal nach jedem Basston.',
          bpm: 72,
          notes: both(
            rhythm('links', 'C3:4@ped G3:4@ped C3:4@ped G3:4@ped', [5, 1, 5, 1]),
            rhythm('rechts', 'E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 E4:1.5 D4:0.5 D4:2', [3, 3, 4, 5, 5, 4, 3, 2, 1, 1, 2, 3, 3, 2, 2]),
          ),
          view: view('C3', 'C5'),
        },
      ],
    },
  ],
};

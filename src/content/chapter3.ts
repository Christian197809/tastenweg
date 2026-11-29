import { n, rhythm, taps, view, type Chapter, type Finger } from './types';

const rhView = view('C4', 'C5', { fingers: { [n('C4')]: 1, [n('D4')]: 2, [n('E4')]: 3, [n('F4')]: 4, [n('G4')]: 5 } as Record<number, Finger> });

export const chapter3: Chapter = {
  id: 'k3',
  number: 3,
  title: 'Rhythmus',
  summary: 'Grundschlag, Viertel, Halbe, Ganze und Achtel – mit Metronom',
  lessons: [
    {
      id: 'k3-l1',
      title: 'Der Grundschlag',
      summary: 'Den Puls der Musik spüren',
      minutes: 3,
      steps: [
        {
          kind: 'info',
          title: 'Wie ein Herzschlag',
          text: 'Musik hat einen gleichmäßigen Puls – den Grundschlag. Das Metronom klickt ihn dir vor. Der erste Klick jedes Takts ist höher: Dort beginnt man wieder bei 1 zu zählen.',
        },
        {
          kind: 'info',
          title: 'So funktioniert’s',
          text: 'Die Balken fallen auf die Tasten zu. Wenn ein Balken die Linie berührt, spielst du. Zuerst kommt ein Takt zum Einzählen: 1, 2, 3, 4 – dann geht’s los.',
        },
        {
          kind: 'rhythm',
          instruction: 'Tippe zu jedem Klick eine beliebige Taste – 2 Takte.',
          bpm: 60,
          notes: taps('1 1 1 1 1 1 1 1'),
          view: view('C3', 'C6'),
        },
        {
          kind: 'rhythm',
          instruction: 'Etwas schneller – 4 Takte.',
          bpm: 76,
          notes: taps('1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1'),
          view: view('C3', 'C6'),
        },
      ],
    },
    {
      id: 'k3-l2',
      title: 'Viertelnoten',
      summary: 'Ein Ton pro Schlag',
      minutes: 4,
      steps: [
        {
          kind: 'info',
          title: 'Die Viertelnote',
          text: 'Eine Viertelnote dauert genau einen Schlag. Vier Viertel füllen einen Takt.',
          illustration: 'notenwerte',
        },
        {
          kind: 'rhythm',
          instruction: 'Spiel das mittlere C auf jeden Schlag – mit dem Daumen.',
          bpm: 66,
          notes: rhythm('rechts', 'C4 C4 C4 C4 C4 C4 C4 C4', [1, 1, 1, 1, 1, 1, 1, 1]),
          view: rhView,
        },
        {
          kind: 'rhythm',
          instruction: 'C D E F G F E D – jeder Ton ein Schlag.',
          bpm: 66,
          notes: rhythm('rechts', 'C4 D4 E4 F4 G4 F4 E4 D4 C4:4', [1, 2, 3, 4, 5, 4, 3, 2, 1]),
          view: rhView,
        },
      ],
    },
    {
      id: 'k3-l3',
      title: 'Halbe Noten',
      summary: 'Anschlagen und liegen lassen',
      minutes: 4,
      steps: [
        {
          kind: 'info',
          title: 'Die halbe Note',
          text: 'Eine halbe Note dauert zwei Schläge. Du spielst auf 1 und hältst die Taste, während du „2“ zählst.',
          illustration: 'notenwerte',
        },
        {
          kind: 'rhythm',
          instruction: 'Tippe auf 1 und 3 – zähl die 2 und 4 leise mit.',
          bpm: 72,
          notes: taps('2 2 2 2 2 2 2 2'),
          view: view('C3', 'C6'),
        },
        {
          kind: 'rhythm',
          instruction: 'C – E – G – E, jeder Ton zwei Schläge.',
          bpm: 72,
          notes: rhythm('rechts', 'C4:2 E4:2 G4:2 E4:2 D4:2 F4:2 E4:2 C4:2', [1, 3, 5, 3, 2, 4, 3, 1]),
          view: rhView,
        },
      ],
    },
    {
      id: 'k3-l4',
      title: 'Ganze Noten und Mischungen',
      summary: 'Vier Schläge lang – und alles gemischt',
      minutes: 4,
      steps: [
        {
          kind: 'info',
          title: 'Die ganze Note',
          text: 'Eine ganze Note dauert vier Schläge – einen ganzen Takt. Anschlagen und bis zur nächsten 1 halten.',
          illustration: 'notenwerte',
        },
        {
          kind: 'rhythm',
          instruction: 'C, dann G, dann E, dann C – jeder Ton einen ganzen Takt.',
          bpm: 80,
          notes: rhythm('rechts', 'C4:4 G4:4 E4:4 C4:4', [1, 5, 3, 1]),
          view: rhView,
        },
        {
          kind: 'rhythm',
          instruction: 'Viertel und Halbe gemischt: C D E – | E D C –',
          bpm: 72,
          notes: rhythm('rechts', 'C4 D4 E4:2 E4 D4 C4:2 C4 E4 G4:2 G4 E4 C4:2', [1, 2, 3, 3, 2, 1, 1, 3, 5, 5, 3, 1]),
          view: rhView,
        },
      ],
    },
    {
      id: 'k3-l5',
      title: 'Hänschen klein im Takt',
      summary: 'Dein erstes Lied mit Rhythmus',
      minutes: 5,
      steps: [
        {
          kind: 'info',
          title: 'Jetzt im Takt',
          text: 'Du kennst „Hänschen klein“ schon. Jetzt spielst du es im richtigen Rhythmus. Hör es dir zuerst mit „Vorspielen“ an – wenn es zu schnell ist, stell 75 % ein.',
          view: rhView,
        },
        {
          kind: 'rhythm',
          instruction: 'Teil 1: „Hänschen klein, ging allein, in die weite Welt hinein“',
          bpm: 84,
          notes: rhythm('rechts', 'G4 E4 E4:2 F4 D4 D4:2 C4 D4 E4 F4 G4 G4 G4:2', [5, 3, 3, 4, 2, 2, 1, 2, 3, 4, 5, 5, 5]),
          view: rhView,
        },
        {
          kind: 'rhythm',
          instruction: 'Teil 2: „Stock und Hut steht ihm gut, ist gar wohlgemut“',
          bpm: 84,
          notes: rhythm('rechts', 'G4 E4 E4:2 F4 D4 D4:2 C4 E4 G4 G4 C4:4', [5, 3, 3, 4, 2, 2, 1, 3, 5, 5, 1]),
          view: rhView,
        },
      ],
    },
    {
      id: 'k3-l6',
      title: 'Achtelnoten',
      summary: 'Zwei Töne pro Schlag',
      minutes: 4,
      steps: [
        {
          kind: 'info',
          title: 'Die Achtelnote',
          text: 'Eine Achtelnote dauert einen halben Schlag – zwei Achtel passen in einen Schlag. Zähl dazu: „1 und 2 und 3 und 4 und“.',
          illustration: 'notenwerte',
        },
        {
          kind: 'rhythm',
          instruction: 'Tippe: Viertel, Viertel, zwei Achtel, Viertel – zweimal.',
          bpm: 60,
          notes: taps('1 1 0.5 0.5 1 1 1 0.5 0.5 1'),
          view: view('C3', 'C6'),
        },
        {
          kind: 'rhythm',
          instruction: 'C C D D E – mit Achteln: „1 und 2 und 3“',
          bpm: 60,
          notes: rhythm('rechts', 'C4:0.5 C4:0.5 D4:0.5 D4:0.5 E4:2 E4:0.5 E4:0.5 D4:0.5 D4:0.5 C4:2', [1, 1, 2, 2, 3, 3, 3, 2, 2, 1]),
          view: rhView,
        },
      ],
    },
  ],
};

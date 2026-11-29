import { n, rhythm, seq, view, type Chapter } from './types';
import { both } from './chapter5';

export const chapter11: Chapter = {
  id: 'k11',
  number: 11,
  title: 'Neue Tonarten',
  summary: 'G-Dur mit einem Kreuz, F-Dur mit einem Be',
  lessons: [
    {
      id: 'k11-l1',
      title: 'G-Dur',
      summary: 'Ein Kreuz: Fis',
      minutes: 4,
      steps: [
        {
          kind: 'info',
          title: 'Vorzeichen am Anfang',
          text: 'Steht am Zeilenanfang ein Kreuz auf der F-Linie, wird jedes F zu Fis – im ganzen Stück. Das ist G-Dur: G A H C D E Fis G.',
          view: view('G4', 'G5', { marked: [n('Fis5')] }),
        },
        { kind: 'play', instruction: 'G-Dur-Tonleiter aufwärts: Daumenuntersatz nach dem H.', notes: seq('rechts', 'G4 A4 H4 C5 D5 E5 Fis5 G5', [1, 2, 3, 1, 2, 3, 4, 5]), view: view('G4', 'G5'), key: 'G', notation: true },
        { kind: 'play', instruction: 'Und abwärts.', notes: seq('rechts', 'G5 Fis5 E5 D5 C5 H4 A4 G4', [5, 4, 3, 2, 1, 3, 2, 1]), view: view('G4', 'G5'), key: 'G', notation: true },
        {
          kind: 'rhythm',
          instruction: 'G-Dur auf und ab im Takt.',
          bpm: 60,
          notes: rhythm('rechts', 'G4 A4 H4 C5 D5 E5 Fis5 G5 Fis5 E5 D5 C5 H4 A4 G4:2', [1, 2, 3, 1, 2, 3, 4, 5, 4, 3, 2, 1, 3, 2, 1]),
          view: view('G4', 'G5'),
          key: 'G',
        },
      ],
    },
    {
      id: 'k11-l2',
      title: 'Melodie in G',
      summary: 'Ode an die Freude in der G-Position',
      minutes: 5,
      steps: [
        {
          kind: 'info',
          title: 'G-Position',
          text: 'Rechter Daumen auf G: Dann liegen G A H C D unter deinen Fingern. Links liegt der kleine Finger auf dem tiefen G (G2).',
          view: view('G2', 'D5'),
        },
        {
          kind: 'rhythm',
          instruction: 'Ode an die Freude in G – rechte Hand.',
          bpm: 80,
          notes: rhythm('rechts', 'H4 H4 C5 D5 D5 C5 H4 A4 G4 G4 A4 H4 H4:1.5 A4:0.5 A4:2', [3, 3, 4, 5, 5, 4, 3, 2, 1, 1, 2, 3, 3, 2, 2]),
          accompaniment: rhythm('links', 'G2:4 D3:4 G2:4 D3:4', [5, 1, 5, 1]),
          view: view('G2', 'D5'),
          key: 'G',
        },
        {
          kind: 'rhythm',
          instruction: 'Jetzt beide Hände.',
          bpm: 72,
          notes: both(
            rhythm('rechts', 'H4 H4 C5 D5 D5 C5 H4 A4 G4 G4 A4 H4 H4:1.5 A4:0.5 A4:2', [3, 3, 4, 5, 5, 4, 3, 2, 1, 1, 2, 3, 3, 2, 2]),
            rhythm('links', 'G2:4 D3:4 G2:4 D3:4', [5, 1, 5, 1]),
          ),
          view: view('G2', 'D5'),
          key: 'G',
        },
      ],
    },
    {
      id: 'k11-l3',
      title: 'F-Dur',
      summary: 'Ein Be: B',
      minutes: 4,
      steps: [
        {
          kind: 'info',
          title: 'B statt H',
          text: 'Steht am Zeilenanfang ein Be auf der H-Linie, wird jedes H zu B. Das ist F-Dur: F G A B C D E F. Rechts geht der Daumen nach dem B unter.',
          view: view('F4', 'F5', { marked: [n('B4')] }),
        },
        { kind: 'play', instruction: 'F-Dur aufwärts.', notes: seq('rechts', 'F4 G4 A4 B4 C5 D5 E5 F5', [1, 2, 3, 4, 1, 2, 3, 4]), view: view('F4', 'F5'), key: 'F', notation: true },
        { kind: 'play', instruction: 'F-Dur abwärts.', notes: seq('rechts', 'F5 E5 D5 C5 B4 A4 G4 F4', [4, 3, 2, 1, 4, 3, 2, 1]), view: view('F4', 'F5'), key: 'F', notation: true },
        { kind: 'read', instruction: 'Lies in F-Dur.', pool: ['F4', 'G4', 'A4', 'B4', 'C5'].map(n), count: 8, clef: 'treble', key: 'F', view: view('F4', 'F5') },
      ],
    },
    {
      id: 'k11-l4',
      title: 'Melodie in F',
      summary: 'Ode an die Freude in der F-Position',
      minutes: 5,
      steps: [
        {
          kind: 'rhythm',
          instruction: 'Ode an die Freude in F – Daumen auf F, das B spielt der Ringfinger.',
          bpm: 80,
          notes: rhythm('rechts', 'A4 A4 B4 C5 C5 B4 A4 G4 F4 F4 G4 A4 A4:1.5 G4:0.5 G4:2', [3, 3, 4, 5, 5, 4, 3, 2, 1, 1, 2, 3, 3, 2, 2]),
          accompaniment: rhythm('links', 'F2:4 C3:4 F2:4 C3:4', [5, 1, 5, 1]),
          view: view('F2', 'C5'),
          key: 'F',
        },
        {
          kind: 'rhythm',
          instruction: 'Beide Hände.',
          bpm: 72,
          notes: both(
            rhythm('rechts', 'A4 A4 B4 C5 C5 B4 A4 G4 F4 F4 G4 A4 A4:1.5 G4:0.5 G4:2', [3, 3, 4, 5, 5, 4, 3, 2, 1, 1, 2, 3, 3, 2, 2]),
            rhythm('links', 'F2:4 C3:4 F2:4 C3:4', [5, 1, 5, 1]),
          ),
          view: view('F2', 'C5'),
          key: 'F',
        },
      ],
    },
    {
      id: 'k11-l5',
      title: 'Abschluss: Hänschen klein in G',
      summary: 'Ein bekanntes Lied in neuer Tonart',
      minutes: 5,
      steps: [
        {
          kind: 'info',
          title: 'Transponieren',
          text: 'Dasselbe Lied in einer anderen Tonart klingt höher oder tiefer – die Abstände bleiben gleich. „Hänschen klein“ in G-Dur liegt genau in der G-Position.',
        },
        {
          kind: 'rhythm',
          instruction: '„Hänschen klein“ in G – beide Hände.',
          bpm: 84,
          notes: both(
            rhythm('rechts', 'D5 H4 H4:2 C5 A4 A4:2 G4 A4 H4 C5 D5 D5 D5:2', [5, 3, 3, 4, 2, 2, 1, 2, 3, 4, 5, 5, 5]),
            rhythm('links', 'G2:4 D3:4 G2:4 G2:4', [5, 1, 5, 5]),
          ),
          view: view('G2', 'D5'),
          key: 'G',
        },
      ],
    },
  ],
};

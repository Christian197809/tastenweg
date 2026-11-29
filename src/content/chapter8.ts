import { rhythm, seq, view, type Chapter } from './types';
import { both } from './chapter5';

export const chapter8: Chapter = {
  id: 'k8',
  number: 8,
  title: 'Weiter geht’s',
  summary: 'Positionswechsel, Daumenuntersatz, C-Dur-Tonleiter, Akkorde und Begleitmuster',
  lessons: [
    {
      id: 'k8-l1',
      title: 'Positionswechsel',
      summary: 'Von der C- in die G-Position',
      minutes: 4,
      steps: [
        {
          kind: 'info',
          title: 'Die Hand wandert',
          text: 'Fünf Finger reichen nicht für jedes Lied. Dann wandert die ganze Hand: Hier springt der Daumen vom C auf das G – das ist die G-Position (G A H C D).',
          view: view('C4', 'E5'),
        },
        { kind: 'play', instruction: 'C-Position: C D E F G.', notes: seq('rechts', 'C4 D4 E4 F4 G4', [1, 2, 3, 4, 5]), view: view('C4', 'E5') },
        { kind: 'play', instruction: 'Jetzt Daumen auf G: G A H C D.', notes: seq('rechts', 'G4 A4 H4 C5 D5', [1, 2, 3, 4, 5]), view: view('C4', 'E5') },
        {
          kind: 'rhythm',
          instruction: 'Beides hintereinander – in der Pause wechselt die Hand.',
          bpm: 66,
          notes: rhythm('rechts', 'C4 D4 E4 F4 G4:2 P:2 G4 A4 H4 C5 D5:4', [1, 2, 3, 4, 5, 1, 2, 3, 4, 5]),
          view: view('C4', 'E5'),
        },
      ],
    },
    {
      id: 'k8-l2',
      title: 'Daumenuntersatz',
      summary: 'Der Daumen schlüpft unter der Hand durch',
      minutes: 4,
      steps: [
        {
          kind: 'info',
          title: 'Ohne Sprung weiter',
          text: 'Statt die Hand springen zu lassen, schlüpft der Daumen unter dem Mittelfinger durch: C D E mit 1 2 3 – dann der Daumen auf F. Die Hand bleibt dabei ruhig.',
          view: view('C4', 'C5'),
        },
        { kind: 'play', instruction: 'C D E F – auf dem F kommt der Daumen von unten.', notes: seq('rechts', 'C4 D4 E4 F4', [1, 2, 3, 1]), view: view('C4', 'C5') },
        {
          kind: 'play',
          instruction: 'Und zurück: G F E D C – der Mittelfinger greift über den Daumen.',
          notes: seq('rechts', 'G4 F4 E4 D4 C4', [2, 1, 3, 2, 1]),
          view: view('C4', 'C5'),
        },
        {
          kind: 'rhythm',
          instruction: 'Langsam und gleichmäßig: C D E F G und zurück.',
          bpm: 56,
          notes: rhythm('rechts', 'C4 D4 E4 F4 G4 F4 E4 D4 C4:4', [1, 2, 3, 1, 2, 1, 3, 2, 1]),
          view: view('C4', 'C5'),
        },
      ],
    },
    {
      id: 'k8-l3',
      title: 'Die C-Dur-Tonleiter',
      summary: 'Acht Töne mit einem Daumenuntersatz',
      minutes: 5,
      steps: [
        {
          kind: 'info',
          title: 'Fingersatz der Tonleiter',
          text: 'Rechts: 1 2 3 – Daumen unter – 1 2 3 4 5. Abwärts genau umgekehrt: der Mittelfinger greift nach dem F über den Daumen.',
          view: view('C4', 'C5'),
        },
        { kind: 'play', instruction: 'Aufwärts: C D E F G A H C.', notes: seq('rechts', 'C4 D4 E4 F4 G4 A4 H4 C5', [1, 2, 3, 1, 2, 3, 4, 5]), view: view('C4', 'C5') },
        { kind: 'play', instruction: 'Abwärts: C H A G F E D C.', notes: seq('rechts', 'C5 H4 A4 G4 F4 E4 D4 C4', [5, 4, 3, 2, 1, 3, 2, 1]), view: view('C4', 'C5') },
        {
          kind: 'rhythm',
          instruction: 'Die ganze Tonleiter im Takt, auf und ab.',
          bpm: 60,
          notes: rhythm('rechts', 'C4 D4 E4 F4 G4 A4 H4 C5 H4 A4 G4 F4 E4 D4 C4:2', [1, 2, 3, 1, 2, 3, 4, 5, 4, 3, 2, 1, 3, 2, 1]),
          view: view('C4', 'C5'),
        },
        {
          kind: 'play',
          instruction: 'Linke Hand aufwärts: 5 4 3 2 1 – dann greift der Mittelfinger über.',
          notes: seq('links', 'C3 D3 E3 F3 G3 A3 H3 C4', [5, 4, 3, 2, 1, 3, 2, 1]),
          view: view('C3', 'C4'),
        },
      ],
    },
    {
      id: 'k8-l4',
      title: 'Akkorde C, F und G',
      summary: 'Drei Töne auf einmal',
      minutes: 5,
      steps: [
        {
          kind: 'info',
          title: 'Dreiklänge',
          text: 'Ein Akkord sind mehrere Töne gleichzeitig. Mit drei Akkorden – C, F und G – kannst du schon viele Lieder begleiten. Links liegen sie ganz nah beieinander: C-E-G, C-F-A und H-D-G.',
          view: view('H2', 'C4'),
        },
        {
          kind: 'rhythm',
          instruction: 'Linke Hand: C – F – G – C, jeder Akkord einen ganzen Takt.',
          bpm: 60,
          notes: both(
            rhythm('links', 'C3:4 C3:4 H2:4 C3:4', [5, 5, 5, 5]),
            rhythm('links', 'E3:4 F3:4 D3:4 E3:4', [3, 2, 3, 3]),
            rhythm('links', 'G3:4 A3:4 G3:4 G3:4', [1, 1, 1, 1]),
          ),
          view: view('H2', 'C4'),
        },
        {
          kind: 'rhythm',
          instruction: 'Rechte Hand: C – F – G – C.',
          bpm: 60,
          notes: both(
            rhythm('rechts', 'C4:4 C4:4 H3:4 C4:4', [1, 1, 1, 1]),
            rhythm('rechts', 'E4:4 F4:4 D4:4 E4:4', [3, 3, 2, 3]),
            rhythm('rechts', 'G4:4 A4:4 G4:4 G4:4', [5, 5, 5, 5]),
          ),
          view: view('H3', 'C5'),
        },
      ],
    },
    {
      id: 'k8-l5',
      title: 'Ein Begleitmuster',
      summary: 'Gebrochene Akkorde zur Melodie',
      minutes: 6,
      steps: [
        {
          kind: 'info',
          title: 'Akkorde zerlegen',
          text: 'Statt alle drei Töne gleichzeitig zu spielen, spielt die linke Hand sie nacheinander: tief – hoch – mitte – hoch. Das klingt gleich viel lebendiger.',
          view: view('H2', 'C4'),
        },
        {
          kind: 'rhythm',
          instruction: 'Linke Hand: C G E G | C G E G | H G D G | C G E G',
          bpm: 72,
          notes: rhythm('links', 'C3 G3 E3 G3 C3 G3 E3 G3 H2 G3 D3 G3 C3 G3 E3 G3', [5, 1, 3, 1, 5, 1, 3, 1, 5, 1, 3, 1, 5, 1, 3, 1]),
          view: view('H2', 'C4'),
        },
        {
          kind: 'rhythm',
          instruction: '„Hänschen klein“ mit Begleitmuster – erst rechts, die App spielt das Muster.',
          bpm: 80,
          notes: rhythm('rechts', 'G4 E4 E4:2 F4 D4 D4:2 C4 D4 E4 F4 G4 G4 G4:2', [5, 3, 3, 4, 2, 2, 1, 2, 3, 4, 5, 5, 5]),
          accompaniment: rhythm('links', 'C3 G3 E3 G3 H2 G3 D3 G3 C3 G3 E3 G3 C3 G3 E3 G3', [5, 1, 3, 1, 5, 1, 3, 1, 5, 1, 3, 1, 5, 1, 3, 1]),
          view: view('H2', 'C5'),
        },
        {
          kind: 'rhythm',
          instruction: 'Und jetzt beide Hände selbst. Tipp: 50 % Tempo.',
          bpm: 80,
          notes: both(
            rhythm('rechts', 'G4 E4 E4:2 F4 D4 D4:2 C4 D4 E4 F4 G4 G4 G4:2', [5, 3, 3, 4, 2, 2, 1, 2, 3, 4, 5, 5, 5]),
            rhythm('links', 'C3 G3 E3 G3 H2 G3 D3 G3 C3 G3 E3 G3 C3 G3 E3 G3', [5, 1, 3, 1, 5, 1, 3, 1, 5, 1, 3, 1, 5, 1, 3, 1]),
          ),
          view: view('H2', 'C5'),
        },
      ],
    },
  ],
};

import { n, seq, view, type Chapter, type Finger } from './types';

const rhView = view('C4', 'C5', { fingers: { [n('C4')]: 1, [n('D4')]: 2, [n('E4')]: 3, [n('F4')]: 4, [n('G4')]: 5 } as Record<number, Finger> });
const lhView = view('C3', 'C4', { fingers: { [n('C3')]: 5, [n('D3')]: 4, [n('E3')]: 3, [n('F3')]: 2, [n('G3')]: 1 } as Record<number, Finger> });
const bothView = view('C3', 'C5');

export const chapter2: Chapter = {
  id: 'k2',
  number: 2,
  title: 'Erste Töne',
  summary: 'C-Position mit der rechten und der linken Hand',
  lessons: [
    {
      id: 'k2-l1',
      title: 'C-Position rechte Hand',
      summary: 'Fünf Finger auf C D E F G',
      minutes: 3,
      steps: [
        {
          kind: 'info',
          title: 'Die C-Position',
          text: 'Leg den rechten Daumen (1) auf das mittlere C. Dann liegt jeder Finger auf einer eigenen Taste: 1 auf C, 2 auf D, 3 auf E, 4 auf F, 5 auf G.',
          view: rhView,
        },
        {
          kind: 'play',
          instruction: 'Spiel C D E F G – jeder Finger einmal, von 1 bis 5.',
          notes: seq('rechts', 'C4 D4 E4 F4 G4', [1, 2, 3, 4, 5]),
          view: rhView,
        },
        {
          kind: 'play',
          instruction: 'Und wieder hinunter: G F E D C.',
          notes: seq('rechts', 'G4 F4 E4 D4 C4', [5, 4, 3, 2, 1]),
          view: rhView,
        },
        {
          kind: 'play',
          instruction: 'Einmal hinauf und hinunter, ohne Pause.',
          notes: seq('rechts', 'C4 D4 E4 F4 G4 F4 E4 D4 C4', [1, 2, 3, 4, 5, 4, 3, 2, 1]),
          view: rhView,
        },
      ],
    },
    {
      id: 'k2-l2',
      title: 'Kleine Muster rechts',
      summary: 'Schritte, Wiederholungen und Sprünge',
      minutes: 4,
      steps: [
        {
          kind: 'play',
          instruction: 'Schritte: C D E D C.',
          notes: seq('rechts', 'C4 D4 E4 D4 C4', [1, 2, 3, 2, 1]),
          view: rhView,
        },
        {
          kind: 'play',
          instruction: 'Oben in der Hand: E F G F E.',
          notes: seq('rechts', 'E4 F4 G4 F4 E4', [3, 4, 5, 4, 3]),
          view: rhView,
        },
        {
          kind: 'play',
          instruction: 'Jeder Ton zweimal: C C D D E E D D C.',
          notes: seq('rechts', 'C4 C4 D4 D4 E4 E4 D4 D4 C4', [1, 1, 2, 2, 3, 3, 2, 2, 1]),
          view: rhView,
        },
        {
          kind: 'play',
          instruction: 'Sprünge: C E G E C – Finger 1, 3, 5.',
          notes: seq('rechts', 'C4 E4 G4 E4 C4', [1, 3, 5, 3, 1]),
          view: rhView,
        },
      ],
    },
    {
      id: 'k2-l3',
      title: 'Erste Melodie: Hänschen klein',
      summary: 'Ein ganzes Lied in der C-Position',
      minutes: 5,
      steps: [
        {
          kind: 'info',
          title: 'Hänschen klein',
          text: 'Dieses Lied passt komplett unter deine fünf Finger. Hör es dir zuerst mit „Vorspielen“ an.',
          view: rhView,
        },
        {
          kind: 'play',
          instruction: 'Teil 1: „Hänschen klein, ging allein“',
          notes: seq('rechts', 'G4 E4 E4 F4 D4 D4', [5, 3, 3, 4, 2, 2]),
          view: rhView,
          demoBpm: 100,
        },
        {
          kind: 'play',
          instruction: 'Teil 2: „in die weite Welt hinein“',
          notes: seq('rechts', 'C4 D4 E4 F4 G4 G4 G4', [1, 2, 3, 4, 5, 5, 5]),
          view: rhView,
          demoBpm: 100,
        },
        {
          kind: 'play',
          instruction: 'Beide Teile zusammen.',
          notes: seq('rechts', 'G4 E4 E4 F4 D4 D4 C4 D4 E4 F4 G4 G4 G4', [5, 3, 3, 4, 2, 2, 1, 2, 3, 4, 5, 5, 5]),
          view: rhView,
          demoBpm: 100,
        },
      ],
    },
    {
      id: 'k2-l4',
      title: 'C-Position linke Hand',
      summary: 'Kleiner Finger auf dem tiefen C',
      minutes: 3,
      steps: [
        {
          kind: 'info',
          title: 'Links ist es gespiegelt',
          text: 'Leg den kleinen Finger (5) der linken Hand auf das C eine Oktave unter dem mittleren C (C3). Der Daumen (1) liegt dann auf G.',
          view: lhView,
        },
        {
          kind: 'play',
          instruction: 'Spiel C D E F G – mit den Fingern 5, 4, 3, 2, 1.',
          notes: seq('links', 'C3 D3 E3 F3 G3', [5, 4, 3, 2, 1]),
          view: lhView,
        },
        {
          kind: 'play',
          instruction: 'Und hinunter: G F E D C.',
          notes: seq('links', 'G3 F3 E3 D3 C3', [1, 2, 3, 4, 5]),
          view: lhView,
        },
      ],
    },
    {
      id: 'k2-l5',
      title: 'Muster für die linke Hand',
      summary: 'Bausteine für spätere Begleitungen',
      minutes: 4,
      steps: [
        {
          kind: 'play',
          instruction: 'C E G E C – Finger 5, 3, 1.',
          notes: seq('links', 'C3 E3 G3 E3 C3', [5, 3, 1, 3, 5]),
          view: lhView,
        },
        {
          kind: 'play',
          instruction: 'Der große Sprung: C G C G C.',
          notes: seq('links', 'C3 G3 C3 G3 C3', [5, 1, 5, 1, 5]),
          view: lhView,
        },
        {
          kind: 'play',
          instruction: 'Schritte: G F E D C D E F G.',
          notes: seq('links', 'G3 F3 E3 D3 C3 D3 E3 F3 G3', [1, 2, 3, 4, 5, 4, 3, 2, 1]),
          view: lhView,
        },
      ],
    },
    {
      id: 'k2-l6',
      title: 'Abschluss: rechts und links',
      summary: 'Beide Hände nacheinander',
      minutes: 4,
      steps: [
        {
          kind: 'info',
          title: 'Beide Hände liegen bereit',
          text: 'Links: kleiner Finger auf C3. Rechts: Daumen auf C4. Spiel immer nur mit der Hand, die gerade dran ist.',
          view: bothView,
        },
        {
          kind: 'play',
          instruction: 'Rechts hinauf, dann links hinunter.',
          notes: [...seq('rechts', 'C4 D4 E4 F4 G4', [1, 2, 3, 4, 5]), ...seq('links', 'G3 F3 E3 D3 C3', [1, 2, 3, 4, 5])],
          view: bothView,
        },
        {
          kind: 'play',
          instruction: 'Abwechselnd: links C, rechts C, links G, rechts G.',
          notes: [
            ...seq('links', 'C3', [5]),
            ...seq('rechts', 'C4', [1]),
            ...seq('links', 'G3', [1]),
            ...seq('rechts', 'G4', [5]),
          ],
          view: bothView,
          demoBpm: 70,
        },
        {
          kind: 'play',
          instruction: '„Hänschen klein“ rechts – zum Abschluss des Kapitels.',
          notes: seq('rechts', 'G4 E4 E4 F4 D4 D4 C4 D4 E4 F4 G4 G4 G4', [5, 3, 3, 4, 2, 2, 1, 2, 3, 4, 5, 5, 5]),
          view: rhView,
          demoBpm: 100,
        },
      ],
    },
  ],
};

import { n, rhythm, seq, view, type Chapter } from './types';

const pool = (s: string) => s.split(' ').map(n);

export const chapter4: Chapter = {
  id: 'k4',
  number: 4,
  title: 'Noten lesen',
  summary: 'Vom Notennamen zum Notensystem – Violin- und Bassschlüssel',
  lessons: [
    {
      id: 'k4-l1',
      title: 'Das Notensystem',
      summary: 'Fünf Linien, höher und tiefer',
      minutes: 3,
      steps: [
        {
          kind: 'info',
          title: 'Fünf Linien',
          text: 'Noten stehen auf fünf Linien – dem Notensystem. Eine Note sitzt entweder auf einer Linie oder in einem Zwischenraum. Je höher sie steht, desto höher klingt sie.',
        },
        {
          kind: 'play',
          instruction: 'Spiel diese Noten. Achte darauf, wie sie Schritt für Schritt nach oben wandern.',
          notes: seq('rechts', 'C4 D4 E4 F4 G4', [1, 2, 3, 4, 5]),
          view: view('C4', 'C5'),
          notation: true,
        },
        {
          kind: 'quiz',
          question: 'Eine Note steht weiter oben im Notensystem. Wie klingt sie?',
          options: ['Höher', 'Tiefer', 'Gleich'],
          answer: 0,
        },
        {
          kind: 'quiz',
          question: 'Wo kann eine Note stehen?',
          options: ['Nur auf Linien', 'Auf Linien und in Zwischenräumen', 'Nur in Zwischenräumen'],
          answer: 1,
        },
      ],
    },
    {
      id: 'k4-l2',
      title: 'Violinschlüssel: C, D, E',
      summary: 'Das mittlere C mit der Hilfslinie',
      minutes: 4,
      steps: [
        {
          kind: 'info',
          title: 'Der Violinschlüssel',
          text: 'Der geschwungene Schlüssel am Anfang ist der Violinschlüssel – für die rechte Hand. Das mittlere C steht unter den fünf Linien auf einer kleinen Hilfslinie. D hängt direkt darunter am System, E sitzt auf der untersten Linie.',
        },
        {
          kind: 'read',
          instruction: 'Welche Note ist das? Spiel sie.',
          pool: pool('C4 D4 E4'),
          count: 8,
          clef: 'treble',
          view: view('C4', 'C5'),
        },
        {
          kind: 'play',
          instruction: 'Spiel diese kleine Melodie nur nach Noten.',
          notes: seq('rechts', 'C4 D4 E4 D4 C4 E4 C4', [1, 2, 3, 2, 1, 3, 1]),
          view: view('C4', 'C5'),
          notation: true,
        },
      ],
    },
    {
      id: 'k4-l3',
      title: 'Violinschlüssel: F bis C',
      summary: 'Die ganze Oktave über dem mittleren C',
      minutes: 4,
      steps: [
        {
          kind: 'info',
          title: 'Weiter nach oben',
          text: 'F steht im ersten Zwischenraum, G auf der zweiten Linie – um diese Linie kringelt sich der Violinschlüssel. Dann folgen A, H und das C im dritten Zwischenraum.',
        },
        { kind: 'read', instruction: 'Welche Note ist das?', pool: pool('F4 G4 A4'), count: 8, clef: 'treble', view: view('C4', 'C5') },
        { kind: 'read', instruction: 'Jetzt alle von C bis C.', pool: pool('C4 D4 E4 F4 G4 A4 H4 C5'), count: 12, clef: 'treble', view: view('C4', 'C5') },
      ],
    },
    {
      id: 'k4-l4',
      title: 'Vom Blatt spielen',
      summary: 'Melodien nur nach Noten',
      minutes: 5,
      steps: [
        {
          kind: 'info',
          title: 'Nur die Noten',
          text: 'Jetzt gibt es keine Notennamen und keine blauen Tasten mehr – nur die Noten. Wenn du zweimal danebenliegst, hilft dir die Klaviatur.',
        },
        {
          kind: 'play',
          instruction: 'Melodie 1',
          notes: seq('rechts', 'E4 F4 G4 E4 D4 E4 C4', [3, 4, 5, 3, 2, 3, 1]),
          view: view('C4', 'C5'),
          notation: true,
        },
        {
          kind: 'play',
          instruction: 'Melodie 2',
          notes: seq('rechts', 'G4 F4 E4 D4 C4 E4 G4 C4', [5, 4, 3, 2, 1, 3, 5, 1]),
          view: view('C4', 'C5'),
          notation: true,
        },
        {
          kind: 'rhythm',
          instruction: '„Hänschen klein“ nach Noten – im Takt.',
          bpm: 80,
          notes: rhythm('rechts', 'G4 E4 E4:2 F4 D4 D4:2 C4 D4 E4 F4 G4 G4 G4:2', [5, 3, 3, 4, 2, 2, 1, 2, 3, 4, 5, 5, 5]),
          view: view('C4', 'C5'),
          notation: true,
        },
      ],
    },
    {
      id: 'k4-l5',
      title: 'Bassschlüssel',
      summary: 'Die Noten für die linke Hand',
      minutes: 4,
      steps: [
        {
          kind: 'info',
          title: 'Der Bassschlüssel',
          text: 'Für die linke Hand gibt es den Bassschlüssel – er sieht aus wie ein großes Komma mit zwei Punkten. Die zwei Punkte umschließen die F-Linie. Das C3 (dein linker kleiner Finger) steht im zweiten Zwischenraum von unten.',
        },
        { kind: 'read', instruction: 'Welche Note ist das? Linke Hand.', pool: pool('C3 D3 E3'), count: 8, clef: 'bass', view: view('C3', 'C4') },
        { kind: 'read', instruction: 'Jetzt C bis G.', pool: pool('C3 D3 E3 F3 G3'), count: 10, clef: 'bass', view: view('C3', 'C4') },
        {
          kind: 'play',
          instruction: 'Linke Hand nach Noten.',
          notes: seq('links', 'C3 E3 G3 E3 C3', [5, 3, 1, 3, 5]),
          view: view('C3', 'C4'),
          notation: true,
        },
      ],
    },
    {
      id: 'k4-l6',
      title: 'Beide Schlüssel',
      summary: 'Violin oder Bass – erkennst du’s?',
      minutes: 4,
      steps: [
        {
          kind: 'info',
          title: 'Erst den Schlüssel ansehen',
          text: 'Bevor du eine Note liest, schau immer zuerst auf den Schlüssel. Dieselbe Stelle im System bedeutet im Violin- und im Bassschlüssel eine andere Note!',
        },
        { kind: 'read', instruction: 'Violinschlüssel', pool: pool('C4 D4 E4 F4 G4'), count: 6, clef: 'treble', view: view('C3', 'C5') },
        { kind: 'read', instruction: 'Bassschlüssel', pool: pool('C3 D3 E3 F3 G3'), count: 6, clef: 'bass', view: view('C3', 'C5') },
        {
          kind: 'info',
          title: 'Weiter üben',
          text: 'Im Notenlese-Trainer (Menü oben) kannst du jederzeit weiter üben – Noten, die dir schwerfallen, kommen dort öfter dran.',
        },
      ],
    },
  ],
};

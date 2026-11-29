import { n, rhythm, seq, view, type Chapter } from './types';
import { both } from './chapter5';
import { findSong } from './songs';
import { songParts } from './types';

const pool = (s: string) => s.split(' ').map(n);
const ode = findSong('ode')!;
const odeBoth = songParts(ode, 'beide', false, 0, 16);

export const chapter13: Chapter = {
  id: 'k13',
  number: 13,
  title: 'Noten lesen 2',
  summary: 'Hilfslinien, Intervalle und beide Systeme zugleich',
  lessons: [
    {
      id: 'k13-l1',
      title: 'Hilfslinien oben',
      summary: 'A, H und C über dem System',
      minutes: 4,
      steps: [
        {
          kind: 'info',
          title: 'Über die fünf Linien hinaus',
          text: 'Für hohe Töne bekommt das System kleine Extralinien: Hilfslinien. Das G sitzt auf der obersten Linie, darüber folgen A (auf der ersten Hilfslinie), H und C.',
        },
        { kind: 'read', instruction: 'Welche Note ist das?', pool: pool('F5 G5 A5 H5 C6'), count: 10, clef: 'treble', view: view('C5', 'C6') },
      ],
    },
    {
      id: 'k13-l2',
      title: 'Hilfslinien unten',
      summary: 'Unter dem Violin- und dem Bassschlüssel',
      minutes: 4,
      steps: [
        {
          kind: 'info',
          title: 'Tiefe Töne',
          text: 'Im Violinschlüssel liegen unter dem mittleren C das H und A auf bzw. unter einer Hilfslinie. Im Bassschlüssel geht es nach unten weiter: G2 auf der untersten Linie, darunter F, E, D, C.',
        },
        { kind: 'read', instruction: 'Violinschlüssel – unter dem System.', pool: pool('A3 H3 C4 D4 E4'), count: 8, clef: 'treble', view: view('A3', 'C5') },
        { kind: 'read', instruction: 'Bassschlüssel – tief unten.', pool: pool('C2 D2 E2 F2 G2 A2'), count: 8, clef: 'bass', view: view('C2', 'C3') },
        { kind: 'read', instruction: 'Bassschlüssel – über dem System.', pool: pool('A3 H3 C4 D4 E4'), count: 8, clef: 'bass', view: view('A3', 'E4') },
      ],
    },
    {
      id: 'k13-l3',
      title: 'Intervalle',
      summary: 'Abstände sehen statt Noten zählen',
      minutes: 5,
      steps: [
        {
          kind: 'info',
          title: 'Abstände lesen',
          text: 'Schnelle Notenleser lesen Abstände: Sekunde = Nachbar (Linie → Zwischenraum), Terz = eine Linie überspringen (Linie → Linie), Quarte, Quinte (Linie → übernächste Linie), Oktave = acht Töne.',
        },
        { kind: 'quiz', question: 'Welches Intervall ist das?', notes: pool('C4 E4'), options: ['Sekunde', 'Terz', 'Quinte'], answer: 1, playable: true },
        { kind: 'quiz', question: 'Welches Intervall ist das?', notes: pool('E4 F4'), options: ['Sekunde', 'Terz', 'Quarte'], answer: 0, playable: true },
        { kind: 'quiz', question: 'Welches Intervall ist das?', notes: pool('C4 G4'), options: ['Terz', 'Quarte', 'Quinte'], answer: 2, playable: true },
        { kind: 'quiz', question: 'Welches Intervall ist das?', notes: pool('G4 C5'), options: ['Quarte', 'Quinte', 'Sexte'], answer: 0, playable: true },
        { kind: 'quiz', question: 'Welches Intervall ist das?', notes: pool('C4 C5'), options: ['Septime', 'Oktave', 'None'], answer: 1, playable: true },
        { kind: 'quiz', question: 'Welches Intervall ist das?', notes: pool('F4 A4'), options: ['Sekunde', 'Terz', 'Quarte'], answer: 1, playable: true },
      ],
    },
    {
      id: 'k13-l4',
      title: 'In Intervallen lesen',
      summary: 'Melodien über Abstände spielen',
      minutes: 4,
      steps: [
        { kind: 'play', instruction: 'Terzen: C E – D F – E G.', notes: seq('rechts', 'C4 E4 D4 F4 E4 G4', [1, 3, 2, 4, 3, 5]), view: view('C4', 'C5'), notation: true, showNames: false },
        { kind: 'play', instruction: 'Sprünge: C G – D G – E G.', notes: seq('rechts', 'C4 G4 D4 G4 E4 G4', [1, 5, 2, 5, 3, 5]), view: view('C4', 'C5'), notation: true, showNames: false },
        { kind: 'play', instruction: 'Gemischt – nur nach Noten.', notes: seq('rechts', 'E4 G4 F4 D4 E4 C4 G4 C4', [3, 5, 4, 2, 3, 1, 5, 1]), view: view('C4', 'C5'), notation: true, showNames: false },
      ],
    },
    {
      id: 'k13-l5',
      title: 'Beide Systeme lesen',
      summary: 'Oben rechts, unten links',
      minutes: 5,
      steps: [
        {
          kind: 'info',
          title: 'Der Klaviersatz',
          text: 'Im Klaviersatz stehen zwei Systeme übereinander: oben (Violinschlüssel) die rechte Hand, unten (Bassschlüssel) die linke. Lies senkrecht: Was übereinander steht, klingt zusammen.',
        },
        {
          kind: 'rhythm',
          instruction: 'Melodie und Basston nach Noten.',
          bpm: 66,
          notes: both(rhythm('links', 'C3:4 G3:4 C3:4', [5, 1, 5]), rhythm('rechts', 'E4 D4 C4 D4 E4 F4 G4:2 C4:4', [3, 2, 1, 2, 3, 4, 5, 1])),
          view: view('C3', 'C5'),
          notation: true,
        },
      ],
    },
    {
      id: 'k13-l6',
      title: 'Abschluss: Ode nach Noten',
      summary: 'Beide Hände nur nach dem Klaviersatz',
      minutes: 5,
      steps: [
        {
          kind: 'rhythm',
          instruction: 'Ode an die Freude, Teil 1 – beide Hände, nur nach Noten.',
          bpm: 72,
          notes: odeBoth.notes,
          view: view('C3', 'C5'),
          notation: true,
        },
      ],
    },
  ],
};

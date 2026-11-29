import { n, rhythm, seq, taps, view, type Chapter } from './types';

const pool = (s: string) => s.split(' ').map(n);

export const chapter10: Chapter = {
  id: 'k10',
  number: 10,
  title: 'Vorzeichen',
  summary: 'Kreuz, Be und Auflösungszeichen – die schwarzen Tasten lesen',
  lessons: [
    {
      id: 'k10-l1',
      title: 'Halbtöne und das Kreuz',
      summary: '# macht einen Ton einen Halbton höher',
      minutes: 4,
      steps: [
        {
          kind: 'info',
          title: 'Der Halbton',
          text: 'Ein Halbton ist der Schritt zur allernächsten Taste – egal ob weiß oder schwarz. Ein Kreuz (#) vor einer Note macht sie einen Halbton höher: aus C wird Cis, aus F wird Fis.',
          view: view('C4', 'C5', { marked: pool('Cis4 Dis4 Fis4 Gis4') }),
        },
        { kind: 'find', instruction: 'Finde das Fis über dem mittleren C.', accept: { notes: [n('Fis4')] }, count: 1, hint: 'Fis ist die schwarze Taste direkt rechts neben F.', view: view('C4', 'C5') },
        { kind: 'find', instruction: 'Finde das Cis.', accept: { notes: [n('Cis4')] }, count: 1, hint: 'Cis liegt direkt rechts neben C.', view: view('C4', 'C5') },
        { kind: 'quiz', question: 'Was macht ein Kreuz (#) vor einer Note?', options: ['Einen Halbton höher', 'Einen Halbton tiefer', 'Lauter spielen'], answer: 0 },
        { kind: 'read', instruction: 'Welche Note ist das? (mit Kreuz)', pool: pool('Cis4 Dis4 Fis4 Gis4 C4 D4 F4 G4'), count: 10, clef: 'treble', view: view('C4', 'C5') },
      ],
    },
    {
      id: 'k10-l2',
      title: 'Das Be',
      summary: 'b macht einen Ton einen Halbton tiefer',
      minutes: 4,
      steps: [
        {
          kind: 'info',
          title: 'Erniedrigen',
          text: 'Ein Be (b) macht eine Note einen Halbton tiefer: aus E wird Es, aus A wird As. Aus H wird – ausnahmsweise – B. Dieselbe schwarze Taste hat also zwei Namen: Dis = Es, Fis = Ges.',
          view: view('C4', 'C5', { marked: pool('Es4 B4') }),
        },
        { kind: 'find', instruction: 'Finde das B (die schwarze Taste links neben H).', accept: { notes: [n('B4')] }, count: 1, view: view('C4', 'C5') },
        { kind: 'find', instruction: 'Finde das Es.', accept: { notes: [n('Es4')] }, count: 1, hint: 'Es liegt direkt links neben E.', view: view('C4', 'C5') },
        {
          kind: 'quiz',
          question: 'Wie heißt die schwarze Taste zwischen D und E, wenn sie mit b geschrieben wird?',
          options: ['Dis', 'Es', 'Des'],
          answer: 1,
          explain: 'Mit Kreuz heißt sie Dis, mit Be heißt sie Es – es ist dieselbe Taste.',
        },
        { kind: 'read', instruction: 'Welche Note ist das? (mit Be)', pool: pool('Des4 Es4 Ges4 As4 B4 E4 A4 H4'), count: 10, clef: 'treble', view: view('C4', 'C5'), preferFlats: true },
      ],
    },
    {
      id: 'k10-l3',
      title: 'Das Auflösungszeichen',
      summary: '♮ hebt ein Vorzeichen wieder auf',
      minutes: 3,
      steps: [
        {
          kind: 'info',
          title: 'Gilt bis zum Taktstrich',
          text: 'Ein Vorzeichen gilt für alle gleichen Noten bis zum Ende des Takts. Soll vorher wieder die weiße Taste kommen, steht ein Auflösungszeichen (♮) davor.',
        },
        { kind: 'play', instruction: 'Spiel nach Noten: F – Fis – G – Fis – F.', notes: seq('rechts', 'F4 Fis4 G4 Fis4 F4', [3, 4, 5, 4, 3]), view: view('C4', 'C5'), notation: true },
        { kind: 'play', instruction: 'Und mit B: H – B – A – B – H.', notes: seq('rechts', 'H4 B4 A4 B4 H4', [5, 4, 3, 4, 5]), view: view('F4', 'C5'), notation: true },
      ],
    },
    {
      id: 'k10-l4',
      title: 'Chromatisch',
      summary: 'Alle Tasten nacheinander',
      minutes: 4,
      steps: [
        {
          kind: 'info',
          title: 'Halbton für Halbton',
          text: 'Chromatisch heißt: jede Taste nacheinander, weiß und schwarz. Fingersatz: Daumen auf die weißen, Mittelfinger auf die schwarzen Tasten.',
        },
        { kind: 'rhythm', instruction: 'C Cis D Dis E – und zurück.', bpm: 60, notes: rhythm('rechts', 'C4 Cis4 D4 Dis4 E4 Dis4 D4 Cis4 C4:4', [1, 3, 1, 3, 1, 3, 1, 3, 1]), view: view('C4', 'C5') },
        { kind: 'rhythm', instruction: 'Tippe gleichmäßig in Achteln.', bpm: 60, notes: taps('0.5 0.5 0.5 0.5 0.5 0.5 0.5 0.5 2 2'), view: view('C3', 'C6') },
      ],
    },
    {
      id: 'k10-l5',
      title: 'Abschluss: Für Elise',
      summary: 'Der berühmte Anfang von Beethoven',
      minutes: 5,
      steps: [
        {
          kind: 'info',
          title: 'Für Elise',
          text: 'Beethovens „Für Elise“ beginnt mit einem Hin und Her zwischen E und Dis – dafür brauchst du das Kreuz. Rechte Hand: kleiner Finger auf E, Ringfinger auf Dis.',
          view: view('A4', 'E5'),
        },
        {
          kind: 'rhythm',
          instruction: 'Rechte Hand: E Dis E Dis E H D C A.',
          bpm: 60,
          notes: rhythm('rechts', 'E5:0.5 Dis5:0.5 E5:0.5 Dis5:0.5 E5:0.5 H4:0.5 D5:0.5 C5:0.5 A4:2 P:2', [5, 4, 5, 4, 5, 2, 4, 3, 1]),
          view: view('A4', 'E5'),
          key: 'Am',
        },
        {
          kind: 'rhythm',
          instruction: 'Mit linker Hand: A – E – A gebrochen.',
          bpm: 56,
          notes: [
            ...rhythm('rechts', 'E5:0.5 Dis5:0.5 E5:0.5 Dis5:0.5 E5:0.5 H4:0.5 D5:0.5 C5:0.5 A4:2 P:2', [5, 4, 5, 4, 5, 2, 4, 3, 1]),
            ...rhythm('links', 'P:4 A2:0.5 E3:0.5 A3:1 P:2', [5, 2, 1]),
          ].sort((a, b) => a.beat - b.beat),
          view: view('A2', 'E5'),
          key: 'Am',
        },
      ],
    },
  ],
};

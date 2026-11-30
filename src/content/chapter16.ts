import { rhythm, seq, view, type Chapter } from './types';
import { symbolStep } from './chapter15';

const BLUES = 'C7 | C7 | C7 | C7 | F7 | F7 | C7 | C7 | G7 | F7 | C7 | G7';

export const chapter16: Chapter = {
  id: 'k16',
  number: 16,
  title: 'Blues, Pop & Jazz',
  summary: '12-Takt-Blues, Boogie-Bass, Pop-Akkorde und erste Jazz-Harmonien',
  lessons: [
    {
      id: 'k16-l1',
      title: 'Der 12-Takt-Blues',
      summary: 'Das berühmteste Akkordschema',
      minutes: 5,
      steps: [
        {
          kind: 'info',
          title: 'Zwölf Takte, drei Akkorde',
          text: 'Der Blues hat immer 12 Takte: vier Takte C7, zwei Takte F7, zwei Takte C7, dann G7 – F7 – C7 – G7. Die „7“ gibt den typisch rauen Bluesklang.',
        },
        symbolStep('Grundtöne zum Blues – lies die Symbole.', BLUES, 'bass', 84),
        symbolStep('Jetzt die vollen Septakkorde (vier Töne, jede Lage).', BLUES, 'akkord', 72),
      ],
    },
    {
      id: 'k16-l2',
      title: 'Die Blues-Tonleiter',
      summary: 'C Es F Fis G B',
      minutes: 4,
      steps: [
        {
          kind: 'info',
          title: 'Die „blue notes“',
          text: 'Die Blues-Tonleiter klingt nach Blues, weil sie Töne zwischen Dur und Moll benutzt: Es statt E, B statt H und das Fis als kleine Reibung.',
        },
        { kind: 'play', instruction: 'Blues-Tonleiter aufwärts.', notes: seq('rechts', 'C4 Es4 F4 Fis4 G4 B4 C5', [1, 2, 3, 4, 1, 3, 4]), view: view('C4', 'C5'), notation: true, preferFlats: false },
        { kind: 'rhythm', instruction: 'Ein typisches Blues-Motiv.', bpm: 80, notes: rhythm('rechts', 'C4 Es4 F4 Fis4 G4:2 P:2 G4 Fis4 F4 Es4 C4:4'), view: view('C4', 'C5') },
      ],
    },
    {
      id: 'k16-l3',
      title: 'Boogie-Bass',
      summary: 'Die linke Hand läuft',
      minutes: 5,
      steps: [
        { kind: 'info', title: 'Der Motor des Blues', text: 'Beim Boogie läuft die linke Hand in Achteln: Grundton – Terz – Quinte – Sexte – Septime – Sexte – Quinte – Terz. Erst langsam!' },
        { kind: 'rhythm', instruction: 'Boogie auf C.', bpm: 60, notes: rhythm('links', 'C3:0.5 E3:0.5 G3:0.5 A3:0.5 B3:0.5 A3:0.5 G3:0.5 E3:0.5', [5, 3, 2, 1, 1, 1, 2, 3]), view: view('C3', 'C4'), even: true },
        { kind: 'rhythm', instruction: 'Boogie auf F.', bpm: 60, notes: rhythm('links', 'F2:0.5 A2:0.5 C3:0.5 D3:0.5 Es3:0.5 D3:0.5 C3:0.5 A2:0.5', [5, 3, 2, 1, 1, 1, 2, 3]), view: view('F2', 'F3'), even: true },
      ],
    },
    {
      id: 'k16-l4',
      title: 'Pop-Akkorde',
      summary: 'Vier Akkorde für hunderte Lieder',
      minutes: 4,
      steps: [
        { kind: 'info', title: 'C – G – Am – F', text: 'Unzählige Popsongs benutzen nur diese vier Akkorde. Rechts in enger Lage: C-E-G → H-D-G → C-E-A → C-F-A. Die Hand bleibt fast liegen.' },
        symbolStep('Die vier Pop-Akkorde – zweimal.', 'C | G | Am | F | C | G | Am | F', 'akkord', 76),
      ],
    },
    {
      id: 'k16-l5',
      title: 'Jazz: Septakkorde',
      summary: 'Dm7 – G7 – Cmaj7',
      minutes: 4,
      steps: [
        {
          kind: 'info',
          title: 'Die II–V–I-Verbindung',
          text: 'Im Jazz haben Akkorde meist vier Töne. Die wichtigste Folge ist Dm7 – G7 – Cmaj7. Dm7 = D F A C, G7 = G H D F, Cmaj7 = C E G H.',
        },
        symbolStep('II – V – I mit Septakkorden.', 'Dm7 | G7 | Cmaj7 | Cmaj7', 'akkord', 66),
        { kind: 'info', title: 'Weiter improvisieren', text: 'Unter Training → Improvisieren gibt es jetzt auch „Blues“ und „Jazz“. Probier die Blues-Tonleiter über den 12 Takten!' },
      ],
    },
  ],
};

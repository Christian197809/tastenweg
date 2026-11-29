import { rhythm, taps, view, type Chapter } from './types';

export const chapter12: Chapter = {
  id: 'k12',
  number: 12,
  title: 'Rhythmus 2',
  summary: '3/4-Takt, punktierte Noten, Auftakt, Haltebogen und Pausen',
  lessons: [
    {
      id: 'k12-l1',
      title: 'Der 3/4-Takt',
      summary: 'EINS – zwei – drei',
      minutes: 4,
      steps: [
        {
          kind: 'info',
          title: 'Walzer',
          text: 'Im 3/4-Takt hat jeder Takt nur drei Schläge: EINS – zwei – drei. Die Eins ist betont – wie beim Walzer. Die punktierte Halbe füllt einen ganzen 3/4-Takt.',
        },
        { kind: 'rhythm', instruction: 'Tippe im 3/4-Takt – die Eins etwas kräftiger.', bpm: 84, beatsPerBar: 3, notes: taps('1 1 1 1 1 1 1 1 1 1 1 1'), view: view('C3', 'C6') },
        {
          kind: 'rhythm',
          instruction: 'Eine kleine Walzermelodie.',
          bpm: 90,
          beatsPerBar: 3,
          notes: rhythm('rechts', 'C4:2 E4 G4:3 F4:2 D4 E4:3 D4:2 F4 E4:2 D4 C4:3', [1, 3, 5, 4, 2, 3, 2, 4, 3, 2, 1]),
          view: view('C4', 'C5'),
        },
      ],
    },
    {
      id: 'k12-l2',
      title: 'Punktierte Noten',
      summary: 'Lang – kurz',
      minutes: 4,
      steps: [
        {
          kind: 'info',
          title: 'Der Punkt hinter der Note',
          text: 'Ein Punkt hinter einer Note verlängert sie um die Hälfte: Eine punktierte Viertel dauert 1½ Schläge, danach folgt oft eine Achtel. Das klingt „lang – kurz“, wie bei „Ode an die Freude“.',
        },
        { kind: 'rhythm', instruction: 'Tippe: lang – kurz, lang – kurz, zwei Halbe.', bpm: 66, notes: taps('1.5 0.5 1.5 0.5 2 2'), view: view('C3', 'C6') },
        { kind: 'rhythm', instruction: 'C. D E. F G – mit Punkten.', bpm: 66, notes: rhythm('rechts', 'C4:1.5 D4:0.5 E4:1.5 F4:0.5 G4:4', [1, 2, 3, 4, 5]), view: view('C4', 'C5'), notation: true },
      ],
    },
    {
      id: 'k12-l3',
      title: 'Der Auftakt',
      summary: 'Ein Lied beginnt vor der Eins',
      minutes: 4,
      steps: [
        {
          kind: 'info',
          title: 'Vor dem ersten Takt',
          text: 'Manche Lieder beginnen nicht auf der Eins, sondern mit einem Auftakt – einem kurzen Anlauf. Der Auftakt-Takt ist unvollständig; die Eins kommt erst danach.',
        },
        {
          kind: 'rhythm',
          instruction: 'Auftakt auf der Vier: C | F F E D | C.',
          bpm: 72,
          pickup: 1,
          notes: rhythm('rechts', 'C5 F5 F5 E5 D5 C5:4', [1, 4, 4, 3, 2, 1]),
          view: view('C5', 'G5'),
          notation: true,
        },
      ],
    },
    {
      id: 'k12-l4',
      title: 'Haltebogen und Pausen',
      summary: 'Über den Taktstrich halten, bewusst schweigen',
      minutes: 4,
      steps: [
        {
          kind: 'info',
          title: 'Bogen und Pause',
          text: 'Ein Haltebogen verbindet zwei gleiche Noten zu einem langen Ton – auch über den Taktstrich. Eine Pause heißt: nichts spielen, aber weiterzählen.',
        },
        { kind: 'rhythm', instruction: 'Das F wird über den Taktstrich gehalten.', bpm: 66, notes: rhythm('rechts', 'C4 D4 E4 F4:2 E4:2 D4 C4:4', [1, 2, 3, 4, 3, 2, 1]), view: view('C4', 'C5'), notation: true },
        { kind: 'rhythm', instruction: 'Mit Pausen: spielen – Pause – spielen – Pause.', bpm: 72, notes: rhythm('rechts', 'C4 P D4 P E4 E4 P:2 G4 P G4 P C4:4', [1, 2, 3, 3, 5, 5, 1]), view: view('C4', 'C5'), notation: true },
      ],
    },
    {
      id: 'k12-l5',
      title: 'Abschluss: Zum Geburtstag',
      summary: '3/4-Takt, Auftakt und F-Dur in einem Lied',
      minutes: 5,
      steps: [
        {
          kind: 'info',
          title: 'Happy Birthday',
          text: 'Dieses Geburtstagslied hat alles aus diesem Kapitel: 3/4-Takt und einen Auftakt aus zwei Achteln. Es steht in F-Dur – denk an das B. Hör es dir zuerst an.',
        },
        {
          kind: 'rhythm',
          instruction: 'Zum Geburtstag – rechte Hand.',
          bpm: 96,
          beatsPerBar: 3,
          pickup: 1,
          notes: rhythm('rechts', 'C4:0.5 C4:0.5 D4 C4 F4 E4:2 C4:0.5 C4:0.5 D4 C4 G4 F4:2 C4:0.5 C4:0.5 C5 A4 F4 E4 D4 B4:0.5 B4:0.5 A4 F4 G4 F4:3'),
          accompaniment: rhythm('links', 'P:1 F3:3 C3:3 C3:3 F3:3 F3:3 F3:3 C3:3 F3:3'),
          view: view('C3', 'C5'),
          key: 'F',
        },
      ],
    },
  ],
};

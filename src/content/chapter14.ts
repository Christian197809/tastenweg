import { n, rhythm, seq, view, type Chapter } from './types';
import { both } from './chapter5';

const pool = (s: string) => s.split(' ').map(n);

export const chapter14: Chapter = {
  id: 'k14',
  number: 14,
  title: 'Akkorde 2 & Moll',
  summary: 'Umkehrungen, Kadenz, Walzer- und Arpeggio-Begleitung, a-Moll',
  lessons: [
    {
      id: 'k14-l1',
      title: 'Umkehrungen',
      summary: 'Derselbe Akkord in drei Lagen',
      minutes: 4,
      steps: [
        {
          kind: 'info',
          title: 'Umstellen',
          text: 'Ein Akkord bleibt derselbe, wenn man seine Töne umstellt: C-E-G (Grundstellung), E-G-C (1. Umkehrung), G-C-E (2. Umkehrung). So muss die Hand weniger springen.',
        },
        {
          kind: 'rhythm',
          instruction: 'C-Dur in drei Lagen hinauf.',
          bpm: 60,
          notes: both(rhythm('rechts', 'C4:4 E4:4 G4:4', [1, 1, 1]), rhythm('rechts', 'E4:4 G4:4 C5:4', [3, 2, 3]), rhythm('rechts', 'G4:4 C5:4 E5:4', [5, 5, 5])),
          view: view('C4', 'E5'),
        },
      ],
    },
    {
      id: 'k14-l2',
      title: 'Die Kadenz',
      summary: 'C – F – G – C mit kleinen Wegen',
      minutes: 5,
      steps: [
        {
          kind: 'info',
          title: 'I – IV – V – I',
          text: 'Die Kadenz ist das Grundgerüst unzähliger Lieder. Mit Umkehrungen liegen die Akkorde ganz nah: C-E-G → C-F-A → H-D-G → C-E-G. Links spielt den Grundton.',
        },
        {
          kind: 'rhythm',
          instruction: 'Rechts Akkorde, links Grundtöne: C – F – G – C.',
          bpm: 60,
          notes: both(
            rhythm('rechts', 'C4:4 C4:4 H3:4 C4:4', [1, 1, 1, 1]),
            rhythm('rechts', 'E4:4 F4:4 D4:4 E4:4', [3, 3, 2, 3]),
            rhythm('rechts', 'G4:4 A4:4 G4:4 G4:4', [5, 5, 5, 5]),
            rhythm('links', 'C3:4 F3:4 G3:4 C3:4', [5, 2, 1, 5]),
          ),
          view: view('C3', 'C5'),
        },
        { kind: 'quiz', question: 'Welcher Akkord ist das?', notes: pool('C4 F4 A4'), chord: true, options: ['C-Dur', 'F-Dur', 'G-Dur'], answer: 1, playable: true },
        { kind: 'quiz', question: 'Welcher Akkord ist das?', notes: pool('H3 D4 G4'), chord: true, options: ['C-Dur', 'F-Dur', 'G-Dur'], answer: 2, playable: true },
      ],
    },
    {
      id: 'k14-l3',
      title: 'Walzer-Begleitung',
      summary: 'Bass – Akkord – Akkord',
      minutes: 4,
      steps: [
        {
          kind: 'info',
          title: 'Um-pa-pa',
          text: 'Im 3/4-Takt spielt die linke Hand auf der Eins den Grundton und auf zwei und drei den Rest des Akkords: Um – pa – pa.',
        },
        {
          kind: 'rhythm',
          instruction: 'Walzer links: C | C | G | C.',
          bpm: 84,
          beatsPerBar: 3,
          notes: both(
            rhythm('links', 'C3 P:2 C3 P:2 H2 P:2 C3 P:2', [5, 5, 5, 5]),
            rhythm('links', 'P E3 E3 P E3 E3 P D3 D3 P E3 E3', [3, 3, 3, 3, 3, 3, 3, 3]),
            rhythm('links', 'P G3 G3 P G3 G3 P G3 G3 P G3 G3', [1, 1, 1, 1, 1, 1, 1, 1]),
          ),
          view: view('H2', 'C4'),
        },
      ],
    },
    {
      id: 'k14-l4',
      title: 'Arpeggio',
      summary: 'Gebrochene Akkorde in Wellen',
      minutes: 4,
      steps: [
        {
          kind: 'info',
          title: 'Wie eine Harfe',
          text: 'Beim Arpeggio laufen die Akkordtöne nacheinander hinauf und wieder hinunter. Links: 5 – 3 – 2 – 1 – 2 – 3.',
        },
        {
          kind: 'rhythm',
          instruction: 'Arpeggio links: C – F – G – C.',
          bpm: 60,
          beatsPerBar: 3,
          notes: rhythm(
            'links',
            'C3:0.5 E3:0.5 G3:0.5 C4:0.5 G3:0.5 E3:0.5 C3:0.5 F3:0.5 A3:0.5 C4:0.5 A3:0.5 F3:0.5 H2:0.5 D3:0.5 G3:0.5 H3:0.5 G3:0.5 D3:0.5 C3:3',
            [5, 3, 2, 1, 2, 3, 5, 3, 2, 1, 2, 3, 5, 3, 2, 1, 2, 3, 5],
          ),
          view: view('H2', 'C4'),
          even: true,
        },
      ],
    },
    {
      id: 'k14-l5',
      title: 'a-Moll',
      summary: 'Der traurige Bruder von C-Dur',
      minutes: 4,
      steps: [
        {
          kind: 'info',
          title: 'Dur und Moll',
          text: 'Dur klingt meist hell und fröhlich, Moll eher dunkel oder traurig. a-Moll hat – wie C-Dur – keine Vorzeichen, beginnt aber auf A: A H C D E F G A.',
        },
        { kind: 'quiz', question: 'Hör zu: Dur oder Moll?', notes: pool('A3 C4 E4'), chord: true, hideNotes: true, playable: true, options: ['Dur', 'Moll'], answer: 1 },
        { kind: 'quiz', question: 'Und dieser: Dur oder Moll?', notes: pool('C4 E4 G4'), chord: true, hideNotes: true, playable: true, options: ['Dur', 'Moll'], answer: 0 },
        { kind: 'play', instruction: 'a-Moll-Tonleiter aufwärts.', notes: seq('rechts', 'A4 H4 C5 D5 E5 F5 G5 A5', [1, 2, 3, 1, 2, 3, 4, 5]), view: view('A4', 'A5'), key: 'Am', notation: true },
      ],
    },
    {
      id: 'k14-l6',
      title: 'Abschluss: Bruder Jakob in Moll',
      summary: 'Ein Kanon in a-Moll',
      minutes: 5,
      steps: [
        {
          kind: 'info',
          title: 'Bekannt – aber in Moll',
          text: '„Bruder Jakob“ kennst du in Dur. In Moll klingt er ganz anders – feierlich, fast geheimnisvoll. Links hält ein leerer Klang aus A und E.',
        },
        {
          kind: 'rhythm',
          instruction: '„Bruder Jakob“ in a-Moll – rechts, die App spielt links.',
          bpm: 84,
          notes: rhythm(
            'rechts',
            'A4 H4 C5 A4 A4 H4 C5 A4 C5 D5 E5:2 C5 D5 E5:2 E5:0.5 F5:0.5 E5:0.5 D5:0.5 C5 A4 E5:0.5 F5:0.5 E5:0.5 D5:0.5 C5 A4 A4 E4 A4:2 A4 E4 A4:2',
            [1, 2, 3, 1, 1, 2, 3, 1, 3, 4, 5, 3, 4, 5, 4, 5, 4, 3, 2, 1, 4, 5, 4, 3, 2, 1],
          ),
          accompaniment: both(rhythm('links', 'A2:4 A2:4 A2:4 A2:4 A2:4 A2:4 A2:4 A2:4'), rhythm('links', 'E3:4 E3:4 E3:4 E3:4 E3:4 E3:4 E3:4 E3:4')),
          view: view('A2', 'A5'),
          key: 'Am',
        },
      ],
    },
  ],
};

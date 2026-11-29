import { n, rhythm, view, type Chapter, type Finger } from './types';

const rh = view('C4', 'C5', { fingers: { [n('C4')]: 1, [n('D4')]: 2, [n('E4')]: 3, [n('F4')]: 4, [n('G4')]: 5 } as Record<number, Finger> });
const lh = view('C3', 'C4', { fingers: { [n('C3')]: 5, [n('D3')]: 4, [n('E3')]: 3, [n('F3')]: 2, [n('G3')]: 1 } as Record<number, Finger> });

/** Hilfe: alle Noten einer Folge mit Zusatz versehen. */
const all = (spec: string, mark: string) =>
  spec
    .trim()
    .split(/\s+/)
    .map((t) => `${t}@${mark}`)
    .join(' ');

export const chapter9: Chapter = {
  id: 'k9',
  number: 9,
  title: 'Technik',
  summary: 'Legato, Staccato, gleichmäßig spielen, lauter und leiser werden',
  lessons: [
    {
      id: 'k9-l1',
      title: 'Legato – gebunden spielen',
      summary: 'Töne ohne Lücke verbinden',
      minutes: 4,
      steps: [
        {
          kind: 'info',
          title: 'Wie ein Gehen',
          text: 'Legato heißt „gebunden“. Wie beim Gehen: Der nächste Fuß steht schon, bevor der andere sich hebt. Drück die nächste Taste – und lass erst dann die vorige los. Das Klavier misst, wann du loslässt.',
        },
        {
          kind: 'rhythm',
          instruction: 'Rechts legato: C D E F G F E D C.',
          bpm: 60,
          notes: rhythm('rechts', all('C4 D4 E4 F4 G4 F4 E4 D4', 'leg') + ' C4:4', [1, 2, 3, 4, 5, 4, 3, 2, 1]),
          view: rh,
        },
        {
          kind: 'rhythm',
          instruction: 'Links legato: C D E F G F E D C.',
          bpm: 60,
          notes: rhythm('links', all('C3 D3 E3 F3 G3 F3 E3 D3', 'leg') + ' C3:4', [5, 4, 3, 2, 1, 2, 3, 4, 5]),
          view: lh,
        },
      ],
    },
    {
      id: 'k9-l2',
      title: 'Staccato – kurz spielen',
      summary: 'Tippen wie auf eine heiße Herdplatte',
      minutes: 4,
      steps: [
        {
          kind: 'info',
          title: 'Der Punkt über der Note',
          text: 'Staccato heißt „abgestoßen“: Die Taste nur kurz antippen und sofort loslassen. In den Noten steht dafür ein Punkt über oder unter dem Notenkopf. Die Balken sind dafür kürzer.',
        },
        {
          kind: 'rhythm',
          instruction: 'Staccato: C C G G E E C – kurz und federnd.',
          bpm: 72,
          notes: rhythm('rechts', all('C4 C4 G4 G4 E4 E4', 'st') + ' C4:2@st', [1, 1, 5, 5, 3, 3, 1]),
          view: rh,
          notation: true,
        },
        {
          kind: 'rhythm',
          instruction: 'Gemischt: legato hinauf, staccato zurück.',
          bpm: 66,
          notes: rhythm('rechts', all('C4 D4 E4 F4', 'leg') + ' G4@st F4@st E4@st D4@st C4:4', [1, 2, 3, 4, 5, 4, 3, 2, 1]),
          view: rh,
        },
      ],
    },
    {
      id: 'k9-l3',
      title: 'Gleichmäßig spielen',
      summary: 'Jeder Ton gleich laut und genau im Takt',
      minutes: 4,
      steps: [
        {
          kind: 'info',
          title: 'Wie eine Perlenkette',
          text: 'Gute Pianisten spielen Tonleitern und Läufe wie eine Perlenkette: jede Perle gleich groß, gleicher Abstand. Achte auf den vierten und fünften Finger – die sind von Natur aus schwächer.',
        },
        {
          kind: 'rhythm',
          instruction: 'Fünf Finger auf und ab, zweimal – alle Töne gleich laut.',
          bpm: 80,
          notes: rhythm('rechts', 'C4 D4 E4 F4 G4 F4 E4 D4 C4 D4 E4 F4 G4 F4 E4 D4 C4:4', [1, 2, 3, 4, 5, 4, 3, 2, 1, 2, 3, 4, 5, 4, 3, 2, 1]),
          view: rh,
          even: true,
        },
        {
          kind: 'rhythm',
          instruction: 'In Achteln: C D E F G F E D – zweimal, ganz ruhig.',
          bpm: 60,
          notes: rhythm(
            'rechts',
            'C4:0.5 D4:0.5 E4:0.5 F4:0.5 G4:0.5 F4:0.5 E4:0.5 D4:0.5 C4:0.5 D4:0.5 E4:0.5 F4:0.5 G4:0.5 F4:0.5 E4:0.5 D4:0.5 C4:4',
            [1, 2, 3, 4, 5, 4, 3, 2, 1, 2, 3, 4, 5, 4, 3, 2, 1],
          ),
          view: rh,
          even: true,
        },
      ],
    },
    {
      id: 'k9-l4',
      title: 'Crescendo und Diminuendo',
      summary: 'Allmählich lauter – allmählich leiser',
      minutes: 4,
      steps: [
        {
          kind: 'info',
          title: 'Die Gabeln',
          text: 'Crescendo (cresc., Zeichen <) heißt: allmählich lauter werden. Diminuendo (dim., Zeichen >) heißt: allmählich leiser. Nicht springen – Ton für Ton ein kleines bisschen mehr oder weniger.',
        },
        {
          kind: 'rhythm',
          instruction: 'Crescendo: von ganz leise bis laut – C D E F G G G G.',
          bpm: 66,
          notes: rhythm('rechts', 'C4 D4 E4 F4 G4 G4 G4 G4', [1, 2, 3, 4, 5, 5, 5, 5]),
          view: rh,
          hairpins: [{ from: 0, to: 7, dir: 'cresc' }],
        },
        {
          kind: 'rhythm',
          instruction: 'Hinauf lauter, hinunter leiser.',
          bpm: 66,
          notes: rhythm('rechts', 'C4 D4 E4 F4 G4 F4 E4 D4 C4:4', [1, 2, 3, 4, 5, 4, 3, 2, 1]),
          view: rh,
          hairpins: [
            { from: 0, to: 4, dir: 'cresc' },
            { from: 4, to: 8, dir: 'dim' },
          ],
        },
      ],
    },
    {
      id: 'k9-l5',
      title: 'Tägliche Fingerübung',
      summary: 'Muster für starke, unabhängige Finger',
      minutes: 5,
      steps: [
        {
          kind: 'info',
          title: 'Fünf Minuten am Tag',
          text: 'Diese Muster trainieren jeden Finger einzeln. Langsam, legato und gleichmäßig – Tempo kommt von allein. Die Tagesübung baut sie ab jetzt ins Aufwärmen ein.',
        },
        {
          kind: 'rhythm',
          instruction: 'Muster 1-3-2-4-3-5 und zurück, legato.',
          bpm: 66,
          notes: rhythm('rechts', all('C4 E4 D4 F4 E4 G4 F4 D4 E4 C4 D4', 'leg') + ' C4:1', [1, 3, 2, 4, 3, 5, 4, 2, 3, 1, 2, 1]),
          view: rh,
          even: true,
        },
        {
          kind: 'rhythm',
          instruction: 'Beide Hände parallel eine Oktave auseinander.',
          bpm: 60,
          notes: [
            ...rhythm('rechts', all('C4 D4 E4 F4 G4 F4 E4 D4', 'leg') + ' C4:4', [1, 2, 3, 4, 5, 4, 3, 2, 1]),
            ...rhythm('links', all('C3 D3 E3 F3 G3 F3 E3 D3', 'leg') + ' C3:4', [5, 4, 3, 2, 1, 2, 3, 4, 5]),
          ].sort((a, b) => a.beat - b.beat),
          view: view('C3', 'C5'),
          even: true,
        },
      ],
    },
  ],
};

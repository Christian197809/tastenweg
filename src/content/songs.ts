import { rhythm, type Song } from './types';
import { fromLeadSheet } from './leadSheet';

/**
 * Gemeinfreie Lieder, für Anfänger gesetzt: rechte Hand in der C-Position
 * (das A spielt der kleine Finger mit einem kleinen Strecker), links lange
 * Basstöne C, F, G in der C-Position der linken Hand.
 */

export const songs: Song[] = [
  {
    id: 'entchen',
    title: 'Alle meine Entchen',
    origin: 'Volkslied',
    bpm: 92,
    beatsPerBar: 4,
    right: rhythm(
      'rechts',
      'C4 D4 E4 F4 G4:2 G4:2 A4 A4 A4 A4 G4:4 A4 A4 A4 A4 G4:4 F4 F4 F4 F4 E4:2 E4:2 D4 D4 D4 D4 C4:4',
      [1, 2, 3, 4, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 4, 4, 4, 4, 3, 3, 2, 2, 2, 2, 1],
    ),
    left: rhythm('links', 'C3:4 C3:4 F3:4 C3:4 F3:4 C3:4 F3:4 C3:4 G3:4 C3:4', [5, 5, 2, 5, 2, 5, 2, 5, 1, 5]),
    sections: [
      { name: 'Teil 1: „… schwimmen auf dem See“', from: 0, to: 24 },
      { name: 'Teil 2: „Köpfchen in das Wasser …“', from: 24, to: 40 },
    ],
    level: 1,
    category: 'Kinderlieder',
    chords: ['C', 'C', 'F', 'C', 'F', 'C', 'F', 'C', 'G', 'C'],
  },
  {
    id: 'haenschen',
    title: 'Hänschen klein',
    origin: 'Volkslied',
    bpm: 96,
    beatsPerBar: 4,
    right: rhythm(
      'rechts',
      'G4 E4 E4:2 F4 D4 D4:2 C4 D4 E4 F4 G4 G4 G4:2 ' +
        'D4 D4 D4 D4 D4 E4 F4:2 E4 E4 E4 E4 E4 F4 G4:2 ' +
        'G4 E4 E4:2 F4 D4 D4:2 C4 E4 G4 G4 C4:4',
      [5, 3, 3, 4, 2, 2, 1, 2, 3, 4, 5, 5, 5, 2, 2, 2, 2, 2, 3, 4, 3, 3, 3, 3, 3, 4, 5, 5, 3, 3, 4, 2, 2, 1, 3, 5, 5, 1],
    ),
    left: rhythm('links', 'C3:4 G3:4 C3:4 C3:4 G3:4 G3:4 C3:4 C3:4 C3:4 G3:4 C3:4 C3:4', [5, 1, 5, 5, 1, 1, 5, 5, 5, 1, 5, 5]),
    sections: [
      { name: 'Teil 1: „Hänschen klein ging allein …“', from: 0, to: 16 },
      { name: 'Teil 2: „Aber Mutter weinet sehr …“', from: 16, to: 32 },
      { name: 'Teil 3: „… wünscht dem Hänschen Glück“', from: 32, to: 48 },
    ],
    level: 1,
    category: 'Kinderlieder',
    chords: ['C', 'G', 'C', 'C', 'G', 'G', 'C', 'C', 'C', 'G', 'C', 'C'],
  },
  {
    id: 'ode',
    title: 'Ode an die Freude',
    origin: 'Ludwig van Beethoven, 9. Sinfonie (vereinfacht)',
    bpm: 88,
    beatsPerBar: 4,
    right: rhythm(
      'rechts',
      'E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 E4:1.5 D4:0.5 D4:2 ' + 'E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 D4:1.5 C4:0.5 C4:2',
      [3, 3, 4, 5, 5, 4, 3, 2, 1, 1, 2, 3, 3, 2, 2, 3, 3, 4, 5, 5, 4, 3, 2, 1, 1, 2, 3, 2, 1, 1],
    ),
    left: rhythm('links', 'C3:4 G3:4 C3:4 G3:4 C3:4 G3:4 C3:4 G3:2 C3:2', [5, 1, 5, 1, 5, 1, 5, 1, 5]),
    sections: [
      { name: 'Teil 1', from: 0, to: 16 },
      { name: 'Teil 2', from: 16, to: 32 },
    ],
    level: 1,
    category: 'Klassik',
    chords: ['C', 'G', 'C', 'G', 'C', 'G', 'C', 'G C'],
  },
  {
    id: 'weihnachtsmann',
    title: 'Morgen kommt der Weihnachtsmann',
    origin: 'Hoffmann von Fallersleben, Melodie aus Frankreich',
    bpm: 92,
    beatsPerBar: 4,
    right: rhythm(
      'rechts',
      'C4 C4 G4 G4 A4 A4 G4:2 F4 F4 E4 E4 D4 D4 C4:2 ' +
        'G4 G4 F4 F4 E4 E4 D4:2 G4 G4 F4 F4 E4 E4 D4:2 ' +
        'C4 C4 G4 G4 A4 A4 G4:2 F4 F4 E4 E4 D4 D4 C4:2',
      [1, 1, 5, 5, 5, 5, 5, 4, 4, 3, 3, 2, 2, 1, 5, 5, 4, 4, 3, 3, 2, 5, 5, 4, 4, 3, 3, 2, 1, 1, 5, 5, 5, 5, 5, 4, 4, 3, 3, 2, 2, 1],
    ),
    left: rhythm(
      'links',
      'C3:4 F3:2 C3:2 F3:2 C3:2 G3:2 C3:2 ' + 'C3:2 F3:2 C3:2 G3:2 C3:2 F3:2 C3:2 G3:2 ' + 'C3:4 F3:2 C3:2 F3:2 C3:2 G3:2 C3:2',
      [5, 2, 5, 2, 5, 1, 5, 5, 2, 5, 1, 5, 2, 5, 1, 5, 2, 5, 2, 5, 1, 5],
    ),
    sections: [
      { name: 'Teil 1: „Morgen kommt der Weihnachtsmann …“', from: 0, to: 16 },
      { name: 'Teil 2: „Trommel, Pfeifen und Gewehr …“', from: 16, to: 32 },
      { name: 'Teil 3: „… bunte Lichter, Silberzier“', from: 32, to: 48 },
    ],
    level: 1,
    category: 'Weihnachten',
    chords: ['C', 'F C', 'F C', 'G C', 'C F', 'C G', 'C F', 'C G', 'C', 'F C', 'F C', 'G C'],
  },

  // ---------------------------------------------------------------------------
  // Lead Sheets: Melodie + Akkorde, linke Hand wird erzeugt (Muster wählbar)

  fromLeadSheet({
    id: 'hotcross',
    title: 'Hot Cross Buns',
    origin: 'Englisches Kinderlied',
    bpm: 80,
    beatsPerBar: 4,
    level: 1,
    category: 'Kinderlieder',
    melody: 'E4 D4 C4:2 E4 D4 C4:2 C4:0.5 C4:0.5 C4:0.5 C4:0.5 D4:0.5 D4:0.5 D4:0.5 D4:0.5 E4 D4 C4:2',
    fingers: [3, 2, 1, 3, 2, 1, 1, 1, 1, 1, 2, 2, 2, 2, 3, 2, 1],
    chords: 'C | C | C G | C',
  }),
  fromLeadSheet({
    id: 'mary',
    title: 'Mary hatte ein kleines Lamm',
    origin: 'Amerikanisches Kinderlied',
    bpm: 92,
    beatsPerBar: 4,
    level: 1,
    category: 'Kinderlieder',
    melody: 'E4 D4 C4 D4 E4 E4 E4:2 D4 D4 D4:2 E4 G4 G4:2 E4 D4 C4 D4 E4 E4 E4 E4 D4 D4 E4 D4 C4:4',
    fingers: [3, 2, 1, 2, 3, 3, 3, 2, 2, 2, 3, 5, 5, 3, 2, 1, 2, 3, 3, 3, 3, 2, 2, 3, 2, 1],
    chords: 'C | C | G | C | C | C | G | C',
    sections: [
      { name: 'Teil 1', from: 0, to: 16 },
      { name: 'Teil 2', from: 16, to: 32 },
    ],
  }),
  fromLeadSheet({
    id: 'jakob',
    title: 'Bruder Jakob',
    origin: 'Französischer Kanon',
    bpm: 96,
    beatsPerBar: 4,
    level: 2,
    category: 'Kinderlieder',
    melody:
      'C4 D4 E4 C4 C4 D4 E4 C4 E4 F4 G4:2 E4 F4 G4:2 G4:0.5 A4:0.5 G4:0.5 F4:0.5 E4 C4 G4:0.5 A4:0.5 G4:0.5 F4:0.5 E4 C4 C4 G3 C4:2 C4 G3 C4:2',
    fingers: [1, 2, 3, 1, 1, 2, 3, 1, 3, 4, 5, 3, 4, 5, 4, 5, 4, 3, 2, 1, 4, 5, 4, 3, 2, 1],
    chords: 'C | C | C | C | C | C | C | C',
    sections: [
      { name: 'Teil 1: „Bruder Jakob, schläfst du noch?“', from: 0, to: 16 },
      { name: 'Teil 2: „Hörst du nicht die Glocken?“', from: 16, to: 32 },
    ],
  }),
  fromLeadSheet({
    id: 'aucalir',
    title: 'Au clair de la lune',
    origin: 'Französisches Volkslied',
    bpm: 92,
    beatsPerBar: 4,
    level: 2,
    category: 'Kinderlieder',
    melody:
      'C4 C4 C4 D4 E4:2 D4:2 C4 E4 D4 D4 C4:4 C4 C4 C4 D4 E4:2 D4:2 C4 E4 D4 D4 C4:4 ' +
      'D4 D4 D4 D4 A3:2 A3:2 D4 C4 H3 A3 G3:4 C4 C4 C4 D4 E4:2 D4:2 C4 E4 D4 D4 C4:4',
    chords: 'C | G | C G | C | C | G | C G | C | G | Dm | G | G | C | G | C G | C',
    sections: [
      { name: 'Teil 1', from: 0, to: 32 },
      { name: 'Teil 2', from: 32, to: 64 },
    ],
  }),
  fromLeadSheet({
    id: 'jingle',
    title: 'Jingle Bells',
    origin: 'James Lord Pierpont, 1857 (Refrain)',
    bpm: 108,
    beatsPerBar: 4,
    level: 2,
    category: 'Weihnachten',
    melody:
      'E4 E4 E4:2 E4 E4 E4:2 E4 G4 C4 D4 E4:4 F4 F4 F4 F4 F4 E4 E4 E4:0.5 E4:0.5 E4 D4 D4 E4 D4:2 G4:2 ' +
      'E4 E4 E4:2 E4 E4 E4:2 E4 G4 C4 D4 E4:4 F4 F4 F4 F4 F4 E4 E4 E4:0.5 E4:0.5 G4 G4 F4 D4 C4:4',
    fingers: [
      3, 3, 3, 3, 3, 3, 3, 5, 1, 2, 3, 4, 4, 4, 4, 4, 3, 3, 3, 3, 3, 2, 2, 3, 2, 5,
      3, 3, 3, 3, 3, 3, 3, 5, 1, 2, 3, 4, 4, 4, 4, 4, 3, 3, 3, 3, 5, 5, 4, 2, 1,
    ],
    chords: 'C | C | C | C | F | C | G | G | C | C | C | C | F | C | G | C',
    sections: [
      { name: 'Teil 1', from: 0, to: 32 },
      { name: 'Teil 2', from: 32, to: 64 },
    ],
  }),
  fromLeadSheet({
    id: 'largo',
    title: 'Largo („Aus der Neuen Welt“)',
    origin: 'Antonín Dvořák, 9. Sinfonie (Thema, vereinfacht)',
    bpm: 66,
    beatsPerBar: 4,
    level: 2,
    category: 'Klassik',
    melody: 'E4 G4 G4:2 E4 D4 C4:2 D4 E4 G4 E4 D4:4 E4 G4 G4:2 E4 D4 C4:2 D4 E4 D4 C4 C4:4',
    fingers: [3, 5, 5, 3, 2, 1, 2, 3, 5, 3, 2, 3, 5, 5, 3, 2, 1, 2, 3, 2, 1, 1],
    chords: 'C | C | G | G | C | Am | G | C',
  }),
  fromLeadSheet({
    id: 'kanon',
    title: 'Kanon in D (Melodie)',
    origin: 'Johann Pachelbel (vereinfacht, in C)',
    bpm: 60,
    beatsPerBar: 4,
    level: 2,
    category: 'Klassik',
    melody:
      'E5:4 D5:4 C5:4 H4:4 A4:4 G4:4 A4:4 H4:4 ' +
      'E5:2 C5:2 D5:2 H4:2 C5:2 A4:2 H4:2 G4:2 A4:2 F4:2 G4:2 E4:2 A4:2 C5:2 H4:2 D5:2',
    sections: [
      { name: 'Teil 1: ganze Noten', from: 0, to: 32 },
      { name: 'Teil 2: halbe Noten', from: 32, to: 64 },
    ],
    chords: 'C | G | Am | Em | F | C | F | G | C | G | Am | Em | F | C | F | G',
    pattern: 'arpeggio',
  }),
  fromLeadSheet({
    id: 'macdonald',
    title: 'Old MacDonald',
    origin: 'Amerikanisches Kinderlied',
    bpm: 100,
    beatsPerBar: 4,
    level: 2,
    category: 'Kinderlieder',
    key: 'G',
    melody: 'G4 G4 G4 D4 E4 E4 D4:2 H4 H4 A4 A4 G4:3 D4 G4 G4 G4 D4 E4 E4 D4:2 H4 H4 A4 A4 G4:4',
    fingers: [3, 3, 3, 1, 2, 2, 1, 5, 5, 4, 4, 3, 1, 3, 3, 3, 1, 2, 2, 1, 5, 5, 4, 4, 3],
    chords: 'G | C G | G D | G | G | C G | G D | G',
  }),
  fromLeadSheet({
    id: 'merrychristmas',
    title: 'We Wish You a Merry Christmas',
    origin: 'Englisches Weihnachtslied',
    bpm: 104,
    beatsPerBar: 3,
    level: 3,
    category: 'Weihnachten',
    key: 'G',
    pickup: 1,
    melody:
      'D4 G4 G4:0.5 A4:0.5 G4:0.5 Fis4:0.5 E4 E4 E4 A4 A4:0.5 H4:0.5 A4:0.5 G4:0.5 Fis4 D4 D4 ' +
      'H4 H4:0.5 C5:0.5 H4:0.5 A4:0.5 G4 E4 D4:0.5 D4:0.5 E4 A4 Fis4 G4:3',
    chords: 'G | C | D | D | Em | C | D | G',
  }),
  fromLeadSheet({
    id: 'geburtstag',
    title: 'Zum Geburtstag (Happy Birthday)',
    origin: 'Mildred & Patty Hill, 1893',
    bpm: 96,
    beatsPerBar: 3,
    level: 3,
    category: 'Feiern',
    key: 'F',
    pickup: 1,
    melody: 'C4:0.5 C4:0.5 D4 C4 F4 E4:2 C4:0.5 C4:0.5 D4 C4 G4 F4:2 C4:0.5 C4:0.5 C5 A4 F4 E4 D4 B4:0.5 B4:0.5 A4 F4 G4 F4:3',
    chords: 'F | C | C | F | F | B | C | F',
  }),
  fromLeadSheet({
    id: 'menuett',
    title: 'Menuett in G',
    origin: 'Christian Petzold (früher J. S. Bach zugeschrieben)',
    bpm: 100,
    beatsPerBar: 3,
    level: 4,
    category: 'Klassik',
    key: 'G',
    melody:
      'D5 G4:0.5 A4:0.5 H4:0.5 C5:0.5 D5 G4 G4 E5 C5:0.5 D5:0.5 E5:0.5 Fis5:0.5 G5 G4 G4 ' +
      'C5 D5:0.5 C5:0.5 H4:0.5 A4:0.5 H4 C5:0.5 H4:0.5 A4:0.5 G4:0.5 Fis4 G4:0.5 A4:0.5 H4:0.5 G4:0.5 A4:3',
    chords: 'G | G | C | G | C | G | D | D',
    pattern: 'basston',
  }),
];

export function findSong(id: string): Song | undefined {
  return songs.find((s) => s.id === id);
}

import { rhythm, type Song } from './types';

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
  },
];

export function findSong(id: string): Song | undefined {
  return songs.find((s) => s.id === id);
}

import { n, rhythm, songParts, view, type Chapter, type RhythmNote } from './types';
import { findSong } from './songs';

/** Mehrere Stimmen zu einer Folge zusammenführen (nach Zeit sortiert). */
export const both = (...parts: RhythmNote[][]): RhythmNote[] => parts.flat().sort((a, b) => a.beat - b.beat);

const twoHands = view('C3', 'C5');
const haenschen = findSong('haenschen')!;
const part1 = (hand: 'rechts' | 'links' | 'beide') => songParts(haenschen, hand, true, 0, 16);

export const chapter5: Chapter = {
  id: 'k5',
  number: 5,
  title: 'Beide Hände',
  summary: 'Erst abwechselnd, dann gleichzeitig – und die App spielt mit',
  lessons: [
    {
      id: 'k5-l1',
      title: 'Im Wechsel',
      summary: 'Links, rechts, links, rechts',
      minutes: 4,
      steps: [
        {
          kind: 'info',
          title: 'Beide Hände liegen bereit',
          text: 'Links: kleiner Finger auf C3. Rechts: Daumen auf C4. Jetzt wechseln sich die Hände ab – immer nur eine spielt.',
          view: view('C3', 'C5', { marked: [n('C3'), n('C4')] }),
        },
        {
          kind: 'rhythm',
          instruction: 'Links C, rechts C, links G, rechts G – im Wechsel.',
          bpm: 66,
          notes: both(
            rhythm('links', 'C3 P G3 P C3 P G3 P', [5, 1, 5, 1]),
            rhythm('rechts', 'P C4 P G4 P C4 P G4', [1, 5, 1, 5]),
          ),
          view: twoHands,
        },
        {
          kind: 'rhythm',
          instruction: 'Frage und Antwort: rechts spielt C D E, links antwortet G F E.',
          bpm: 72,
          notes: both(
            rhythm('rechts', 'C4 D4 E4 P:5 C4 D4 E4 P:1', [1, 2, 3, 1, 2, 3]),
            rhythm('links', 'P:4 G3 F3 E3 P:5', [1, 2, 3]),
          ),
          view: twoHands,
        },
      ],
    },
    {
      id: 'k5-l2',
      title: 'Gleichzeitig',
      summary: 'Zwei Tasten auf einmal',
      minutes: 4,
      steps: [
        {
          kind: 'info',
          title: 'Zusammen anschlagen',
          text: 'Jetzt drücken beide Hände genau gleichzeitig – wie ein Klatschen. Halte die Töne, bis der nächste Balken kommt.',
        },
        {
          kind: 'rhythm',
          instruction: 'Beide Hände zusammen: C+C, G+G, E+E, C+C – jeder zwei Schläge.',
          bpm: 66,
          notes: both(rhythm('links', 'C3:2 G3:2 E3:2 C3:2', [5, 1, 3, 5]), rhythm('rechts', 'C4:2 G4:2 E4:2 C4:2', [1, 5, 3, 1])),
          view: twoHands,
        },
        {
          kind: 'rhythm',
          instruction: 'Gegenbewegung: rechts geht hoch, links geht runter.',
          bpm: 66,
          notes: both(rhythm('links', 'G3 F3 E3 D3 C3:4', [1, 2, 3, 4, 5]), rhythm('rechts', 'C4 D4 E4 F4 G4:4', [1, 2, 3, 4, 5])),
          view: twoHands,
        },
      ],
    },
    {
      id: 'k5-l3',
      title: 'Melodie und Basston',
      summary: 'Rechts bewegt sich, links hält',
      minutes: 4,
      steps: [
        {
          kind: 'info',
          title: 'Lange Töne links',
          text: 'Die linke Hand spielt einen langen Ton am Anfang des Takts und hält ihn. Die rechte Hand spielt darüber die Melodie.',
        },
        {
          kind: 'rhythm',
          instruction: 'Links C halten, rechts C D E F – dann G zusammen mit links G.',
          bpm: 66,
          notes: both(rhythm('links', 'C3:4 G3:4', [5, 1]), rhythm('rechts', 'C4 D4 E4 F4 G4:4', [1, 2, 3, 4, 5])),
          view: twoHands,
        },
        {
          kind: 'rhythm',
          instruction: 'Und zurück: rechts G F E D, links G – dann beide C.',
          bpm: 66,
          notes: both(rhythm('links', 'G3:4 C3:4', [1, 5]), rhythm('rechts', 'G4 F4 E4 D4 C4:4', [5, 4, 3, 2, 1])),
          view: twoHands,
        },
      ],
    },
    {
      id: 'k5-l4',
      title: 'Die App spielt mit',
      summary: 'Begleitmodus: du eine Hand, die App die andere',
      minutes: 5,
      steps: [
        {
          kind: 'info',
          title: 'Begleitmodus',
          text: 'Du spielst eine Hand, die App spielt die andere dazu – grau angezeigt. So hörst du schon das ganze Lied, auch wenn du erst eine Hand kannst.',
        },
        {
          kind: 'rhythm',
          instruction: '„Hänschen klein“: Du spielst rechts, die App spielt links.',
          bpm: 88,
          notes: part1('rechts').notes,
          accompaniment: part1('rechts').accompaniment,
          view: twoHands,
        },
        {
          kind: 'rhythm',
          instruction: 'Jetzt umgekehrt: Du spielst links, die App die Melodie.',
          bpm: 88,
          notes: part1('links').notes,
          accompaniment: part1('links').accompaniment,
          view: twoHands,
        },
        {
          kind: 'rhythm',
          instruction: 'Und jetzt du ganz allein – beide Hände. Tipp: 75 % Tempo.',
          bpm: 88,
          notes: part1('beide').notes,
          view: twoHands,
        },
      ],
    },
  ],
};

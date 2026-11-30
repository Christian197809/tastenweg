import { n, seq, view, type Chapter } from './types';
import { symbolStep } from './chapter15';

export const chapter17: Chapter = {
  id: 'k17',
  number: 17,
  title: 'Musiktheorie',
  summary: 'Ganz- und Halbtöne, Tonleitern bauen, Quintenzirkel, Kadenzen, Paralleltonarten',
  lessons: [
    {
      id: 'k17-l1',
      title: 'Ganz- und Halbtöne',
      summary: 'Die kleinsten Schritte',
      minutes: 3,
      steps: [
        {
          kind: 'info',
          title: 'Abstände auf der Klaviatur',
          text: 'Ein Halbton ist der Schritt zur nächsten Taste. Ein Ganzton sind zwei Halbtöne. Zwischen E–F und H–C liegt keine schwarze Taste – dort sind die Halbtöne der weißen Tasten.',
          view: view('C4', 'C5', { marked: [n('E4'), n('F4'), n('H4'), n('C5')] }),
        },
        { kind: 'quiz', question: 'Zwischen E und F liegt ein …', options: ['Halbton', 'Ganzton', 'Anderthalbton'], answer: 0 },
        { kind: 'quiz', question: 'Zwischen C und D liegt ein …', options: ['Halbton', 'Ganzton'], answer: 1 },
        { kind: 'quiz', question: 'Wie viele Halbtöne hat eine Oktave?', options: ['8', '10', '12'], answer: 2 },
      ],
    },
    {
      id: 'k17-l2',
      title: 'Dur-Tonleitern bauen',
      summary: 'Ganz – ganz – halb – ganz – ganz – ganz – halb',
      minutes: 4,
      steps: [
        {
          kind: 'info',
          title: 'Das Bauprinzip',
          text: 'Jede Dur-Tonleiter folgt demselben Muster: Ganzton, Ganzton, Halbton, Ganzton, Ganzton, Ganzton, Halbton. Ab C geht das mit weißen Tasten. Ab D braucht es Fis und Cis – so entsteht D-Dur.',
        },
        { kind: 'play', instruction: 'D-Dur: D E Fis G A H Cis D.', notes: seq('rechts', 'D4 E4 Fis4 G4 A4 H4 Cis5 D5', [1, 2, 3, 1, 2, 3, 4, 5]), view: view('D4', 'D5'), key: 'D', notation: true },
        { kind: 'quiz', question: 'Welche Töne sind in D-Dur erhöht?', options: ['Fis und Cis', 'Fis und Gis', 'Nur Fis'], answer: 0 },
        { kind: 'play', instruction: 'Und B-Dur: B C D Es F G A B.', notes: seq('rechts', 'B3 C4 D4 Es4 F4 G4 A4 B4', [2, 1, 2, 3, 1, 2, 3, 4]), view: view('A3', 'C5'), key: 'Bb', notation: true },
      ],
    },
    {
      id: 'k17-l3',
      title: 'Der Quintenzirkel',
      summary: 'Ordnung in allen Tonarten',
      minutes: 4,
      steps: [
        {
          kind: 'info',
          title: 'Im Kreis durch die Tonarten',
          text: 'Geh von C aus eine Quinte nach oben (5 Töne): G-Dur hat 1 Kreuz. Noch eine Quinte: D-Dur hat 2 Kreuze, dann A-Dur mit 3. In die andere Richtung, eine Quinte nach unten: F-Dur hat 1 b, B-Dur 2 b, Es-Dur 3 b.',
        },
        { kind: 'quiz', question: 'Wie viele Kreuze hat D-Dur?', options: ['1', '2', '3'], answer: 1 },
        { kind: 'quiz', question: 'Welche Dur-Tonart hat ein b?', options: ['F-Dur', 'G-Dur', 'B-Dur'], answer: 0 },
        { kind: 'quiz', question: 'Was kommt im Quintenzirkel nach G (aufwärts)?', options: ['A', 'D', 'C'], answer: 1 },
        { kind: 'quiz', question: 'Wie viele b hat B-Dur?', options: ['1', '2', '3'], answer: 1 },
      ],
    },
    {
      id: 'k17-l4',
      title: 'Kadenzen in G und F',
      summary: 'I – IV – V – I in neuen Tonarten',
      minutes: 5,
      steps: [
        {
          kind: 'info',
          title: 'Gleiches Muster, andere Tonart',
          text: 'Die Kadenz I – IV – V – I gibt es in jeder Tonart: in C = C – F – G – C, in G = G – C – D – G, in F = F – B – C – F. Die Hand macht dieselben kleinen Wege.',
        },
        symbolStep('Kadenz in G-Dur.', 'G | C | D | G', 'akkord', 60),
        symbolStep('Kadenz in F-Dur.', 'F | B | C | F', 'akkord', 60),
      ],
    },
    {
      id: 'k17-l5',
      title: 'Paralleltonarten',
      summary: 'Jede Dur-Tonart hat eine Moll-Schwester',
      minutes: 4,
      steps: [
        {
          kind: 'info',
          title: 'Gleiche Vorzeichen, andere Stimmung',
          text: 'a-Moll hat dieselben Vorzeichen wie C-Dur (keine), e-Moll wie G-Dur (ein Kreuz), d-Moll wie F-Dur (ein b). Den Moll-Grundton findest du eine kleine Terz (3 Halbtöne) unter dem Dur-Grundton.',
        },
        { kind: 'quiz', question: 'Welche Moll-Tonart gehört zu G-Dur?', options: ['a-Moll', 'e-Moll', 'd-Moll'], answer: 1 },
        { kind: 'quiz', question: 'Welche Dur-Tonart gehört zu d-Moll?', options: ['F-Dur', 'C-Dur', 'B-Dur'], answer: 0 },
        symbolStep('Moll-Kadenz: Am – Dm – E – Am (Grundtöne).', 'Am | Dm | E | Am', 'bass', 66),
      ],
    },
  ],
};

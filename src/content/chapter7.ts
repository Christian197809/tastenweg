import { songParts, view, type Chapter, type Lesson, type Song, type Step } from './types';
import { songs } from './songs';

const twoHands = view('C3', 'C5');

/** Lektion zu einem Lied: rechts mit Begleitung, links mit Begleitung, Teil 1 beidhändig, ganzes Lied. */
function songLesson(song: Song, intro: string): Lesson {
  const sec = song.sections[0];
  const s = (instruction: string, hand: 'rechts' | 'links' | 'beide', from = 0, to = Infinity, bpmFactor = 1): Step => {
    const p = songParts(song, hand, true, from, to);
    return {
      kind: 'rhythm',
      instruction,
      bpm: Math.round(song.bpm * bpmFactor),
      beatsPerBar: song.beatsPerBar,
      notes: p.notes,
      accompaniment: p.accompaniment.length ? p.accompaniment : undefined,
      view: twoHands,
    };
  };
  return {
    id: `k7-${song.id}`,
    title: song.title,
    summary: song.origin,
    minutes: 6,
    steps: [
      { kind: 'info', title: song.title, text: intro },
      s('Rechte Hand – die App spielt links dazu.', 'rechts'),
      s('Linke Hand – die App spielt die Melodie.', 'links'),
      s(`Beide Hände, ${sec.name.split(':')[0]} – etwas langsamer.`, 'beide', sec.from, sec.to, 0.8),
      s('Das ganze Lied mit beiden Händen!', 'beide'),
    ],
  };
}

const intro: Record<string, string> = {
  entchen: 'Das A spielt der kleine Finger: Er rutscht vom G eine Taste weiter nach rechts. Hör dir das Lied zuerst mit „Vorspielen“ an.',
  haenschen: 'Du kennst die Melodie schon – jetzt kommt der Mittelteil dazu („Aber Mutter weinet sehr“). Die linke Hand wechselt zwischen C und G.',
  ode: 'Beethovens berühmte Melodie liegt ganz in der C-Position. Achtung im 4. Takt: lang – kurz – lang („punktierte Viertel“).',
  weihnachtsmann: 'Die Melodie kennst du vielleicht als „Twinkle, Twinkle“. Für das A streckt sich der kleine Finger. Links wechseln sich C, F und G ab.',
};

export const chapter7: Chapter = {
  id: 'k7',
  number: 7,
  title: 'Erste Stücke',
  summary: 'Ganze Lieder mit beiden Händen',
  lessons: songs.map((song) => songLesson(song, intro[song.id] ?? 'Hör dir das Lied zuerst an.')),
};

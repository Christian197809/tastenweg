import { useEffect, useMemo, useState } from 'preact/hooks';
import { fromLeadSheet } from '../../content/leadSheet';
import type { Finger, KeySig, Song } from '../../content/types';
import { songLength } from '../../content/types';
import { parseChordLine } from '../../engine/accompaniment';
import { germanName } from '../../midi/spelling';
import { playSequence, stopAll } from '../../audio/output';
import { onNote } from '../../input/inputBus';
import { useStore } from '../../storage/store';
import { addImportedSong, importedSongsStore } from '../../storage/importedSongs';
import { Score } from '../components/Score';
import { IconCheck, IconEar } from '../components/icons';
import { navigate } from '../nav';

const KEYS: { id: KeySig; label: string }[] = [
  { id: 'C', label: 'C-Dur' },
  { id: 'G', label: 'G-Dur' },
  { id: 'D', label: 'D-Dur' },
  { id: 'F', label: 'F-Dur' },
  { id: 'Bb', label: 'B-Dur' },
  { id: 'Am', label: 'a-Moll' },
  { id: 'Em', label: 'e-Moll' },
  { id: 'Dm', label: 'd-Moll' },
];

interface Form {
  title: string;
  bpb: number;
  bpm: number;
  key: KeySig;
  pickup: number;
  melody: string;
  chords: string;
  fingers: string;
}

const EMPTY: Form = { title: '', bpb: 4, bpm: 90, key: 'C', pickup: 0, melody: '', chords: '', fingers: '' };

/** Eingaben prüfen und daraus ein Lied bauen (oder eine verständliche Fehlermeldung). */
export function buildSong(f: Form, id: string): { song: Song | null; error: string | null; info: string } {
  if (!f.melody.trim()) return { song: null, error: null, info: 'Gib eine Melodie ein oder spiel sie am Klavier ein.' };
  const fingers = f.fingers.trim() ? f.fingers.trim().split(/\s+/).map(Number) : undefined;
  if (fingers && fingers.some((x) => !(x >= 1 && x <= 5))) return { song: null, error: 'Fingersatz: nur Zahlen von 1 bis 5.', info: '' };
  let song: Song;
  try {
    // Ohne Akkorde: Basston C als Platzhalter, die Begleitung bleibt dann leer
    const melodyBeats = (() => {
      const probe = fromLeadSheet({ id, title: 'x', origin: '', bpm: f.bpm, beatsPerBar: f.bpb, level: 2, category: 'Eigene', melody: f.melody, chords: 'C', pickup: f.pickup });
      return Math.max(...probe.right.map((x) => x.beat + x.duration));
    })();
    const melodyBars = (melodyBeats - f.pickup) / f.bpb;
    if (Math.abs(melodyBars - Math.round(melodyBars)) > 1e-6) {
      const rest = Math.round((Math.ceil(melodyBars) * f.bpb + f.pickup - melodyBeats) * 100) / 100;
      return { song: null, error: `Der letzte Takt ist nicht voll – es fehlen noch ${rest.toLocaleString('de-DE')} Schläge (z. B. eine Pause „P:${rest}“).`, info: '' };
    }
    const chordBars = f.chords.trim() ? parseChordLine(f.chords) : [];
    if (chordBars.length && chordBars.length !== Math.round(melodyBars)) {
      return { song: null, error: `Die Melodie hat ${Math.round(melodyBars)} Takte, die Akkorde ${chordBars.length}. Trenne die Takte mit „|“.`, info: '' };
    }
    song = fromLeadSheet({
      id,
      title: f.title.trim() || 'Mein Lied',
      origin: 'Eigenes Lied',
      bpm: f.bpm,
      beatsPerBar: f.bpb,
      level: 2,
      category: 'Eigene',
      melody: f.melody,
      fingers: fingers as Finger[] | undefined,
      chords: chordBars.length ? f.chords : Array.from({ length: Math.round(melodyBars) }, () => 'C').join(' | '),
      key: f.key,
      pickup: f.pickup,
    });
    if (!chordBars.length) song = { ...song, left: [], chords: undefined };
  } catch (err) {
    return { song: null, error: err instanceof Error ? err.message.replace('Unbekannter Notenname', 'Unbekannte Note').replace('Unbekanntes Akkordsymbol', 'Unbekannter Akkord') : 'Eingabe nicht lesbar.', info: '' };
  }
  song.source = { melody: f.melody, chords: f.chords, fingers: f.fingers };
  return { song, error: null, info: `${Math.round((songLength(song) - f.pickup) / f.bpb)} Takte · ${song.right.length} Melodietöne${song.chords ? ` · ${song.chords.length} Akkordtakte` : ''}` };
}

export function SongEditorPage({ id }: { id?: string }) {
  const imported = useStore(importedSongsStore);
  const existing = id ? imported.find((s) => s.id === id) : undefined;
  const [f, setF] = useState<Form>(() =>
    existing?.source
      ? { title: existing.title, bpb: existing.beatsPerBar, bpm: existing.bpm, key: existing.key ?? 'C', pickup: existing.pickup ?? 0, ...existing.source }
      : EMPTY,
  );
  const [capture, setCapture] = useState(false);
  const songId = existing?.id ?? `eigen-${Date.now().toString(36)}`;
  const built = useMemo(() => buildSong(f, songId), [f]);
  const set = (patch: Partial<Form>) => setF((x) => ({ ...x, ...patch }));

  // Vom Klavier einspielen: jede Taste hängt eine Viertelnote an
  useEffect(() => {
    if (!capture) return;
    return onNote((e) => {
      if (e.type !== 'noteon') return;
      const name = germanName(e.note, f.key);
      setF((x) => ({ ...x, melody: `${x.melody.trimEnd()} ${name}`.trim() }));
    });
  }, [capture, f.key]);
  useEffect(() => () => stopAll(), []);

  const listen = () => {
    if (!built.song) return;
    const beat = 60000 / built.song.bpm;
    void playSequence(
      [...built.song.right, ...built.song.left]
        .filter((x) => x.note !== null)
        .map((x) => ({ note: x.note as number, time: x.beat * beat, durationMs: x.duration * beat * 0.92, velocity: x.hand === 'links' ? 60 : 85 })),
    );
  };

  const save = () => {
    if (!built.song) return;
    addImportedSong(built.song);
    navigate(`/lied/${built.song.id}`);
  };

  return (
    <>
      <div class="page-title">
        <h1>{existing ? 'Lied bearbeiten' : 'Eigenes Lied'}</h1>
        <div class="t-micro">Melodie und Akkorde eingeben – die linke Hand erzeugt die App. Danach geht alles wie im Liederbuch.</div>
      </div>
      <div class="grid-cards">
        <section class="glass card stack-v">
          <label class="field-group">
            <span class="t-caption">Titel</span>
            <input class="field" value={f.title} maxLength={60} placeholder="z. B. Omas Geburtstagslied" onInput={(e) => set({ title: (e.currentTarget as HTMLInputElement).value })} />
          </label>
          <div class="control-row">
            <span class="t-caption">Takt</span>
            <div class="segmented glass" role="group" aria-label="Takt">
              {[2, 3, 4].map((b) => (
                <button key={b} aria-pressed={f.bpb === b} onClick={() => set({ bpb: b })}>
                  {b}/4
                </button>
              ))}
            </div>
            <span class="t-caption">Auftakt</span>
            <div class="segmented glass" role="group" aria-label="Auftakt">
              {[0, 0.5, 1, 2].map((p) => (
                <button key={p} aria-pressed={f.pickup === p} onClick={() => set({ pickup: p })}>
                  {p === 0 ? 'keiner' : `${p.toLocaleString('de-DE')} Schl.`}
                </button>
              ))}
            </div>
          </div>
          <div class="control-row">
            <span class="t-caption">Tonart</span>
            <select class="field select-inline" value={f.key} onChange={(e) => set({ key: (e.currentTarget as HTMLSelectElement).value as KeySig })}>
              {KEYS.map((k) => (
                <option key={k.id} value={k.id}>
                  {k.label}
                </option>
              ))}
            </select>
            <span class="t-caption">Tempo</span>
            <input
              class="slider tempo-slider"
              type="range"
              min={40}
              max={160}
              step={2}
              value={f.bpm}
              aria-label="Tempo"
              onInput={(e) => set({ bpm: Number((e.currentTarget as HTMLInputElement).value) })}
            />
            <span class="t-label num">{f.bpm} BPM</span>
          </div>
          <label class="field-group">
            <span class="t-caption">Melodie (rechte Hand)</span>
            <textarea
              class="field code-field"
              rows={5}
              value={f.melody}
              placeholder="C4 D4 E4 F4 G4:2 G4:2"
              onInput={(e) => set({ melody: (e.currentTarget as HTMLTextAreaElement).value })}
            />
          </label>
          <div class="control-row">
            <button class={`btn ${capture ? 'btn-primary' : 'glass'}`} onClick={() => setCapture((c) => !c)}>
              {capture ? 'Einspielen beenden' : 'Vom Klavier einspielen'}
            </button>
            {capture && <span class="t-micro">Jede Taste wird als Viertelnote angehängt – Dauern danach mit „:2“ usw. anpassen.</span>}
          </div>
          <label class="field-group">
            <span class="t-caption">Akkorde je Takt (optional)</span>
            <input class="field code-field" value={f.chords} placeholder="C | G | C F | G" onInput={(e) => set({ chords: (e.currentTarget as HTMLInputElement).value })} />
          </label>
          <label class="field-group">
            <span class="t-caption">Fingersatz (optional, je Melodieton)</span>
            <input class="field code-field" value={f.fingers} placeholder="1 2 3 4 5 5" onInput={(e) => set({ fingers: (e.currentTarget as HTMLInputElement).value })} />
          </label>
        </section>

        <section class="glass card stack-v">
          <h2 class="t-headline">So schreibst du Noten</h2>
          <div class="t-body editor-help">
            <p>
              <code>C4</code> ist das mittlere C, <code>D4</code> das D darüber, <code>H3</code> das H darunter. Schwarze Tasten: <code>Cis4</code>, <code>Es4</code>, <code>Fis4</code>, <code>B4</code>.
            </p>
            <p>
              Dauer mit Doppelpunkt: ohne Angabe = Viertel, <code>:2</code> Halbe, <code>:4</code> Ganze, <code>:0.5</code> Achtel, <code>:1.5</code> punktierte Viertel. Pause: <code>P</code> oder <code>P:2</code>.
            </p>
            <p>
              Akkorde je Takt mit <code>|</code> trennen, zwei Akkorde in einem Takt mit Leerzeichen: <code>C | G C | F</code>. Erlaubt: C, Am, G7, Dm7, Cmaj7, B (= B-Dur), Fis …
            </p>
          </div>
          {built.error ? <div class="banner banner-warn">{built.error}</div> : built.song ? <div class="banner banner-pos"><IconCheck /> {built.info}</div> : <div class="empty-hint">{built.info}</div>}
          {built.song && (
            <div class="score-card">
              <Score
                notes={[...built.song.right, ...built.song.left].filter((x) => x.note !== null).map((x) => ({ note: x.note as number, beat: x.beat, duration: x.duration, staff: x.hand === 'links' ? 'bass' : 'treble' }))}
                beatsPerBar={f.bpb}
                keySig={f.key}
                pickup={f.pickup}
              />
            </div>
          )}
          <div class="button-row">
            <button class="btn glass" onClick={listen} disabled={!built.song}>
              <IconEar /> Anhören
            </button>
            <button class="btn btn-primary" onClick={save} disabled={!built.song}>
              Speichern & üben
            </button>
          </div>
        </section>
      </div>
    </>
  );
}

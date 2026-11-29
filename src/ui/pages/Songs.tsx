import { useMemo, useRef, useState } from 'preact/hooks';
import { findSong, songs } from '../../content/songs';
import { songParts, view, type HandChoice, type Step } from '../../content/types';
import { useControlAction, type ControlAction } from '../../input/inputBus';
import { useStore } from '../../storage/store';
import { settingsStore } from '../../storage/settings';
import { markDailyDone, progressStore, recordSongResult } from '../../storage/progress';
import { usePracticeTimer } from '../practice';
import { RhythmStep } from '../components/RhythmStep';
import { IconArrowRight } from '../components/icons';
import { fmtPercent } from '../nav';
import { useWakeLock } from '../wakeLock';

const HANDS: { id: HandChoice; label: string }[] = [
  { id: 'rechts', label: 'Rechts' },
  { id: 'links', label: 'Links' },
  { id: 'beide', label: 'Beide' },
];

export function SongListPage() {
  const progress = useStore(progressStore);
  return (
    <>
      <div class="page-title">
        <h1>Liederbuch</h1>
        <div class="t-micro">Lieder frei üben – eine Hand, beide Hände oder mit Begleitung durch die App.</div>
      </div>
      <div class="grid-cards">
        {songs.map((s) => {
          const best = (h: HandChoice) => progress.songs[`${s.id}:${h}:alle`];
          return (
            <a class="glass card stack-v song-card" href={`#/lied/${s.id}`} key={s.id}>
              <span class="t-micro">{s.origin}</span>
              <h2 class="t-headline">{s.title}</h2>
              <div class="statusbar">
                <div>
                  {HANDS.map((h) =>
                    best(h.id) !== undefined ? (
                      <span key={h.id} class={`chip chip-sm ${best(h.id)! >= 0.8 ? 'chip-pos' : ''}`}>
                        {h.label}: {fmtPercent(best(h.id)!)}
                      </span>
                    ) : null,
                  )}
                  {HANDS.every((h) => best(h.id) === undefined) && <span class="chip chip-sm">noch nicht gespielt</span>}
                </div>
                <span class="btn btn-sm glass">
                  Üben <IconArrowRight />
                </span>
              </div>
            </a>
          );
        })}
      </div>
    </>
  );
}

export function SongPage({ id, fromDaily = false }: { id: string; fromDaily?: boolean }) {
  const song = findSong(id);
  const settings = useStore(settingsStore);
  const progress = useStore(progressStore);
  const [hand, setHand] = useState<HandChoice>('rechts');
  const [accompany, setAccompany] = useState(true);
  const [section, setSection] = useState(-1);
  const [loop, setLoop] = useState(false);
  const actionRef = useRef<((a: ControlAction) => boolean) | null>(null);
  useWakeLock(true);
  usePracticeTimer(true);
  useControlAction((a) => void actionRef.current?.(a), []);

  const parts = useMemo(() => {
    if (!song) return null;
    const sec = section >= 0 ? song.sections[section] : null;
    return songParts(song, hand, accompany, sec?.from ?? 0, sec?.to ?? Infinity);
  }, [song, hand, accompany, section]);

  const step = useMemo<Extract<Step, { kind: 'rhythm' }> | null>(
    () =>
      song && parts
        ? { kind: 'rhythm', instruction: song.title, bpm: song.bpm, beatsPerBar: song.beatsPerBar, notes: parts.notes, view: view('C3', 'C5') }
        : null,
    [song, parts],
  );

  if (!song || !step || !parts) {
    return (
      <section class="glass card stack-v">
        <h2 class="t-headline">Lied nicht gefunden</h2>
        <a class="btn glass" href="#/lieder">
          Zum Liederbuch
        </a>
      </section>
    );
  }

  const key = `${song.id}:${hand}:${section >= 0 ? section : 'alle'}`;
  const best = progress.songs[key];
  const notation = settings.notationView === 'noten';

  const controls = (
    <div class="song-controls">
      <div class="control-row">
        <span class="t-caption">Hand</span>
        <div class="segmented glass" role="group" aria-label="Hand">
          {HANDS.map((h) => (
            <button key={h.id} aria-pressed={hand === h.id} onClick={() => setHand(h.id)}>
              {h.label}
            </button>
          ))}
        </div>
        <span class="t-caption">Andere Hand</span>
        <div class="segmented glass" role="group" aria-label="Begleitung">
          <button aria-pressed={!accompany || hand === 'beide'} disabled={hand === 'beide'} onClick={() => setAccompany(false)}>
            Still
          </button>
          <button aria-pressed={accompany && hand !== 'beide'} disabled={hand === 'beide'} onClick={() => setAccompany(true)}>
            App spielt
          </button>
        </div>
      </div>
      <div class="control-row">
        <span class="t-caption">Abschnitt</span>
        <div class="segmented glass sections" role="group" aria-label="Abschnitt">
          <button aria-pressed={section === -1} onClick={() => setSection(-1)}>
            Ganzes Lied
          </button>
          {song.sections.map((sec, i) => (
            <button key={sec.name} aria-pressed={section === i} onClick={() => setSection(i)} title={sec.name}>
              Teil {i + 1}
            </button>
          ))}
        </div>
        <span class="t-caption">Schleife</span>
        <div class="segmented glass" role="group" aria-label="Schleife">
          <button aria-pressed={!loop} onClick={() => setLoop(false)}>
            Aus
          </button>
          <button aria-pressed={loop} onClick={() => setLoop(true)}>
            An
          </button>
        </div>
        <span class="t-caption">Ansicht</span>
        <div class="segmented glass" role="group" aria-label="Ansicht">
          <button aria-pressed={!notation} onClick={() => settingsStore.set((x) => ({ ...x, notationView: 'tasten' }))}>
            Tasten
          </button>
          <button aria-pressed={notation} onClick={() => settingsStore.set((x) => ({ ...x, notationView: 'noten' }))}>
            Noten
          </button>
        </div>
      </div>
      {section >= 0 && <div class="t-micro">{song.sections[section].name}</div>}
    </div>
  );

  return (
    <div class="stack-v">
      <div class="lesson-head">
        <div class="stack-v lesson-title">
          <span class="t-micro">Liederbuch · {song.origin}</span>
          <h1 class="t-title">{song.title}</h1>
        </div>
        <div class="actions">
          {best !== undefined && <span class="chip">Bestwert {fmtPercent(best)}</span>}
          <a class="btn glass" href={fromDaily ? '#/' : '#/lieder'}>
            {fromDaily ? 'Zur Tagesübung' : 'Alle Lieder'}
          </a>
        </div>
      </div>
      <RhythmStep
        key={key}
        step={step}
        accompaniment={parts.accompaniment}
        loop={loop}
        notation={notation}
        complete={false}
        actionRef={actionRef}
        extraControls={controls}
        onResult={(score) =>
          progressStore.set((p) => {
            const q = recordSongResult(p, key, score);
            return score >= 0.6 ? markDailyDone(q, (it) => it.songId === song.id) : q;
          })
        }
        recordingTitle={song.title}
        recordingSource={`lied:${key}`}
      />
    </div>
  );
}

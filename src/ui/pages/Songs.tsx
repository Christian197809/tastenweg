import { useMemo, useRef, useState } from 'preact/hooks';
import { findSong, songs } from '../../content/songs';
import { songLength, songParts, view, type HandChoice, type Step } from '../../content/types';
import { barScores, mergeBars, nextSongReview, stageReached, STAGES, weakestBar } from '../../engine/songPractice';
import type { RhythmEvaluation } from '../../engine/rhythm';
import { useControlAction, type ControlAction } from '../../input/inputBus';
import { useStore } from '../../storage/store';
import { settingsStore } from '../../storage/settings';
import { addDays, markDailyDone, progressStore, recordSongResult, todayKey } from '../../storage/progress';
import { usePracticeTimer } from '../practice';
import { RhythmStep } from '../components/RhythmStep';
import { IconArrowRight } from '../components/icons';
import { fmtPercent } from '../nav';
import { useWakeLock, WakeHint } from '../wakeLock';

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

type Range = { from: number; to: number; label: string } | null;

export function SongPage({ id, fromDaily = false }: { id: string; fromDaily?: boolean }) {
  const song = findSong(id);
  const settings = useStore(settingsStore);
  const progress = useStore(progressStore);
  const stage = song ? (progress.songStage[song.id] ?? 0) : 0;
  const startStage = STAGES[Math.min(stage, STAGES.length - 1)];
  const [hand, setHand] = useState<HandChoice>(stage < STAGES.length ? startStage.hand : 'beide');
  const [accompany, setAccompany] = useState(stage < STAGES.length ? startStage.accompany : true);
  const [range, setRange] = useState<Range>(null);
  const [loop, setLoop] = useState(false);
  const [ramp, setRamp] = useState(false);
  const [tempo, setTempo] = useState(stage < STAGES.length ? startStage.tempo : 1);
  const [stageMsg, setStageMsg] = useState<string | null>(null);
  const actionRef = useRef<((a: ControlAction) => boolean) | null>(null);
  const wakeHeld = useWakeLock(true);
  usePracticeTimer(true);
  useControlAction((a) => void actionRef.current?.(a), []);

  const total = song ? songLength(song) : 0;
  const bpb = song?.beatsPerBar ?? 4;
  const barCount = Math.ceil(total / bpb);

  const parts = useMemo(() => {
    if (!song) return null;
    return songParts(song, hand, accompany, range?.from ?? 0, range?.to ?? Infinity);
  }, [song, hand, accompany, range]);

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

  const sectionIndex = range ? song.sections.findIndex((x) => x.from === range.from && x.to === range.to) : -1;
  const key = `${song.id}:${hand}:${range ? (sectionIndex >= 0 ? sectionIndex : `t${range.from}-${range.to}`) : 'alle'}`;
  const best = progress.songs[key];
  const notation = settings.notationView === 'noten';
  const barsKey = `${song.id}:${hand}`;
  const bars = progress.songBars[barsKey] ?? [];
  const weak = weakestBar(bars);

  const applyStage = (i: number) => {
    const st = STAGES[i];
    setHand(st.hand);
    setAccompany(st.accompany);
    setTempo(st.tempo);
    setRange(null);
    setLoop(false);
    setRamp(false);
  };

  const practiceBar = (bar: number) => {
    const from = Math.max(0, bar * bpb);
    const to = Math.min(total, from + 2 * bpb);
    setRange({ from, to, label: `Takt ${bar + 1}–${Math.min(barCount, bar + 2)}` });
    setLoop(true);
    setRamp(true);
    setTempo(0.6);
  };

  const onResult = (score: number, _n: number, ev: RhythmEvaluation, runTempo: number) => {
    const wholeSong = !range;
    progressStore.set((p) => {
      let q = recordSongResult(p, key, score);
      // Problemstellen je Takt
      const upd = barScores(parts.notes, ev.grades, range?.from ?? 0, bpb);
      q = { ...q, songBars: { ...q.songBars, [barsKey]: mergeBars(q.songBars[barsKey], upd, barCount) } };
      // Geführte Stufen
      const cur = q.songStage[song.id] ?? 0;
      if (cur < STAGES.length && stageReached(cur, { hand, wholeSong, tempo: runTempo, score })) {
        q = { ...q, songStage: { ...q.songStage, [song.id]: cur + 1 } };
        setStageMsg(cur + 1 >= STAGES.length ? 'Lied gelernt! Es kommt ab jetzt ab und zu in deiner Tagesübung zur Wiederholung.' : `Stufe ${cur + 1} geschafft – weiter mit „${STAGES[cur + 1].title}“.`);
      }
      // Wiederholung gelernter Lieder
      if ((q.songStage[song.id] ?? 0) >= STAGES.length && hand === 'beide' && wholeSong && runTempo >= 1 - 1e-6) {
        q = { ...q, songReview: { ...q.songReview, [song.id]: nextSongReview(q.songReview[song.id], score, todayKey(), (d) => addDays(new Date(), d)) } };
      }
      return score >= 0.6 ? markDailyDone(q, (it) => it.songId === song.id) : q;
    });
  };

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
      <div class="control-row">
        <span class="t-caption">Abschnitt</span>
        <div class="segmented glass sections" role="group" aria-label="Abschnitt">
          <button aria-pressed={!range} onClick={() => setRange(null)}>
            Ganzes Lied
          </button>
          {song.sections.map((sec, i) => (
            <button key={sec.name} aria-pressed={sectionIndex === i} onClick={() => setRange({ from: sec.from, to: sec.to, label: sec.name })} title={sec.name}>
              Teil {i + 1}
            </button>
          ))}
          {range && sectionIndex < 0 && <button aria-pressed>{range.label}</button>}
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
        <span class="t-caption">Tempo-Treppe</span>
        <div class="segmented glass" role="group" aria-label="Tempo-Treppe">
          <button aria-pressed={!ramp} onClick={() => setRamp(false)}>
            Aus
          </button>
          <button
            aria-pressed={ramp}
            onClick={() => {
              setRamp(true);
              setLoop(true);
            }}
          >
            An
          </button>
        </div>
      </div>
      {range && <div class="t-micro">{range.label}</div>}
      {ramp && <div class="t-micro">Tempo-Treppe: Nach jedem Durchgang mit mindestens 90 % wird es 10 % schneller, unter 70 % wieder langsamer.</div>}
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

      <WakeHint show={wakeHeld === false} />
      <section class="glass card stack-v">
        <div class="card-head">
          <h2 class="t-headline">{stage >= STAGES.length ? 'Gelernt – zum Wiederholen' : 'Schritt für Schritt lernen'}</h2>
          {stage >= STAGES.length && <span class="chip chip-pos">gelernt</span>}
        </div>
        <div class="stage-list">
          {STAGES.map((st, i) => (
            <button key={st.title} class={`stage${i < stage ? ' is-done' : ''}${i === stage ? ' is-current' : ''}`} onClick={() => applyStage(i)}>
              <span class="t-label">{st.title}</span>
              <span class="t-micro">
                {i < stage ? 'geschafft' : `${st.detail} · ab ${Math.round(st.pass * 100)} %`}
              </span>
            </button>
          ))}
        </div>
        {stageMsg && <div class="banner banner-pos">{stageMsg}</div>}
        <div class="t-micro">Tippe auf eine Stufe, um Hand, Begleitung und Tempo passend einzustellen. Gezählt wird das ganze Lied.</div>
      </section>

      {bars.some((b) => b !== null) && (
        <section class="glass card stack-v">
          <div class="card-head">
            <h2 class="t-headline">Takte ({HANDS.find((h) => h.id === hand)?.label})</h2>
            {weak !== null && (
              <button class="btn btn-sm btn-primary" onClick={() => practiceBar(weak)}>
                Schwierigste Stelle üben: Takt {weak + 1}
              </button>
            )}
          </div>
          <div class="bar-strip" role="group" aria-label="Ergebnis je Takt">
            {Array.from({ length: barCount }, (_, i) => {
              const v = bars[i] ?? null;
              const cls = v === null ? '' : v >= 0.9 ? ' is-good' : v >= 0.7 ? ' is-mid' : ' is-bad';
              const sel = range && sectionIndex < 0 && range.from === i * bpb;
              return (
                <button
                  key={i}
                  class={`bar-cell${cls}${sel ? ' is-selected' : ''}`}
                  title={v === null ? `Takt ${i + 1}: noch nicht gespielt` : `Takt ${i + 1}: ${fmtPercent(v)}`}
                  aria-label={v === null ? `Takt ${i + 1}, noch nicht gespielt` : `Takt ${i + 1}, ${fmtPercent(v)}`}
                  onClick={() => practiceBar(i)}
                >
                  {i + 1}
                </button>
              );
            })}
          </div>
          <div class="t-micro">Grün ≥ 90 %, gelb ≥ 70 %, rot darunter. Tippe einen Takt an, um ihn mit dem nächsten in Schleife und Tempo-Treppe zu üben.</div>
        </section>
      )}

      <RhythmStep
        key={`${key}:${tempo}`}
        step={step}
        accompaniment={parts.accompaniment}
        loop={loop}
        tempoRamp={ramp}
        initialTempo={tempo}
        notation={notation}
        complete={false}
        actionRef={actionRef}
        extraControls={controls}
        onResult={onResult}
        recordingTitle={song.title}
        recordingSource={`lied:${key}`}
      />
    </div>
  );
}

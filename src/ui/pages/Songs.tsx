import { useMemo, useRef, useState } from 'preact/hooks';
import { findSong, songs } from '../../content/songs';
import { withPattern } from '../../content/leadSheet';
import { transposedKey, transposeSong } from '../../content/transpose';
import { PATTERNS, type Pattern } from '../../engine/accompaniment';
import { midiToSong, MidiFileError, parseMidi } from '../../engine/midiFile';
import { addImportedSong, deleteImportedSong, importedSongsStore } from '../../storage/importedSongs';
import { profilesStore } from '../../storage/profiles';
import { songLength, songParts, view, type HandChoice, type Song, type Step } from '../../content/types';
import { applyVariant, barScores, mergeBars, nextSongReview, stageReached, STAGES, VARIANTS, weakestBar, type Variant } from '../../engine/songPractice';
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

const CATEGORIES: NonNullable<Song['category']>[] = ['Kinderlieder', 'Weihnachten', 'Feiern', 'Klassik'];

export function SongListPage() {
  const progress = useStore(progressStore);
  const imported = useStore(importedSongsStore);
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const onFile = async (e: Event) => {
    const input = e.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    try {
      const data = new Uint8Array(await file.arrayBuffer());
      const title = file.name.replace(/\.(mid|midi)$/i, '').replace(/[_-]+/g, ' ').trim() || 'Eigenes Stück';
      const song = midiToSong(parseMidi(data), title, `midi-${Date.now().toString(36)}`);
      addImportedSong(song);
      setMsg({ ok: true, text: `„${song.title}“ importiert: ${song.right.length + song.left.length} Noten, ${Math.round(songLength(song) / song.beatsPerBar)} Takte.` });
    } catch (err) {
      setMsg({ ok: false, text: err instanceof MidiFileError ? err.message : 'Die Datei konnte nicht gelesen werden.' });
    }
  };

  const card = (s: Song) => {
    const best = (h: HandChoice) => progress.songs[`${s.id}:${h}:alle`];
    const stage = progress.songStage[s.id] ?? 0;
    return (
      <a class="glass card stack-v song-card" href={`#/lied/${s.id}`} key={s.id}>
        <div class="card-head">
          <span class="t-micro">{s.origin}</span>
          {s.level && <span class="chip chip-sm">Stufe {s.level}</span>}
        </div>
        <h2 class="t-headline">{s.title}</h2>
        <div class="statusbar">
          <div>
            {stage >= STAGES.length && <span class="chip chip-sm chip-pos">gelernt</span>}
            {stage > 0 && stage < STAGES.length && <span class="chip chip-sm">Schritt {stage + 1} von 4</span>}
            {HANDS.map((h) =>
              best(h.id) !== undefined ? (
                <span key={h.id} class={`chip chip-sm ${best(h.id)! >= 0.8 ? 'chip-pos' : ''}`}>
                  {h.label}: {fmtPercent(best(h.id)!)}
                </span>
              ) : null,
            )}
            {stage === 0 && HANDS.every((h) => best(h.id) === undefined) && <span class="chip chip-sm">noch nicht gespielt</span>}
          </div>
          <span class="btn btn-sm glass">
            Üben <IconArrowRight />
          </span>
        </div>
      </a>
    );
  };

  return (
    <>
      <div class="page-title">
        <h1>Liederbuch</h1>
        <div class="t-micro">
          {songs.length + imported.length} Stücke – eine Hand, beide Hände oder mit Begleitung durch die App. Stufe 1 ist am leichtesten.
        </div>
      </div>
      {CATEGORIES.map((cat) => {
        const list = songs.filter((s) => s.category === cat).sort((a, b) => (a.level ?? 1) - (b.level ?? 1));
        if (!list.length) return null;
        return (
          <div class="stack-v" key={cat}>
            <h2 class="section-title">{cat}</h2>
            <div class="grid-cards">{list.map(card)}</div>
          </div>
        );
      })}
      <div class="stack-v">
        <h2 class="section-title">Eigene Stücke</h2>
        <section class="glass card stack-v">
          <div class="t-body">
            Schreib eigene Lieder – Melodie und Akkorde, gern auch direkt am Klavier eingespielt. Oder importiere eine MIDI-Datei (.mid). Die App trennt die Hände (bei zwei Spuren nach Spur, sonst ab dem mittleren C),
            rundet auf Sechzehntel und übernimmt höchstens 64 Takte.
          </div>
          <div class="button-row">
            <a class="btn btn-primary" href="#/lied-editor">
              Eigenes Lied schreiben
            </a>
            <button class="btn glass" onClick={() => fileRef.current?.click()}>
              MIDI-Datei importieren
            </button>
            <input ref={fileRef} type="file" accept=".mid,.midi,audio/midi,audio/x-midi" hidden onChange={onFile} />
          </div>
          {msg && <div class={`t-micro ${msg.ok ? 'pos' : 'neg'}`}>{msg.text}</div>}
          {imported.length > 0 && (
            <div>
              {imported.map((s) => (
                <div class="row" key={s.id}>
                  <div class="row-main">
                    <a class="t-label" href={`#/lied/${s.id}`}>
                      {s.title}
                    </a>
                    <div class="t-micro num">
                      {s.source ? 'Eigenes Lied' : 'MIDI-Datei'} · {Math.round(songLength(s) / s.beatsPerBar)} Takte · {s.bpm} BPM · {s.beatsPerBar}/4
                    </div>
                  </div>
                  <a class="btn btn-sm glass" href={`#/lied/${s.id}`}>
                    Üben
                  </a>
                  <button
                    class="btn btn-sm btn-danger"
                    onClick={() => {
                      if (confirm(`„${s.title}“ aus dem Liederbuch entfernen?`)) deleteImportedSong(s.id);
                    }}
                  >
                    Entfernen
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </>
  );
}

type Range = { from: number; to: number; label: string } | null;

export function SongPage({ id, fromDaily = false }: { id: string; fromDaily?: boolean }) {
  const imported = useStore(importedSongsStore);
  const baseSong = findSong(id) ?? imported.find((x) => x.id === id);
  const [pattern, setPattern] = useState<Pattern | 'original'>('original');
  const [semis, setSemis] = useState(0);
  const song = useMemo(() => (baseSong ? transposeSong(withPattern(baseSong, pattern), semis) : undefined), [baseSong, pattern, semis]);
  const keyInfo = transposedKey(baseSong?.key, semis);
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
  const [variant, setVariant] = useState<Variant>('original');
  const [duo, setDuo] = useState(false);
  const [duoResult, setDuoResult] = useState<{ top: number; bottom: number } | null>(null);
  const profiles = useStore(profilesStore);
  const [topName, setTopName] = useState(profiles.list[1]?.name ?? 'Spieler 1');
  const [bottomName, setBottomName] = useState(profiles.list[0]?.name ?? 'Spieler 2');
  const [memorize, setMemorize] = useState(0);
  const actionRef = useRef<((a: ControlAction) => boolean) | null>(null);
  const wakeHeld = useWakeLock(true);
  usePracticeTimer(true);
  useControlAction((a) => void actionRef.current?.(a), []);

  const total = song ? songLength(song) : 0;
  const bpb = song?.beatsPerBar ?? 4;
  const pickup = song?.pickup ?? 0;
  const barCount = Math.ceil((total - pickup) / bpb);

  const hasLeft = (song?.left.length ?? 0) > 0;
  const parts = useMemo(() => {
    if (!song) return null;
    // Zu zweit: beide Hände, Melodie eine Oktave höher, damit beide Platz haben
    const effHand = duo && hasLeft ? 'beide' : hasLeft ? hand : 'rechts';
    const p = songParts(song, effHand, duo ? false : accompany, range?.from ?? 0, range?.to ?? Infinity);
    if (duo) p.notes = p.notes.map((x) => (x.hand === 'rechts' && x.note !== null ? { ...x, note: x.note + 12, finger: undefined } : { ...x, finger: undefined }));
    return {
      notes: applyVariant(p.notes, variant),
      accompaniment: variant === 'stopp' ? applyVariant(p.accompaniment, 'stopp') : p.accompaniment,
    };
  }, [song, hand, accompany, range, variant, duo]);

  const step = useMemo<Extract<Step, { kind: 'rhythm' }> | null>(
    () =>
      song && parts
        ? {
            kind: 'rhythm',
            instruction: song.title,
            bpm: song.bpm,
            beatsPerBar: song.beatsPerBar,
            notes: parts.notes,
            view: duo ? view('C3', 'C6') : view('C3', 'C5'),
            key: song.key,
            preferFlats: keyInfo.preferFlats,
            pickup: !range || range.from === 0 ? pickup : 0,
          }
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
    const from = Math.max(0, pickup + bar * bpb);
    const to = Math.min(total, from + 2 * bpb);
    setRange({ from, to, label: `Takt ${bar + 1}–${Math.min(barCount, bar + 2)}` });
    setLoop(true);
    setRamp(true);
    setTempo(0.6);
  };

  const onResult = (score: number, _n: number, ev: RhythmEvaluation, runTempo: number) => {
    const wholeSong = !range;
    if (duo) {
      const part = (h: 'rechts' | 'links') => {
        const gs = parts.notes.map((x, i) => (x.hand === h ? ev.grades[i] : null)).filter((g): g is NonNullable<typeof g> => !!g);
        return gs.length ? gs.reduce((s2, g) => s2 + g.score, 0) / gs.length : 0;
      };
      setDuoResult({ top: part('rechts'), bottom: part('links') });
      return; // Zu zweit zählt nicht für den eigenen Lernstand
    }
    progressStore.set((p) => {
      let q = recordSongResult(p, key, score);
      // Problemstellen je Takt (nicht bei „Stopp“, da sind die Takte gedehnt)
      const upd = variant === 'stopp' ? {} : barScores(parts.notes, ev.grades, range?.from ?? 0, bpb, pickup);
      q = { ...q, songBars: { ...q.songBars, [barsKey]: mergeBars(q.songBars[barsKey], upd, barCount) } };
      // Geführte Stufen
      const cur = q.songStage[song.id] ?? 0;
      if (variant === 'original' && memorize === 0 && cur < STAGES.length && stageReached(cur, { hand, wholeSong, tempo: runTempo, score })) {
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
          {HANDS.filter((h) => hasLeft || h.id === 'rechts').map((h) => (
            <button key={h.id} aria-pressed={hand === h.id || !hasLeft} onClick={() => setHand(h.id)}>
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
      {baseSong?.chords && (
        <div class="control-row">
          <span class="t-caption">Linke Hand</span>
          <div class="segmented glass sections" role="group" aria-label="Begleitmuster">
            <button aria-pressed={pattern === 'original'} onClick={() => setPattern('original')}>
              Original
            </button>
            {PATTERNS.filter((p) => p.id !== 'walzer' || bpb === 3).map((p) => (
              <button key={p.id} aria-pressed={pattern === p.id} onClick={() => setPattern(p.id)}>
                {p.label}
              </button>
            ))}
            {bpb === 4 && (
              <button aria-pressed={pattern === 'pop'} onClick={() => setPattern('pop')}>
                Bass–Akkord
              </button>
            )}
          </div>
        </div>
      )}
      {hasLeft && (
        <div class="control-row">
          <span class="t-caption">Zu zweit</span>
          <div class="segmented glass" role="group" aria-label="Zu zweit spielen">
            <button aria-pressed={!duo} onClick={() => setDuo(false)}>
              Aus
            </button>
            <button
              aria-pressed={duo}
              onClick={() => {
                setDuo(true);
                setDuoResult(null);
              }}
            >
              An
            </button>
          </div>
          {duo && (
            <>
              <span class="t-caption">Oben (Melodie)</span>
              <input class="field name-field" value={topName} maxLength={20} aria-label="Name oben" onInput={(e) => setTopName((e.currentTarget as HTMLInputElement).value)} />
              <span class="t-caption">Unten (Begleitung)</span>
              <input class="field name-field" value={bottomName} maxLength={20} aria-label="Name unten" onInput={(e) => setBottomName((e.currentTarget as HTMLInputElement).value)} />
            </>
          )}
        </div>
      )}
      {duo && <div class="t-micro">Zwei Personen an einem Klavier: oben spielt die Melodie eine Oktave höher, unten die linke Hand. Beide werden getrennt bewertet.</div>}
      <div class="control-row">
        <span class="t-caption">Rhythmus</span>
        <div class="segmented glass sections" role="group" aria-label="Rhythmus-Variante">
          {VARIANTS.map((v) => (
            <button key={v.id} aria-pressed={variant === v.id} onClick={() => setVariant(v.id)}>
              {v.label}
            </button>
          ))}
        </div>
        <span class="t-caption">Auswendig</span>
        <div class="segmented glass" role="group" aria-label="Auswendig-Stufe">
          {['Aus', '½', 'Anfänge', 'Ganz'].map((l, i) => (
            <button key={l} aria-pressed={memorize === i} onClick={() => setMemorize(i)}>
              {l}
            </button>
          ))}
        </div>
      </div>
      {variant !== 'original' && <div class="t-micro">{VARIANTS.find((v) => v.id === variant)!.text} Danach klappt das Original meist flüssiger.</div>}
      {memorize > 0 && (
        <div class="t-micro">
          {memorize === 1 ? 'Jeder zweite Takt ist ausgeblendet.' : memorize === 2 ? 'Nur der erste Ton jedes Takts ist zu sehen.' : 'Alles aus dem Kopf – die Noten erscheinen erst, wenn du sie spielst.'}
        </div>
      )}
      <div class="control-row">
        <span class="t-caption">Tonart</span>
        <div class="segmented glass" role="group" aria-label="Transponieren">
          <button aria-label="Einen Halbton tiefer" disabled={semis <= -6} onClick={() => setSemis((x) => x - 1)}>
            −
          </button>
          <button aria-pressed={semis === 0} onClick={() => setSemis(0)}>
            {keyInfo.name}
            {semis !== 0 ? ` (${semis > 0 ? '+' : '−'}${Math.abs(semis)})` : ''}
          </button>
          <button aria-label="Einen Halbton höher" disabled={semis >= 6} onClick={() => setSemis((x) => x + 1)}>
            +
          </button>
        </div>
        {baseSong?.source && (
          <a class="btn btn-sm glass" href={`#/lied-editor/${baseSong!.id}`}>
            Lied bearbeiten
          </a>
        )}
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
      {!hasLeft && <div class="banner banner-info"><span class="t-micro">Dieses Stück hat nur eine Melodie. Mit Akkorden im Lied-Editor bekommt es eine linke Hand.</span></div>}
      <section class="glass card stack-v" style={{ display: hasLeft ? undefined : 'none' }}>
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

      {song.chords && (
        <section class="glass card stack-v">
          <div class="card-head">
            <h2 class="t-headline">Akkorde</h2>
            <span class="t-micro">Takt für Takt – zum Begleiten nach Symbolen</span>
          </div>
          <div class="chord-strip">
            {song.chords.map((c, i) => (
              <span class="chord-cell" key={i}>
                <span class="t-micro num">{i + 1}</span>
                <span class="chord-name">{c.replace(' ', ' · ')}</span>
              </span>
            ))}
          </div>
        </section>
      )}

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
              const sel = range && sectionIndex < 0 && range.from === pickup + i * bpb;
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

      {duo && duoResult && (
        <div class="banner banner-pos duo-result">
          <span>
            Oben ({topName}): <strong>{fmtPercent(duoResult.top)}</strong>
          </span>
          <span>
            Unten ({bottomName}): <strong>{fmtPercent(duoResult.bottom)}</strong>
          </span>
          <span class="t-micro">{Math.abs(duoResult.top - duoResult.bottom) < 0.1 ? 'Super zusammengespielt!' : 'Tauscht doch mal die Plätze!'}</span>
        </div>
      )}
      <RhythmStep
        key={`${key}:${tempo}:${variant}:${semis}:${pattern}:${duo}`}
        memorize={memorize}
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

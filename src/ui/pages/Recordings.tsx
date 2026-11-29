import { useEffect, useRef, useState } from 'preact/hooks';
import { compareToTemplate, formatDuration, noteCount, pairNotes, recordingDuration, trimStart, type RecEvent, type Recording } from '../../engine/recording';
import { onNote, onPedal, useActiveNotes, useControlAction } from '../../input/inputBus';
import { useStore } from '../../storage/store';
import { addRecording, defaultTitle, deleteRecording, newId, recordingsStore, renameRecording } from '../../storage/recordings';
import { settingsStore } from '../../storage/settings';
import { playEvents, stopPlayback } from '../../audio/playback';
import { Metronome } from '../../audio/metronome';
import { playSequence } from '../../audio/output';
import { Keyboard } from '../components/Keyboard';
import { PianoRoll } from '../components/PianoRoll';
import { IconPlay, IconStop } from '../components/icons';
import { describeKey, navigate } from '../nav';
import { useWakeLock } from '../wakeLock';
import { usePracticeTimer } from '../practice';

export function RecordingsPage() {
  const list = useStore(recordingsStore);
  const settings = useStore(settingsStore);
  const active = useActiveNotes();
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [withClick, setWithClick] = useState(false);
  const [bpm, setBpm] = useState(72);
  const events = useRef<RecEvent[]>([]);
  const startAt = useRef(0);
  const recRef = useRef(false);
  const metro = useRef<Metronome | null>(null);
  useWakeLock(recording);
  usePracticeTimer(recording);

  useEffect(() => {
    const offN = onNote((e) => {
      if (!recRef.current) return;
      const t = e.time - startAt.current;
      events.current.push(e.type === 'noteon' ? { t, type: 'on', note: e.note, velocity: e.velocity } : { t, type: 'off', note: e.note });
    });
    const offP = onPedal((value, time) => {
      if (recRef.current) events.current.push({ t: time - startAt.current, type: 'pedal', value });
    });
    return () => {
      offN();
      offP();
      metro.current?.stop();
      recRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!recording) return;
    const t = setInterval(() => setElapsed(performance.now() - startAt.current), 250);
    return () => clearInterval(t);
  }, [recording]);

  const start = () => {
    stopPlayback();
    events.current = [];
    startAt.current = performance.now();
    recRef.current = true;
    setElapsed(0);
    setRecording(true);
    if (withClick) {
      metro.current = new Metronome();
      metro.current.start(bpm, 4);
    }
  };

  const stop = () => {
    recRef.current = false;
    setRecording(false);
    metro.current?.stop();
    const ev = trimStart(events.current);
    if (noteCount(ev) === 0) return;
    const rec: Recording = { id: newId(), title: defaultTitle(), createdAt: new Date().toISOString(), durationMs: recordingDuration(ev), events: ev };
    addRecording(rec);
    navigate(`/aufnahme/${rec.id}`);
  };

  useControlAction((a) => {
    if (a === 'next') (recRef.current ? stop : start)();
    if (a === 'pause' && recRef.current) stop();
  }, [withClick, bpm]);

  return (
    <>
      <div class="page-title">
        <h1>Aufnahmen</h1>
        <div class="t-micro">Nimm dein Spiel auf und hör es dir an – über das Klavier oder den Lautsprecher.</div>
      </div>

      <section class="glass card stack-v">
        <div class="rec-head">
          <span class={`rec-dot${recording ? ' is-on' : ''}`} aria-hidden="true" />
          <span class="t-metric num">{formatDuration(elapsed)}</span>
          <span class="t-caption">{recording ? 'Aufnahme läuft …' : 'Bereit'}</span>
        </div>
        <div class="control-row">
          <span class="t-caption">Metronom</span>
          <div class="segmented glass" role="group" aria-label="Metronom">
            <button aria-pressed={!withClick} disabled={recording} onClick={() => setWithClick(false)}>
              Aus
            </button>
            <button aria-pressed={withClick} disabled={recording} onClick={() => setWithClick(true)}>
              An
            </button>
          </div>
          {withClick && (
            <div class="segmented glass" role="group" aria-label="Tempo">
              {[60, 72, 88, 100].map((b) => (
                <button key={b} aria-pressed={bpm === b} disabled={recording} onClick={() => setBpm(b)}>
                  {b}
                </button>
              ))}
            </div>
          )}
        </div>
        <div class="button-row">
          {recording ? (
            <button class="btn btn-primary btn-lg" onClick={stop}>
              <IconStop /> Stopp & speichern
            </button>
          ) : (
            <button class="btn btn-primary btn-lg" onClick={start}>
              <span class="rec-icon" aria-hidden="true" /> Aufnahme starten
            </button>
          )}
        </div>
        {settings.controlKeysEnabled && <div class="t-micro">Am Klavier: {describeKey(settings.controlKeys.next)} = Start/Stopp</div>}
        <Keyboard active={active} low={36} high={84} interactive labels="c" />
      </section>

      <section class="glass card stack-v">
        <h2 class="t-headline">Gespeichert</h2>
        {list.length === 0 ? (
          <div class="empty-hint">Noch keine Aufnahmen. Auch nach Rhythmusübungen und Liedern kannst du dein Spiel speichern.</div>
        ) : (
          <div>
            {list.map((r) => (
              <a class="row row-link" key={r.id} href={`#/aufnahme/${r.id}`}>
                <div class="row-tile t-micro">{r.template ? 'Ü' : 'A'}</div>
                <div class="row-main">
                  <div class="t-label">{r.title}</div>
                  <div class="t-micro num">
                    {formatDuration(r.durationMs)} · {noteCount(r.events)} Töne{r.template ? ' · mit Vorlage' : ''}
                  </div>
                </div>
              </a>
            ))}
          </div>
        )}
        <div class="t-micro">Es werden die letzten 30 Aufnahmen auf diesem Gerät aufbewahrt.</div>
      </section>
    </>
  );
}

export function RecordingDetailPage({ id }: { id: string }) {
  const list = useStore(recordingsStore);
  const rec = list.find((r) => r.id === id);
  const [playStart, setPlayStart] = useState<number | null>(null);
  const [which, setWhich] = useState<'aufnahme' | 'vorlage' | null>(null);
  const [speed, setSpeed] = useState(1);
  useEffect(() => () => stopPlayback(), []);

  if (!rec) {
    return (
      <section class="glass card stack-v">
        <h2 class="t-headline">Aufnahme nicht gefunden</h2>
        <a class="btn glass" href="#/aufnahmen">
          Zu den Aufnahmen
        </a>
      </section>
    );
  }

  const play = async () => {
    const { startAt, done } = await playEvents(rec.events, speed);
    setWhich('aufnahme');
    setPlayStart(startAt);
    await done;
    setPlayStart(null);
    setWhich(null);
  };
  const playTemplate = async () => {
    if (!rec.template) return;
    stopPlayback();
    const start = performance.now() + 120;
    setWhich('vorlage');
    setPlayStart(start);
    await playSequence(rec.template.map((n) => ({ note: n.note, time: n.time / speed, durationMs: (n.duration / speed) * 0.95 })));
    setPlayStart(null);
    setWhich(null);
  };
  const stop = () => {
    stopPlayback();
    setPlayStart(null);
    setWhich(null);
  };
  const remove = () => {
    if (!confirm(`„${rec.title}“ löschen? Das lässt sich nicht rückgängig machen.`)) return;
    stop();
    deleteRecording(rec.id);
    navigate('/aufnahmen');
  };
  const rename = () => {
    const t = prompt('Neuer Name', rec.title);
    if (t && t.trim()) renameRecording(rec.id, t.trim());
  };

  return (
    <div class="stack-v">
      <div class="lesson-head">
        <div class="stack-v lesson-title">
          <span class="t-micro">
            Aufnahme · {new Date(rec.createdAt).toLocaleString('de-DE')} · {formatDuration(rec.durationMs)} · {noteCount(rec.events)} Töne
          </span>
          <h1 class="t-title">{rec.title}</h1>
        </div>
        <div class="actions">
          <a class="btn glass" href="#/aufnahmen">
            Alle Aufnahmen
          </a>
        </div>
      </div>
      <section class="glass card stack-v">
        {rec.template && (
          <div class="statusbar">
            <div>
              <span class="chip">Grau: Vorlage</span>
              <span class="chip chip-pos">Grün: genau</span>
              <span class="chip chip-warn">Gelb: knapp</span>
              <span class="chip chip-neg">Rot: falsche Taste</span>
            </div>
          </div>
        )}
        <PianoRoll played={compareToTemplate(pairNotes(rec.events), rec.template)} template={rec.template} playheadStart={playStart} speed={speed} height={280} />
        <div class="lesson-controls">
          <div class="button-row">
            {playStart !== null ? (
              <button class="btn btn-primary" onClick={stop}>
                <IconStop /> Stopp
              </button>
            ) : (
              <>
                <button class="btn btn-primary" onClick={() => void play()}>
                  <IconPlay /> Aufnahme abspielen
                </button>
                {rec.template && (
                  <button class="btn glass" onClick={() => void playTemplate()}>
                    <IconPlay /> Vorlage abspielen
                  </button>
                )}
              </>
            )}
            <div class="segmented glass" role="group" aria-label="Geschwindigkeit">
              {[0.75, 1].map((s) => (
                <button key={s} aria-pressed={speed === s} disabled={playStart !== null} onClick={() => setSpeed(s)}>
                  {Math.round(s * 100)} %
                </button>
              ))}
            </div>
          </div>
          <div class="button-row">
            <button class="btn glass" onClick={rename}>
              Umbenennen
            </button>
            <button class="btn btn-danger" onClick={remove}>
              Löschen
            </button>
          </div>
        </div>
        {which && <div class="t-micro">{which === 'aufnahme' ? 'Deine Aufnahme läuft …' : 'Die Vorlage läuft …'}</div>}
      </section>
    </div>
  );
}


import { useEffect, useRef, useState } from 'preact/hooks';
import { chordSpans, generateLeftHand, parseChordLine, type Pattern } from '../../engine/accompaniment';
import { BLUES_SCALE, fitRatio, MAJOR_SCALE, PENTATONIC } from '../../engine/ear';
import { recordingDuration, trimStart, type RecEvent } from '../../engine/recording';
import { click, unlockMetronome } from '../../audio/metronome';
import { playNote, prepareOutput, stopAll } from '../../audio/output';
import { playEvents, stopPlayback } from '../../audio/playback';
import { onNote, useActiveNotes, useControlAction } from '../../input/inputBus';
import { useStore } from '../../storage/store';
import { settingsStore } from '../../storage/settings';
import { addRecording, defaultTitle, newId } from '../../storage/recordings';
import { Keyboard } from '../components/Keyboard';
import { IconPlay, IconStop } from '../components/icons';
import { describeKey, fmtPercent } from '../nav';
import { usePracticeTimer } from '../practice';
import { useWakeLock } from '../wakeLock';

interface Style {
  id: string;
  label: string;
  chords: string;
  bpm: number;
  beatsPerBar: number;
  pattern: Pattern;
  tip: string;
  /** Tonleiter, die immer passt. */
  scale: number[];
  scaleName: string;
}

const STYLES: Style[] = [
  { id: 'ballade', label: 'Ballade', chords: 'C | Am | F | G', bpm: 72, beatsPerBar: 4, pattern: 'arpeggio', tip: 'Lange Töne, viel Raum – lass die Melodie atmen.', scale: PENTATONIC, scaleName: 'Pentatonik (C D E G A)' },
  { id: 'pop', label: 'Pop', chords: 'C | G | Am | F', bpm: 92, beatsPerBar: 4, pattern: 'pop', tip: 'Kurze Motive spielen und wiederholen – das klingt sofort nach Lied.', scale: PENTATONIC, scaleName: 'Pentatonik (C D E G A)' },
  { id: 'walzer', label: 'Walzer', chords: 'C | G | G | C | C | F | G | C', bpm: 108, beatsPerBar: 3, pattern: 'walzer', tip: 'Auf der Eins einsetzen, gern in Dreiergruppen denken.', scale: PENTATONIC, scaleName: 'Pentatonik (C D E G A)' },
  { id: 'blues', label: 'Blues', chords: 'C7 | C7 | C7 | C7 | F7 | F7 | C7 | C7 | G7 | F7 | C7 | G7', bpm: 88, beatsPerBar: 4, pattern: 'pop', tip: 'Frage und Antwort: zwei Takte spielen, zwei Takte Pause. Das Fis zwischen F und G klingt „bluesig“.', scale: BLUES_SCALE, scaleName: 'Blues-Tonleiter (C Es F Fis G B)' },
  { id: 'jazz', label: 'Jazz', chords: 'Dm7 | G7 | Cmaj7 | Cmaj7', bpm: 100, beatsPerBar: 4, pattern: 'akkord', tip: 'Die Akkordtöne als Ziel: Lauf auf einen Ton des nächsten Akkords zu.', scale: MAJOR_SCALE, scaleName: 'C-Dur-Tonleiter' },
];
const repeatsFor = (bars: number) => Math.max(1, Math.round(16 / bars));

export function ImprovisePage() {
  const settings = useStore(settingsStore);
  const active = useActiveNotes();
  const [styleId, setStyleId] = useState('ballade');
  const [show, setShow] = useState<'pentatonik' | 'akkord'>('pentatonik');
  const [running, setRunning] = useState(false);
  const [startAt, setStartAt] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  const [stats, setStats] = useState<{ n: number; fit: number } | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const events = useRef<RecEvent[]>([]);
  const fitData = useRef<{ note: number; chordPcs: number[] }[]>([]);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const runRef = useRef(false);
  const style = STYLES.find((s) => s.id === styleId)!;
  const bars = parseChordLine(style.chords);
  const spans = chordSpans(bars, style.beatsPerBar);
  const beatMs = 60000 / style.bpm;
  const REPEATS = repeatsFor(bars.length);
  const totalBars = bars.length * REPEATS;
  useWakeLock(running);
  usePracticeTimer(running);

  const barNow = startAt === null ? -1 : Math.floor((now - startAt) / beatMs / style.beatsPerBar);
  const chordNow = barNow >= 0 ? spans[barNow % bars.length]?.chord : spans[0].chord;

  const stop = () => {
    runRef.current = false;
    timers.current.forEach(clearTimeout);
    timers.current = [];
    stopAll();
    setRunning(false);
    setStats({ n: fitData.current.length, fit: fitRatio(fitData.current, style.scale) });
  };

  const start = async () => {
    stopPlayback();
    unlockMetronome();
    await prepareOutput().catch(() => undefined);
    const t0 = performance.now() + 300;
    const begin = t0 + style.beatsPerBar * beatMs; // ein Takt Einzählen
    for (let b = 0; b < style.beatsPerBar; b++) click(t0 + b * beatMs, b === 0);
    for (let r = 0; r < REPEATS; r++) {
      const lh = generateLeftHand(chordSpans(bars, style.beatsPerBar, r * bars.length * style.beatsPerBar), style.pattern, style.beatsPerBar);
      for (const x of lh) if (x.note !== null) playNote(x.note, { at: begin + x.beat * beatMs, durationMs: x.duration * beatMs * 0.95, velocity: 60, accompaniment: true });
    }
    events.current = [];
    fitData.current = [];
    setSaved(null);
    setStats(null);
    setStartAt(begin);
    setRunning(true);
    runRef.current = true;
    timers.current.push(setTimeout(() => runRef.current && stop(), begin + totalBars * style.beatsPerBar * beatMs + 300 - performance.now()));
  };

  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setNow(performance.now()), 100);
    return () => clearInterval(t);
  }, [running]);

  useEffect(
    () =>
      onNote((e) => {
        if (!runRef.current || startAt === null) return;
        const t = e.time - startAt;
        events.current.push(e.type === 'noteon' ? { t, type: 'on', note: e.note, velocity: e.velocity } : { t, type: 'off', note: e.note });
        if (e.type === 'noteon' && t >= 0) {
          const bar = Math.floor(t / beatMs / style.beatsPerBar);
          fitData.current.push({ note: e.note, chordPcs: spans[bar % bars.length]?.chord.pcs ?? [] });
        }
      }),
    [startAt, styleId],
  );

  useEffect(() => () => stop(), []);
  useControlAction((a) => (a === 'next' || a === 'pause') && (running ? stop() : void start()), [running, styleId]);

  const marked = new Set<number>();
  for (let k = 60; k <= 84; k++) {
    const pcs = show === 'pentatonik' ? style.scale : (chordNow?.pcs ?? []);
    if (pcs.includes(k % 12)) marked.add(k);
  }

  const save = () => {
    const ev = trimStart(events.current);
    const id = newId();
    addRecording({ id, title: defaultTitle(`Improvisation ${style.label}`), createdAt: new Date().toISOString(), durationMs: recordingDuration(ev), events: ev });
    setSaved(id);
  };

  return (
    <>
      <div class="page-title">
        <h1>Improvisieren</h1>
        <div class="t-micro">Die App spielt die Begleitung – du spielst frei dazu. Es gibt kein Richtig oder Falsch.</div>
      </div>
      <section class="glass card stack-v">
        <div class="control-row">
          <span class="t-caption">Stil</span>
          <div class="segmented glass" role="group" aria-label="Stil">
            {STYLES.map((s) => (
              <button key={s.id} aria-pressed={styleId === s.id} disabled={running} onClick={() => setStyleId(s.id)}>
                {s.label}
              </button>
            ))}
          </div>
          <span class="t-caption">Hilfe</span>
          <div class="segmented glass" role="group" aria-label="Passende Töne">
            <button aria-pressed={show === 'pentatonik'} onClick={() => setShow('pentatonik')}>
              Tonleiter
            </button>
            <button aria-pressed={show === 'akkord'} onClick={() => setShow('akkord')}>
              Akkordtöne
            </button>
          </div>
        </div>
        <div class="t-body">
          {show === 'pentatonik'
            ? `Blau: ${style.scaleName} – damit klingt fast alles gut.`
            : 'Blau sind die Töne des aktuellen Akkords – sie klingen am stabilsten.'}{' '}
          {style.tip}
        </div>
        <div class="chord-chart">
          {bars.map((b, i) => (
            <div key={i} class={`chord-chart-bar${running && barNow >= 0 && barNow % bars.length === i ? ' is-current' : ''}`}>
              <span class="chord-chart-name">{b.join(' ')}</span>
            </div>
          ))}
        </div>
        <div class="button-row">
          {running ? (
            <button class="btn btn-primary btn-lg" onClick={stop}>
              <IconStop /> Stopp
            </button>
          ) : (
            <button class="btn btn-primary btn-lg" onClick={() => void start()}>
              <IconPlay /> Begleitung starten
            </button>
          )}
          {running && (
            <span class="t-micro num">
              Takt {Math.max(1, barNow + 1)} von {totalBars}
            </span>
          )}
        </div>
        {stats && !running && (
          <div class="stack-v">
            <div class="statusbar">
              <div>
                <span class="chip">{stats.n} Töne gespielt</span>
                {stats.n > 0 && <span class={`chip ${stats.fit >= 0.8 ? 'chip-pos' : ''}`}>{fmtPercent(stats.fit)} passende Töne</span>}
              </div>
            </div>
            {stats.n > 0 && (
              <div class="button-row">
                <button class="btn btn-sm glass" onClick={() => void playEvents(trimStart(events.current))}>
                  Anhören
                </button>
                <button class="btn btn-sm glass" disabled={!!saved} onClick={save}>
                  {saved ? 'Gespeichert' : 'Aufnahme speichern'}
                </button>
                {saved && (
                  <a class="btn btn-sm glass" href={`#/aufnahme/${saved}`}>
                    Öffnen
                  </a>
                )}
              </div>
            )}
          </div>
        )}
        {settings.controlKeysEnabled && <div class="t-micro">Am Klavier: {describeKey(settings.controlKeys.next)} = Start/Stopp</div>}
      </section>
      <Keyboard size="large" interactive active={active} low={60} high={84} marked={marked} labels="c" />
    </>
  );
}

import { useEffect, useRef, useState } from 'preact/hooks';
import { Metronome } from '../../audio/metronome';
import { useStore } from '../../storage/store';
import { settingsStore, type SoundTarget } from '../../storage/settings';
import { useControlAction } from '../../input/inputBus';
import { IconPlay, IconStop } from '../components/icons';
import { describeKey } from '../nav';
import { usePracticeTimer } from '../practice';

const METRO_KEY = 'tw-metronom';

function loadPrefs(): { bpm: number; beats: number } {
  try {
    const p = JSON.parse(localStorage.getItem(METRO_KEY) ?? '{}');
    return { bpm: Number(p.bpm) || 72, beats: Number(p.beats) || 4 };
  } catch {
    return { bpm: 72, beats: 4 };
  }
}

export function MetronomePage() {
  const settings = useStore(settingsStore);
  const [{ bpm, beats }, setPrefs] = useState(loadPrefs);
  const [running, setRunning] = useState(false);
  const [beat, setBeat] = useState(-1);
  const metro = useRef<Metronome | null>(null);
  usePracticeTimer(running);
  if (!metro.current) metro.current = new Metronome((b) => setBeat(b));

  useEffect(() => () => metro.current?.stop(), []);
  useEffect(() => {
    try {
      localStorage.setItem(METRO_KEY, JSON.stringify({ bpm, beats }));
    } catch {
      /* egal */
    }
    metro.current?.setBpm(bpm);
  }, [bpm, beats]);

  const toggle = () => {
    if (running) {
      metro.current!.stop();
      setRunning(false);
      setBeat(-1);
    } else {
      metro.current!.start(bpm, beats);
      setRunning(true);
    }
  };
  const restartIfRunning = (nextBeats: number) => {
    setPrefs((p) => ({ ...p, beats: nextBeats }));
    if (running) metro.current!.start(bpm, nextBeats);
  };
  const setTarget = (t: SoundTarget) => {
    settingsStore.set((s) => ({ ...s, metronomeTarget: t }));
    if (running) metro.current!.start(bpm, beats);
  };
  useControlAction((a) => (a === 'next' || a === 'pause') && toggle(), [running, bpm, beats]);

  const change = (d: number) => setPrefs((p) => ({ ...p, bpm: Math.max(30, Math.min(200, p.bpm + d)) }));

  return (
    <>
      <div class="page-title">
        <h1>Metronom</h1>
        <div class="t-micro">Zum freien Üben. Start/Stopp auch mit der Weiter-Taste am Klavier.</div>
      </div>
      <section class="glass card stack-v">
        <div class="metro-display" aria-hidden="true">
          {Array.from({ length: beats }, (_, i) => (
            <div key={i} class={`metro-dot${beat === i ? ' is-on' : ''}${i === 0 ? ' is-accent' : ''}`} />
          ))}
        </div>
        <div class="metro-bpm num" aria-live="polite">
          {bpm} <span class="t-caption">BPM</span>
        </div>
        <div class="metro-row">
          <button class="btn btn-icon glass" aria-label="5 langsamer" onClick={() => change(-5)}>
            −5
          </button>
          <button class="btn btn-icon glass" aria-label="1 langsamer" onClick={() => change(-1)}>
            −1
          </button>
          <input
            class="slider"
            type="range"
            min={30}
            max={200}
            value={bpm}
            aria-label="Tempo in Schlägen pro Minute"
            onInput={(e) => setPrefs((p) => ({ ...p, bpm: Number((e.currentTarget as HTMLInputElement).value) }))}
          />
          <button class="btn btn-icon glass" aria-label="1 schneller" onClick={() => change(1)}>
            +1
          </button>
          <button class="btn btn-icon glass" aria-label="5 schneller" onClick={() => change(5)}>
            +5
          </button>
        </div>
        <div class="metro-row">
          <span class="t-caption">Takt</span>
          <div class="segmented glass" role="group" aria-label="Schläge pro Takt">
            {[2, 3, 4].map((b) => (
              <button key={b} aria-pressed={beats === b} onClick={() => restartIfRunning(b)}>
                {b}/4
              </button>
            ))}
          </div>
          <span class="t-caption">Klick über</span>
          <div class="segmented glass" role="group" aria-label="Klick über">
            <button aria-pressed={settings.metronomeTarget === 'lautsprecher'} onClick={() => setTarget('lautsprecher')}>
              Lautsprecher
            </button>
            <button aria-pressed={settings.metronomeTarget === 'klavier'} onClick={() => setTarget('klavier')}>
              Klavier
            </button>
          </div>
        </div>
        <div class="metro-row">
          <button class="btn btn-primary btn-lg" onClick={toggle}>
            {running ? <IconStop /> : <IconPlay />} {running ? 'Stopp' : 'Start'}
          </button>
        </div>
        {settings.controlKeysEnabled && (
          <div class="t-micro" style={{ textAlign: 'center' }}>
            Am Klavier: {describeKey(settings.controlKeys.next)} = Start/Stopp
          </div>
        )}
      </section>
    </>
  );
}

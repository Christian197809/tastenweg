import { useEffect, useRef, useState } from 'preact/hooks';
import { onNote, onPedal } from '../../input/inputBus';
import { settingsStore } from '../../storage/settings';
import { median } from '../../midi/latency';
import { dynamicThresholds } from '../../engine/rhythm';
import { IconCheck, IconRepeat } from './icons';

const PER_PHASE = 4;

/** Anschlag kalibrieren: 4× ganz leise, 4× ganz laut → Grenzen für p/mf/f. */
export function DynamicsCalibration({ onDone }: { onDone: () => void }) {
  const [phase, setPhase] = useState<'leise' | 'laut' | 'fertig' | 'zu-eng'>('leise');
  const [soft, setSoft] = useState<number[]>([]);
  const [loud, setLoud] = useState<number[]>([]);
  const [screenOnly, setScreenOnly] = useState(false);
  const phaseRef = useRef(phase);
  phaseRef.current = phase;

  useEffect(
    () =>
      onNote((e) => {
        if (e.type !== 'noteon') return;
        if (e.source !== 'klavier') {
          setScreenOnly(true);
          return;
        }
        if (phaseRef.current === 'leise') {
          setSoft((v) => {
            const next = [...v, e.velocity];
            if (next.length >= PER_PHASE) setPhase('laut');
            return next.slice(0, PER_PHASE);
          });
        } else if (phaseRef.current === 'laut') {
          setLoud((v) => [...v, e.velocity].slice(0, PER_PHASE));
        }
      }),
    [],
  );

  useEffect(() => {
    if (phase !== 'laut' || loud.length < PER_PHASE) return;
    const s = median(soft);
    const l = median(loud);
    if (l - s < 15) {
      setPhase('zu-eng');
      return;
    }
    settingsStore.set((x) => ({ ...x, dynamics: { soft: Math.round(s), loud: Math.round(l) } }));
    setPhase('fertig');
    onDone();
  }, [loud]);

  const retry = () => {
    setSoft([]);
    setLoud([]);
    setPhase('leise');
  };

  const bars = (vals: number[]) => (
    <div class="velo-bars" aria-hidden="true">
      {Array.from({ length: PER_PHASE }, (_, i) => (
        <div class="velo-bar" key={i}>
          <span style={{ height: `${((vals[i] ?? 0) / 127) * 100}%` }} />
        </div>
      ))}
    </div>
  );

  const t = phase === 'fertig' ? dynamicThresholds(median(soft), median(loud)) : null;

  return (
    <div class="stack-v">
      <div class="grid-two">
        <div class={`glass tile${phase === 'leise' ? ' is-active-tile' : ''}`}>
          <span class="t-caption">1. Ganz leise – 4 Töne</span>
          {bars(soft)}
          <span class="t-micro num">{soft.length ? `Ø Stärke ${Math.round(median(soft))}` : 'so zart, dass es gerade noch klingt'}</span>
        </div>
        <div class={`glass tile${phase === 'laut' ? ' is-active-tile' : ''}`}>
          <span class="t-caption">2. Ganz laut – 4 Töne</span>
          {bars(loud)}
          <span class="t-micro num">{loud.length ? `Ø Stärke ${Math.round(median(loud))}` : 'kräftig, aber ohne zu hauen'}</span>
        </div>
      </div>
      {phase === 'fertig' && t && (
        <div class="banner banner-pos">
          <IconCheck /> Gespeichert. Leise ist bei dir bis {t.pMax}, laut ab {t.fMin} (von 127).
        </div>
      )}
      {phase === 'zu-eng' && (
        <div class="banner banner-warn">
          Leise und laut waren fast gleich. Noch einmal – leise ganz zart, laut richtig kräftig.
          <button class="btn btn-sm glass" onClick={retry}>
            <IconRepeat /> Nochmal
          </button>
        </div>
      )}
      {screenOnly && (
        <div class="banner banner-warn">
          Die Anschlagstärke kann nur das Klavier messen.
          <button class="btn btn-sm glass" onClick={onDone}>
            Überspringen
          </button>
        </div>
      )}
    </div>
  );
}

/** Haltepedal kennenlernen: mehrmals ganz drücken und wieder loslassen. */
export function PedalPress({ count, onDone }: { count: number; onDone: () => void }) {
  const [value, setValue] = useState(0);
  const [cycles, setCycles] = useState(0);
  const down = useRef(false);
  const doneRef = useRef(false);

  useEffect(
    () =>
      onPedal((v) => {
        setValue(v);
        if (!down.current && v >= 64) down.current = true;
        else if (down.current && v <= 32) {
          down.current = false;
          setCycles((c) => {
            const next = c + 1;
            if (next >= count && !doneRef.current) {
              doneRef.current = true;
              onDone();
            }
            return next;
          });
        }
      }),
    [count],
  );

  return (
    <div class="stack-v">
      <div class="pedal-meter">
        <div class="pedal-track" role="img" aria-label={`Pedal ${value} von 127`}>
          <span style={{ height: `${(value / 127) * 100}%` }} />
        </div>
        <div class="stack-v">
          <span class="t-metric">{value >= 64 ? 'Pedal unten' : value > 8 ? 'Halbpedal' : 'Pedal oben'}</span>
          <span class="find-count num">
            {Math.min(cycles, count)} von {count}
          </span>
          <span class="t-micro">Ganz runterdrücken – dann ganz loslassen. Die Ferse bleibt am Boden.</span>
        </div>
      </div>
      {cycles === 0 && value === 0 && (
        <button class="btn btn-sm glass" style={{ alignSelf: 'flex-start' }} onClick={onDone}>
          Kein Pedal angeschlossen – überspringen
        </button>
      )}
    </div>
  );
}

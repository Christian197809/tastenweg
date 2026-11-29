import { useEffect, useRef, useState } from 'preact/hooks';
import type { MidiProvider } from './types';
import { noteOff, noteOn } from './parse';
import { computeLatency, type LatencyResult } from './latency';
import { getAudioContext, scheduleClick } from '../audio/click';

export type ClickSource = 'klavier' | 'lautsprecher';
export const LAT_BPM = 90;
export const COUNT_IN = 4;
export const MEASURE = 12;

/**
 * Ablauf der Latenzmessung: 4 Klicks Einzählen, 12 Klicks mitspielen,
 * dann Auswertung. Wird von Testseite und Einrichtungsassistent genutzt.
 */
export function useLatencyRun(midi: MidiProvider) {
  const [phase, setPhase] = useState<'bereit' | 'laeuft' | 'fertig'>('bereit');
  const [beat, setBeat] = useState(0);
  const [result, setResult] = useState<LatencyResult | null>(null);
  const cleanup = useRef<(() => void) | null>(null);

  useEffect(() => () => cleanup.current?.(), []);

  const start = (source: ClickSource, onDone?: (r: LatencyResult) => void) => {
    cleanup.current?.();
    if (source === 'lautsprecher') getAudioContext(); // im Klick-Handler entsperren (iOS)
    const interval = 60000 / LAT_BPM;
    const t0 = midi.now() + 800;
    const total = COUNT_IN + MEASURE;
    const clickTimes: number[] = [];
    for (let i = 0; i < total; i++) {
      const t = t0 + i * interval;
      const accent = i < COUNT_IN;
      if (!accent) clickTimes.push(t);
      if (source === 'klavier') {
        const k = accent ? 96 : 93; // C7 beim Einzählen, A6 zum Mitspielen
        midi.send(noteOn(k, accent ? 90 : 70), t);
        midi.send(noteOff(k), t + 80);
      } else {
        scheduleClick(t, accent);
      }
    }

    const notes: number[] = [];
    const offEvent = midi.onEvent((e) => {
      if (e.type === 'noteon') notes.push(e.time);
    });
    const beatTimer = setInterval(() => setBeat(Math.floor((midi.now() - t0) / interval) + 1), 50);
    const stop = () => {
      offEvent();
      clearInterval(beatTimer);
      clearTimeout(doneTimer);
      cleanup.current = null;
    };
    const doneTimer = setTimeout(() => {
      stop();
      const r = computeLatency(clickTimes, notes, interval);
      setResult(r);
      setPhase('fertig');
      onDone?.(r);
    }, t0 + total * interval + 300 - midi.now());

    cleanup.current = () => {
      stop();
      midi.cancelScheduled();
    };
    setResult(null);
    setBeat(0);
    setPhase('laeuft');
  };

  const cancel = () => {
    cleanup.current?.();
    setPhase('bereit');
  };

  const beatText =
    beat <= 0
      ? 'Gleich geht’s los …'
      : beat <= COUNT_IN
        ? `Einzählen ${beat} …`
        : `Mitspielen ${Math.min(beat - COUNT_IN, MEASURE)} / ${MEASURE}`;

  return { phase, beat, beatText, result, start, cancel };
}

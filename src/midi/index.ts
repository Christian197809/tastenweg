import { useEffect, useState } from 'preact/hooks';
import { WebMidiProvider } from './webMidiProvider';
import type { MidiProvider } from './types';

export * from './types';

let provider: MidiProvider | null = null;
let initPromise: Promise<void> | null = null;

/** Liefert den MIDI-Provider der App (heute Web MIDI, später ggf. nativ). */
export function getMidi(): MidiProvider {
  if (!provider) provider = new WebMidiProvider();
  return provider;
}

export function initMidi(): Promise<void> {
  if (!initPromise) initPromise = getMidi().init();
  return initPromise;
}

/** Preact-Hook: rendert neu, wenn sich Ports, Auswahl oder Status ändern. */
export function useMidi(): MidiProvider {
  const midi = getMidi();
  const [, setTick] = useState(0);
  useEffect(() => {
    const off = midi.onChange(() => setTick((t) => t + 1));
    void initMidi().then(() => setTick((t) => t + 1));
    return off;
  }, [midi]);
  return midi;
}

/** Erkennt typische Ursachen, wenn Web MIDI fehlt (z. B. Safari auf dem iPad). */
export function describeMissingMidi(): string {
  const ua = navigator.userAgent;
  const isIOS = /iPad|iPhone|iPod/.test(ua) || (ua.includes('Mac') && navigator.maxTouchPoints > 1);
  if (!window.isSecureContext) {
    return 'Web MIDI funktioniert nur über HTTPS. Öffne die App über die https://-Adresse.';
  }
  if (isIOS) {
    return 'Safari auf dem iPad kann kein MIDI. Öffne Tastenweg im „MIDIWeb Browser“ aus dem App Store.';
  }
  return 'Dieser Browser unterstützt kein Web MIDI. Verwende Chrome oder Edge.';
}

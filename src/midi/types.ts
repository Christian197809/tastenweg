/**
 * MIDI-Schicht: alles, was die App über MIDI weiß, läuft über dieses Interface.
 * Heute gibt es den WebMidiProvider; später kann ein nativer Provider
 * (z. B. Capacitor-Plugin mit CoreMIDI) dasselbe Interface erfüllen.
 */

export interface MidiPortInfo {
  id: string;
  name: string;
  manufacturer: string;
  connected: boolean;
}

/** Zeitstempel sind immer Millisekunden auf der Uhr von performance.now(). */
export type MidiEvent =
  | { type: 'noteon'; note: number; velocity: number; channel: number; time: number }
  | { type: 'noteoff'; note: number; velocity: number; channel: number; time: number }
  | { type: 'pedal'; value: number; channel: number; time: number }
  | { type: 'cc'; controller: number; value: number; channel: number; time: number };

/** Woher der Zeitstempel eines Events stammt (Diagnose für den MIDIWeb Browser). */
export type TimestampSource = 'midi' | 'empfang';

export interface MidiRawMessage {
  data: number[];
  time: number;
  timestampSource: TimestampSource;
}

export type MidiStatus =
  | { state: 'nicht-unterstuetzt' }
  | { state: 'initialisiere' }
  | { state: 'verweigert'; message: string }
  | { state: 'bereit' };

export interface MidiProvider {
  /** Kurzname für Anzeige/Diagnose, z. B. "Web MIDI". */
  readonly kind: string;
  isSupported(): boolean;
  init(): Promise<void>;
  getStatus(): MidiStatus;

  listInputs(): MidiPortInfo[];
  listOutputs(): MidiPortInfo[];
  selectInput(id: string | null): void;
  selectOutput(id: string | null): void;
  /** Gewählter Port inkl. Verbindungszustand (null = keiner gewählt). */
  getSelectedInput(): MidiPortInfo | null;
  getSelectedOutput(): MidiPortInfo | null;

  /** Ausgewertete Events vom gewählten Eingang. Rückgabe: Abmelden. */
  onEvent(cb: (e: MidiEvent) => void): () => void;
  /** Rohdaten vom gewählten Eingang (inkl. Active Sensing), für Diagnose. */
  onRaw(cb: (m: MidiRawMessage) => void): () => void;
  /** Ports, Auswahl oder Status haben sich geändert. */
  onChange(cb: () => void): () => void;

  /** Sendet Rohdaten an den gewählten Ausgang; atTime = performance.now()-Zeit in ms. */
  send(data: number[], atTime?: number): void;
  /** Bricht alle noch geplanten Nachrichten ab. */
  cancelScheduled(): void;
  /** Ob send() Zeitstempel nutzt (true) oder per Timer verzögert (false). */
  setUseOutputTimestamps(on: boolean): void;
  getUseOutputTimestamps(): boolean;

  now(): number;
}

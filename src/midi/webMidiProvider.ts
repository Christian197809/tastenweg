import { parseMidiMessage } from './parse';
import type {
  MidiEvent,
  MidiPortInfo,
  MidiProvider,
  MidiRawMessage,
  MidiStatus,
  TimestampSource,
} from './types';

const STORE_IN = 'tw-midi-input';
const STORE_OUT = 'tw-midi-output';
const STORE_TS = 'tw-midi-output-timestamps';
const STORE_MODE = 'tw-midi-receive-mode';
const STORE_SYSEX = 'tw-midi-sysex';
const PREFERRED = /kawai|es\s?520/i;
const POLL_MS = 1500;

interface Remembered {
  id: string;
  name: string;
}

function loadRemembered(key: string): Remembered | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as Remembered) : null;
  } catch {
    return null;
  }
}

function saveRemembered(key: string, value: Remembered | null): void {
  try {
    if (value) localStorage.setItem(key, JSON.stringify(value));
    else localStorage.removeItem(key);
  } catch {
    /* Speicher nicht verfügbar – Auswahl gilt dann nur für diese Sitzung */
  }
}

function loadFlag(key: string, fallback = true): boolean {
  try {
    const v = localStorage.getItem(key);
    return v === null ? fallback : v !== 'aus';
  } catch {
    return fallback;
  }
}

/** true, wenn requestMIDIAccess vom Browser selbst stammt (nicht nachgerüstet). */
export function isNativeMidi(): boolean {
  try {
    return /\[native code\]/.test(String(navigator.requestMIDIAccess ?? ''));
  } catch {
    return false;
  }
}

function saveFlag(key: string, on: boolean): void {
  try {
    localStorage.setItem(key, on ? 'an' : 'aus');
  } catch {
    /* egal */
  }
}

/**
 * Wie der Listener am Eingang hängt. Der MIDIWeb Browser (iPad) liefert Eingänge
 * offenbar nur an addEventListener('midimessage') – wie die funktionierende
 * Referenzseite arachsys.github.io/webmidi. Deshalb ist das der Standard.
 */
export type ReceiveMode = 'listener' | 'property' | 'beide';

export interface MidiDiagnostics {
  receiveMode: ReceiveMode;
  sysex: boolean;
  nativeApi: boolean;
  userAgent: string;
  inputClass: string;
  inputHasAddEventListener: boolean;
  messagesTotal: number;
  activeSensingTotal: number;
  bindCount: number;
  lastBind: number | null;
  statechangeCount: number;
}

function loadMode(): ReceiveMode {
  try {
    const v = localStorage.getItem(STORE_MODE);
    if (v === 'listener' || v === 'property' || v === 'beide') return v;
  } catch {
    /* egal */
  }
  return 'listener';
}

function toInfo(port: MIDIPort): MidiPortInfo {
  return {
    id: port.id,
    name: port.name ?? 'Unbenannter Port',
    manufacturer: port.manufacturer ?? '',
    connected: port.state === 'connected',
  };
}

/**
 * Sucht den passenden Port: zuerst gemerkte ID, dann gemerkter Name
 * (IDs ändern sich manchmal nach dem Umstecken), dann Kawai/ES520, dann den ersten.
 */
export function pickPort(
  ports: MidiPortInfo[],
  remembered: Remembered | null,
): MidiPortInfo | null {
  const live = ports.filter((p) => p.connected);
  if (remembered) {
    const byId = live.find((p) => p.id === remembered.id);
    if (byId) return byId;
    const byName = live.find((p) => p.name === remembered.name);
    if (byName) return byName;
  }
  return live.find((p) => PREFERRED.test(`${p.name} ${p.manufacturer}`)) ?? live[0] ?? null;
}

export class WebMidiProvider implements MidiProvider {
  readonly kind = 'Web MIDI';

  private access: MIDIAccess | null = null;
  private status: MidiStatus = { state: 'initialisiere' };
  private inputSel: Remembered | null = loadRemembered(STORE_IN);
  private outputSel: Remembered | null = loadRemembered(STORE_OUT);
  /** Der MIDIInput, an dem unser Listener gerade hängt. */
  private boundInput: MIDIInput | null = null;
  // Ohne gespeicherte Wahl: Zeitstempel nur bei nativem Web MIDI (Chrome/Edge).
  // Im MIDIWeb Browser (nachgerüstet) klingt die Timer-Planung gleichmäßiger.
  private useTimestamps = loadFlag(STORE_TS, isNativeMidi());
  private receiveMode: ReceiveMode = loadMode();
  private sysex = loadFlag(STORE_SYSEX, false);
  private readonly listener = (e: Event) => this.handleMessage(e as MIDIMessageEvent);
  private seen = new WeakSet<Event>();
  private diag = { messagesTotal: 0, activeSensingTotal: 0, bindCount: 0, lastBind: null as number | null, statechangeCount: 0 };
  private timers = new Set<ReturnType<typeof setTimeout>>();
  private pollHandle: ReturnType<typeof setInterval> | null = null;
  private lastSignature = '';

  private eventCbs = new Set<(e: MidiEvent) => void>();
  private rawCbs = new Set<(m: MidiRawMessage) => void>();
  private changeCbs = new Set<() => void>();

  isSupported(): boolean {
    return typeof navigator !== 'undefined' && typeof navigator.requestMIDIAccess === 'function';
  }

  async init(): Promise<void> {
    if (!this.isSupported()) {
      this.status = { state: 'nicht-unterstuetzt' };
      this.emitChange();
      return;
    }
    try {
      // SysEx nur auf Wunsch (Diagnose): im Chrome löst es eine strengere Abfrage aus.
      this.access = await navigator.requestMIDIAccess({ sysex: this.sysex });
    } catch (err) {
      this.status = {
        state: 'verweigert',
        message: err instanceof Error ? err.message : String(err),
      };
      this.emitChange();
      return;
    }
    this.status = { state: 'bereit' };
    const onState = () => {
      this.diag.statechangeCount++;
      this.refresh();
    };
    if (typeof this.access.addEventListener === 'function') this.access.addEventListener('statechange', onState);
    else this.access.onstatechange = onState;
    // Manche Browser-Erweiterungen (z. B. auf iOS) melden Änderungen nicht zuverlässig –
    // deshalb zusätzlich regelmäßig nachsehen.
    this.pollHandle = setInterval(() => this.refresh(), POLL_MS);
    this.refresh(true);
  }

  dispose(): void {
    if (this.pollHandle) clearInterval(this.pollHandle);
    this.unbindInput();
    if (this.access) this.access.onstatechange = null;
  }

  getStatus(): MidiStatus {
    return this.status;
  }

  listInputs(): MidiPortInfo[] {
    return this.access ? Array.from(this.access.inputs.values(), toInfo) : [];
  }

  listOutputs(): MidiPortInfo[] {
    return this.access ? Array.from(this.access.outputs.values(), toInfo) : [];
  }

  selectInput(id: string | null): void {
    const port = id ? this.listInputs().find((p) => p.id === id) : undefined;
    this.inputSel = port ? { id: port.id, name: port.name } : null;
    saveRemembered(STORE_IN, this.inputSel);
    this.refresh(true);
  }

  selectOutput(id: string | null): void {
    const port = id ? this.listOutputs().find((p) => p.id === id) : undefined;
    this.outputSel = port ? { id: port.id, name: port.name } : null;
    saveRemembered(STORE_OUT, this.outputSel);
    this.refresh(true);
  }

  getSelectedInput(): MidiPortInfo | null {
    return this.selectedInfo(this.listInputs(), this.inputSel);
  }

  getSelectedOutput(): MidiPortInfo | null {
    return this.selectedInfo(this.listOutputs(), this.outputSel);
  }

  onEvent(cb: (e: MidiEvent) => void): () => void {
    this.eventCbs.add(cb);
    return () => this.eventCbs.delete(cb);
  }

  onRaw(cb: (m: MidiRawMessage) => void): () => void {
    this.rawCbs.add(cb);
    return () => this.rawCbs.delete(cb);
  }

  onChange(cb: () => void): () => void {
    this.changeCbs.add(cb);
    return () => this.changeCbs.delete(cb);
  }

  setUseOutputTimestamps(on: boolean): void {
    this.useTimestamps = on;
    saveFlag(STORE_TS, on);
  }

  getUseOutputTimestamps(): boolean {
    return this.useTimestamps;
  }

  getReceiveMode(): ReceiveMode {
    return this.receiveMode;
  }

  setReceiveMode(mode: ReceiveMode): void {
    this.unbindInput();
    this.receiveMode = mode;
    try {
      localStorage.setItem(STORE_MODE, mode);
    } catch {
      /* egal */
    }
    this.refresh(true);
  }

  /** Wirkt erst nach dem Neuladen der Seite. */
  setSysex(on: boolean): void {
    this.sysex = on;
    saveFlag(STORE_SYSEX, on);
  }

  getDiagnostics(): MidiDiagnostics {
    const input = this.boundInput as (MIDIInput & object) | null;
    const native = isNativeMidi();
    return {
      receiveMode: this.receiveMode,
      sysex: this.sysex,
      nativeApi: native,
      userAgent: navigator.userAgent,
      inputClass: input ? (Object.getPrototypeOf(input)?.constructor?.name ?? typeof input) : '–',
      inputHasAddEventListener: !!input && typeof input.addEventListener === 'function',
      ...this.diag,
    };
  }

  send(data: number[], atTime?: number): void {
    const out = this.currentOutput();
    if (!out) return;
    const now = performance.now();
    if (atTime === undefined || atTime <= now) {
      out.send(data);
    } else if (this.useTimestamps) {
      out.send(data, atTime);
    } else {
      const t = setTimeout(() => {
        this.timers.delete(t);
        this.currentOutput()?.send(data);
      }, atTime - now);
      this.timers.add(t);
    }
  }

  /** Bricht geplante Nachrichten ab (Timer und, falls unterstützt, Ausgabepuffer). */
  cancelScheduled(): void {
    this.timers.forEach((t) => clearTimeout(t));
    this.timers.clear();
    const out = this.currentOutput() as (MIDIOutput & { clear?: () => void }) | null;
    try {
      out?.clear?.();
    } catch {
      /* nicht überall implementiert */
    }
  }

  now(): number {
    return performance.now();
  }

  // ---------------------------------------------------------------------------

  private selectedInfo(ports: MidiPortInfo[], sel: Remembered | null): MidiPortInfo | null {
    if (!sel) return null;
    return (
      ports.find((p) => p.id === sel.id) ?? {
        id: sel.id,
        name: sel.name,
        manufacturer: '',
        connected: false,
      }
    );
  }

  private currentOutput(): MIDIOutput | null {
    if (!this.access || !this.outputSel) return null;
    const out = this.access.outputs.get(this.outputSel.id);
    return out && out.state === 'connected' ? out : null;
  }

  /**
   * Gleicht Auswahl und Listener mit dem aktuellen Gerätezustand ab.
   * Wird bei onstatechange, per Polling und nach jeder Auswahl aufgerufen.
   */
  private refresh(force = false): void {
    if (!this.access) return;
    const inputs = this.listInputs();
    const outputs = this.listOutputs();

    // Auswahl wiederherstellen/automatisch treffen, wenn der gewählte Port fehlt.
    const inNow = inputs.find((p) => p.id === this.inputSel?.id && p.connected);
    if (!inNow) {
      const pick = pickPort(inputs, this.inputSel);
      if (pick) {
        this.inputSel = { id: pick.id, name: pick.name };
        saveRemembered(STORE_IN, this.inputSel);
      }
    }
    const outNow = outputs.find((p) => p.id === this.outputSel?.id && p.connected);
    if (!outNow) {
      const pick = pickPort(outputs, this.outputSel);
      if (pick) {
        this.outputSel = { id: pick.id, name: pick.name };
        saveRemembered(STORE_OUT, this.outputSel);
      }
    }

    this.bindInput();

    const signature = JSON.stringify([inputs, outputs, this.inputSel, this.outputSel]);
    if (force || signature !== this.lastSignature) {
      this.lastSignature = signature;
      this.emitChange();
    }
  }

  /** Hängt den Listener direkt an den gewählten MIDIInput. */
  private bindInput(): void {
    const target =
      this.access && this.inputSel ? (this.access.inputs.get(this.inputSel.id) ?? null) : null;
    const usable = target && target.state === 'connected' ? target : null;
    // Gleiches Objekt wie bisher: nichts tun (nicht bei jedem Polling neu binden).
    if (usable === this.boundInput) return;

    this.unbindInput();
    if (!usable) return;
    const mode = this.receiveMode;
    if ((mode === 'listener' || mode === 'beide') && typeof usable.addEventListener === 'function') {
      usable.addEventListener('midimessage', this.listener);
    }
    if (mode === 'property' || mode === 'beide' || typeof usable.addEventListener !== 'function') {
      usable.onmidimessage = this.listener;
    }
    // Manche Implementierungen öffnen den Port erst nach explizitem open().
    try {
      void usable.open?.()?.catch?.(() => undefined);
    } catch {
      /* egal */
    }
    this.boundInput = usable;
    this.diag.bindCount++;
    this.diag.lastBind = performance.now();
  }

  private unbindInput(): void {
    const old = this.boundInput;
    if (old) {
      try {
        old.removeEventListener?.('midimessage', this.listener);
        if (old.onmidimessage === this.listener) old.onmidimessage = null;
      } catch {
        /* egal */
      }
    }
    this.boundInput = null;
  }

  private handleMessage(e: MIDIMessageEvent): void {
    // Bei Modus „beide“ kommt dasselbe Event zweimal an.
    if (this.seen.has(e)) return;
    this.seen.add(e);
    if (!e.data) return;
    this.diag.messagesTotal++;
    if (e.data[0] === 0xfe) this.diag.activeSensingTotal++;
    const received = performance.now();
    let time = received;
    let source: TimestampSource = 'empfang';
    // timeStamp sollte auf der Uhr von performance.now() liegen; ist er 0 oder
    // unplausibel (andere Uhr), nehmen wir die Empfangszeit.
    if (e.timeStamp > 0 && Math.abs(received - e.timeStamp) < 1000) {
      time = e.timeStamp;
      source = 'midi';
    }
    const data = Array.from(e.data);
    this.rawCbs.forEach((cb) => cb({ data, time, timestampSource: source }));
    const ev = parseMidiMessage(data, time);
    if (ev) this.eventCbs.forEach((cb) => cb(ev));
  }

  private emitChange(): void {
    this.changeCbs.forEach((cb) => cb());
  }
}

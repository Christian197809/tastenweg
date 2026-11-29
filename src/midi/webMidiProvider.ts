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

function loadFlag(key: string): boolean {
  try {
    return localStorage.getItem(key) !== 'aus';
  } catch {
    return true;
  }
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
  private useTimestamps = loadFlag(STORE_TS);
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
      // Kein SysEx anfordern: das würde zusätzliche Berechtigungsabfragen auslösen.
      this.access = await navigator.requestMIDIAccess({ sysex: false });
    } catch (err) {
      this.status = {
        state: 'verweigert',
        message: err instanceof Error ? err.message : String(err),
      };
      this.emitChange();
      return;
    }
    this.status = { state: 'bereit' };
    this.access.onstatechange = () => this.refresh();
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
    try {
      localStorage.setItem(STORE_TS, on ? 'an' : 'aus');
    } catch {
      /* egal */
    }
  }

  getUseOutputTimestamps(): boolean {
    return this.useTimestamps;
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

  /** Hängt den Listener direkt an den gewählten MIDIInput (input.onmidimessage). */
  private bindInput(): void {
    const target =
      this.access && this.inputSel ? (this.access.inputs.get(this.inputSel.id) ?? null) : null;
    const usable = target && target.state === 'connected' ? target : null;
    if (usable === this.boundInput && usable?.onmidimessage) return;

    this.unbindInput();
    if (!usable) return;
    usable.onmidimessage = (e) => this.handleMessage(e as MIDIMessageEvent);
    // Manche Implementierungen öffnen den Port erst nach explizitem open().
    usable.open?.().catch(() => undefined);
    this.boundInput = usable;
  }

  private unbindInput(): void {
    if (this.boundInput) this.boundInput.onmidimessage = null;
    this.boundInput = null;
  }

  private handleMessage(e: MIDIMessageEvent): void {
    if (!e.data) return;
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

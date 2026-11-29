/**
 * Nur für die Entwicklung: simuliert ein ES520, wenn die URL `?demo-midi` enthält.
 * In der Konsole: __fakeMidi.press(60, 90), __fakeMidi.release(60), __fakeMidi.pedal(64),
 * __fakeMidi.unplug(), __fakeMidi.plug().
 */
type Listener = ((e: { data: Uint8Array; timeStamp: number }) => void) | null;

class FakePort extends EventTarget {
  state: 'connected' | 'disconnected' = 'connected';
  connection = 'open';
  onmidimessage: Listener = null;
  onstatechange = null;
  constructor(
    public id: string,
    public name: string,
    public type: 'input' | 'output',
    public manufacturer = 'KAWAI',
  ) {
    super();
  }
  open() {
    return Promise.resolve(this);
  }
  close() {
    return Promise.resolve(this);
  }
  send(data: number[], ts?: number) {
    console.debug('[fake-midi] send', data, ts ? `@${ts.toFixed(0)}` : '');
  }
  clear() {}
}

export function installFakeMidi(): void {
  const input = new FakePort('fake-in', 'KAWAI USB MIDI', 'input');
  const output = new FakePort('fake-out', 'KAWAI USB MIDI', 'output');
  const access = {
    inputs: new Map<string, FakePort>([[input.id, input]]),
    outputs: new Map<string, FakePort>([[output.id, output]]),
    onstatechange: null as null | (() => void),
    sysexEnabled: false,
  };
  // Wie ein echter Browser: dasselbe Event geht an addEventListener und onmidimessage.
  const emit = (data: number[]) => {
    const ev = Object.assign(new Event('midimessage'), { data: new Uint8Array(data) });
    input.dispatchEvent(ev);
    input.onmidimessage?.(ev as unknown as { data: Uint8Array; timeStamp: number });
  };

  (navigator as unknown as { requestMIDIAccess: () => Promise<unknown> }).requestMIDIAccess = () =>
    Promise.resolve(access);

  setInterval(() => input.state === 'connected' && emit([0xfe]), 300);

  (window as unknown as Record<string, unknown>).__fakeMidi = {
    press: (note: number, vel = 80) => emit([0x90, note, vel]),
    release: (note: number) => emit([0x90, note, 0]),
    pedal: (v: number) => emit([0xb0, 64, v]),
    unplug: () => {
      input.state = output.state = 'disconnected';
      access.onstatechange?.();
    },
    plug: () => {
      input.state = output.state = 'connected';
      access.onstatechange?.();
    },
  };
}

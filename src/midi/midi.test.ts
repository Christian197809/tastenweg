import { describe, expect, it } from 'vitest';
import { allNotesOff, noteOff, noteOn, parseMidiMessage, toHex } from './parse';
import { cMajorScale, friendlyNoteName, isBlackKey, noteName } from './notes';
import { computeLatency, isReliable, median } from './latency';
import { pickPort } from './webMidiProvider';
import type { MidiPortInfo } from './types';

describe('parseMidiMessage', () => {
  it('erkennt Note On mit Kanal und Velocity', () => {
    expect(parseMidiMessage([0x90, 60, 100], 5)).toEqual({ type: 'noteon', note: 60, velocity: 100, channel: 1, time: 5 });
    expect(parseMidiMessage([0x93, 61, 1], 0)).toMatchObject({ type: 'noteon', channel: 4 });
  });

  it('wertet Note On mit Velocity 0 als Note Off', () => {
    expect(parseMidiMessage([0x90, 60, 0], 1)).toMatchObject({ type: 'noteoff', note: 60 });
  });

  it('erkennt Note Off', () => {
    expect(parseMidiMessage([0x80, 64, 40], 1)).toMatchObject({ type: 'noteoff', note: 64, velocity: 40 });
  });

  it('erkennt das Haltepedal (CC64) inkl. Halbpedal-Werten', () => {
    expect(parseMidiMessage([0xb0, 64, 127], 1)).toMatchObject({ type: 'pedal', value: 127 });
    expect(parseMidiMessage([0xb0, 64, 63], 1)).toMatchObject({ type: 'pedal', value: 63 });
    expect(parseMidiMessage([0xb0, 7, 100], 1)).toMatchObject({ type: 'cc', controller: 7, value: 100 });
  });

  it('ignoriert Active Sensing und Systemnachrichten', () => {
    expect(parseMidiMessage([0xfe], 1)).toBeNull();
    expect(parseMidiMessage([0xf8], 1)).toBeNull();
    expect(parseMidiMessage([], 1)).toBeNull();
    expect(parseMidiMessage([0xc0, 5], 1)).toBeNull();
  });
});

describe('Nachrichten bauen', () => {
  it('baut Note On/Off auf Kanal 1', () => {
    expect(noteOn(60, 80)).toEqual([0x90, 60, 80]);
    expect(noteOff(60)).toEqual([0x80, 60, 0]);
    expect(noteOn(60, 80, 10)).toEqual([0x99, 60, 80]);
  });
  it('schaltet Pedal und alle Noten aus', () => {
    expect(allNotesOff()).toEqual([
      [0xb0, 64, 0],
      [0xb0, 123, 0],
    ]);
  });
  it('formatiert Hex', () => {
    expect(toHex([0x90, 60, 127])).toBe('90 3C 7F');
  });
});

describe('Notennamen', () => {
  it('benutzt deutsche Namen mit H', () => {
    expect(noteName(60)).toBe('C4');
    expect(noteName(71)).toBe('H4');
    expect(noteName(70)).toBe('B4');
    expect(noteName(61)).toBe('Cis4');
    expect(noteName(21)).toBe('A0');
    expect(noteName(108)).toBe('C8');
    expect(friendlyNoteName(60)).toBe('C4 (mittleres C)');
  });
  it('erkennt schwarze Tasten', () => {
    expect([60, 61, 62, 63, 64, 65, 66].map(isBlackKey)).toEqual([false, true, false, true, false, false, true]);
  });
  it('baut die C-Dur-Tonleiter auf und ab', () => {
    expect(cMajorScale(60)).toEqual([60, 62, 64, 65, 67, 69, 71, 72, 71, 69, 67, 65, 64, 62, 60]);
  });
});

describe('Latenz', () => {
  const clicks = [1000, 1500, 2000, 2500, 3000, 3500];

  it('berechnet den Median', () => {
    expect(median([3, 1, 2])).toBe(2);
    expect(median([4, 1, 2, 3])).toBe(2.5);
    expect(Number.isNaN(median([]))).toBe(true);
  });

  it('findet einen gleichmäßigen Versatz', () => {
    const notes = clicks.map((c) => c + 40);
    const r = computeLatency(clicks, notes, 500);
    expect(r.offsetMs).toBe(40);
    expect(r.spreadMs).toBe(0);
    expect(r.hits).toBe(6);
    expect(isReliable(r)).toBe(true);
  });

  it('ist robust gegen Ausreißer und Doppelanschläge', () => {
    const notes = [1030, 1035, 1540, 2045, 2700 /* zu spät, gehört zu 2500 */, 3030, 3550];
    const r = computeLatency(clicks, notes, 500);
    expect(r.hits).toBe(6);
    expect(r.offsetMs).toBeGreaterThanOrEqual(35);
    expect(r.offsetMs).toBeLessThanOrEqual(50);
  });

  it('ordnet negative Versätze (zu früh) zu', () => {
    const r = computeLatency(clicks, clicks.map((c) => c - 30), 500);
    expect(r.offsetMs).toBe(-30);
  });

  it('wertet zu wenige Treffer als unzuverlässig', () => {
    const r = computeLatency(clicks, [1040, 1540], 500);
    expect(r.hits).toBe(2);
    expect(isReliable(r)).toBe(false);
  });
});

describe('pickPort', () => {
  const ports: MidiPortInfo[] = [
    { id: 'a', name: 'IAC-Treiber Bus 1', manufacturer: 'Apple', connected: true },
    { id: 'b', name: 'KAWAI USB MIDI', manufacturer: 'KAWAI', connected: true },
    { id: 'c', name: 'Alt', manufacturer: '', connected: false },
  ];

  it('bevorzugt den gemerkten Port', () => {
    expect(pickPort(ports, { id: 'a', name: 'IAC-Treiber Bus 1' })?.id).toBe('a');
  });
  it('findet den gemerkten Port über den Namen, wenn sich die ID geändert hat', () => {
    expect(pickPort(ports, { id: 'x', name: 'IAC-Treiber Bus 1' })?.id).toBe('a');
  });
  it('wählt sonst automatisch das Kawai', () => {
    expect(pickPort(ports, null)?.id).toBe('b');
    expect(pickPort([{ id: 'e', name: 'ES520', manufacturer: '', connected: true }, ports[0]], null)?.id).toBe('e');
  });
  it('wählt keine getrennten Ports', () => {
    expect(pickPort([ports[2]], { id: 'c', name: 'Alt' })).toBeNull();
  });
});

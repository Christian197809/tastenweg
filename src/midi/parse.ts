import type { MidiEvent } from './types';

export const CC_SUSTAIN = 64;

/**
 * Wandelt eine MIDI-Nachricht in ein Event um. System-Nachrichten
 * (z. B. Active Sensing 0xFE, das das ES520 laufend sendet) ergeben null.
 */
export function parseMidiMessage(data: ArrayLike<number>, time: number): MidiEvent | null {
  if (data.length < 1) return null;
  const status = data[0];
  if (status >= 0xf0 || status < 0x80) return null;
  const kind = status & 0xf0;
  const channel = (status & 0x0f) + 1;
  const d1 = data[1] ?? 0;
  const d2 = data[2] ?? 0;

  switch (kind) {
    case 0x90:
      // Note On mit Velocity 0 ist laut MIDI-Standard ein Note Off.
      if (d2 === 0) return { type: 'noteoff', note: d1, velocity: 0, channel, time };
      return { type: 'noteon', note: d1, velocity: d2, channel, time };
    case 0x80:
      return { type: 'noteoff', note: d1, velocity: d2, channel, time };
    case 0xb0:
      if (d1 === CC_SUSTAIN) return { type: 'pedal', value: d2, channel, time };
      return { type: 'cc', controller: d1, value: d2, channel, time };
    default:
      return null;
  }
}

export function noteOn(note: number, velocity: number, channel = 1): number[] {
  return [0x90 | ((channel - 1) & 0x0f), note & 0x7f, velocity & 0x7f];
}

export function noteOff(note: number, channel = 1): number[] {
  return [0x80 | ((channel - 1) & 0x0f), note & 0x7f, 0];
}

/** CC 123 (All Notes Off) + CC 64 = 0 (Pedal los). */
export function allNotesOff(channel = 1): number[][] {
  const s = 0xb0 | ((channel - 1) & 0x0f);
  return [
    [s, 64, 0],
    [s, 123, 0],
  ];
}

export function toHex(data: ArrayLike<number>): string {
  return Array.from(data, (b) => b.toString(16).toUpperCase().padStart(2, '0')).join(' ');
}

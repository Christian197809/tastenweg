import { describe, expect, it } from 'vitest';
import { midiToSong, MidiFileError, parseMidi } from './midiFile';

/** Kleine MIDI-Datei bauen (für Tests). */
function vlq(n: number): number[] {
  const out = [n & 0x7f];
  while ((n >>= 7)) out.unshift((n & 0x7f) | 0x80);
  return out;
}
function track(events: number[][]): number[] {
  const body = events.flat();
  return [0x4d, 0x54, 0x72, 0x6b, (body.length >>> 24) & 255, (body.length >>> 16) & 255, (body.length >>> 8) & 255, body.length & 255, ...body];
}
function file(tracks: number[][], ppq = 480): Uint8Array {
  const head = [0x4d, 0x54, 0x68, 0x64, 0, 0, 0, 6, 0, tracks.length > 1 ? 1 : 0, 0, tracks.length, (ppq >> 8) & 255, ppq & 255];
  return new Uint8Array([...head, ...tracks.flat()]);
}
const on = (d: number, n: number, v = 80) => [...vlq(d), 0x90, n, v];
const off = (d: number, n: number) => [...vlq(d), 0x80, n, 0];
const endTrack = [0, 0xff, 0x2f, 0];

describe('MIDI-Dateien', () => {
  it('liest Noten, Tempo, Taktart und Running Status', () => {
    const meta = [0, 0xff, 0x51, 3, 0x07, 0xa1, 0x20, 0, 0xff, 0x58, 4, 3, 2, 24, 8]; // 120 BPM, 3/4
    const t = track([meta, on(0, 60), [...vlq(480), 62, 70] /* Running Status: Note On 62 */, off(0, 60), off(480, 62), endTrack]);
    const m = parseMidi(file([t]));
    expect(m.ppq).toBe(480);
    expect(m.timeSig).toEqual({ num: 3, den: 4 });
    expect(m.tempos[0].usPerQuarter).toBe(500000);
    expect(m.tracks[0].events.filter((e) => e.type === 'on').map((e) => e.note)).toEqual([60, 62]);
  });

  it('macht daraus ein Übungsstück mit zwei Händen', () => {
    const rh = track([on(0, 72), off(480, 72), on(0, 74), off(480, 74), endTrack]);
    const lh = track([on(0, 48), off(960, 48), endTrack]);
    const song = midiToSong(parseMidi(file([rh, lh])), 'Test', 'midi-1');
    expect(song.right.map((x) => [x.note, x.beat, x.duration])).toEqual([
      [72, 0, 1],
      [74, 1, 1],
    ]);
    expect(song.left).toEqual([{ note: 48, beat: 0, duration: 2, hand: 'links', dyn: undefined }]);
    expect(song.bpm).toBe(120);
    expect(song.beatsPerBar).toBe(4);
  });

  it('teilt eine einzige Spur nach Tonhöhe', () => {
    const t = track([on(0, 48), on(0, 67), off(480, 48), off(0, 67), endTrack]);
    const song = midiToSong(parseMidi(file([t])), 'Einspurig', 'midi-2');
    expect(song.right.map((x) => x.note)).toEqual([67]);
    expect(song.left.map((x) => x.note)).toEqual([48]);
  });

  it('meldet kaputte Dateien verständlich', () => {
    expect(() => parseMidi(new Uint8Array([1, 2, 3, 4]))).toThrow(MidiFileError);
    expect(() => midiToSong(parseMidi(file([track([endTrack])])), 'Leer', 'x')).toThrow('keine Noten');
  });
});

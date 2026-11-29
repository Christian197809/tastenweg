import type { RhythmNote, Song } from '../content/types';

/**
 * Standard-MIDI-Dateien (.mid) lesen und in ein Übungsstück umwandeln.
 * Unterstützt Format 0 und 1 mit Viertel-basierter Auflösung (PPQ).
 */

export interface MidiNoteEvent {
  tick: number;
  type: 'on' | 'off';
  note: number;
  velocity: number;
  channel: number;
}

export interface ParsedMidi {
  ppq: number;
  tracks: { name: string; events: MidiNoteEvent[] }[];
  tempos: { tick: number; usPerQuarter: number }[];
  timeSig: { num: number; den: number } | null;
}

export class MidiFileError extends Error {}

export function parseMidi(data: Uint8Array): ParsedMidi {
  let p = 0;
  const u8 = () => {
    if (p >= data.length) throw new MidiFileError('Datei ist unvollständig.');
    return data[p++];
  };
  const u16 = () => (u8() << 8) | u8();
  const u32 = () => ((u8() << 24) >>> 0) + (u8() << 16) + (u8() << 8) + u8();
  const str = (n: number) => {
    let s = '';
    for (let i = 0; i < n; i++) s += String.fromCharCode(u8());
    return s;
  };
  const vlq = () => {
    let v = 0;
    for (let i = 0; i < 4; i++) {
      const b = u8();
      v = (v << 7) | (b & 0x7f);
      if (!(b & 0x80)) return v;
    }
    return v;
  };

  if (str(4) !== 'MThd') throw new MidiFileError('Das ist keine MIDI-Datei.');
  const hlen = u32();
  const format = u16();
  const ntrks = u16();
  const division = u16();
  p += hlen - 6;
  if (format > 1) throw new MidiFileError('MIDI-Format 2 wird nicht unterstützt.');
  if (division & 0x8000) throw new MidiFileError('SMPTE-Zeitbasis wird nicht unterstützt.');

  const out: ParsedMidi = { ppq: division, tracks: [], tempos: [], timeSig: null };
  for (let t = 0; t < ntrks && p < data.length; t++) {
    const id = str(4);
    const len = u32();
    const end = p + len;
    if (id !== 'MTrk') {
      p = end;
      continue;
    }
    let tick = 0;
    let status = 0;
    let name = '';
    const events: MidiNoteEvent[] = [];
    while (p < end) {
      tick += vlq();
      let b = u8();
      if (b === 0xff) {
        const type = u8();
        const l = vlq();
        if (type === 0x51 && l === 3) out.tempos.push({ tick, usPerQuarter: (u8() << 16) | (u8() << 8) | u8() });
        else if (type === 0x58 && l >= 2) {
          const num = u8();
          const den = 2 ** u8();
          p += l - 2;
          if (!out.timeSig) out.timeSig = { num, den };
        } else if (type === 0x03) name = str(l);
        else p += l;
        continue;
      }
      if (b === 0xf0 || b === 0xf7) {
        p += vlq();
        continue;
      }
      if (b < 0x80) {
        // Running Status: Datenbyte gehört zur letzten Statusmeldung
        p--;
        b = status;
      } else status = b;
      const kind = b & 0xf0;
      const ch = (b & 0x0f) + 1;
      if (kind === 0x80 || kind === 0x90) {
        const note = u8();
        const vel = u8();
        events.push({ tick, type: kind === 0x90 && vel > 0 ? 'on' : 'off', note, velocity: vel, channel: ch });
      } else if (kind === 0xc0 || kind === 0xd0) p += 1;
      else p += 2;
    }
    p = end;
    out.tracks.push({ name, events });
  }
  return out;
}

interface RawNote {
  start: number;
  end: number;
  note: number;
  velocity: number;
  track: number;
}

function collectNotes(m: ParsedMidi): RawNote[] {
  const out: RawNote[] = [];
  m.tracks.forEach((tr, ti) => {
    const open = new Map<string, { tick: number; vel: number }[]>();
    for (const e of tr.events) {
      const k = `${e.channel}:${e.note}`;
      if (e.type === 'on') {
        const l = open.get(k) ?? [];
        l.push({ tick: e.tick, vel: e.velocity });
        open.set(k, l);
      } else {
        const s = open.get(k)?.shift();
        if (s) out.push({ start: s.tick, end: e.tick, note: e.note, velocity: s.vel, track: ti });
      }
    }
  });
  return out.sort((a, b) => a.start - b.start || a.note - b.note);
}

const q = (x: number, grid: number) => Math.round(x / grid) * grid;

/** MIDI-Datei → Übungsstück: Hände trennen, auf Sechzehntel runden, auf 64 Takte begrenzen. */
export function midiToSong(m: ParsedMidi, title: string, id: string): Song {
  const raw = collectNotes(m);
  if (!raw.length) throw new MidiFileError('In der Datei sind keine Noten.');
  const ts = m.timeSig;
  const bpb = ts && ts.den === 4 && ts.num >= 2 && ts.num <= 6 ? ts.num : ts && ts.den === 8 && ts.num % 3 === 0 ? ts.num / 3 : 4;
  const bpm = Math.round(60_000_000 / (m.tempos[0]?.usPerQuarter ?? 500_000));
  const first = Math.min(...raw.map((r) => r.start));
  const firstBeat = Math.floor(first / m.ppq / bpb) * bpb; // Stille vorne bis zum Takt abschneiden
  const maxBeats = 64 * bpb;

  // Hände: zwei oder mehr Spuren → höhere Spur rechts; sonst nach Tonhöhe
  const tracksWithNotes = [...new Set(raw.map((r) => r.track))];
  let isRight: (r: RawNote) => boolean;
  if (tracksWithNotes.length >= 2) {
    const avg = (t: number) => {
      const ns = raw.filter((r) => r.track === t);
      return ns.reduce((s, r) => s + r.note, 0) / ns.length;
    };
    const top = tracksWithNotes.reduce((a, b) => (avg(a) >= avg(b) ? a : b));
    isRight = (r) => r.track === top;
  } else isRight = (r) => r.note >= 60;

  const toRhythm = (r: RawNote): RhythmNote | null => {
    const beat = q(r.start / m.ppq - firstBeat, 0.25);
    if (beat >= maxBeats) return null;
    const duration = Math.max(0.25, q((r.end - r.start) / m.ppq, 0.25));
    return { note: r.note, beat, duration: Math.min(duration, maxBeats - beat), hand: isRight(r) ? 'rechts' : 'links', dyn: undefined };
  };
  const notes = raw.map(toRhythm).filter((x): x is RhythmNote => !!x);
  const right = notes.filter((x) => x.hand === 'rechts');
  const left = notes.filter((x) => x.hand === 'links');
  const end = Math.ceil(Math.max(...notes.map((x) => x.beat + x.duration)) / bpb) * bpb;
  const sections = [];
  for (let s = 0; s < end; s += 8 * bpb) sections.push({ name: `Takte ${s / bpb + 1}–${Math.min(end, s + 8 * bpb) / bpb}`, from: s, to: Math.min(end, s + 8 * bpb) });
  // Beide Hände sollen gleich lang sein (für Begleitung): leere Hand bekommt nichts
  return {
    id,
    title,
    origin: 'Eigene MIDI-Datei',
    bpm: Math.max(30, Math.min(200, bpm)),
    beatsPerBar: bpb,
    right: right.length ? right : left,
    left: right.length ? left : [],
    sections: sections.length > 1 ? sections : [{ name: 'Ganzes Stück', from: 0, to: end }],
    level: 4,
    category: 'Eigene',
  };
}

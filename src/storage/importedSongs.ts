import { createStore, isObject } from './store';
import type { RhythmNote, Song } from '../content/types';

/** Eigene Stücke aus MIDI-Dateien – gemeinsam für alle Benutzer dieses Geräts. */

const MAX_IMPORTED = 20;

function normNotes(raw: unknown, hand: 'rechts' | 'links'): RhythmNote[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(isObject)
    .filter((x) => typeof x.note === 'number' && typeof x.beat === 'number' && typeof x.duration === 'number')
    .map((x) => ({
      note: x.note as number,
      beat: x.beat as number,
      duration: x.duration as number,
      hand,
      finger: typeof x.finger === 'number' ? (x.finger as RhythmNote['finger']) : undefined,
    }));
}

export function normalizeImported(raw: unknown): Song[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(isObject)
    .filter((s) => typeof s.id === 'string' && typeof s.title === 'string')
    .slice(0, MAX_IMPORTED)
    .map((s) => {
      const right = normNotes(s.right, 'rechts');
      const left = normNotes(s.left, 'links');
      const end = Math.max(1, ...[...right, ...left].map((x) => x.beat + x.duration));
      const bpb = typeof s.beatsPerBar === 'number' && s.beatsPerBar >= 2 && s.beatsPerBar <= 6 ? s.beatsPerBar : 4;
      const sections = Array.isArray(s.sections)
        ? s.sections.filter(isObject).map((x) => ({ name: String(x.name), from: Number(x.from) || 0, to: Number(x.to) || end }))
        : [{ name: 'Ganzes Stück', from: 0, to: end }];
      const src = isObject(s.source) ? s.source : null;
      const keys = ['C', 'G', 'D', 'F', 'Bb', 'Am', 'Em', 'Dm'];
      return {
        id: s.id as string,
        title: (s.title as string).slice(0, 60),
        origin: typeof s.origin === 'string' ? s.origin : 'Eigene MIDI-Datei',
        key: typeof s.key === 'string' && keys.includes(s.key) ? (s.key as Song['key']) : undefined,
        pickup: typeof s.pickup === 'number' ? s.pickup : undefined,
        chords: Array.isArray(s.chords) ? s.chords.map(String) : undefined,
        source: src ? { melody: String(src.melody ?? ''), chords: String(src.chords ?? ''), fingers: String(src.fingers ?? '') } : undefined,
        bpm: typeof s.bpm === 'number' ? s.bpm : 90,
        beatsPerBar: bpb,
        right,
        left,
        sections,
        level: typeof s.level === 'number' ? s.level : 4,
        category: 'Eigene' as const,
      };
    })
    .filter((s) => s.right.length > 0);
}

export const importedSongsStore = createStore<Song[]>('imported-songs', () => [], normalizeImported);

export function addImportedSong(s: Song): void {
  importedSongsStore.set((list) => [s, ...list.filter((x) => x.id !== s.id)].slice(0, MAX_IMPORTED));
}

export function deleteImportedSong(id: string): void {
  importedSongsStore.set((list) => list.filter((x) => x.id !== id));
}

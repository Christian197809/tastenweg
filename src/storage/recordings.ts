import { createStore, isObject } from './store';
import type { RecEvent, Recording, RollNote } from '../engine/recording';

const MAX_RECORDINGS = 30;

function normEvent(e: unknown): RecEvent | null {
  if (!isObject(e) || typeof e.t !== 'number') return null;
  if (e.type === 'on' && typeof e.note === 'number') return { t: e.t, type: 'on', note: e.note, velocity: typeof e.velocity === 'number' ? e.velocity : 80 };
  if (e.type === 'off' && typeof e.note === 'number') return { t: e.t, type: 'off', note: e.note };
  if (e.type === 'pedal' && typeof e.value === 'number') return { t: e.t, type: 'pedal', value: e.value };
  return null;
}

function normRoll(x: unknown): RollNote | null {
  if (!isObject(x) || typeof x.note !== 'number' || typeof x.time !== 'number' || typeof x.duration !== 'number') return null;
  return { note: x.note, time: x.time, duration: x.duration };
}

export function normalizeRecordings(raw: unknown): Recording[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(isObject)
    .map((r) => ({
      id: String(r.id ?? crypto.randomUUID?.() ?? Date.now()),
      title: typeof r.title === 'string' ? r.title : 'Aufnahme',
      createdAt: typeof r.createdAt === 'string' ? r.createdAt : new Date().toISOString(),
      durationMs: typeof r.durationMs === 'number' ? r.durationMs : 0,
      events: Array.isArray(r.events) ? (r.events.map(normEvent).filter(Boolean) as RecEvent[]) : [],
      source: typeof r.source === 'string' ? r.source : undefined,
      template: Array.isArray(r.template) ? (r.template.map(normRoll).filter(Boolean) as RollNote[]) : undefined,
    }))
    .slice(0, MAX_RECORDINGS);
}

/** Aufnahmen liegen getrennt vom Fortschritt (können groß werden). */
export const recordingsStore = createStore<Recording[]>('recordings', () => [], normalizeRecordings);

export function newId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function addRecording(r: Recording): void {
  recordingsStore.set((list) => [r, ...list].slice(0, MAX_RECORDINGS));
}

export function deleteRecording(id: string): void {
  recordingsStore.set((list) => list.filter((r) => r.id !== id));
}

export function renameRecording(id: string, title: string): void {
  recordingsStore.set((list) => list.map((r) => (r.id === id ? { ...r, title } : r)));
}

export function defaultTitle(prefix = 'Aufnahme', d = new Date()): string {
  return `${prefix} ${d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' })}, ${d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })}`;
}

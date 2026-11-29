import { useEffect, useState } from 'preact/hooks';
import { getMidi } from '../midi';
import { pressNote, releaseNote } from '../audio/output';
import { settingsStore } from '../storage/settings';

/**
 * Führt alle Eingaben zusammen: Klavier (MIDI), Bildschirm-Klaviatur und
 * PC-Tastatur. Steuertasten am Klavier (z. B. tiefstes A/H/C) werden zu Aktionen.
 */

export type InputSource = 'klavier' | 'bildschirm' | 'tastatur';
export type ControlAction = 'repeat' | 'next' | 'pause';

export interface NoteInput {
  type: 'noteon' | 'noteoff';
  note: number;
  velocity: number;
  /** Zeit in performance.now()-ms, bereits um die Systemlatenz korrigiert. */
  time: number;
  source: InputSource;
}

const noteCbs = new Set<(e: NoteInput) => void>();
const actionCbs = new Set<(a: ControlAction) => void>();
const pedalCbs = new Set<(value: number, time: number) => void>();
const activeCbs = new Set<() => void>();
/** Steuertasten-Lernmodus: nächste Klaviertaste geht hierhin statt an die App. */
let captureNext: ((note: number) => void) | null = null;

const active = new Map<number, number>();
let started = false;

function emitNote(e: NoteInput) {
  if (e.type === 'noteon') active.set(e.note, e.velocity);
  else active.delete(e.note);
  activeCbs.forEach((cb) => cb());
  noteCbs.forEach((cb) => cb(e));
}

/** Noten, die die aktuelle Aufgabe selbst verlangt (z. B. „alle Cs“ inkl. tiefstem C). */
let claimFilter: (note: number) => boolean = () => false;

export function setClaimedNotes(fn: ((note: number) => boolean) | null): void {
  claimFilter = fn ?? (() => false);
}

function controlActionFor(note: number): ControlAction | null {
  const s = settingsStore.get();
  if (!s.controlKeysEnabled || claimFilter(note)) return null;
  if (note === s.controlKeys.repeat) return 'repeat';
  if (note === s.controlKeys.next) return 'next';
  if (note === s.controlKeys.pause) return 'pause';
  return null;
}

export function triggerAction(a: ControlAction) {
  actionCbs.forEach((cb) => cb(a));
}

/** Startet das Zusammenführen (einmal beim App-Start). */
export function startInputBus(): void {
  if (started) return;
  started = true;
  const midi = getMidi();
  midi.onEvent((e) => {
    if (e.type === 'pedal') {
      const t = e.time - settingsStore.get().latencyMs;
      pedalCbs.forEach((cb) => cb(e.value, t));
      return;
    }
    if (e.type !== 'noteon' && e.type !== 'noteoff') return;
    if (e.type === 'noteon' && captureNext) {
      const cb = captureNext;
      captureNext = null;
      cb(e.note);
      return;
    }
    const action = controlActionFor(e.note);
    if (action) {
      if (e.type === 'noteon') triggerAction(action);
      return;
    }
    const latency = settingsStore.get().latencyMs;
    emitNote({ type: e.type, note: e.note, velocity: e.velocity, time: e.time - latency, source: 'klavier' });
  });
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', releaseAllComputerKeys);
}

// -----------------------------------------------------------------------------
// Bildschirm-Klaviatur

export function screenPress(note: number, velocity = 80) {
  if (active.has(note)) return;
  pressNote(note, velocity);
  emitNote({ type: 'noteon', note, velocity, time: performance.now(), source: 'bildschirm' });
}

export function screenRelease(note: number) {
  if (!active.has(note)) return;
  releaseNote(note);
  emitNote({ type: 'noteoff', note, velocity: 0, time: performance.now(), source: 'bildschirm' });
}

// -----------------------------------------------------------------------------
// PC-Tastatur: untere Buchstabenreihe = weiße Tasten ab C4, obere = schwarze

const KEY_OFFSETS: Record<string, number> = {
  KeyA: 0, KeyW: 1, KeyS: 2, KeyE: 3, KeyD: 4, KeyF: 5, KeyT: 6, KeyG: 7,
  KeyY: 8, KeyH: 9, KeyU: 10, KeyJ: 11, KeyK: 12, KeyO: 13, KeyL: 14, KeyP: 15, Semicolon: 16,
};
let keyboardOctaveBase = 60;
const heldKeys = new Map<string, number>();

function isTyping(e: KeyboardEvent): boolean {
  const t = e.target as HTMLElement | null;
  return !!t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
}

function onKeyDown(e: KeyboardEvent) {
  if (isTyping(e) || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.code === 'Space' && !(e.target instanceof HTMLButtonElement)) {
    e.preventDefault();
    if (!e.repeat) triggerAction('next');
    return;
  }
  if (e.code === 'Backspace') {
    e.preventDefault();
    if (!e.repeat) triggerAction('repeat');
    return;
  }
  if (e.code === 'Escape') {
    if (!e.repeat) triggerAction('pause');
    return;
  }
  if (e.code === 'KeyZ' || e.code === 'KeyX') {
    keyboardOctaveBase = Math.max(24, Math.min(96, keyboardOctaveBase + (e.code === 'KeyZ' ? -12 : 12)));
    return;
  }
  const off = KEY_OFFSETS[e.code];
  if (off === undefined || e.repeat || heldKeys.has(e.code)) return;
  const note = keyboardOctaveBase + off;
  heldKeys.set(e.code, note);
  if (active.has(note)) return;
  pressNote(note, 80);
  emitNote({ type: 'noteon', note, velocity: 80, time: e.timeStamp || performance.now(), source: 'tastatur' });
}

function onKeyUp(e: KeyboardEvent) {
  const note = heldKeys.get(e.code);
  if (note === undefined) return;
  heldKeys.delete(e.code);
  releaseNote(note);
  emitNote({ type: 'noteoff', note, velocity: 0, time: performance.now(), source: 'tastatur' });
}

function releaseAllComputerKeys() {
  for (const code of [...heldKeys.keys()]) onKeyUp(new KeyboardEvent('keyup', { code }));
}

// -----------------------------------------------------------------------------
// Abonnieren

export function onNote(cb: (e: NoteInput) => void): () => void {
  noteCbs.add(cb);
  return () => noteCbs.delete(cb);
}

export function onAction(cb: (a: ControlAction) => void): () => void {
  actionCbs.add(cb);
  return () => actionCbs.delete(cb);
}

export function onPedal(cb: (value: number, time: number) => void): () => void {
  pedalCbs.add(cb);
  return () => pedalCbs.delete(cb);
}

/** Wartet auf die nächste Klaviertaste (zum Festlegen von Steuertasten). */
export function captureNextKey(): Promise<number> {
  return new Promise((resolve) => {
    captureNext = resolve;
  });
}

export function cancelCapture(): void {
  captureNext = null;
}

/** Aktuell gedrückte Tasten (alle Quellen). */
export function useActiveNotes(): Map<number, number> {
  const [snap, setSnap] = useState(() => new Map(active));
  useEffect(() => {
    const cb = () => setSnap(new Map(active));
    activeCbs.add(cb);
    return () => activeCbs.delete(cb);
  }, []);
  return snap;
}

export function useControlAction(cb: (a: ControlAction) => void, deps: unknown[]): void {
  useEffect(() => onAction(cb), deps);
}

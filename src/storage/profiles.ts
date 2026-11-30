import { kvDelete, kvGet, kvSet } from './db';
import { createStore, isObject } from './store';
import { progressStore } from './progress';
import { recordingsStore } from './recordings';
import { defaultSettings, normalizeSettings, settingsStore, type Settings } from './settings';

/**
 * Benutzerprofile (bis zu 3). Pro Profil getrennt gespeichert: Fortschritt
 * (inkl. Tagesübung und Statistik), Aufnahmen und persönliche Einstellungen.
 * Gemeinsam für das Gerät: Klavier-Verbindung, Latenz, Klangausgabe, Steuertasten.
 */

export const MAX_PROFILES = 3;

export interface Profile {
  id: string;
  name: string;
  /** Farbe des Avatars: Index in --chart-1 … --chart-5. */
  color: number;
}

export interface ProfilesState {
  list: Profile[];
  activeId: string | null;
  /** Gemeinsames Wochenziel der Familie in Minuten (0 = aus). */
  weeklyGoal?: number;
}

/** Einstellungen, die jeder Benutzer für sich hat. */
export const PERSONAL_KEYS = ['dynamics', 'showFingers', 'showAllNames', 'showFallingNotes', 'notationView'] as const;
type PersonalKey = (typeof PERSONAL_KEYS)[number];
export type PersonalSettings = Pick<Settings, PersonalKey>;

export function pickPersonal(s: Settings): PersonalSettings {
  return Object.fromEntries(PERSONAL_KEYS.map((k) => [k, s[k]])) as PersonalSettings;
}

function normalizePersonal(raw: unknown): PersonalSettings {
  return pickPersonal(normalizeSettings(isObject(raw) ? raw : {}));
}

export function normalizeProfiles(raw: unknown): ProfilesState {
  if (!isObject(raw) || !Array.isArray(raw.list)) return { list: [], activeId: null };
  const list = raw.list
    .filter(isObject)
    .filter((p) => typeof p.id === 'string' && typeof p.name === 'string')
    .slice(0, MAX_PROFILES)
    .map((p, i) => ({ id: p.id as string, name: (p.name as string).slice(0, 24), color: typeof p.color === 'number' ? p.color : i }));
  const activeId = typeof raw.activeId === 'string' && list.some((p) => p.id === raw.activeId) ? raw.activeId : (list[0]?.id ?? null);
  return { list, activeId, weeklyGoal: typeof raw.weeklyGoal === 'number' ? Math.max(0, Math.round(raw.weeklyGoal)) : 0 };
}

export const profilesStore = createStore<ProfilesState>('profiles', () => ({ list: [], activeId: null }), normalizeProfiles);
const personalStore = createStore<PersonalSettings>('prefs:-', () => pickPersonal(defaultSettings()), normalizePersonal);

export const progressKey = (id: string) => `progress:${id}`;
export const recordingsKey = (id: string) => `recordings:${id}`;
export const prefsKey = (id: string) => `prefs:${id}`;

/** Schlüssel für Kleinkram in localStorage, je Profil getrennt. */
export function profileLocalKey(base: string): string {
  const id = profilesStore.get().activeId;
  return id ? `${base}:${id}` : base;
}

const COLORS = [0, 1, 3, 4, 2];
export function freeColor(list: Profile[]): number {
  return COLORS.find((c) => !list.some((p) => p.color === c)) ?? 0;
}

export function newProfileId(): string {
  return `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

let bridgeActive = false;

/** Persönliche Felder aus settingsStore laufend ins aktive Profil schreiben. */
function startBridge() {
  if (bridgeActive) return;
  bridgeActive = true;
  settingsStore.subscribe((s) => {
    if (!profilesStore.get().activeId) return;
    const mine = pickPersonal(s);
    const cur = personalStore.get();
    if (JSON.stringify(mine) !== JSON.stringify(cur)) personalStore.set(mine);
  });
}

/** Profil aktivieren: dessen Fortschritt, Aufnahmen und Einstellungen laden. */
export async function activateProfile(id: string): Promise<void> {
  profilesStore.set((s) => ({ ...s, activeId: id }));
  await Promise.all([progressStore.setKey(progressKey(id)), recordingsStore.setKey(recordingsKey(id)), personalStore.setKey(prefsKey(id))]);
  const personal = personalStore.get();
  settingsStore.set((s) => ({ ...s, ...personal }));
}

/**
 * Beim Start: Profile laden. Gibt es noch keine, wird aus den bisherigen
 * Daten (Version 1.0) das erste Profil.
 */
export async function initProfiles(): Promise<void> {
  await profilesStore.load();
  let state = profilesStore.get();
  if (!state.list.length) {
    const id = newProfileId();
    const [oldProgress, oldRecordings] = await Promise.all([kvGet<unknown>('progress'), kvGet<unknown>('recordings')]);
    if (oldProgress !== undefined) await kvSet(progressKey(id), oldProgress);
    if (oldRecordings !== undefined) await kvSet(recordingsKey(id), oldRecordings);
    await kvSet(prefsKey(id), pickPersonal(settingsStore.get()));
    try {
      const best = localStorage.getItem('tw-trainer-best');
      if (best) localStorage.setItem(`tw-trainer-best:${id}`, best);
    } catch {
      /* egal */
    }
    state = { list: [{ id, name: 'Benutzer 1', color: 0 }], activeId: id, weeklyGoal: 0 };
    profilesStore.set(state);
  }
  await activateProfile(state.activeId ?? state.list[0].id);
  startBridge();
}

export async function addProfile(name: string): Promise<Profile | null> {
  const list = profilesStore.get().list;
  if (list.length >= MAX_PROFILES) return null;
  const p: Profile = { id: newProfileId(), name: name.trim().slice(0, 24) || `Benutzer ${list.length + 1}`, color: freeColor(list) };
  // Neues Profil startet mit Standard-Anzeige und ohne Kalibrierung
  await kvSet(prefsKey(p.id), pickPersonal(defaultSettings()));
  profilesStore.set((s) => ({ ...s, list: [...s.list, p] }));
  return p;
}

export function renameProfile(id: string, name: string): void {
  const n = name.trim().slice(0, 24);
  if (!n) return;
  profilesStore.set((s) => ({ ...s, list: s.list.map((p) => (p.id === id ? { ...p, name: n } : p)) }));
}

/** Profil samt Fortschritt und Aufnahmen löschen (nicht das letzte). */
export async function deleteProfile(id: string): Promise<void> {
  const s = profilesStore.get();
  if (s.list.length <= 1) return;
  const rest = s.list.filter((p) => p.id !== id);
  profilesStore.set({ ...s, list: rest, activeId: s.activeId === id ? rest[0].id : s.activeId });
  await Promise.all([kvDelete(progressKey(id)), kvDelete(recordingsKey(id)), kvDelete(prefsKey(id))]);
  try {
    localStorage.removeItem(`tw-trainer-best:${id}`);
  } catch {
    /* egal */
  }
  if (s.activeId === id) await activateProfile(rest[0].id);
}

export function activeProfile(): Profile | null {
  const s = profilesStore.get();
  return s.list.find((p) => p.id === s.activeId) ?? null;
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? '?') + (parts[1]?.[0] ?? '')).toUpperCase();
}

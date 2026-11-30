import { normalizeProgress, type LessonProgress, type Progress } from '../storage/progress';
import { normalizeProfiles, type ProfilesState } from '../storage/profiles';
import type { Song } from '../content/types';

/**
 * Zusammenführen von zwei Ständen (dieses Gerät ↔ Gist).
 * Grundsatz: Erreichtes geht nie verloren (Sterne, Bestwerte, Stufen = Maximum),
 * Übungszeit je Tag = Maximum (so wird nichts doppelt gezählt),
 * veränderliche Größen (Fehlerstatistik, Knackpunkte) kommen vom neueren Stand.
 */

export interface ProfileData {
  progress: Progress;
  prefs: unknown;
  /** Zeitpunkt der letzten Änderung (ISO). */
  savedAt: string;
}

export interface SyncPayload {
  app: 'tastenweg-sync';
  format: 1;
  savedAt: string;
  profiles: ProfilesState;
  data: Record<string, ProfileData>;
  songs: Song[];
}

const maxRec = (a: Record<string, number>, b: Record<string, number>) => {
  const out = { ...a };
  for (const [k, v] of Object.entries(b)) out[k] = Math.max(out[k] ?? 0, v);
  return out;
};

function mergeLesson(a: LessonProgress | undefined, b: LessonProgress | undefined): LessonProgress {
  if (!a) return b!;
  if (!b) return a;
  const newer = a.lastPlayed >= b.lastPlayed ? a : b;
  return {
    stars: Math.max(a.stars, b.stars),
    bestAccuracy: Math.max(a.bestAccuracy, b.bestAccuracy),
    attempts: Math.max(a.attempts, b.attempts),
    lastPlayed: newer.lastPlayed,
    interval: newer.interval,
    due: newer.due,
    lastStars: newer.lastStars,
  };
}

export function mergeProgress(local: Progress, remote: Progress, remoteIsNewer: boolean): Progress {
  const newer = remoteIsNewer ? remote : local;
  const lessons: Record<string, LessonProgress> = {};
  for (const id of new Set([...Object.keys(local.lessons), ...Object.keys(remote.lessons)])) lessons[id] = mergeLesson(local.lessons[id], remote.lessons[id]);
  const songReview = { ...remote.songReview, ...local.songReview };
  for (const [k, v] of Object.entries(remote.songReview)) {
    const l = local.songReview[k];
    if (!l || v.due > l.due) songReview[k] = v;
  }
  return {
    lessons,
    practice: maxRec(local.practice, remote.practice),
    noteMistakes: newer.noteMistakes,
    songs: maxRec(local.songs, remote.songs),
    // Tagesübung bleibt auf jedem Gerät eigen (wird täglich neu erstellt)
    daily: local.daily,
    songBars: { ...remote.songBars, ...local.songBars, ...newer.songBars },
    songStage: maxRec(local.songStage, remote.songStage),
    songReview,
    transitions: newer.transitions,
  };
}

export function mergeProfiles(local: ProfilesState, remote: ProfilesState, remoteIsNewer: boolean): ProfilesState {
  const byId = new Map(local.list.map((p) => [p.id, p]));
  for (const p of remote.list) {
    const l = byId.get(p.id);
    byId.set(p.id, l && !remoteIsNewer ? l : p);
  }
  const list = [...byId.values()].slice(0, 3);
  return normalizeProfiles({
    list,
    activeId: local.activeId,
    weeklyGoal: remoteIsNewer ? (remote.weeklyGoal ?? local.weeklyGoal) : (local.weeklyGoal ?? remote.weeklyGoal),
  });
}

export function mergeSongs(local: Song[], remote: Song[]): Song[] {
  const byId = new Map(remote.map((s) => [s.id, s]));
  for (const s of local) byId.set(s.id, s);
  return [...byId.values()].slice(0, 20);
}

/** Gesamten Stand zusammenführen. */
export function mergePayload(local: SyncPayload, remote: SyncPayload | null): SyncPayload {
  if (!remote) return local;
  const remoteIsNewer = remote.savedAt > local.savedAt;
  const profiles = mergeProfiles(local.profiles, remote.profiles, remoteIsNewer);
  const data: Record<string, ProfileData> = {};
  for (const p of profiles.list) {
    const l = local.data[p.id];
    const r = remote.data[p.id];
    if (l && r) {
      const rNewer = r.savedAt > l.savedAt;
      data[p.id] = {
        progress: mergeProgress(normalizeProgress(l.progress), normalizeProgress(r.progress), rNewer),
        prefs: rNewer ? r.prefs : l.prefs,
        savedAt: rNewer ? r.savedAt : l.savedAt,
      };
    } else data[p.id] = (l ?? r)!;
  }
  return {
    app: 'tastenweg-sync',
    format: 1,
    savedAt: remoteIsNewer ? remote.savedAt : local.savedAt,
    profiles,
    data,
    songs: mergeSongs(local.songs, remote.songs),
  };
}

export function parsePayload(text: string): SyncPayload | null {
  try {
    const raw = JSON.parse(text);
    if (raw?.app !== 'tastenweg-sync' || raw.format !== 1) return null;
    return raw as SyncPayload;
  } catch {
    return null;
  }
}

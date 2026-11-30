import { kvGet, kvSet } from '../storage/db';
import { createStore, isObject } from '../storage/store';
import { normalizeProgress, progressStore, type Progress } from '../storage/progress';
import { activateProfile, prefsKey, profilesStore, progressKey } from '../storage/profiles';
import { importedSongsStore } from '../storage/importedSongs';
import { settingsStore } from '../storage/settings';
import { createGist, findGist, GistError, readGist, whoAmI, writeGist } from './gist';
import { mergePayload, parsePayload, type ProfileData, type SyncPayload } from './merge';

/**
 * Abgleich über einen privaten GitHub-Gist. Das Token bleibt nur auf diesem
 * Gerät (IndexedDB) und wird nur an api.github.com geschickt.
 */

export interface SyncState {
  token: string | null;
  login: string | null;
  gistId: string | null;
  lastSync: string | null;
  lastError: string | null;
  /** Letzte lokale Änderung je Benutzer (ISO). */
  changed: Record<string, string>;
  profilesChanged: string | null;
}

function normalizeSync(raw: unknown): SyncState {
  const r = isObject(raw) ? raw : {};
  const str = (x: unknown) => (typeof x === 'string' && x ? x : null);
  return {
    token: str(r.token),
    login: str(r.login),
    gistId: str(r.gistId),
    lastSync: str(r.lastSync),
    lastError: str(r.lastError),
    changed: isObject(r.changed) ? (Object.fromEntries(Object.entries(r.changed).filter(([, v]) => typeof v === 'string')) as Record<string, string>) : {},
    profilesChanged: str(r.profilesChanged),
  };
}

export const syncStore = createStore<SyncState>('sync', () => normalizeSync({}), normalizeSync);

let applying = false;
let running: Promise<void> | null = null;
const EPOCH = '1970-01-01T00:00:00.000Z';

/** Lokale Änderungen mit Zeitstempel versehen (nicht, während ein Abgleich schreibt). */
export function startChangeTracking(): void {
  const mark = () => {
    if (applying) return;
    const id = profilesStore.get().activeId;
    if (!id) return;
    syncStore.set((s) => ({ ...s, changed: { ...s.changed, [id]: new Date().toISOString() } }));
  };
  progressStore.subscribe(mark);
  settingsStore.subscribe(mark);
  importedSongsStore.subscribe(mark);
  profilesStore.subscribe(() => {
    if (!applying) syncStore.set((s) => ({ ...s, profilesChanged: new Date().toISOString() }));
  });
}

async function localPayload(): Promise<SyncPayload> {
  const st = syncStore.get();
  const profiles = profilesStore.get();
  const data: Record<string, ProfileData> = {};
  for (const p of profiles.list) {
    const progress: Progress =
      p.id === profiles.activeId ? progressStore.get() : normalizeProgress(await kvGet(progressKey(p.id)));
    data[p.id] = { progress: { ...progress, daily: null }, prefs: (await kvGet(prefsKey(p.id))) ?? {}, savedAt: st.changed[p.id] ?? EPOCH };
  }
  const times = [st.profilesChanged ?? EPOCH, ...Object.values(st.changed)];
  return {
    app: 'tastenweg-sync',
    format: 1,
    savedAt: times.sort().reverse()[0] ?? EPOCH,
    profiles: { ...profiles },
    data,
    songs: importedSongsStore.get(),
  };
}

async function applyPayload(m: SyncPayload): Promise<void> {
  applying = true;
  try {
    const active = profilesStore.get().activeId;
    for (const [id, d] of Object.entries(m.data)) {
      const keepDaily = id === active ? progressStore.get().daily : normalizeProgress(await kvGet(progressKey(id))).daily;
      await kvSet(progressKey(id), { ...d.progress, daily: keepDaily });
      await kvSet(prefsKey(id), d.prefs);
    }
    profilesStore.set({ ...m.profiles, activeId: m.profiles.list.some((p) => p.id === active) ? active : (m.profiles.list[0]?.id ?? null) });
    importedSongsStore.set(m.songs);
    const id = profilesStore.get().activeId;
    if (id) await activateProfile(id);
  } finally {
    applying = false;
  }
}

/** Token prüfen, Gist suchen oder anlegen, dann erster Abgleich. */
export async function connect(token: string): Promise<void> {
  const t = token.trim();
  const login = await whoAmI(t);
  const gistId = await findGist(t);
  syncStore.set((s) => ({ ...s, token: t, login, gistId, lastError: null }));
  await syncNow();
}

export function disconnect(): void {
  syncStore.set((s) => ({ ...s, token: null, login: null, gistId: null, lastError: null }));
}

/** Holen – zusammenführen – lokal übernehmen – hochladen. */
export function syncNow(): Promise<void> {
  if (running) return running;
  running = (async () => {
    const st = syncStore.get();
    if (!st.token) return;
    try {
      const local = await localPayload();
      let remote: SyncPayload | null = null;
      let gistId = st.gistId;
      if (gistId) {
        const text = await readGist(st.token, gistId).catch((e) => {
          if (e instanceof GistError && e.status === 404) return null;
          throw e;
        });
        remote = text ? parsePayload(text) : null;
      }
      const merged = mergePayload(local, remote);
      await applyPayload(merged);
      const content = JSON.stringify(merged);
      if (gistId) await writeGist(st.token, gistId, content);
      else gistId = await createGist(st.token, content);
      syncStore.set((s) => ({ ...s, gistId, lastSync: new Date().toISOString(), lastError: null }));
    } catch (err) {
      syncStore.set((s) => ({ ...s, lastError: err instanceof Error ? err.message : 'Abgleich fehlgeschlagen.' }));
      throw err;
    }
  })().finally(() => {
    running = null;
  });
  return running;
}

/** Automatisch: beim Start, alle 10 Minuten und beim Verlassen der App. */
export function startAutoSync(): void {
  const quiet = () => void syncNow().catch(() => undefined);
  quiet();
  setInterval(() => document.visibilityState === 'visible' && quiet(), 10 * 60 * 1000);
  document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && quiet());
}

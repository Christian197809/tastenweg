import 'fake-indexeddb/auto';
import { describe, expect, it, beforeAll } from 'vitest';
import { kvGet, kvSet } from './db';
import { progressStore, recordLessonResult } from './progress';
import { settingsStore } from './settings';
import {
  activateProfile,
  addProfile,
  deleteProfile,
  freeColor,
  initProfiles,
  initials,
  MAX_PROFILES,
  normalizeProfiles,
  profilesStore,
  progressKey,
  renameProfile,
} from './profiles';

const flush = () => new Promise((r) => setTimeout(r, 30));

// localStorage-Ersatz für Node
beforeAll(() => {
  const mem = new Map<string, string>();
  (globalThis as unknown as { localStorage: Storage }).localStorage = {
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => void mem.set(k, v),
    removeItem: (k: string) => void mem.delete(k),
    clear: () => mem.clear(),
    key: () => null,
    length: 0,
  };
});

describe('Profile', () => {
  it('übernimmt die bisherigen Daten ins erste Profil', async () => {
    const old = recordLessonResult(progressStore.get(), 'k1-l1', 3, 1, {});
    await kvSet('progress', old);
    settingsStore.set((s) => ({ ...s, dynamics: { soft: 30, loud: 100 }, latencyMs: 25 }));
    await initProfiles();
    const s = profilesStore.get();
    expect(s.list).toHaveLength(1);
    expect(s.list[0].name).toBe('Benutzer 1');
    expect(progressStore.get().lessons['k1-l1'].stars).toBe(3);
    expect(await kvGet(progressKey(s.activeId!))).toBeDefined();
    expect(settingsStore.get().dynamics).toEqual({ soft: 30, loud: 100 });
  });

  it('hält Fortschritt und persönliche Einstellungen je Profil getrennt', async () => {
    const first = profilesStore.get().activeId!;
    const p2 = (await addProfile('Anna'))!;
    await activateProfile(p2.id);
    expect(progressStore.get().lessons['k1-l1']).toBeUndefined();
    expect(settingsStore.get().dynamics).toBeNull();
    // Gerät bleibt gleich
    expect(settingsStore.get().latencyMs).toBe(25);
    progressStore.set((p) => recordLessonResult(p, 'k1-l2', 2, 0.9, {}));
    settingsStore.set((s) => ({ ...s, showFingers: false }));
    await flush();
    await activateProfile(first);
    expect(progressStore.get().lessons['k1-l2']).toBeUndefined();
    expect(progressStore.get().lessons['k1-l1'].stars).toBe(3);
    expect(settingsStore.get().showFingers).toBe(true);
    await activateProfile(p2.id);
    expect(progressStore.get().lessons['k1-l2'].stars).toBe(2);
    expect(settingsStore.get().showFingers).toBe(false);
  });

  it('erlaubt höchstens drei Profile', async () => {
    await addProfile('Ben');
    expect(profilesStore.get().list).toHaveLength(MAX_PROFILES);
    expect(await addProfile('Zu viel')).toBeNull();
  });

  it('benennt um und löscht (nicht das letzte)', async () => {
    const [a, b, c] = profilesStore.get().list;
    renameProfile(a.id, '  Christian  ');
    expect(profilesStore.get().list[0].name).toBe('Christian');
    await activateProfile(b.id);
    await deleteProfile(b.id);
    expect(profilesStore.get().list.map((p) => p.id)).toEqual([a.id, c.id]);
    expect(profilesStore.get().activeId).toBe(a.id);
    expect(await kvGet(progressKey(b.id))).toBeUndefined();
    await deleteProfile(c.id);
    await deleteProfile(a.id);
    expect(profilesStore.get().list).toHaveLength(1);
  });

  it('Hilfsfunktionen', () => {
    expect(initials('anna maria')).toBe('AM');
    expect(initials('Ben')).toBe('B');
    expect(freeColor([{ id: 'a', name: 'A', color: 0 }])).toBe(1);
    expect(normalizeProfiles({ list: [{ id: 'x', name: 'X' }], activeId: 'nope' }).activeId).toBe('x');
    expect(normalizeProfiles(null).list).toEqual([]);
    expect(normalizeProfiles({ list: [], weeklyGoal: 120 }).weeklyGoal).toBe(120);
  });
});

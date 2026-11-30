import 'fake-indexeddb/auto';
import { beforeAll, describe, expect, it } from 'vitest';
import { progressStore, recordLessonResult } from '../storage/progress';
import { initProfiles, profilesStore } from '../storage/profiles';
import { connect, startChangeTracking, syncNow, syncStore } from './sync';
import { GIST_DESCRIPTION, GIST_FILE } from './gist';
import type { SyncPayload } from './merge';

// Ein kleiner Gist-Server im Speicher
const gists = new Map<string, { description: string; content: string }>();
let calls: string[] = [];
beforeAll(async () => {
  const mem = new Map<string, string>();
  (globalThis as unknown as { localStorage: Storage }).localStorage = {
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => void mem.set(k, v),
    removeItem: (k: string) => void mem.delete(k),
    clear: () => mem.clear(),
    key: () => null,
    length: 0,
  };
  (globalThis as unknown as { document: unknown }).document = { visibilityState: 'visible', addEventListener: () => undefined };
  globalThis.fetch = (async (url: string, init?: RequestInit) => {
    const path = url.replace('https://api.github.com', '');
    const auth = (init?.headers as Record<string, string>)?.Authorization;
    calls.push(`${init?.method ?? 'GET'} ${path.split('?')[0]}`);
    const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
    if (auth !== 'Bearer gut') return json({}, 401);
    if (path === '/user') return json({ login: 'christian' });
    if (path.startsWith('/gists?')) return json([...gists].map(([id, g]) => ({ id, description: g.description, files: { [GIST_FILE]: {} } })));
    if (path === '/gists' && init?.method === 'POST') {
      const body = JSON.parse(init.body as string);
      const id = `g${gists.size + 1}`;
      gists.set(id, { description: body.description, content: body.files[GIST_FILE].content });
      return json({ id }, 201);
    }
    const m = /^\/gists\/(\w+)$/.exec(path);
    if (m) {
      const g = gists.get(m[1]);
      if (!g) return json({}, 404);
      if (init?.method === 'PATCH') g.content = JSON.parse(init.body as string).files[GIST_FILE].content;
      return json({ id: m[1], files: { [GIST_FILE]: { content: g.content, truncated: false } } });
    }
    return json({}, 404);
  }) as typeof fetch;
  await initProfiles();
  await syncStore.load();
  startChangeTracking();
});

describe('Abgleich über Gist', () => {
  it('lehnt falsche Tokens verständlich ab', async () => {
    await expect(connect('falsch')).rejects.toThrow('Token ist ungültig');
  });

  it('legt beim ersten Verbinden einen privaten Gist an und lädt den Stand hoch', async () => {
    progressStore.set((p) => recordLessonResult(p, 'k1-l1', 3, 1, {}));
    await connect('gut');
    expect(gists.size).toBe(1);
    const g = [...gists.values()][0];
    expect(g.description).toBe(GIST_DESCRIPTION);
    const payload = JSON.parse(g.content) as SyncPayload;
    const id = profilesStore.get().activeId!;
    expect(payload.data[id].progress.lessons['k1-l1'].stars).toBe(3);
    expect(syncStore.get().login).toBe('christian');
  });

  it('übernimmt Fortschritt vom anderen Gerät', async () => {
    const id = profilesStore.get().activeId!;
    const g = [...gists.values()][0];
    const p = JSON.parse(g.content) as SyncPayload;
    // „PC“ hat später eine weitere Lektion geschafft
    p.data[id].progress = recordLessonResult(p.data[id].progress, 'k1-l2', 2, 0.9, {});
    p.data[id].savedAt = '2999-01-01T00:00:00.000Z';
    p.savedAt = '2999-01-01T00:00:00.000Z';
    g.content = JSON.stringify(p);
    calls = [];
    await syncNow();
    expect(progressStore.get().lessons['k1-l2'].stars).toBe(2);
    expect(progressStore.get().lessons['k1-l1'].stars).toBe(3);
    expect(calls).toContain('PATCH /gists/g1');
  });
});

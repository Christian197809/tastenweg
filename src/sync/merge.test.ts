import { describe, expect, it } from 'vitest';
import { defaultProgress, recordLessonResult } from '../storage/progress';
import { mergePayload, mergeProgress, type SyncPayload } from './merge';

const payload = (savedAt: string, over: Partial<SyncPayload> = {}): SyncPayload => ({
  app: 'tastenweg-sync',
  format: 1,
  savedAt,
  profiles: { list: [{ id: 'a', name: 'Anna', color: 0 }], activeId: 'a', weeklyGoal: 0 },
  data: {},
  songs: [],
  ...over,
});

describe('Abgleich', () => {
  it('Erreichtes geht nie verloren', () => {
    const ipad = recordLessonResult(defaultProgress(), 'k1-l1', 3, 1, {}, new Date(2026, 10, 1));
    let pc = recordLessonResult(defaultProgress(), 'k1-l1', 1, 0.6, {}, new Date(2026, 10, 5));
    pc = recordLessonResult(pc, 'k1-l2', 2, 0.9, {}, new Date(2026, 10, 5));
    const m = mergeProgress({ ...ipad, practice: { '2026-11-01': 600 } }, { ...pc, practice: { '2026-11-01': 300, '2026-11-05': 900 } }, true);
    expect(m.lessons['k1-l1'].stars).toBe(3);
    expect(m.lessons['k1-l1'].lastStars).toBe(1); // vom neueren Durchgang
    expect(m.lessons['k1-l2'].stars).toBe(2);
    expect(m.practice).toEqual({ '2026-11-01': 600, '2026-11-05': 900 });
  });

  it('veränderliche Werte vom neueren Stand, Tagesübung bleibt lokal', () => {
    const local = { ...defaultProgress(), transitions: { '60>62': 3 }, daily: { date: 'x', items: [] } };
    const remote = { ...defaultProgress(), transitions: { '64>65': 1 } };
    expect(mergeProgress(local, remote, true).transitions).toEqual({ '64>65': 1 });
    expect(mergeProgress(local, remote, false).transitions).toEqual({ '60>62': 3 });
    expect(mergeProgress(local, remote, true).daily?.date).toBe('x');
  });

  it('vereinigt Benutzer und eigene Lieder', () => {
    const local = payload('2026-11-30T10:00:00Z', {
      data: { a: { progress: defaultProgress(), prefs: {}, savedAt: '2026-11-30T10:00:00Z' } },
      songs: [{ id: 's1', title: 'Lokal', origin: '', bpm: 90, beatsPerBar: 4, right: [], left: [], sections: [] }],
    });
    const remote = payload('2026-11-30T11:00:00Z', {
      profiles: { list: [{ id: 'a', name: 'Anna B.', color: 0 }, { id: 'b', name: 'Ben', color: 1 }], activeId: 'b', weeklyGoal: 120 },
      data: { b: { progress: defaultProgress(), prefs: {}, savedAt: '2026-11-30T11:00:00Z' } },
      songs: [{ id: 's2', title: 'Fern', origin: '', bpm: 90, beatsPerBar: 4, right: [], left: [], sections: [] }],
    });
    const m = mergePayload(local, remote);
    expect(m.profiles.list.map((p) => p.name)).toEqual(['Anna B.', 'Ben']);
    expect(m.profiles.activeId).toBe('a'); // aktiver Benutzer bleibt geräteeigen
    expect(m.profiles.weeklyGoal).toBe(120);
    expect(Object.keys(m.data).sort()).toEqual(['a', 'b']);
    expect(m.songs.map((s) => s.id).sort()).toEqual(['s1', 's2']);
    expect(mergePayload(local, null)).toBe(local);
  });
});

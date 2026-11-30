import { describe, expect, it } from 'vitest';
import { buildReport, reportHtml } from './Report';
import { defaultProgress, recordLessonResult } from '../../storage/progress';

describe('Bericht', () => {
  it('fasst die letzten Tage zusammen', () => {
    const now = new Date(2026, 10, 30, 12);
    let p = recordLessonResult(defaultProgress(), 'k1-l2', 2, 0.85, {}, new Date(2026, 10, 28));
    p = { ...p, practice: { '2026-11-30': 600, '2026-11-29': 900 }, transitions: { '64>65': 3 } };
    const r = buildReport(p, [{ title: 'Aufnahme 1', createdAt: '2026-11-29T10:00:00Z' }], 'Anna', 7, now);
    expect(r.total).toBe(25);
    expect(r.lessons[0]).toMatchObject({ title: 'Handhaltung und Fingernummern', stars: 2 });
    expect(r.knack).toEqual(['E4 → F4']);
    expect(r.recordings).toEqual(['Aufnahme 1']);
    const html = reportHtml(r, 'Frage <zu> Takt 3');
    expect(html).toContain('Übungsbericht – Anna');
    expect(html).toContain('Frage &lt;zu&gt; Takt 3');
  });
});

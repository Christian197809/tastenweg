import { useState } from 'preact/hooks';
import { allLessons, findLesson } from '../../content';
import { songs } from '../../content/songs';
import { noteName } from '../../midi/notes';
import { topTransitions } from '../../engine/drills';
import { STAGES } from '../../engine/songPractice';
import { useStore } from '../../storage/store';
import { progressStore, streakDays, todayKey, type Progress } from '../../storage/progress';
import { recordingsStore } from '../../storage/recordings';
import { activeProfile } from '../../storage/profiles';
import { fmtPercent } from '../nav';

interface ReportData {
  name: string;
  from: string;
  to: string;
  days: { key: string; label: string; minutes: number }[];
  total: number;
  streak: number;
  lessons: { title: string; chapter: string; stars: number; accuracy: number; date: string }[];
  pathDone: number;
  pathTotal: number;
  songs: { title: string; stage: string; best: string }[];
  knack: string[];
  weakNotes: string[];
  recordings: string[];
}

export function buildReport(p: Progress, recs: { title: string; createdAt: string }[], name: string, days = 14, now = new Date()): ReportData {
  const list: ReportData['days'] = [];
  const d = new Date(now);
  d.setDate(d.getDate() - (days - 1));
  const fromKey = todayKey(d);
  for (let i = 0; i < days; i++) {
    list.push({ key: todayKey(d), label: d.toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'numeric' }), minutes: Math.round((p.practice[todayKey(d)] ?? 0) / 60) });
    d.setDate(d.getDate() + 1);
  }
  const lessons = Object.entries(p.lessons)
    .filter(([, l]) => l.lastPlayed.slice(0, 10) >= fromKey)
    .map(([id, l]) => {
      const f = findLesson(id);
      return { title: f?.lesson.title ?? id, chapter: f ? `${f.chapter.number}. ${f.chapter.title}` : '', stars: l.lastStars, accuracy: l.bestAccuracy, date: new Date(l.lastPlayed).toLocaleDateString('de-DE') };
    })
    .sort((a, b) => a.chapter.localeCompare(b.chapter, 'de', { numeric: true }));
  return {
    name,
    from: list[0].label,
    to: list[list.length - 1].label,
    days: list,
    total: list.reduce((s, x) => s + x.minutes, 0),
    streak: streakDays(p.practice, now),
    lessons,
    pathDone: allLessons.filter((l) => (p.lessons[l.id]?.stars ?? 0) >= 1).length,
    pathTotal: allLessons.length,
    songs: songs
      .filter((s) => (p.songStage[s.id] ?? 0) > 0 || Object.keys(p.songs).some((k) => k.startsWith(`${s.id}:`)))
      .map((s) => {
        const stage = p.songStage[s.id] ?? 0;
        const best = Math.max(...Object.entries(p.songs).filter(([k]) => k.startsWith(`${s.id}:`)).map(([, v]) => v), 0);
        return { title: s.title, stage: stage >= STAGES.length ? 'gelernt' : `Schritt ${stage + 1} von 4`, best: fmtPercent(best) };
      }),
    knack: topTransitions(p.transitions, 5, 1).map(([a, b]) => `${noteName(a)} → ${noteName(b)}`),
    weakNotes: Object.entries(p.noteMistakes)
      .filter(([, v]) => v >= 1)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([n]) => noteName(Number(n))),
    recordings: recs.filter((r) => r.createdAt.slice(0, 10) >= fromKey).map((r) => r.title),
  };
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** Eigenständige HTML-Datei (zum Teilen per Mail/Nachricht, druckbar). */
export function reportHtml(r: ReportData, note: string): string {
  const rows = (xs: string[]) => xs.map((x) => `<li>${esc(x)}</li>`).join('') || '<li>–</li>';
  return `<!doctype html><html lang="de"><head><meta charset="utf-8"><title>Übungsbericht ${esc(r.name)}</title>
<style>body{font:15px/1.5 -apple-system,Segoe UI,sans-serif;color:#111;max-width:760px;margin:24px auto;padding:0 16px}h1{font-size:24px}h2{font-size:17px;margin-top:24px}table{border-collapse:collapse;width:100%}td,th{border-bottom:1px solid #ddd;padding:6px;text-align:left}td.n{text-align:right}.muted{color:#666}</style></head><body>
<h1>Übungsbericht – ${esc(r.name)}</h1><p class="muted">${esc(r.from)} bis ${esc(r.to)} · erstellt mit Tastenweg</p>
<p><strong>${r.total} Minuten</strong> geübt · ${r.streak} Tage in Folge · Lernpfad ${r.pathDone} von ${r.pathTotal} Lektionen</p>
${note.trim() ? `<h2>Notiz</h2><p>${esc(note).replace(/\n/g, '<br>')}</p>` : ''}
<h2>Übungszeit pro Tag</h2><table>${r.days.map((d) => `<tr><td>${esc(d.label)}</td><td class="n">${d.minutes} Min.</td></tr>`).join('')}</table>
<h2>Geübte Lektionen</h2><table><tr><th>Lektion</th><th>Kapitel</th><th>Sterne</th><th>Beste Genauigkeit</th></tr>${
    r.lessons.map((l) => `<tr><td>${esc(l.title)}</td><td>${esc(l.chapter)}</td><td>${'★'.repeat(l.stars)}${'☆'.repeat(3 - l.stars)}</td><td class="n">${fmtPercent(l.accuracy)}</td></tr>`).join('') || '<tr><td colspan="4">–</td></tr>'
  }</table>
<h2>Lieder</h2><table><tr><th>Lied</th><th>Stand</th><th>Bestwert</th></tr>${r.songs.map((s) => `<tr><td>${esc(s.title)}</td><td>${esc(s.stage)}</td><td class="n">${s.best}</td></tr>`).join('') || '<tr><td colspan="3">–</td></tr>'}</table>
<h2>Knackpunkte (schwierige Übergänge)</h2><ul>${rows(r.knack)}</ul>
<h2>Problemnoten beim Notenlesen</h2><ul>${rows(r.weakNotes)}</ul>
<h2>Aufnahmen im Zeitraum</h2><ul>${rows(r.recordings)}</ul>
</body></html>`;
}

export function ReportPage() {
  const p = useStore(progressStore);
  const recs = useStore(recordingsStore);
  const [days, setDays] = useState(14);
  const [note, setNote] = useState('');
  const name = activeProfile()?.name ?? 'Benutzer';
  const r = buildReport(p, recs, name, days);

  const share = async () => {
    const html = reportHtml(r, note);
    const fileName = `uebungsbericht-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${todayKey()}.html`;
    const file = new File([html], fileName, { type: 'text/html' });
    const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
    if (nav.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: `Übungsbericht ${name}` });
        return;
      } catch {
        /* abgebrochen – Download versuchen */
      }
    }
    const url = URL.createObjectURL(file);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  };

  return (
    <>
      <div class="page-title no-print">
        <h1>Bericht für die Lehrkraft</h1>
        <div class="t-micro">Eine Übersicht der letzten Tage – zum Ausdrucken oder als Datei verschicken.</div>
      </div>
      <section class="glass card stack-v no-print">
        <div class="control-row">
          <span class="t-caption">Zeitraum</span>
          <div class="segmented glass" role="group" aria-label="Zeitraum">
            {[7, 14, 28].map((d) => (
              <button key={d} aria-pressed={days === d} onClick={() => setDays(d)}>
                {d} Tage
              </button>
            ))}
          </div>
        </div>
        <label class="field-group">
          <span class="t-caption">Notiz (z. B. Fragen an die Lehrkraft)</span>
          <textarea class="field" rows={3} value={note} onInput={(e) => setNote((e.currentTarget as HTMLTextAreaElement).value)} />
        </label>
        <div class="button-row">
          <button class="btn btn-primary" onClick={() => void share()}>
            Als Datei teilen
          </button>
          <button class="btn glass" onClick={() => window.print()}>
            Drucken
          </button>
        </div>
      </section>
      <section class="glass card stack-v report">
        <h2 class="t-title">Übungsbericht – {r.name}</h2>
        <div class="t-micro">
          {r.from} bis {r.to}
        </div>
        <div class="grid-kpi">
          <div class="glass tile">
            <span class="t-caption">Geübt</span>
            <span class="t-metric num">{r.total} Min.</span>
          </div>
          <div class="glass tile">
            <span class="t-caption">Tage in Folge</span>
            <span class="t-metric num">{r.streak}</span>
          </div>
          <div class="glass tile">
            <span class="t-caption">Lernpfad</span>
            <span class="t-metric num">
              {r.pathDone} / {r.pathTotal}
            </span>
          </div>
        </div>
        {note.trim() && <div class="t-body">Notiz: {note}</div>}
        <h3 class="t-headline">Geübte Lektionen</h3>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Lektion</th>
                <th>Kapitel</th>
                <th>Sterne</th>
                <th style={{ textAlign: 'right' }}>Genauigkeit</th>
              </tr>
            </thead>
            <tbody>
              {r.lessons.length === 0 ? (
                <tr>
                  <td colSpan={4}>–</td>
                </tr>
              ) : (
                r.lessons.map((l) => (
                  <tr key={l.title + l.chapter}>
                    <td>{l.title}</td>
                    <td>{l.chapter}</td>
                    <td>{l.stars} von 3</td>
                    <td style={{ textAlign: 'right' }}>{fmtPercent(l.accuracy)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <h3 class="t-headline">Lieder</h3>
        <div class="t-body">{r.songs.length ? r.songs.map((s) => `${s.title} (${s.stage}, ${s.best})`).join(' · ') : '–'}</div>
        <h3 class="t-headline">Knackpunkte</h3>
        <div class="t-body">{r.knack.join(' · ') || '–'}</div>
        <h3 class="t-headline">Problemnoten</h3>
        <div class="t-body">{r.weakNotes.join(' · ') || '–'}</div>
        <h3 class="t-headline">Aufnahmen</h3>
        <div class="t-body">{r.recordings.join(' · ') || '–'}</div>
      </section>
    </>
  );
}

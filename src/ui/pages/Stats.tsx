import { useState } from 'preact/hooks';
import { allLessons, chapters } from '../../content';
import { songs } from '../../content/songs';
import { noteName } from '../../midi/notes';
import { useStore } from '../../storage/store';
import { progressStore, streakDays, todayKey } from '../../storage/progress';
import { IconArrowRight } from '../components/icons';
import { fmtPercent } from '../nav';
import { topTransitions } from '../../engine/drills';

const GOAL_MIN = 15;
const DAYS = 14;

function lastDays(practice: Record<string, number>, count: number) {
  const out: { key: string; label: string; weekday: string; minutes: number }[] = [];
  const d = new Date();
  d.setDate(d.getDate() - (count - 1));
  for (let i = 0; i < count; i++) {
    out.push({
      key: todayKey(d),
      label: d.toLocaleDateString('de-DE', { day: 'numeric', month: 'numeric' }),
      weekday: d.toLocaleDateString('de-DE', { weekday: 'short' }).replace('.', ''),
      minutes: Math.round((practice[todayKey(d)] ?? 0) / 60),
    });
    d.setDate(d.getDate() + 1);
  }
  return out;
}

const fmtHours = (sec: number) => {
  const m = Math.round(sec / 60);
  return m < 60 ? `${m} Min.` : `${Math.floor(m / 60)} Std. ${m % 60} Min.`;
};

export function StatsPage() {
  const p = useStore(progressStore);
  const [sel, setSel] = useState<number | null>(null);
  const days = lastDays(p.practice, DAYS);
  const week = days.slice(-7).reduce((s, d) => s + d.minutes, 0);
  const total = Object.values(p.practice).reduce((s, v) => s + v, 0);
  const streak = streakDays(p.practice);
  const doneLessons = allLessons.filter((l) => (p.lessons[l.id]?.stars ?? 0) >= 1).length;
  const stars = Object.values(p.lessons).reduce((s, l) => s + l.stars, 0);
  const max = Math.max(GOAL_MIN + 5, ...days.map((d) => d.minutes));

  const weakNotes = Object.entries(p.noteMistakes)
    .filter(([, v]) => v >= 1)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8);
  const weakMax = Math.max(1, ...weakNotes.map(([, v]) => v));
  const weakLessons = allLessons
    .filter((l) => p.lessons[l.id] && (p.lessons[l.id].lastStars <= 1 || p.lessons[l.id].bestAccuracy < 0.8))
    .slice(0, 6);
  const weakSongs = songs
    .map((s) => ({ s, best: Math.max(p.songs[`${s.id}:rechts:alle`] ?? -1, p.songs[`${s.id}:beide:alle`] ?? -1) }))
    .filter((x) => x.best >= 0 && x.best < 0.8);
  const selDay = sel !== null ? days[sel] : days[days.length - 1];

  return (
    <>
      <div class="page-title">
        <h1>Statistik</h1>
        <div class="t-micro">Alles wird nur auf diesem Gerät gezählt.</div>
      </div>
      <div class="button-row">
        <a class="btn glass" href="#/bericht">
          Bericht für die Lehrkraft
        </a>
      </div>

      <section class="grid-kpi">
        <div class={`glass tile${streak >= 3 ? ' tile-pos' : ''}`}>
          <span class="t-caption">Tage in Folge</span>
          <span class="t-metric num">{streak}</span>
          <span class="t-micro">ab 1 Minute Übung pro Tag</span>
        </div>
        <div class="glass tile">
          <span class="t-caption">Diese Woche</span>
          <span class="t-metric num">{week} Min.</span>
          <span class="t-micro num">Ziel: {GOAL_MIN * 7} Min. (15 pro Tag)</span>
        </div>
        <div class="glass tile">
          <span class="t-caption">Insgesamt geübt</span>
          <span class="t-metric num">{fmtHours(total)}</span>
          <span class="t-micro num">
            {(() => {
              const d = Object.values(p.practice).filter((v) => v >= 60).length;
              return d === 1 ? 'an 1 Tag' : `an ${d} Tagen`;
            })()}
          </span>
        </div>
        <div class="glass tile">
          <span class="t-caption">Lernpfad</span>
          <span class="t-metric num">
            {doneLessons} / {allLessons.length}
          </span>
          <span class="t-micro num">{stars} Sterne gesammelt</span>
        </div>
      </section>

      <section class="glass card stack-v">
        <div class="card-head">
          <h2 class="t-headline">Übungsminuten, letzte {DAYS} Tage</h2>
          <span class="t-micro num">
            {selDay.weekday} {selDay.label}: {selDay.minutes} Min.
          </span>
        </div>
        <div class="minutes-chart" role="img" aria-label={`Übungsminuten pro Tag, letzte ${DAYS} Tage. Gestrichelte Linie: Ziel ${GOAL_MIN} Minuten.`}>
          <div class="minutes-goal" style={{ bottom: `${(GOAL_MIN / max) * 100}%` }}>
            <span class="t-micro">Ziel {GOAL_MIN} Min.</span>
          </div>
          {days.map((d, i) => (
            <button
              key={d.key}
              class={`minutes-col${sel === i ? ' is-selected' : ''}`}
              title={`${d.weekday} ${d.label}: ${d.minutes} Min.`}
              aria-label={`${d.weekday} ${d.label}: ${d.minutes} Minuten`}
              onClick={() => setSel(sel === i ? null : i)}
            >
              <span class="minutes-bar" style={{ height: `${(d.minutes / max) * 100}%` }} />
              <span class="minutes-label t-micro">{d.weekday}</span>
            </button>
          ))}
        </div>
        <details>
          <summary class="t-micro">Als Tabelle</summary>
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Tag</th>
                  <th style={{ textAlign: 'right' }}>Minuten</th>
                </tr>
              </thead>
              <tbody>
                {days.map((d) => (
                  <tr key={d.key}>
                    <td>
                      {d.weekday} {d.label}
                    </td>
                    <td style={{ textAlign: 'right' }}>{d.minutes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      </section>

      <div class="grid-cards">
        <section class="glass card stack-v">
          <h2 class="t-headline">Fortschritt pro Kapitel</h2>
          {chapters
            .filter((c) => c.lessons.length)
            .map((c) => {
              const done = c.lessons.filter((l) => (p.lessons[l.id]?.stars ?? 0) >= 1).length;
              const st = c.lessons.reduce((s, l) => s + (p.lessons[l.id]?.stars ?? 0), 0);
              return (
                <div class="stack-v chapter-progress" key={c.id}>
                  <div class="card-head">
                    <span class="t-label">
                      {c.number}. {c.title}
                    </span>
                    <span class="t-micro num">
                      {done}/{c.lessons.length} · {st} von {c.lessons.length * 3} Sternen
                    </span>
                  </div>
                  <div class="bar">
                    <span style={{ width: `${(done / c.lessons.length) * 100}%` }} />
                  </div>
                </div>
              );
            })}
        </section>

        <section class="glass card stack-v">
          <div class="card-head">
            <h2 class="t-headline">Problemnoten</h2>
            <a class="btn btn-sm glass" href="#/notenlesen">
              Trainer <IconArrowRight />
            </a>
          </div>
          {weakNotes.length === 0 ? (
            <div class="empty-hint">Noch keine Problemnoten – entweder alles richtig oder noch nicht im Trainer geübt.</div>
          ) : (
            <div>
              {weakNotes.map(([note, v]) => (
                <div class="row" key={note}>
                  <div class="row-tile">{noteName(Number(note)).replace(/\d+$/, '')}</div>
                  <div class="row-main">
                    <div class="t-label">{noteName(Number(note))}</div>
                    <span class="minibar">
                      <span class="neg" style={{ width: `${(v / weakMax) * 100}%` }} />
                    </span>
                  </div>
                  <span class="t-micro num">{Math.round(v)}× daneben</span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section class="glass card stack-v">
          <div class="card-head">
            <h2 class="t-headline">Knackpunkte</h2>
            {topTransitions(p.transitions).length > 0 && (
              <a class="btn btn-sm btn-primary" href="#/lektion/heute-gezielt">
                Gezielt üben
              </a>
            )}
          </div>
          {topTransitions(p.transitions, 6, 1).length === 0 ? (
            <div class="empty-hint">Keine auffälligen Übergänge – weiter so!</div>
          ) : (
            <div>
              {topTransitions(p.transitions, 6, 1).map(([a, b]) => (
                <div class="row" key={`${a}>${b}`}>
                  <div class="row-main">
                    <div class="t-label">
                      {noteName(a)} → {noteName(b)}
                    </div>
                    <div class="t-micro num">Gewicht {Math.round((p.transitions[`${a}>${b}`] ?? 0) * 10) / 10} – sinkt, wenn es klappt</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section class="glass card stack-v">
          <h2 class="t-headline">Das könntest du wiederholen</h2>
          {weakLessons.length === 0 && weakSongs.length === 0 ? (
            <div class="empty-hint">Nichts Auffälliges – deine Tagesübung wiederholt automatisch, was fällig ist.</div>
          ) : (
            <div>
              {weakLessons.map((l) => (
                <a class="row row-link" key={l.id} href={`#/lektion/${l.id}`}>
                  <div class="row-main">
                    <div class="t-label">{l.title}</div>
                    <div class="t-micro num">
                      Lektion · beste Genauigkeit {fmtPercent(p.lessons[l.id].bestAccuracy)}
                    </div>
                  </div>
                  <IconArrowRight />
                </a>
              ))}
              {weakSongs.map(({ s, best }) => (
                <a class="row row-link" key={s.id} href={`#/lied/${s.id}`}>
                  <div class="row-main">
                    <div class="t-label">{s.title}</div>
                    <div class="t-micro num">Lied · Bestwert {fmtPercent(best)}</div>
                  </div>
                  <IconArrowRight />
                </a>
              ))}
            </div>
          )}
        </section>
      </div>
    </>
  );
}

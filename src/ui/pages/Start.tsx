import { chapters, currentLesson, isUnlocked } from '../../content';
import { useStore } from '../../storage/store';
import { settingsStore } from '../../storage/settings';
import { progressStore, todayKey } from '../../storage/progress';
import { IconArrowRight, IconCheck, IconLock, IconStar } from '../components/icons';

function weekMinutes(practice: Record<string, number>): number {
  let sum = 0;
  const d = new Date();
  for (let i = 0; i < 7; i++) {
    sum += practice[todayKey(d)] ?? 0;
    d.setDate(d.getDate() - 1);
  }
  return Math.round(sum / 60);
}

export function StartPage() {
  const settings = useStore(settingsStore);
  const progress = useStore(progressStore);
  const stars: Record<string, number> = Object.fromEntries(Object.entries(progress.lessons).map(([id, l]) => [id, l.stars]));
  const current = currentLesson(stars);
  const totalLessons = chapters.reduce((n, c) => n + c.lessons.length, 0);
  const doneLessons = Object.values(stars).filter((s) => s >= 1).length;
  const totalStars = Object.values(stars).reduce((a, b) => a + b, 0);
  const minutes = weekMinutes(progress.practice);
  const today = Math.round((progress.practice[todayKey()] ?? 0) / 60);

  return (
    <>
      <div class="page-title">
        <h1>Dein Lernpfad</h1>
        <div class="t-micro num">
          {doneLessons} von {totalLessons} Lektionen · {totalStars} Sterne · {minutes} Min. diese Woche
        </div>
      </div>

      {!settings.setupDone && (
        <section class="glass card stack-v tile-warn">
          <h2 class="t-headline">Zuerst einrichten</h2>
          <div class="t-body">In 3 Minuten verbinden wir dein Klavier und messen die Verzögerung.</div>
          <div class="button-row">
            <a class="btn btn-primary" href="#/einrichtung">
              Einrichtung starten <IconArrowRight />
            </a>
          </div>
        </section>
      )}

      <section class="glass card hero-lesson">
        <div class="stack-v">
          <span class="t-caption">{doneLessons === 0 ? 'Los geht’s' : 'Weiter lernen'}</span>
          <h2 class="t-title">{current.title}</h2>
          <span class="t-body">
            {current.summary} · ca. {current.minutes} Min.
          </span>
          <span class="t-micro num">Heute geübt: {today} Min. – Ziel 15 Min.</span>
        </div>
        <a class={`btn ${settings.setupDone ? 'btn-primary' : 'glass'} btn-lg`} href={`#/lektion/${current.id}`}>
          Lektion starten <IconArrowRight />
        </a>
      </section>

      {chapters.map((c) => (
        <section class="glass card stack-v" key={c.id}>
          <div class="card-head">
            <div class="stack-v chapter-head">
              <span class="t-micro">Kapitel {c.number}</span>
              <h2 class="t-headline">{c.title}</h2>
              <span class="t-caption">{c.summary}</span>
            </div>
            {c.comingSoon && <span class="chip chip-sm">bald</span>}
          </div>
          {c.lessons.length > 0 && (
            <div>
              {c.lessons.map((l, i) => {
                const unlocked = isUnlocked(l.id, stars);
                const s = stars[l.id] ?? 0;
                const isCurrent = l.id === current.id;
                const content = (
                  <>
                    <div class={`row-tile num${s >= 1 ? ' tile-done' : ''}`}>{s >= 1 ? <IconCheck /> : i + 1}</div>
                    <div class="row-main">
                      <div class="t-label">{l.title}</div>
                      <div class="t-micro">
                        {l.summary} · {l.minutes} Min.
                      </div>
                    </div>
                    {unlocked ? (
                      <span class="lesson-stars" aria-label={`${s} von 3 Sternen`}>
                        {[1, 2, 3].map((k) => (
                          <span key={k} class={k <= s ? 'star is-on' : 'star'}>
                            <IconStar filled={k <= s} size={18} />
                          </span>
                        ))}
                      </span>
                    ) : (
                      <span class="lock" aria-label="noch gesperrt">
                        <IconLock />
                      </span>
                    )}
                  </>
                );
                return unlocked ? (
                  <a class={`row row-link${isCurrent ? ' is-current' : ''}`} key={l.id} href={`#/lektion/${l.id}`}>
                    {content}
                  </a>
                ) : (
                  <div class="row is-locked" key={l.id}>
                    {content}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      ))}
    </>
  );
}

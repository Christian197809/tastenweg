import { useEffect } from 'preact/hooks';
import { generateDailyPlan } from '../../engine/daily';
import type { Lesson } from '../../content/types';
import { useStore } from '../../storage/store';
import { settingsStore } from '../../storage/settings';
import { progressStore, streakDays, todayKey, type DailyItem } from '../../storage/progress';
import { useControlAction } from '../../input/inputBus';
import { IconArrowRight, IconCheck } from '../components/icons';
import { describeKey, navigate } from '../nav';
import { profilesStore } from '../../storage/profiles';
import { FamilyGoal } from './Profiles';

const GOAL_MIN = 15;

export function itemHref(it: DailyItem): string {
  if (it.songId) return `/lied/${it.songId}?heute`;
  const lessonId = it.lessonId ?? (it.lesson as Lesson | undefined)?.id;
  return `/lektion/${lessonId}?heute`;
}

const KIND_LABEL: Record<DailyItem['kind'], string> = {
  aufwaermen: 'Aufwärmen',
  gezielt: 'Knackpunkte',
  blattspiel: 'Blattspiel',
  wiederholung: 'Wiederholen',
  noten: 'Noten lesen',
  neu: 'Neu',
  lied: 'Lied',
};

export function TodayPage() {
  const progress = useStore(progressStore);
  const settings = useStore(settingsStore);
  const today = todayKey();
  const plan = progress.daily?.date === today ? progress.daily : null;

  useEffect(() => {
    if (!plan) progressStore.set((p) => (p.daily?.date === todayKey() ? p : { ...p, daily: generateDailyPlan(p) }));
  }, [plan]);

  const minutesToday = Math.round((progress.practice[today] ?? 0) / 60);
  const streak = streakDays(progress.practice);
  const nextItem = plan?.items.find((i) => !i.done);
  const doneCount = plan?.items.filter((i) => i.done).length ?? 0;
  const total = plan?.items.length ?? 0;
  const planMinutes = plan?.items.reduce((s, i) => s + i.minutes, 0) ?? 0;

  useControlAction((a) => a === 'next' && nextItem && navigate(itemHref(nextItem)), [nextItem?.id]);

  const regenerate = () => {
    if (!confirm('Tagesübung neu zusammenstellen? Bereits Erledigtes zählt trotzdem für deine Statistik.')) return;
    progressStore.set((p) => ({ ...p, daily: generateDailyPlan(p) }));
  };

  const ratio = Math.min(1, minutesToday / GOAL_MIN);

  return (
    <>
      <div class="page-title">
        <h1>Heute</h1>
        <div class="t-micro">{new Date().toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' })}</div>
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

      <section class="glass card today-hero">
        <svg class="ring" viewBox="0 0 80 80" role="img" aria-label={`${minutesToday} von ${GOAL_MIN} Minuten geübt`}>
          <circle class="track" cx="40" cy="40" r="32" />
          <circle class="value" cx="40" cy="40" r="32" stroke-dasharray={`${ratio * 201} 201`} />
          <text x="40" y="45" text-anchor="middle" class="num">
            {minutesToday}′
          </text>
        </svg>
        <div class="stack-v today-hero-text">
          <span class="t-caption">Heute geübt</span>
          <span class="t-metric num">
            {minutesToday} von {GOAL_MIN} Min.
          </span>
          <div class="statusbar">
            <div>
              <span class={`chip ${streak >= 2 ? 'chip-pos' : ''}`}>{streak === 1 ? '1 Tag in Folge' : `${streak} Tage in Folge`}</span>
              <span class="chip num">
                {doneCount} von {total} erledigt
              </span>
            </div>
          </div>
        </div>
        {nextItem ? (
          <a class="btn btn-primary btn-lg" href={`#${itemHref(nextItem)}`}>
            {doneCount === 0 ? 'Tagesübung starten' : 'Weiter'} <IconArrowRight />
          </a>
        ) : (
          plan && <span class="chip chip-pos feedback-chip">Geschafft für heute!</span>
        )}
      </section>

      {plan && (
        <section class="glass card stack-v">
          <div class="card-head">
            <h2 class="t-headline">Deine Tagesübung · ca. {planMinutes} Min.</h2>
            <button class="btn btn-sm glass" onClick={regenerate}>
              Neu zusammenstellen
            </button>
          </div>
          <div>
            {plan.items.map((it, i) => (
              <a class={`row row-link${it === nextItem ? ' is-current' : ''}`} key={it.id} href={`#${itemHref(it)}`}>
                <div class={`row-tile num${it.done ? ' tile-done' : ''}`}>{it.done ? <IconCheck /> : i + 1}</div>
                <div class="row-main">
                  <div class="t-label">{it.title}</div>
                  <div class="t-micro">
                    {KIND_LABEL[it.kind]} · {it.detail} · {it.minutes} Min.
                  </div>
                </div>
                <span class={`chip chip-sm ${it.done ? 'chip-pos' : ''}`}>{it.done ? 'erledigt' : 'offen'}</span>
              </a>
            ))}
          </div>
          {settings.controlKeysEnabled && nextItem && (
            <div class="t-micro">Am Klavier: {describeKey(settings.controlKeys.next)} = nächster Baustein</div>
          )}
          {!nextItem && (
            <div class="banner banner-pos">
              <IconCheck /> Alles erledigt – stark! Wenn du noch Lust hast: Liederbuch oder Notenlese-Trainer.
            </div>
          )}
        </section>
      )}

      {(profilesStore.get().weeklyGoal ?? 0) > 0 && (
        <section class="glass card stack-v">
          <h2 class="t-headline">Familie diese Woche</h2>
          <FamilyGoal />
        </section>
      )}

      <div class="grid-cards">
        <section class="glass card stack-v">
          <h2 class="t-headline">Mehr üben</h2>
          <div class="button-row">
            <a class="btn glass" href="#/lernpfad">
              Lernpfad
            </a>
            <a class="btn glass" href="#/lieder">
              Liederbuch
            </a>
            <a class="btn glass" href="#/notenlesen">
              Notenlese-Trainer
            </a>
            <a class="btn glass" href="#/gehoer">
              Gehörbildung
            </a>
            <a class="btn glass" href="#/improvisieren">
              Improvisieren
            </a>
          </div>
        </section>
        <section class="glass card stack-v">
          <h2 class="t-headline">Dein Fortschritt</h2>
          <div class="t-body">Übungszeit, Tage in Folge, Fortschritt im Lernpfad und deine Problemnoten.</div>
          <div class="button-row">
            <a class="btn glass" href="#/statistik">
              Statistik ansehen <IconArrowRight />
            </a>
          </div>
        </section>
      </div>
    </>
  );
}

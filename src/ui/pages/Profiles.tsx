import { useState } from 'preact/hooks';
import { useStore } from '../../storage/store';
import {
  activateProfile,
  addProfile,
  deleteProfile,
  initials,
  MAX_PROFILES,
  profilesStore,
  progressKey,
  renameProfile,
  type Profile,
} from '../../storage/profiles';
import { kvGet } from '../../storage/db';
import { normalizeProgress, streakDays } from '../../storage/progress';
import { allLessons } from '../../content';
import { useEffect } from 'preact/hooks';
import { IconCheck } from '../components/icons';
import { navigate } from '../nav';

export function Avatar({ profile, size = 'md' }: { profile: Profile; size?: 'sm' | 'md' | 'lg' }) {
  return (
    <span class={`avatar avatar-${size}`} style={{ borderColor: `var(--chart-${profile.color + 1})` }} aria-hidden="true">
      {initials(profile.name)}
    </span>
  );
}

interface Summary {
  lessons: number;
  streak: number;
  minutesWeek: number;
}

/** Kurzer Überblick je Profil (liest dessen Fortschritt direkt aus dem Speicher). */
export function useSummaries(list: Profile[]): Record<string, Summary> {
  const [data, setData] = useState<Record<string, Summary>>({});
  const ids = list.map((p) => p.id).join(',');
  useEffect(() => {
    let alive = true;
    void Promise.all(
      list.map(async (p) => {
        const prog = normalizeProgress(await kvGet(progressKey(p.id)));
        const d = new Date();
        let week = 0;
        for (let i = 0; i < 7; i++) {
          const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
          week += prog.practice[k] ?? 0;
          d.setDate(d.getDate() - 1);
        }
        return [
          p.id,
          {
            lessons: allLessons.filter((l) => (prog.lessons[l.id]?.stars ?? 0) >= 1).length,
            streak: streakDays(prog.practice),
            minutesWeek: Math.round(week / 60),
          },
        ] as const;
      }),
    ).then((entries) => alive && setData(Object.fromEntries(entries)));
    return () => {
      alive = false;
    };
  }, [ids]);
  return data;
}

/** Startbildschirm „Wer übt?“ bei mehreren Profilen. */
export function ProfilePicker({ onChosen }: { onChosen: () => void }) {
  const state = useStore(profilesStore);
  const sums = useSummaries(state.list);
  const choose = async (id: string) => {
    await activateProfile(id);
    onChosen();
  };
  return (
    <div class="picker">
      <h1 class="t-title">Wer übt?</h1>
      <div class="picker-grid">
        {state.list.map((p) => (
          <button class="glass card picker-card" key={p.id} onClick={() => void choose(p.id)}>
            <Avatar profile={p} size="lg" />
            <span class="t-headline">{p.name}</span>
            {sums[p.id] && (
              <span class="t-micro num">
                {sums[p.id].lessons} {sums[p.id].lessons === 1 ? 'Lektion' : 'Lektionen'} · {sums[p.id].streak} {sums[p.id].streak === 1 ? 'Tag' : 'Tage'} in Folge
              </span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}

export function ProfilesPage() {
  const state = useStore(profilesStore);
  const sums = useSummaries(state.list);
  const [newName, setNewName] = useState('');
  const [editing, setEditing] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const canAdd = state.list.length < MAX_PROFILES;

  const add = async (e: Event) => {
    e.preventDefault();
    const p = await addProfile(newName);
    setNewName('');
    if (p && confirm(`„${p.name}“ angelegt. Jetzt zu diesem Benutzer wechseln?`)) {
      await activateProfile(p.id);
      navigate('/');
    }
  };
  const remove = async (p: Profile) => {
    if (
      !confirm(
        `„${p.name}“ wirklich löschen? Fortschritt, Statistik und Aufnahmen dieses Benutzers werden gelöscht. Das lässt sich nicht rückgängig machen.`,
      )
    )
      return;
    await deleteProfile(p.id);
  };
  const saveName = (id: string) => {
    renameProfile(id, editName);
    setEditing(null);
  };

  return (
    <>
      <div class="page-title">
        <h1>Benutzer</h1>
        <div class="t-micro">
          Bis zu {MAX_PROFILES} Personen können hier üben – jede mit eigenem Fortschritt. Klavier, Verzögerung und Klang gelten
          für alle.
        </div>
      </div>

      <section class="glass card stack-v">
        <h2 class="t-headline">Wer übt gerade?</h2>
        <div>
          {state.list.map((p) => {
            const active = p.id === state.activeId;
            const s = sums[p.id];
            return (
              <div class={`row${active ? ' is-current-row' : ''}`} key={p.id}>
                <Avatar profile={p} />
                <div class="row-main">
                  {editing === p.id ? (
                    <form
                      class="inline-form"
                      onSubmit={(e) => {
                        e.preventDefault();
                        saveName(p.id);
                      }}
                    >
                      <input
                        class="field"
                        value={editName}
                        maxLength={24}
                        aria-label="Name"
                        onInput={(e) => setEditName((e.currentTarget as HTMLInputElement).value)}
                      />
                      <button class="btn btn-sm btn-primary" type="submit">
                        Speichern
                      </button>
                    </form>
                  ) : (
                    <>
                      <div class="t-label">
                        {p.name} {active && <span class="chip chip-sm chip-pos">aktiv</span>}
                      </div>
                      <div class="t-micro num">
                        {s ? `${s.lessons} ${s.lessons === 1 ? 'Lektion' : 'Lektionen'} · ${s.minutesWeek} Min. diese Woche · ${s.streak} ${s.streak === 1 ? 'Tag' : 'Tage'} in Folge` : '…'}
                      </div>
                    </>
                  )}
                </div>
                {editing !== p.id && (
                  <div class="row-actions">
                    {!active && (
                      <button
                        class="btn btn-sm glass"
                        onClick={async () => {
                          await activateProfile(p.id);
                          navigate('/');
                        }}
                      >
                        Wechseln
                      </button>
                    )}
                    <button
                      class="btn btn-sm glass"
                      onClick={() => {
                        setEditing(p.id);
                        setEditName(p.name);
                      }}
                    >
                      Umbenennen
                    </button>
                    {state.list.length > 1 && (
                      <button class="btn btn-sm btn-danger" onClick={() => void remove(p)}>
                        Löschen
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <section class="glass card stack-v">
        <h2 class="t-headline">Familien-Wochenziel</h2>
        <div class="t-caption">Gemeinsame Übungsminuten aller Benutzer pro Woche – zusammen statt gegeneinander.</div>
        <div class="segmented glass sections" role="group" aria-label="Wochenziel">
          {[0, 60, 120, 180, 300, 420].map((m) => (
            <button key={m} aria-pressed={(state.weeklyGoal ?? 0) === m} onClick={() => profilesStore.set((x) => ({ ...x, weeklyGoal: m }))}>
              {m === 0 ? 'Aus' : `${m} Min.`}
            </button>
          ))}
        </div>
        <FamilyGoal />
      </section>

      <section class="glass card stack-v">
        <h2 class="t-headline">Benutzer hinzufügen</h2>
        {canAdd ? (
          <form class="inline-form" onSubmit={add}>
            <input
              class="field"
              placeholder="Name, z. B. Anna"
              value={newName}
              maxLength={24}
              aria-label="Name des neuen Benutzers"
              onInput={(e) => setNewName((e.currentTarget as HTMLInputElement).value)}
            />
            <button class="btn btn-primary" type="submit" disabled={!newName.trim()}>
              <IconCheck /> Anlegen
            </button>
          </form>
        ) : (
          <div class="empty-hint">Es sind bereits {MAX_PROFILES} Benutzer angelegt. Lösche einen, um Platz zu schaffen.</div>
        )}
        <div class="t-micro">
          Neue Benutzer beginnen beim ersten Kapitel. Die Anschlag-Kalibrierung (leise/laut) macht jeder für sich in Kapitel 6.
        </div>
      </section>
    </>
  );
}

/** Fortschritt zum Familien-Wochenziel (alle Benutzer zusammen). */
export function FamilyGoal() {
  const state = useStore(profilesStore);
  const sums = useSummaries(state.list);
  const goal = state.weeklyGoal ?? 0;
  if (!goal) return null;
  const total = state.list.reduce((s, p) => s + (sums[p.id]?.minutesWeek ?? 0), 0);
  return (
    <div class="stack-v family-goal">
      <div class="card-head">
        <span class="t-label num">
          {total} von {goal} Minuten diese Woche
        </span>
        {total >= goal && <span class="chip chip-pos">Ziel erreicht!</span>}
      </div>
      <div class="stack" role="img" aria-label={`Familienziel: ${total} von ${goal} Minuten`}>
        {state.list.map((p) => (
          <span key={p.id} style={{ flex: `0 0 ${Math.min(100, ((sums[p.id]?.minutesWeek ?? 0) / goal) * 100)}%`, background: `var(--chart-${p.color + 1})` }} />
        ))}
      </div>
      <div class="statusbar">
        <div>
          {state.list.map((p) => (
            <span class="chip chip-sm" key={p.id}>
              <Avatar profile={p} size="sm" /> {p.name}: {sums[p.id]?.minutesWeek ?? 0} Min.
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

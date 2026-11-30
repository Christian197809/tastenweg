import { useEffect, useRef, useState } from 'preact/hooks';
import { useMidi } from '../../midi';
import { useStore } from '../../storage/store';
import { DEFAULT_CONTROL_KEYS, settingsStore, type ControlKeys, type SoundTarget } from '../../storage/settings';
import { defaultProgress, progressStore } from '../../storage/progress';
import { applyBackup, BackupError, downloadBackup, parseBackup } from '../../storage/backup';
import { activeProfile } from '../../storage/profiles';
import { connect, disconnect, syncNow, syncStore } from '../../sync/sync';
import { applyAccompSound, evenSequence, getSpeakerState, onSpeakerState, playNote, playSequence } from '../../audio/output';
import { cancelCapture, captureNextKey } from '../../input/inputBus';
import { IconPlay } from '../components/icons';
import { describeKey } from '../nav';

const KEY_LABELS: Record<keyof ControlKeys, string> = { repeat: 'Wiederholen', next: 'Weiter', pause: 'Pause' };

export function SettingsPage() {
  const settings = useStore(settingsStore);
  const midi = useMidi();
  const input = midi.getSelectedInput();
  const output = midi.getSelectedOutput();
  const [speaker, setSpeaker] = useState(getSpeakerState());
  useEffect(() => onSpeakerState(setSpeaker), []);

  const update = (patch: Partial<typeof settings>) => settingsStore.set((s) => ({ ...s, ...patch }));
  const setTarget = (t: SoundTarget) => update({ soundTarget: t });

  return (
    <>
      <div class="page-title">
        <h1>Einstellungen</h1>
        <div class="t-micro">Alles wird auf diesem Gerät gespeichert.</div>
      </div>

      <div class="grid-cards">
        <section class="glass card stack-v">
          <h2 class="t-headline">Klang</h2>
          <div class="control-row">
            <span class="t-caption">Ausgabe über</span>
            <div class="segmented glass" role="group" aria-label="Klangausgabe">
              <button aria-pressed={settings.soundTarget === 'klavier'} onClick={() => setTarget('klavier')}>
                Klavier
              </button>
              <button aria-pressed={settings.soundTarget === 'lautsprecher'} onClick={() => setTarget('lautsprecher')}>
                Gerätelautsprecher
              </button>
            </div>
          </div>
          {settings.soundTarget === 'klavier' && !output?.connected && (
            <div class="t-micro warn">Kein MIDI-Ausgang verbunden – die App nutzt solange den Lautsprecher.</div>
          )}
          {speaker === 'laedt' && <div class="t-micro">Lade Flügelklang …</div>}
          {speaker === 'fehler' && <div class="t-micro warn">Flügelklang konnte nicht geladen werden – Internet prüfen.</div>}
          <div class="control-row">
            <span class="t-caption">Metronom über</span>
            <div class="segmented glass" role="group" aria-label="Metronom über">
              <button aria-pressed={settings.metronomeTarget === 'lautsprecher'} onClick={() => update({ metronomeTarget: 'lautsprecher' })}>
                Lautsprecher
              </button>
              <button aria-pressed={settings.metronomeTarget === 'klavier'} onClick={() => update({ metronomeTarget: 'klavier' })}>
                Klavier
              </button>
            </div>
          </div>
          <div class="t-micro">Der Lautsprecher-Klick ist am genauesten; über das Klavier klickt ein hoher, leiser Ton.</div>
          <div class="button-row">
            <button class="btn glass" onClick={() => playSequence(evenSequence([60, 64, 67, 72], 120))}>
              <IconPlay /> Testton
            </button>
          </div>
        </section>

        <section class="glass card stack-v">
          <h2 class="t-headline">Klavier & MIDI</h2>
          <div class="row">
            <div class="row-tile t-micro">IN</div>
            <div class="row-main">
              <div class="t-label">{input?.name ?? 'Kein Eingang'}</div>
              <div class="t-micro">{input?.connected ? 'verbunden' : 'nicht verbunden'}</div>
            </div>
          </div>
          <div class="row">
            <div class="row-tile t-micro">OUT</div>
            <div class="row-main">
              <div class="t-label">{output?.name ?? 'Kein Ausgang'}</div>
              <div class="t-micro">{output?.connected ? 'verbunden' : 'nicht verbunden'}</div>
            </div>
          </div>
          <div class="row">
            <div class="row-tile t-micro">ms</div>
            <div class="row-main">
              <div class="t-label num">Verzögerung: {settings.latencyMs} ms</div>
              <div class="t-micro num">
                {settings.latencyMeasuredMs === null
                  ? 'noch nicht gemessen'
                  : `zuletzt gemessen: ${settings.latencyMeasuredMs < 0 ? '−' : '+'}${Math.abs(settings.latencyMeasuredMs)} ms`}
              </div>
            </div>
          </div>
          <div class="row">
            <div class="row-tile t-micro">p/f</div>
            <div class="row-main">
              <div class="t-label num">
                Anschlag: {settings.dynamics ? `leise ≈ ${settings.dynamics.soft}, laut ≈ ${settings.dynamics.loud}` : 'noch nicht kalibriert'}
              </div>
              <div class="t-micro">Für die Bewertung von leise (p) und laut (f)</div>
            </div>
            <a class="btn btn-sm glass" href="#/lektion/k6-l1">
              Kalibrieren
            </a>
          </div>
          <div class="button-row">
            <a class="btn glass" href="#/einrichtung">
              Einrichtung wiederholen
            </a>
            <a class="btn glass" href="#/midi-test">
              MIDI-Test
            </a>
            <a class="btn glass" href="#/metronom">
              Metronom
            </a>
          </div>
        </section>

        <AccompSoundCard />

        <ControlKeysCard />

        <section class="glass card stack-v">
          <h2 class="t-headline">Anzeige</h2>
          <Toggle label="Fingernummern auf der Klaviatur" value={settings.showFingers} onChange={(v) => update({ showFingers: v })} />
          <Toggle
            label="Notennamen auf allen weißen Tasten"
            value={settings.showAllNames}
            onChange={(v) => update({ showAllNames: v })}
          />
          <Toggle
            label="Pausen-Erinnerung nach 20 Minuten"
            value={settings.breakReminder}
            onChange={(v) => update({ breakReminder: v })}
          />
          <Toggle
            label="Fallende Noten im Rhythmusmodus"
            value={settings.showFallingNotes}
            onChange={(v) => update({ showFallingNotes: v })}
          />
        </section>

        <section class="glass card stack-v">
          <h2 class="t-headline">Benutzer</h2>
          <div class="t-body">Bis zu 3 Personen mit eigenem Fortschritt. Klavier, Verzögerung, Klang und Steuertasten gelten für alle.</div>
          <div class="button-row">
            <a class="btn glass" href="#/benutzer">
              Benutzer verwalten
            </a>
          </div>
        </section>

        <SyncCard />

        <DataCard />
      </div>
    </>
  );
}

function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <div class="control-row toggle-row">
      <span class="t-label">{label}</span>
      <div class="segmented glass" role="group" aria-label={label}>
        <button aria-pressed={!value} onClick={() => onChange(false)}>
          Aus
        </button>
        <button aria-pressed={value} onClick={() => onChange(true)}>
          An
        </button>
      </div>
    </div>
  );
}

function ControlKeysCard() {
  const settings = useStore(settingsStore);
  const [learning, setLearning] = useState<keyof ControlKeys | null>(null);
  useEffect(() => () => cancelCapture(), []);

  const learn = async (which: keyof ControlKeys) => {
    setLearning(which);
    const note = await captureNextKey();
    settingsStore.set((s) => ({ ...s, controlKeys: { ...s.controlKeys, [which]: note } }));
    setLearning(null);
  };

  return (
    <section class="glass card stack-v">
      <h2 class="t-headline">Steuertasten am Klavier</h2>
      <Toggle
        label="Steuertasten benutzen"
        value={settings.controlKeysEnabled}
        onChange={(v) => settingsStore.set((s) => ({ ...s, controlKeysEnabled: v }))}
      />
      <div>
        {(Object.keys(KEY_LABELS) as (keyof ControlKeys)[]).map((k) => (
          <div class="row" key={k}>
            <div class="row-main">
              <div class="t-label">{KEY_LABELS[k]}</div>
              <div class="t-micro">{learning === k ? 'Drück jetzt die gewünschte Taste am Klavier …' : describeKey(settings.controlKeys[k])}</div>
            </div>
            {learning === k ? (
              <button
                class="btn btn-sm glass"
                onClick={() => {
                  cancelCapture();
                  setLearning(null);
                }}
              >
                Abbrechen
              </button>
            ) : (
              <button class="btn btn-sm glass" onClick={() => learn(k)} disabled={learning !== null}>
                Ändern
              </button>
            )}
          </div>
        ))}
      </div>
      <div class="button-row">
        <button
          class="btn btn-sm glass"
          onClick={() => settingsStore.set((s) => ({ ...s, controlKeys: { ...DEFAULT_CONTROL_KEYS } }))}
        >
          Standard (tiefstes A, H, C)
        </button>
      </div>
      <div class="t-micro">Am PC: Leertaste = Weiter, Rücktaste = Wiederholen, Esc = Pause.</div>
    </section>
  );
}

function DataCard() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const onFile = async (e: Event) => {
    const file = (e.currentTarget as HTMLInputElement).files?.[0];
    (e.currentTarget as HTMLInputElement).value = '';
    if (!file) return;
    try {
      const backup = parseBackup(await file.text());
      const when = backup.exportedAt ? new Date(backup.exportedAt).toLocaleString('de-DE') : 'unbekannt';
      if (!confirm(`Sicherung vom ${when} übernehmen? Dein aktueller Fortschritt auf diesem Gerät wird ersetzt.`)) return;
      applyBackup(backup);
      setMessage({ ok: true, text: 'Sicherung übernommen.' });
    } catch (err) {
      setMessage({ ok: false, text: err instanceof BackupError ? err.message : 'Die Datei konnte nicht gelesen werden.' });
    }
  };

  const reset = () => {
    const who = activeProfile()?.name ?? 'diesen Benutzer';
    if (!confirm(`Fortschritt von „${who}“ wirklich löschen? Sterne und Übungszeit gehen verloren. Das lässt sich nicht rückgängig machen.`)) return;
    progressStore.set(defaultProgress());
    setMessage({ ok: true, text: 'Fortschritt zurückgesetzt.' });
  };

  return (
    <section class="glass card stack-v">
      <h2 class="t-headline">Daten</h2>
      <div class="t-caption">
        iPad (MIDIWeb Browser) und PC haben getrennte Speicher. Mit einer Sicherungsdatei nimmst du deinen Fortschritt
        mit. Gesichert und geladen wird immer der Fortschritt des aktiven Benutzers.
      </div>
      <div class="button-row">
        <button class="btn glass" onClick={() => void downloadBackup()}>
          Sicherung speichern
        </button>
        <button class="btn glass" onClick={() => fileRef.current?.click()}>
          Sicherung laden
        </button>
        <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={onFile} />
      </div>
      {message && <div class={`t-micro ${message.ok ? 'pos' : 'neg'}`}>{message.text}</div>}
      <div class="button-row">
        <button class="btn btn-sm btn-danger" onClick={reset}>
          Fortschritt zurücksetzen
        </button>
      </div>
    </section>
  );
}

function AccompSoundCard() {
  const settings = useStore(settingsStore);
  const a = settings.accompSound;
  const setA = (patch: Partial<typeof a>) => settingsStore.set((x) => ({ ...x, accompSound: { ...x.accompSound, ...patch } }));
  const test = () => {
    applyAccompSound();
    const at = performance.now() + 100;
    [48, 52, 55, 60].forEach((n, i) => playNote(n, { at: at + i * 300, durationMs: 1400 - i * 300, velocity: 70, accompaniment: true }));
    [72, 76, 79].forEach((n, i) => playNote(n, { at: at + 1400 + i * 350, durationMs: 330, velocity: 85 }));
  };
  return (
    <section class="glass card stack-v">
      <h2 class="t-headline">Begleitklang am ES520</h2>
      <div class="t-caption">
        Das ES520 kann über MIDI zwei Klänge gleichzeitig spielen: deine Melodie als Flügel, die Begleitung der App z. B. als Streicher oder E-Piano.
      </div>
      <Toggle label="Eigener Klang für die Begleitung" value={a.enabled} onChange={(v) => setA({ enabled: v })} />
      {a.enabled && (
        <>
          <div class="banner banner-info">
            <span class="t-micro">
              Einmalig am Klavier einschalten: in den MIDI-Einstellungen des ES520 „Multi-Timbral-Modus“ auf „Ein“. Die Begleitung kommt dann auf MIDI-Kanal 2.
            </span>
          </div>
          <div class="control-row">
            <span class="t-caption">Klang-Nummer</span>
            <button class="btn btn-sm btn-icon glass" aria-label="Vorheriger Klang" onClick={() => setA({ program: Math.max(1, a.program - 1) })}>
              −
            </button>
            <span class="t-metric num">{a.program}</span>
            <button class="btn btn-sm btn-icon glass" aria-label="Nächster Klang" onClick={() => setA({ program: Math.min(128, a.program + 1) })}>
              +
            </button>
            <button class="btn glass" onClick={test}>
              <IconPlay /> Testen
            </button>
          </div>
          <div class="control-row">
            <span class="t-caption">Lautstärke</span>
            <input class="slider" type="range" min={20} max={127} value={a.volume} aria-label="Lautstärke der Begleitung" onInput={(e) => setA({ volume: Number((e.currentTarget as HTMLInputElement).value) })} />
          </div>
          <div class="t-micro">Blättere mit − / + durch die Klänge und tippe „Testen“: erst die Begleitung (tief), dann die Melodie als Flügel.</div>
        </>
      )}
    </section>
  );
}

function SyncCard() {
  const st = useStore(syncStore);
  const [token, setToken] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const run = async (fn: () => Promise<void>, ok: string) => {
    setBusy(true);
    setMsg(null);
    try {
      await fn();
      setMsg(ok);
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Fehlgeschlagen.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section class="glass card stack-v">
      <h2 class="t-headline">Abgleich zwischen Geräten</h2>
      {st.token ? (
        <>
          <div class="row">
            <div class="row-main">
              <div class="t-label">Verbunden mit GitHub ({st.login})</div>
              <div class="t-micro">
                {st.lastSync ? `Zuletzt abgeglichen: ${new Date(st.lastSync).toLocaleString('de-DE')}` : 'Noch nicht abgeglichen'}
                {st.gistId && st.login && (
                  <>
                    {' · '}
                    <a href={`https://gist.github.com/${st.login}/${st.gistId}`} target="_blank" rel="noopener">
                      privater Gist
                    </a>
                  </>
                )}
              </div>
            </div>
          </div>
          {st.lastError && <div class="banner banner-warn">{st.lastError}</div>}
          <div class="button-row">
            <button class="btn btn-primary" disabled={busy} onClick={() => void run(syncNow, 'Abgeglichen.')}>
              {busy ? 'Gleiche ab …' : 'Jetzt abgleichen'}
            </button>
            <button
              class="btn glass"
              onClick={() => {
                if (confirm('Abgleich auf diesem Gerät beenden? Das Token wird hier gelöscht, der Gist und alle Daten bleiben erhalten.')) disconnect();
              }}
            >
              Trennen
            </button>
          </div>
          <div class="t-micro">Abgeglichen wird automatisch beim Öffnen, alle 10 Minuten und beim Verlassen der App. Aufnahmen bleiben auf dem jeweiligen Gerät.</div>
        </>
      ) : (
        <>
          <div class="t-caption">
            Fortschritt, Benutzer und eigene Lieder zwischen iPad und PC abgleichen – über einen privaten Gist in deinem GitHub-Konto. Das Token bleibt nur auf diesem Gerät.
          </div>
          <ol class="sync-steps t-body">
            <li>
              Auf github.com: Profilbild → <strong>Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token</strong>.
            </li>
            <li>
              Unter <strong>Permissions → Account permissions</strong> bei <strong>Gists</strong> „Read and write“ wählen (sonst nichts), dann erzeugen und kopieren.
            </li>
            <li>Token hier einfügen und „Verbinden“ tippen. Auf dem zweiten Gerät dasselbe Token verwenden – der Gist wird automatisch gefunden.</li>
          </ol>
          <form
            class="inline-form"
            onSubmit={(e) => {
              e.preventDefault();
              void run(async () => {
                await connect(token);
                setToken('');
              }, 'Verbunden und abgeglichen.');
            }}
          >
            <input class="field" type="password" autocomplete="off" placeholder="github_pat_…" value={token} aria-label="GitHub-Token" onInput={(e) => setToken((e.currentTarget as HTMLInputElement).value)} />
            <button class="btn btn-primary" type="submit" disabled={busy || token.trim().length < 20}>
              {busy ? 'Verbinde …' : 'Verbinden'}
            </button>
          </form>
        </>
      )}
      {msg && <div class="t-micro">{msg}</div>}
    </section>
  );
}

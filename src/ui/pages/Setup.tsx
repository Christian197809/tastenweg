import { useEffect, useState } from 'preact/hooks';
import { describeMissingMidi, useMidi } from '../../midi';
import { useLatencyRun } from '../../midi/useLatencyRun';
import { isReliable } from '../../midi/latency';
import { friendlyNoteName } from '../../midi/notes';
import { useStore } from '../../storage/store';
import { latencyFromMeasurement, settingsStore, type SoundTarget } from '../../storage/settings';
import { getSpeakerState, onSpeakerState, playSequence, evenSequence, type SpeakerState } from '../../audio/output';
import { useActiveNotes, useControlAction } from '../../input/inputBus';
import { allLessons } from '../../content';
import { Keyboard } from '../components/Keyboard';
import { IconArrowRight, IconCheck, IconPlay } from '../components/icons';
import { LatencyResultView, PortSelect } from './MidiTest';
import { describeKey, navigate } from '../nav';

const STEPS = ['Willkommen', 'Klavier verbinden', 'Klang', 'Verzögerung', 'Steuertasten', 'Fertig'];

export function SetupPage() {
  const [step, setStep] = useState(0);
  const next = () => setStep((s) => Math.min(STEPS.length - 1, s + 1));
  const back = () => setStep((s) => Math.max(0, s - 1));

  return (
    <>
      <div class="page-title">
        <h1>Einrichtung</h1>
        <div class="t-micro num">
          Schritt {step + 1} von {STEPS.length}: {STEPS[step]}
        </div>
      </div>
      <ol class="stepper setup-stepper" aria-label="Fortschritt der Einrichtung">
        {STEPS.map((title, i) => (
          <li key={title} class={i <= step ? 'done' : ''}>
            <span class="t-micro">{title}</span>
          </li>
        ))}
      </ol>
      {step === 0 && <Welcome onNext={next} />}
      {step === 1 && <Connect onNext={next} onSkipPiano={() => setStep(5)} />}
      {step === 2 && <Sound onNext={next} />}
      {step === 3 && <Latency onNext={next} />}
      {step === 4 && <ControlKeysStep onNext={next} />}
      {step === 5 && <Done />}
      {step > 0 && step < 5 && (
        <div class="button-row">
          <button class="btn glass" onClick={back}>
            Zurück
          </button>
        </div>
      )}
    </>
  );
}

function Welcome({ onNext }: { onNext: () => void }) {
  return (
    <section class="glass card stack-v">
      <h2 class="t-headline">Schön, dass du da bist!</h2>
      <p class="t-body">
        Tastenweg führt dich in kleinen Schritten ans Klavier. Zuerst verbinden wir dein Klavier, prüfen den Klang und
        messen die Verzögerung. Das dauert etwa 3 Minuten.
      </p>
      <div class="button-row">
        <button class="btn btn-primary" onClick={onNext}>
          Los geht’s <IconArrowRight />
        </button>
      </div>
    </section>
  );
}

function Connect({ onNext, onSkipPiano }: { onNext: () => void; onSkipPiano: () => void }) {
  const midi = useMidi();
  const status = midi.getStatus();
  const input = midi.getSelectedInput();
  const output = midi.getSelectedOutput();
  const active = useActiveNotes();
  const [heard, setHeard] = useState<number | null>(null);
  const kawai = [...midi.listInputs(), ...midi.listOutputs()].some((p) => /kawai|es\s?520/i.test(`${p.name} ${p.manufacturer}`));

  useEffect(
    () =>
      midi.onEvent((e) => {
        if (e.type === 'noteon') setHeard(e.note);
      }),
    [midi],
  );

  const skip = () => {
    settingsStore.set((s) => ({ ...s, soundTarget: 'lautsprecher' }));
    onSkipPiano();
  };

  if (status.state === 'nicht-unterstuetzt' || status.state === 'verweigert') {
    return (
      <section class="glass card stack-v">
        <h2 class="t-headline">Klavier verbinden</h2>
        <div class="banner banner-warn">
          {status.state === 'verweigert' ? 'Der MIDI-Zugriff wurde abgelehnt. Erlaube ihn und lade die Seite neu.' : describeMissingMidi()}
        </div>
        <p class="t-body">Du kannst auch ohne Klavier üben – mit der Klaviatur auf dem Bildschirm oder der PC-Tastatur.</p>
        <div class="button-row">
          <button class="btn btn-primary" onClick={skip}>
            Ohne Klavier weiter
          </button>
        </div>
      </section>
    );
  }

  return (
    <section class="glass card stack-v">
      <h2 class="t-headline">Klavier verbinden</h2>
      <p class="t-body">
        Verbinde das ES520 mit dem USB-Kabel (Buchse „USB to Host“) und schalte es ein. Dann drück eine beliebige Taste.
      </p>
      <div class="statusbar">
        <div>
          {kawai ? <span class="chip chip-pos">Kawai erkannt</span> : <span class="chip chip-warn">Kein Kawai gefunden</span>}
          <span class={`chip ${input?.connected ? 'chip-pos' : 'chip-warn'}`}>{input?.connected ? 'Eingang verbunden' : 'Kein Eingang'}</span>
          <span class={`chip ${output?.connected ? 'chip-pos' : 'chip-warn'}`}>{output?.connected ? 'Ausgang verbunden' : 'Kein Ausgang'}</span>
        </div>
      </div>
      <div class="grid-two">
        <PortSelect label="Eingang (vom Klavier)" ports={midi.listInputs()} selected={input} onSelect={(id) => midi.selectInput(id)} />
        <PortSelect label="Ausgang (zum Klavier)" ports={midi.listOutputs()} selected={output} onSelect={(id) => midi.selectOutput(id)} />
      </div>
      <Keyboard active={active} />
      {heard !== null ? (
        <div class="banner banner-pos">
          <IconCheck /> Angekommen: {friendlyNoteName(heard)}. Die Verbindung steht.
        </div>
      ) : (
        <div class="empty-hint">Warte auf eine Taste vom Klavier …</div>
      )}
      <div class="button-row">
        <button class="btn btn-primary" onClick={onNext} disabled={heard === null}>
          Weiter <IconArrowRight />
        </button>
        <button class="btn glass" onClick={skip}>
          Ohne Klavier üben
        </button>
      </div>
    </section>
  );
}

function useSpeakerState(): SpeakerState {
  const [s, setS] = useState(getSpeakerState());
  useEffect(() => onSpeakerState(setS), []);
  return s;
}

function Sound({ onNext }: { onNext: () => void }) {
  const settings = useStore(settingsStore);
  const midi = useMidi();
  const hasOutput = !!midi.getSelectedOutput()?.connected;
  const speaker = useSpeakerState();
  const [tested, setTested] = useState<SoundTarget | null>(null);

  const choose = (t: SoundTarget) => settingsStore.set((s) => ({ ...s, soundTarget: t }));
  const test = async (t: SoundTarget) => {
    choose(t);
    setTested(t);
    await playSequence(evenSequence([60, 64, 67, 72], 120));
  };

  return (
    <section class="glass card stack-v">
      <h2 class="t-headline">Wie soll die App klingen?</h2>
      <p class="t-body">
        Die App spielt dir Übungen vor. Am schönsten klingt das über dein Klavier. Tippe auf „Testen“ – du solltest vier
        Töne hören.
      </p>
      <div class="choice-list">
        <div class={`choice${settings.soundTarget === 'klavier' ? ' is-selected' : ''}`}>
          <div class="row-main">
            <div class="t-label">Über das Klavier</div>
            <div class="t-micro">{hasOutput ? 'Klavierklang des ES520, MIDI-Kanal 1' : 'Kein MIDI-Ausgang verbunden'}</div>
          </div>
          <button class="btn glass" onClick={() => test('klavier')} disabled={!hasOutput}>
            <IconPlay /> Testen
          </button>
        </div>
        <div class={`choice${settings.soundTarget === 'lautsprecher' ? ' is-selected' : ''}`}>
          <div class="row-main">
            <div class="t-label">Über den Gerätelautsprecher</div>
            <div class="t-micro">
              {speaker === 'laedt'
                ? 'Lade Flügelklang (einmalig, ca. 3 MB) …'
                : speaker === 'fehler'
                  ? 'Flügelklang konnte nicht geladen werden – Internet prüfen.'
                  : 'Flügelklang aus dem Gerät'}
            </div>
          </div>
          <button class="btn glass" onClick={() => test('lautsprecher')}>
            <IconPlay /> Testen
          </button>
        </div>
      </div>
      {tested && (
        <div class="t-micro">
          Gehört? Dann weiter. Sonst probier die andere Möglichkeit. Du kannst das jederzeit in den Einstellungen ändern.
        </div>
      )}
      <div class="button-row">
        <button class="btn btn-primary" onClick={onNext} disabled={!tested}>
          Weiter <IconArrowRight />
        </button>
      </div>
    </section>
  );
}

function Latency({ onNext }: { onNext: () => void }) {
  const midi = useMidi();
  const settings = useStore(settingsStore);
  const { phase, beat, beatText, result, start, cancel } = useLatencyRun(midi);
  const source = settings.soundTarget === 'klavier' && midi.getSelectedOutput()?.connected ? 'klavier' : 'lautsprecher';

  const run = () =>
    start(source, (r) => {
      if (!isReliable(r)) return;
      settingsStore.set((s) => ({ ...s, latencyMs: latencyFromMeasurement(r.offsetMs), latencyMeasuredMs: Math.round(r.offsetMs) }));
    });

  const ok = result && isReliable(result);
  return (
    <section class="glass card stack-v">
      <h2 class="t-headline">Verzögerung messen</h2>
      <p class="t-body">
        Damit die App dein Timing fair bewertet, misst sie kurz die Verzögerung. Du hörst 4 Klicks zum Einzählen, dann
        12 Klicks: Spiel zu jedem Klick eine beliebige Taste.
      </p>
      {phase === 'laeuft' && (
        <div class="beat-display" aria-live="polite">
          <div class={`beat-dot${beat > 0 ? ' is-on' : ''}`} key={beat} />
          <span class="t-headline">{beatText}</span>
        </div>
      )}
      {phase === 'fertig' && result && <LatencyResultView r={result} savedText={`übernommen: ${settings.latencyMs} ms`} />}
      {ok && result.offsetMs < 0 && (
        <div class="t-micro">
          Du hast etwas vor dem Klick gespielt – das ist ganz normal und wird nicht abgezogen. Die Technik selbst hat kaum
          Verzögerung.
        </div>
      )}
      <div class="button-row">
        {phase === 'laeuft' ? (
          <button class="btn glass" onClick={cancel}>
            Abbrechen
          </button>
        ) : ok ? (
          <>
            <button class="btn btn-primary" onClick={onNext}>
              Weiter <IconArrowRight />
            </button>
            <button class="btn glass" onClick={run}>
              Nochmal messen
            </button>
          </>
        ) : (
          <>
            <button class="btn btn-primary" onClick={run}>
              <IconPlay /> {phase === 'fertig' ? 'Nochmal messen' : 'Messung starten'}
            </button>
            <button class="btn glass" onClick={onNext}>
              Überspringen
            </button>
          </>
        )}
      </div>
    </section>
  );
}

function ControlKeysStep({ onNext }: { onNext: () => void }) {
  const settings = useStore(settingsStore);
  const k = settings.controlKeys;
  useControlAction((a) => a === 'next' && onNext(), [onNext]);
  return (
    <section class="glass card stack-v">
      <h2 class="t-headline">Steuern, ohne die Hände wegzunehmen</h2>
      <p class="t-body">Die tiefsten Tasten ganz links sind Knöpfe für die App:</p>
      <div>
        <div class="row">
          <div class="row-tile">A</div>
          <div class="row-main">
            <div class="t-label">{describeKey(k.repeat)}</div>
            <div class="t-micro">Wiederholen</div>
          </div>
        </div>
        <div class="row">
          <div class="row-tile">H</div>
          <div class="row-main">
            <div class="t-label">{describeKey(k.next)}</div>
            <div class="t-micro">Weiter</div>
          </div>
        </div>
        <div class="row">
          <div class="row-tile">C</div>
          <div class="row-main">
            <div class="t-label">{describeKey(k.pause)}</div>
            <div class="t-micro">Pause</div>
          </div>
        </div>
      </div>
      <Keyboard active={new Map()} low={21} high={36} marked={new Set([k.next])} labels="white" />
      <div class="banner banner-info">Probier es aus: Drück jetzt das {describeKey(k.next)}, um weiterzugehen.</div>
      <div class="button-row">
        <button class="btn glass" onClick={onNext}>
          Weiter
        </button>
      </div>
    </section>
  );
}

function Done() {
  useEffect(() => settingsStore.set((s) => ({ ...s, setupDone: true })), []);
  const settings = useStore(settingsStore);
  useControlAction((a) => a === 'next' && navigate(`/lektion/${allLessons[0].id}`), []);
  return (
    <section class="glass card stack-v">
      <h2 class="t-headline">Alles bereit!</h2>
      <p class="t-body">
        Klang: {settings.soundTarget === 'klavier' ? 'über das Klavier' : 'über den Gerätelautsprecher'} · Verzögerung:{' '}
        {settings.latencyMs} ms. Das kannst du jederzeit in den Einstellungen ändern.
      </p>
      <div class="button-row">
        <a class="btn btn-primary" href={`#/lektion/${allLessons[0].id}`}>
          Erste Lektion starten <IconArrowRight />
        </a>
        <a class="btn glass" href="#/lernpfad">
          Zum Lernpfad
        </a>
      </div>
    </section>
  );
}

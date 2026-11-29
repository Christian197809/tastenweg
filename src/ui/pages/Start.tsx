import { useMidi, describeMissingMidi } from '../../midi';

export function StartPage() {
  const midi = useMidi();
  const status = midi.getStatus();
  const input = midi.getSelectedInput();
  const output = midi.getSelectedOutput();
  const ready = status.state === 'bereit' && input?.connected && output?.connected;

  return (
    <>
      <div class="page-title">
        <h1>Willkommen bei Tastenweg</h1>
        <div class="t-micro">Dein geführter Weg ans Klavier – 15 Minuten am Tag.</div>
      </div>

      <div class="grid-cards">
        <section class="glass card stack-v">
          <h2 class="t-headline">Schritt 1: Klavier verbinden</h2>
          {status.state === 'nicht-unterstuetzt' ? (
            <div class="banner banner-warn">{describeMissingMidi()}</div>
          ) : (
            <div class="t-body">
              {ready
                ? `Verbunden mit „${input?.name}“. Teste jetzt Eingang, Ausgang und Latenz.`
                : 'Verbinde das ES520 per USB-Kabel (USB to Host) und prüfe die Verbindung auf der Testseite.'}
            </div>
          )}
          <div class="button-row">
            <a class="btn btn-primary" href="#/midi-test">
              Zum MIDI-Test
            </a>
          </div>
        </section>

        <section class="glass card stack-v">
          <h2 class="t-headline">Was als Nächstes kommt</h2>
          <ol class="stepper">
            <li class="done">
              <span class="t-label">MIDI-Test</span>
              <span class="t-micro">Verbindung zum ES520 prüfen</span>
            </li>
            <li>
              <span class="t-label">Einrichtung</span>
              <span class="t-micro">Klavier erkennen, Latenz kalibrieren</span>
            </li>
            <li>
              <span class="t-label">Kapitel 1–2</span>
              <span class="t-micro">Orientierung und erste Töne</span>
            </li>
          </ol>
        </section>
      </div>
    </>
  );
}

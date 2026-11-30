# Tastenweg

Web-App, die Klavierspielen beibringt – mit MIDI-Anbindung an das Kawai ES520.
Läuft auf dem iPad im **MIDIWeb Browser** und am PC in Chrome/Edge.

**Live:** https://christian197809.github.io/tastenweg/

## Was die App kann

- **Heute:** Tagesübung (~15 Min.): Aufwärmen, gezielte Übungen zu deinen Knackpunkten, fällige Wiederholungen
  (Spaced Repetition für Lektionen und Lieder), schwache Noten, Blattspiel, neue Lektion, Lied; Familien-Wochenziel
- **Lernpfad:** 17 Kapitel, 101 Lektionen – von den Grundlagen über Noten lesen, beide Hände, Dynamik & Pedal,
  Technik, Vorzeichen und Tonarten bis Begleiten nach Akkordsymbolen, Blues/Pop/Jazz und Musiktheorie
- **Übungsmodi:** Wartemodus (mit Zögern-Erkennung), Rhythmusmodus (Ton, Timing, Dynamik, Pedal,
  Legato/Staccato, Gleichmäßigkeit, Crescendo), fallende Noten oder Notenschrift, Tempo 50–100 % und Tempo-Treppe
- **Liederbuch:** 15 gemeinfreie Lieder in Stufen, geführtes Lernen, Problemtakte, Rhythmus-Varianten,
  Auswendig-Modus, Transponieren, Begleitmuster, vierhändig, eigene Lieder (Editor) und MIDI-Dateien
- **Training:** Notenlese-Trainer, Blattspiel, Gezielt üben, Gehörbildung, Improvisieren (auch Blues/Jazz),
  Haltungs-Check (experimentell, Kamera), Bericht für die Lehrkraft, Aufnahmen, Metronom
- **ES520:** Begleitung mit eigenem Klang auf MIDI-Kanal 2 (Multi-Timbral-Modus)
- **Benutzer:** bis zu 3 Personen mit eigenem Fortschritt, Pausen-Erinnerung nach 20 Minuten

## Auf dem iPad öffnen

1. ES520 per USB-C-auf-USB-B-Kabel mit dem iPad verbinden (Buchse „USB to Host“ am Klavier).
2. **MIDIWeb Browser** öffnen und `https://christian197809.github.io/tastenweg/` aufrufen.
3. MIDI-Zugriff erlauben, falls gefragt.
4. Oben auf **MIDI-Test** tippen.

Tipp: Über das Teilen-Menü kannst du die Seite als Lesezeichen speichern.
Neue Versionen lädt die App von selbst; die Fußzeile zeigt, welcher Stand gerade läuft.

## Abgleich zwischen iPad und PC (optional)

Über einen **privaten GitHub-Gist** in deinem Konto:

1. github.com → Profilbild → Settings → Developer settings → Personal access tokens → **Fine-grained tokens** →
   Generate new token. Unter *Account permissions* bei **Gists** „Read and write“ wählen, sonst nichts.
2. In Tastenweg: **Einstellungen → Abgleich zwischen Geräten** → Token einfügen → *Verbinden*.
3. Auf dem zweiten Gerät dasselbe Token eintragen – der Gist wird automatisch gefunden.

Abgeglichen werden Benutzer, Fortschritt (Sterne, Bestwerte, Übungszeit – nichts geht verloren),
persönliche Einstellungen und eigene Lieder. Aufnahmen und Geräte-Einstellungen (Klavier, Verzögerung)
bleiben auf dem Gerät. Das Token wird nur lokal gespeichert und nur an api.github.com geschickt.
Ein „geheimer“ Gist ist nicht öffentlich auffindbar, aber für jeden lesbar, der den Link kennt.

## Entwickeln (Mac)

Node.js liegt im Projekt unter `.tools/node` (nicht im Git). Einmal pro Terminal-Fenster:

```bash
export PATH="$PWD/.tools/node/bin:$PATH"
```

| Befehl | Was es tut |
|---|---|
| `npm install` | Pakete installieren |
| `npm run dev` | Dev-Server mit HTTPS, im Heimnetz erreichbar (`https://<Mac-IP>:5173`) |
| `npm test` | Tests ausführen |
| `npm run build` | Produktions-Build nach `dist/` |

**Heimnetz und HTTPS:** Web MIDI läuft nur über HTTPS. Der Dev-Server nutzt dafür ein selbst signiertes
Zertifikat; der Browser zeigt beim ersten Aufruf eine Warnung, die du bestätigen musst. Klappt das im
MIDIWeb Browser nicht, teste auf dem iPad über die GitHub-Pages-Adresse.

**Ohne Klavier testen:** `http://localhost:5174/?demo-midi#/midi-test` mit
`npx vite --mode http --port 5174` startet ein simuliertes ES520. In der Browser-Konsole:
`__fakeMidi.press(60, 90)`, `__fakeMidi.release(60)`, `__fakeMidi.pedal(64)`, `__fakeMidi.unplug()`, `__fakeMidi.plug()`.

## Veröffentlichen

Jeder Push auf `main` baut und testet die App per GitHub Action (`.github/workflows/deploy.yml`) und
veröffentlicht sie auf GitHub Pages. Einmalig im Repo einstellen:
**Settings → Pages → Build and deployment → Source: „GitHub Actions“**.

## Aufbau

```
src/
  midi/      MIDI-Schicht: MidiProvider-Interface, Web-MIDI-Umsetzung, Auswertung, Latenz
  audio/     Klangausgabe: Klavier (MIDI-Out) oder Gerätelautsprecher (Tone.js + Salamander-Flügel)
  input/     Eingabe-Bus: Klavier, Bildschirm-Klaviatur, PC-Tastatur, Steuertasten
  content/   Lerninhalte als Daten (Kapitel, Lektionen, Schritte)
  engine/    Übungs-Engine (Wartemodus, Bewertung, Sterne) – mit Tests
  storage/   IndexedDB: Einstellungen, Fortschritt, Export/Import
  ui/        Oberfläche (Preact): Seiten und Bausteine
  styles/    Electric-Lime-Design + App-Styles
```

## Lektionen ergänzen

Lektionen stehen in `src/content/chapterN.ts`. Jede Lektion besteht aus Schritten:

| Schritt | Wofür |
|---|---|
| `info` | kurzer Text, optional Bild oder Klaviatur-Ausschnitt |
| `quiz` | Frage mit Antwortknöpfen |
| `find` | Tasten finden, z. B. „alle Cs“ (`accept: { pitchClasses: [0] }`) |
| `play` | Notenfolge im Wartemodus, mit Fingersatz: `seq('rechts', 'C4 D4 E4', [1, 2, 3])` |

Noten schreibst du mit deutschen Namen: `n('C4')` ist das mittlere C, `n('Fis3')`, `n('H4')`.
`npm test` prüft automatisch, ob alle Noten und Aufgaben gültig sind.

## Bedienung am Klavier

| Taste | Aktion |
|---|---|
| tiefstes A (A0) | Wiederholen |
| tiefstes H (H0) | Weiter |
| tiefstes C (C1) | Pause |

Änderbar unter Einstellungen → Steuertasten. Am PC: Leertaste, Rücktaste, Esc.
Bildschirm-Klaviatur: antippen. PC-Tastatur: Reihe A S D F G H J K L = weiße Tasten ab C4,
W E T Z U O P = schwarze Tasten, Y/X = Oktave tiefer/höher.

Die MIDI-Logik steckt hinter `MidiProvider` (`src/midi/types.ts`). Ein späterer nativer Provider
(z. B. Capacitor mit CoreMIDI) muss nur dieses Interface erfüllen.

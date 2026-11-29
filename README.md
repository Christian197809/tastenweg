# Tastenweg

Web-App, die Klavierspielen beibringt – mit MIDI-Anbindung an das Kawai ES520.
Läuft auf dem iPad im **MIDIWeb Browser** und am PC in Chrome/Edge.

**Live:** https://christian197809.github.io/tastenweg/

## Auf dem iPad öffnen

1. ES520 per USB-C-auf-USB-B-Kabel mit dem iPad verbinden (Buchse „USB to Host“ am Klavier).
2. **MIDIWeb Browser** öffnen und `https://christian197809.github.io/tastenweg/` aufrufen.
3. MIDI-Zugriff erlauben, falls gefragt.
4. Oben auf **MIDI-Test** tippen.

Tipp: Über das Teilen-Menü kannst du die Seite als Lesezeichen speichern.
Neue Versionen lädt die App von selbst; die Fußzeile zeigt, welcher Stand gerade läuft.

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
  audio/     Ausgabe über den Gerätelautsprecher
  ui/        Oberfläche (Preact): Seiten und Bausteine
  styles/    Electric-Lime-Design + App-Styles
```

Die MIDI-Logik steckt hinter `MidiProvider` (`src/midi/types.ts`). Ein späterer nativer Provider
(z. B. Capacitor mit CoreMIDI) muss nur dieses Interface erfüllen.

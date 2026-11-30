import { render } from 'preact';
import { registerSW } from 'virtual:pwa-register';
import './styles/electric-lime.css';
import './styles/app.css';
import { App } from './ui/App';
import { settingsStore } from './storage/settings';
import { initProfiles } from './storage/profiles';
import { importedSongsStore } from './storage/importedSongs';
import { startAutoSync, startChangeTracking, syncStore } from './sync/sync';
import { initMidi } from './midi';
import { startInputBus } from './input/inputBus';

async function start() {
  // Nur beim Entwickeln: simuliertes Klavier mit ?demo-midi in der URL.
  if (import.meta.env.DEV && new URLSearchParams(location.search).has('demo-midi')) {
    const { installFakeMidi } = await import('./midi/fakeMidi');
    installFakeMidi();
  }
  registerSW({ immediate: true });
  await settingsStore.load();
  // Benutzerprofile: lädt Fortschritt, Aufnahmen und persönliche Einstellungen des aktiven Profils
  await initProfiles();
  await importedSongsStore.load();
  await syncStore.load();
  startChangeTracking();
  startAutoSync();
  void initMidi();
  startInputBus();
  render(<App />, document.getElementById('app')!);
}

void start();

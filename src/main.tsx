import { render } from 'preact';
import { registerSW } from 'virtual:pwa-register';
import './styles/electric-lime.css';
import './styles/app.css';
import { App } from './ui/App';
import { settingsStore } from './storage/settings';
import { progressStore } from './storage/progress';
import { recordingsStore } from './storage/recordings';
import { initMidi } from './midi';
import { startInputBus } from './input/inputBus';

async function start() {
  // Nur beim Entwickeln: simuliertes Klavier mit ?demo-midi in der URL.
  if (import.meta.env.DEV && new URLSearchParams(location.search).has('demo-midi')) {
    const { installFakeMidi } = await import('./midi/fakeMidi');
    installFakeMidi();
  }
  registerSW({ immediate: true });
  await Promise.all([settingsStore.load(), progressStore.load(), recordingsStore.load()]);
  void initMidi();
  startInputBus();
  render(<App />, document.getElementById('app')!);
}

void start();

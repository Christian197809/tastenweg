import { useEffect, useState } from 'preact/hooks';
import { Header } from './components/Header';
import { StartPage } from './pages/Start';
import { MidiTestPage } from './pages/MidiTest';

function currentRoute(): string {
  const h = location.hash.replace(/^#/, '');
  return h || '/';
}

export function App() {
  const [route, setRoute] = useState(currentRoute);
  useEffect(() => {
    const on = () => {
      setRoute(currentRoute());
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);

  return (
    <div class="page">
      <div class="glow glow-1" aria-hidden="true" />
      <div class="glow glow-2" aria-hidden="true" />
      <div class="glow glow-3" aria-hidden="true" />
      <div class="container">
        <Header route={route} />
        <main class="stack-v">{route === '/midi-test' ? <MidiTestPage /> : <StartPage />}</main>
        <footer class="t-micro footer num">
          Tastenweg {__APP_VERSION__} · Stand {new Date(__BUILD_TIME__).toLocaleString('de-DE')}
        </footer>
      </div>
    </div>
  );
}

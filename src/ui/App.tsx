import { useEffect, useState } from 'preact/hooks';
import { Header } from './components/Header';
import { StartPage } from './pages/Start';
import { MidiTestPage } from './pages/MidiTest';
import { LessonPage } from './pages/Lesson';
import { SetupPage } from './pages/Setup';
import { SettingsPage } from './pages/Settings';
import { MetronomePage } from './pages/MetronomePage';
import { TrainerPage } from './pages/Trainer';
import { SongListPage, SongPage } from './pages/Songs';
import { RecordingDetailPage, RecordingsPage } from './pages/Recordings';

function currentRoute(): string {
  const h = location.hash.replace(/^#/, '');
  return h || '/';
}

function Page({ route }: { route: string }) {
  const lesson = /^\/lektion\/([\w-]+)$/.exec(route);
  if (lesson) return <LessonPage id={lesson[1]} />;
  const song = /^\/lied\/([\w-]+)$/.exec(route);
  if (song) return <SongPage id={song[1]} />;
  if (route === '/lieder') return <SongListPage />;
  const rec = /^\/aufnahme\/([\w-]+)$/.exec(route);
  if (rec) return <RecordingDetailPage id={rec[1]} />;
  if (route === '/aufnahmen') return <RecordingsPage />;
  if (route === '/midi-test') return <MidiTestPage />;
  if (route === '/einrichtung') return <SetupPage />;
  if (route === '/einstellungen') return <SettingsPage />;
  if (route === '/metronom') return <MetronomePage />;
  if (route === '/notenlesen') return <TrainerPage />;
  return <StartPage />;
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
  const inLesson = route.startsWith('/lektion/');

  return (
    <div class="page">
      <div class="glow glow-1" aria-hidden="true" />
      <div class="glow glow-2" aria-hidden="true" />
      <div class="glow glow-3" aria-hidden="true" />
      <div class={`container${inLesson ? ' container-lesson' : ''}`}>
        {!inLesson && <Header route={route} />}
        <main class="stack-v">
          <Page route={route} />
        </main>
        {!inLesson && (
          <footer class="t-micro footer num">
            Tastenweg {__APP_VERSION__} · Stand {new Date(__BUILD_TIME__).toLocaleString('de-DE')}
          </footer>
        )}
      </div>
    </div>
  );
}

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
import { TodayPage } from './pages/Today';
import { StatsPage } from './pages/Stats';
import { ProfilePicker, ProfilesPage } from './pages/Profiles';
import { TrainingPage } from './pages/Training';
import { BreakReminder } from './components/BreakReminder';
import { EarPage } from './pages/Ear';
import { ImprovisePage } from './pages/Improvise';
import { SightReadingPage } from './pages/SightReading';
import { SongEditorPage } from './pages/SongEditor';
import { ReportPage } from './pages/Report';
import { PosturePage } from './pages/Posture';
import { useStore } from '../storage/store';
import { profilesStore } from '../storage/profiles';

function currentRoute(): string {
  const h = location.hash.replace(/^#/, '');
  return h || '/';
}

function Page({ route: full }: { route: string }) {
  const [route, query] = full.split('?');
  const fromDaily = new URLSearchParams(query ?? '').has('heute');
  const lesson = /^\/lektion\/([\w-]+)$/.exec(route);
  if (lesson) return <LessonPage id={lesson[1]} fromDaily={fromDaily} />;
  const song = /^\/lied\/([\w-]+)$/.exec(route);
  if (song) return <SongPage id={song[1]} fromDaily={fromDaily} />;
  const edit = /^\/lied-editor(?:\/([\w-]+))?$/.exec(route);
  if (edit) return <SongEditorPage id={edit[1]} key={edit[1] ?? 'neu'} />;
  const rec = /^\/aufnahme\/([\w-]+)$/.exec(route);
  if (rec) return <RecordingDetailPage id={rec[1]} />;
  switch (route) {
    case '/lernpfad':
      return <StartPage />;
    case '/lieder':
      return <SongListPage />;
    case '/aufnahmen':
      return <RecordingsPage />;
    case '/midi-test':
      return <MidiTestPage />;
    case '/einrichtung':
      return <SetupPage />;
    case '/einstellungen':
      return <SettingsPage />;
    case '/metronom':
      return <MetronomePage />;
    case '/notenlesen':
      return <TrainerPage />;
    case '/statistik':
      return <StatsPage />;
    case '/benutzer':
      return <ProfilesPage />;
    case '/training':
      return <TrainingPage />;
    case '/gehoer':
      return <EarPage />;
    case '/improvisieren':
      return <ImprovisePage />;
    case '/blattspiel':
      return <SightReadingPage />;
    case '/bericht':
      return <ReportPage />;
    case '/haltung':
      return <PosturePage />;
    default:
      return <TodayPage />;
  }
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
  // Mehrere Benutzer: beim Öffnen der App fragen, wer übt
  const profiles = useStore(profilesStore);
  const [chosen, setChosen] = useState(profiles.list.length <= 1);
  if (!chosen && profiles.list.length > 1) {
    return (
      <div class="page">
        <div class="glow glow-1" aria-hidden="true" />
        <div class="glow glow-2" aria-hidden="true" />
        <div class="glow glow-3" aria-hidden="true" />
        <div class="container">
          <ProfilePicker onChosen={() => setChosen(true)} />
        </div>
      </div>
    );
  }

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
        <BreakReminder />
        {!inLesson && (
          <footer class="t-micro footer num">
            Tastenweg {__APP_VERSION__} · Stand {new Date(__BUILD_TIME__).toLocaleString('de-DE')}
          </footer>
        )}
      </div>
    </div>
  );
}

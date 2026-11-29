import { useState } from 'preact/hooks';
import { useStore } from '../../storage/store';
import { profilesStore } from '../../storage/profiles';
import { Avatar } from '../pages/Profiles';
import { IconMap, IconMoon, IconPiano, IconSettings, IconSun, IconNote, IconBook, IconMic, IconToday } from './icons';

const THEME_KEY = 'el-theme';

function ThemeToggle() {
  const root = document.documentElement;
  const [theme, setTheme] = useState(root.dataset.theme ?? 'dark');
  const toggle = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    root.dataset.theme = next;
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      /* egal */
    }
    setTheme(next);
    window.dispatchEvent(new CustomEvent('themechange', { detail: next }));
  };
  return (
    <button class="btn btn-icon glass" aria-label="Theme wechseln" onClick={toggle}>
      {theme === 'dark' ? <IconSun /> : <IconMoon />}
    </button>
  );
}

export function Header({ route }: { route: string }) {
  const profiles = useStore(profilesStore);
  const me = profiles.list.find((p) => p.id === profiles.activeId);
  return (
    <header class="app-header">
      <a class="brand" href="#/">
        <span class="brand-tile">
          <IconPiano size={20} />
        </span>
        <span class="brand-name">Tastenweg</span>
      </a>
      <nav class="capsule glass" aria-label="Hauptnavigation">
        <a href="#/" aria-current={route === '/' || route.startsWith('/statistik') ? 'page' : undefined}>
          <IconToday /> <span class="nav-label">Heute</span>
        </a>
        <a href="#/lernpfad" aria-current={route.startsWith('/lernpfad') || route.startsWith('/lektion/') ? 'page' : undefined}>
          <IconMap /> <span class="nav-label">Lernpfad</span>
        </a>
        <a href="#/lieder" aria-current={route.startsWith('/lieder') || route.startsWith('/lied/') ? 'page' : undefined}>
          <IconBook /> <span class="nav-label">Lieder</span>
        </a>
        <a href="#/notenlesen" aria-current={route.startsWith('/notenlesen') ? 'page' : undefined}>
          <IconNote /> <span class="nav-label">Noten lesen</span>
        </a>
        <a href="#/aufnahmen" aria-current={route.startsWith('/aufnahme') ? 'page' : undefined}>
          <IconMic /> <span class="nav-label">Aufnahmen</span>
        </a>
        <a
          href="#/einstellungen"
          aria-current={['/einstellungen', '/einrichtung', '/midi-test', '/metronom', '/benutzer'].some((r) => route.startsWith(r)) ? 'page' : undefined}
        >
          <IconSettings /> <span class="nav-label">Einstellungen</span>
        </a>
      </nav>
      <div class="actions">
        {me && (
          <a class="btn btn-icon glass avatar-btn" href="#/benutzer" aria-label={`Benutzer: ${me.name} – wechseln`} title={me.name}>
            <Avatar profile={me} size="sm" />
          </a>
        )}
        <ThemeToggle />
      </div>
    </header>
  );
}

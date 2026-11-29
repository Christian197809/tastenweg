import { useState } from 'preact/hooks';
import { IconMap, IconMoon, IconPiano, IconSettings, IconSun, IconTimer, IconNote, IconBook } from './icons';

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
  return (
    <header class="app-header">
      <a class="brand" href="#/">
        <span class="brand-tile">
          <IconPiano size={20} />
        </span>
        <span class="brand-name">Tastenweg</span>
      </a>
      <nav class="capsule glass" aria-label="Hauptnavigation">
        <a href="#/" aria-current={route === '/' ? 'page' : undefined}>
          <IconMap /> Lernpfad
        </a>
        <a href="#/lieder" aria-current={route === '/lieder' || route.startsWith('/lied/') ? 'page' : undefined}>
          <IconBook /> Lieder
        </a>
        <a href="#/notenlesen" aria-current={route === '/notenlesen' ? 'page' : undefined}>
          <IconNote /> Noten lesen
        </a>
        <a href="#/metronom" aria-current={route === '/metronom' ? 'page' : undefined}>
          <IconTimer /> Metronom
        </a>
        <a
          href="#/einstellungen"
          aria-current={route === '/einstellungen' || route === '/einrichtung' || route === '/midi-test' ? 'page' : undefined}
        >
          <IconSettings /> Einstellungen
        </a>
      </nav>
      <div class="actions">
        <ThemeToggle />
      </div>
    </header>
  );
}

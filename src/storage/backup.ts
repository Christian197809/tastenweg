import { isObject } from './store';
import { normalizeProgress, progressStore, type Progress } from './progress';
import { normalizeSettings, settingsStore, type Settings } from './settings';
import { activeProfile, pickPersonal } from './profiles';

/**
 * Export/Import als JSON-Datei – wichtig, weil MIDIWeb Browser (iPad) und
 * Chrome (PC) getrennte Speicher haben.
 */
export interface BackupFile {
  app: 'tastenweg';
  format: 1;
  exportedAt: string;
  settings: Settings;
  progress: Progress;
}

export function buildBackup(settings: Settings, progress: Progress, now = new Date()): BackupFile {
  return { app: 'tastenweg', format: 1, exportedAt: now.toISOString(), settings, progress };
}

export class BackupError extends Error {}

export function parseBackup(text: string): BackupFile {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new BackupError('Die Datei ist keine gültige JSON-Datei.');
  }
  if (!isObject(raw) || raw.app !== 'tastenweg') throw new BackupError('Das ist keine Tastenweg-Sicherung.');
  if (raw.format !== 1) throw new BackupError('Diese Sicherung stammt aus einer neueren App-Version.');
  return {
    app: 'tastenweg',
    format: 1,
    exportedAt: typeof raw.exportedAt === 'string' ? raw.exportedAt : '',
    settings: normalizeSettings(raw.settings),
    progress: normalizeProgress(raw.progress),
  };
}

export function backupFileName(now = new Date(), who = ''): string {
  const slug = who
    .toLowerCase()
    .normalize('NFD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return `tastenweg-sicherung-${slug ? `${slug}-` : ''}${now.toISOString().slice(0, 10)}.json`;
}

/** Lädt die Sicherung als Datei herunter (bzw. öffnet das Teilen-Menü auf dem iPad). */
export async function downloadBackup(): Promise<void> {
  const data = buildBackup(settingsStore.get(), progressStore.get());
  const text = JSON.stringify(data, null, 2);
  const name = backupFileName(new Date(), activeProfile()?.name ?? '');
  const file = new File([text], name, { type: 'application/json' });
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (nav.canShare?.({ files: [file] }) && /iPad|iPhone|Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1) {
    try {
      await navigator.share({ files: [file], title: name });
      return;
    } catch {
      /* abgebrochen oder nicht möglich – Download versuchen */
    }
  }
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

/**
 * Übernimmt eine Sicherung in den aktiven Benutzer: Fortschritt und persönliche
 * Einstellungen. Geräte-Einstellungen (Klavier, Verzögerung, Klang) bleiben.
 */
export function applyBackup(b: BackupFile): void {
  settingsStore.set((s) => ({ ...s, ...pickPersonal(b.settings) }));
  progressStore.replace(b.progress);
}

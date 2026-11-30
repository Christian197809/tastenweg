import { createStore, isObject } from './store';

export type SoundTarget = 'klavier' | 'lautsprecher';

export interface ControlKeys {
  /** MIDI-Notennummern der Steuertasten am Klavier. */
  repeat: number;
  next: number;
  pause: number;
}

export interface Settings {
  setupDone: boolean;
  /** Wohin die App Töne schickt (Vorspielen, Bildschirm-Klaviatur). */
  soundTarget: SoundTarget;
  /** Gemessene Systemverzögerung in ms (nur positive Anteile, siehe Einrichtung). */
  latencyMs: number;
  /** Rohwert der letzten Messung (inkl. menschlichem Vorauseilen), nur zur Info. */
  latencyMeasuredMs: number | null;
  controlKeys: ControlKeys;
  controlKeysEnabled: boolean;
  /** Fingernummern auf der Klaviatur anzeigen. */
  showFingers: boolean;
  /** Notennamen auf allen weißen Tasten statt nur auf den Cs. */
  showAllNames: boolean;
  /** Metronom-Klick über den Lautsprecher (genauer) oder das Klavier. */
  metronomeTarget: SoundTarget;
  /** Ansicht im Rhythmusmodus. */
  showFallingNotes: boolean;
  /** Übungen als Tasten (Notennamen/fallende Noten) oder als Notenschrift zeigen. */
  notationView: 'tasten' | 'noten';
  /** Anschlag-Kalibrierung: typische Velocity bei „ganz leise“ und „ganz laut“. */
  dynamics: { soft: number; loud: number } | null;
  /** ES520 im Multi-Timbral-Modus: Begleitung auf Kanal 2 mit eigenem Klang. */
  accompSound: { enabled: boolean; program: number; volume: number };
  /** Nach 20 Minuten Üben an eine kurze Lockerungspause erinnern. */
  breakReminder: boolean;
}

export const DEFAULT_CONTROL_KEYS: ControlKeys = { repeat: 21, next: 23, pause: 24 }; // A0, H0, C1

export function defaultSettings(): Settings {
  return {
    setupDone: false,
    soundTarget: 'klavier',
    latencyMs: 0,
    latencyMeasuredMs: null,
    controlKeys: { ...DEFAULT_CONTROL_KEYS },
    controlKeysEnabled: true,
    showFingers: true,
    showAllNames: true,
    metronomeTarget: 'lautsprecher',
    showFallingNotes: true,
    notationView: 'tasten',
    dynamics: null,
    accompSound: { enabled: false, program: 1, volume: 90 },
    breakReminder: true,
  };
}

const isNote = (n: unknown): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= 127;

export function normalizeSettings(raw: unknown): Settings {
  const d = defaultSettings();
  if (!isObject(raw)) return d;
  const ck = isObject(raw.controlKeys) ? raw.controlKeys : {};
  return {
    setupDone: typeof raw.setupDone === 'boolean' ? raw.setupDone : d.setupDone,
    soundTarget: raw.soundTarget === 'lautsprecher' ? 'lautsprecher' : 'klavier',
    latencyMs: typeof raw.latencyMs === 'number' && raw.latencyMs >= 0 && raw.latencyMs < 500 ? raw.latencyMs : 0,
    latencyMeasuredMs: typeof raw.latencyMeasuredMs === 'number' ? raw.latencyMeasuredMs : null,
    controlKeys: {
      repeat: isNote(ck.repeat) ? ck.repeat : d.controlKeys.repeat,
      next: isNote(ck.next) ? ck.next : d.controlKeys.next,
      pause: isNote(ck.pause) ? ck.pause : d.controlKeys.pause,
    },
    controlKeysEnabled: typeof raw.controlKeysEnabled === 'boolean' ? raw.controlKeysEnabled : true,
    showFingers: typeof raw.showFingers === 'boolean' ? raw.showFingers : true,
    showAllNames: typeof raw.showAllNames === 'boolean' ? raw.showAllNames : true,
    metronomeTarget: raw.metronomeTarget === 'klavier' ? 'klavier' : 'lautsprecher',
    showFallingNotes: typeof raw.showFallingNotes === 'boolean' ? raw.showFallingNotes : true,
    notationView: raw.notationView === 'noten' ? 'noten' : 'tasten',
    breakReminder: typeof raw.breakReminder === 'boolean' ? raw.breakReminder : true,
    accompSound: isObject(raw.accompSound)
      ? {
          enabled: raw.accompSound.enabled === true,
          program: typeof raw.accompSound.program === 'number' ? Math.max(1, Math.min(128, Math.round(raw.accompSound.program))) : 1,
          volume: typeof raw.accompSound.volume === 'number' ? Math.max(0, Math.min(127, Math.round(raw.accompSound.volume))) : 90,
        }
      : d.accompSound,
    dynamics:
      isObject(raw.dynamics) && typeof raw.dynamics.soft === 'number' && typeof raw.dynamics.loud === 'number'
        ? { soft: raw.dynamics.soft, loud: raw.dynamics.loud }
        : null,
  };
}

export const settingsStore = createStore<Settings>('settings', defaultSettings, normalizeSettings);

/**
 * Aus einer Latenzmessung den Wert für die Timing-Bewertung ableiten.
 * Negative Werte bedeuten, dass der Spieler vor dem Klick anschlägt (normal) –
 * das ist keine Technik-Verzögerung und wird nicht verrechnet.
 */
export function latencyFromMeasurement(medianMs: number): number {
  if (!Number.isFinite(medianMs)) return 0;
  return Math.max(0, Math.min(250, Math.round(medianMs)));
}

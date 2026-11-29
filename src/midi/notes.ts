/** Deutsche Notennamen (H statt B). MIDI 60 = C4 = mittleres C. */
const NAMES = ['C', 'Cis', 'D', 'Dis', 'E', 'F', 'Fis', 'G', 'Gis', 'A', 'B', 'H'];

export const LOWEST_KEY = 21; // A0, tiefste Taste der 88er-Klaviatur
export const HIGHEST_KEY = 108; // C8
export const MIDDLE_C = 60;

export function noteName(note: number): string {
  const octave = Math.floor(note / 12) - 1;
  return `${NAMES[note % 12]}${octave}`;
}

export function isBlackKey(note: number): boolean {
  return [1, 3, 6, 8, 10].includes(note % 12);
}

/** Hinweis für Anfänger: Name + Zusatz für das mittlere C. */
export function friendlyNoteName(note: number): string {
  return note === MIDDLE_C ? 'C4 (mittleres C)' : noteName(note);
}

/** C-Dur-Tonleiter aufwärts und abwärts ab einem Grundton. */
export function cMajorScale(root = MIDDLE_C): number[] {
  const steps = [0, 2, 4, 5, 7, 9, 11, 12];
  const up = steps.map((s) => root + s);
  return [...up, ...up.slice(0, -1).reverse()];
}

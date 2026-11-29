import { noteName } from '../midi/notes';

export function navigate(path: string): void {
  location.hash = path;
}

/** Beschreibt eine Steuertaste anfängerfreundlich, z. B. „tiefstes A (A0)“. */
export function describeKey(note: number): string {
  const lowest: Record<number, string> = { 21: 'tiefstes A', 23: 'tiefstes H', 24: 'tiefstes C' };
  return lowest[note] ? `${lowest[note]} (${noteName(note)})` : noteName(note);
}

export const fmtPercent = (x: number) => `${Math.round(x * 100).toLocaleString('de-DE')} %`;

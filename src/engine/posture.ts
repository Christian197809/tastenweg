/**
 * Haltungs-Check (experimentell): einfache Kennzahlen aus Körper-Landmarken
 * (MediaPipe Pose, normierte Koordinaten 0–1, y nach unten).
 */

export interface Point {
  x: number;
  y: number;
  visibility?: number;
}

export interface Baseline {
  /** Abstand Ohren–Schultern relativ zur Schulterbreite (entspannt). */
  neck: number;
  /** Nase relativ zur Schulterlinie (entspannt). */
  head: number;
}

export interface PostureCheck {
  id: 'schultern-hoch' | 'schultern-schief' | 'kopf' | 'handgelenke';
  ok: boolean;
  text: string;
}

const L = { nose: 0, earL: 7, earR: 8, shL: 11, shR: 12, elL: 13, elR: 14, wrL: 15, wrR: 16 };
const visible = (p?: Point) => !!p && (p.visibility ?? 1) > 0.5;

export function measure(lm: Point[]): { neck: number; head: number; tilt: number; width: number } | null {
  const [sl, sr, el, er, nose] = [lm[L.shL], lm[L.shR], lm[L.earL], lm[L.earR], lm[L.nose]];
  if (!visible(sl) || !visible(sr) || !visible(nose)) return null;
  const width = Math.hypot(sr.x - sl.x, sr.y - sl.y);
  if (width < 0.05) return null;
  const shY = (sl.y + sr.y) / 2;
  const earY = visible(el) && visible(er) ? (el.y + er.y) / 2 : nose.y;
  const tilt = (Math.atan2(sr.y - sl.y, sr.x - sl.x) * 180) / Math.PI;
  const normTilt = Math.abs(tilt) > 90 ? 180 - Math.abs(tilt) : Math.abs(tilt);
  return { neck: (shY - earY) / width, head: (shY - nose.y) / width, tilt: normTilt, width };
}

/** Haltung bewerten – mit Kalibrierung (entspannte Sitzhaltung) werden die Grenzen persönlich. */
export function evaluatePosture(lm: Point[], baseline: Baseline | null): PostureCheck[] {
  const m = measure(lm);
  if (!m) return [];
  const out: PostureCheck[] = [];
  const neckRef = baseline?.neck ?? 0.55;
  const headRef = baseline?.head ?? 0.75;
  const lifted = m.neck < neckRef * 0.78;
  out.push({ id: 'schultern-hoch', ok: !lifted, text: lifted ? 'Schultern hochgezogen – locker fallen lassen' : 'Schultern locker' });
  const crooked = m.tilt > 7;
  out.push({ id: 'schultern-schief', ok: !crooked, text: crooked ? 'Schultern schief – gerade sitzen' : 'Schultern gerade' });
  const drooping = m.head < headRef * 0.7;
  out.push({ id: 'kopf', ok: !drooping, text: drooping ? 'Kopf hängt nach vorn – aufrichten' : 'Kopf aufrecht' });
  // Unterarme: möglichst waagerecht (nur wenn Ellbogen und Handgelenke im Bild sind)
  const arms = [
    [lm[L.elL], lm[L.wrL]],
    [lm[L.elR], lm[L.wrR]],
  ].filter(([e, w]) => visible(e) && visible(w));
  if (arms.length) {
    const angles = arms.map(([e, w]) => (Math.atan2(w.y - e.y, Math.abs(w.x - e.x) + 1e-6) * 180) / Math.PI);
    const avg = angles.reduce((a, b) => a + b, 0) / angles.length;
    const ok = Math.abs(avg) <= 25;
    out.push({ id: 'handgelenke', ok, text: ok ? 'Unterarme waagerecht' : avg > 0 ? 'Handgelenke hängen – Bank etwas höher?' : 'Handgelenke zu hoch – Bank etwas tiefer?' });
  }
  return out;
}

export function baselineFrom(lm: Point[]): Baseline | null {
  const m = measure(lm);
  return m ? { neck: m.neck, head: m.head } : null;
}

/**
 * Latenzkalibrierung: Der Nutzer spielt im Takt zu Klicks. Für jeden Klick wird
 * der nächstgelegene Anschlag gesucht; der Median der Abstände ist der Versatz,
 * der später bei der Timing-Bewertung abgezogen wird.
 */

export interface LatencyResult {
  /** Median-Versatz in ms (positiv = Anschläge kommen nach dem Klick an). */
  offsetMs: number;
  /** Streuung (mittlere absolute Abweichung vom Median) in ms. */
  spreadMs: number;
  /** Anzahl Klicks mit zugeordnetem Anschlag. */
  hits: number;
  /** Anzahl ausgewerteter Klicks. */
  clicks: number;
  offsets: number[];
}

export function median(values: number[]): number {
  if (values.length === 0) return NaN;
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

/**
 * @param clickTimes Zeitpunkte der gewerteten Klicks (ohne Einzähler), ms
 * @param noteTimes  Zeitpunkte der Anschläge (Note On), ms
 * @param intervalMs Abstand zwischen zwei Klicks
 */
export function computeLatency(
  clickTimes: number[],
  noteTimes: number[],
  intervalMs: number,
): LatencyResult {
  const window = intervalMs / 2;
  const used = new Set<number>();
  const offsets: number[] = [];

  for (const click of clickTimes) {
    let best = -1;
    let bestDist = Infinity;
    noteTimes.forEach((t, i) => {
      if (used.has(i)) return;
      const d = Math.abs(t - click);
      if (d < window && d < bestDist) {
        best = i;
        bestDist = d;
      }
    });
    if (best >= 0) {
      used.add(best);
      offsets.push(noteTimes[best] - click);
    }
  }

  const offsetMs = median(offsets);
  const spreadMs = offsets.length
    ? offsets.reduce((sum, o) => sum + Math.abs(o - offsetMs), 0) / offsets.length
    : NaN;
  return { offsetMs, spreadMs, hits: offsets.length, clicks: clickTimes.length, offsets };
}

/** Ergebnis gilt als brauchbar, wenn genug Treffer und nicht zu viel Streuung. */
export function isReliable(r: LatencyResult): boolean {
  return r.clicks > 0 && r.hits >= Math.ceil(r.clicks * 0.6) && r.spreadMs <= 60;
}

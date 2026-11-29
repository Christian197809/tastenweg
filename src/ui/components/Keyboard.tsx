import { HIGHEST_KEY, LOWEST_KEY, isBlackKey, noteName } from '../../midi/notes';

interface Props {
  /** Gedrückte Tasten (MIDI-Notennummer → Velocity). */
  active: Map<number, number>;
  low?: number;
  high?: number;
  /** Tasten, die markiert werden sollen (z. B. „als Nächstes spielen“). */
  marked?: Set<number>;
  /** C-Beschriftung unter den weißen C-Tasten. */
  labelCs?: boolean;
}

/**
 * Klaviatur als HTML: weiße Tasten im Flex-Layout, schwarze Tasten absolut
 * darüber. Skaliert auf jede Breite.
 */
export function Keyboard({ active, low = LOWEST_KEY, high = HIGHEST_KEY, marked, labelCs = true }: Props) {
  const whites: number[] = [];
  for (let n = low; n <= high; n++) if (!isBlackKey(n)) whites.push(n);
  const whiteWidth = 100 / whites.length;

  const blacks: { note: number; left: number }[] = [];
  for (let n = low; n <= high; n++) {
    if (!isBlackKey(n)) continue;
    const leftWhiteIndex = whites.indexOf(n - 1);
    if (leftWhiteIndex < 0) continue;
    blacks.push({ note: n, left: (leftWhiteIndex + 1) * whiteWidth - whiteWidth * 0.3 });
  }

  const cls = (n: number, base: string) =>
    `${base}${active.has(n) ? ' is-down' : ''}${marked?.has(n) ? ' is-marked' : ''}`;

  return (
    <div class="keyboard" role="img" aria-label={`Klaviatur ${noteName(low)} bis ${noteName(high)}`}>
      {whites.map((n) => (
        <div key={n} class={cls(n, 'key white')} style={{ width: `${whiteWidth}%` }}>
          {labelCs && n % 12 === 0 && <span class="key-label">{noteName(n)}</span>}
        </div>
      ))}
      {blacks.map(({ note, left }) => (
        <div key={note} class={cls(note, 'key black')} style={{ left: `${left}%`, width: `${whiteWidth * 0.6}%` }} />
      ))}
    </div>
  );
}

import { useRef } from 'preact/hooks';
import { HIGHEST_KEY, LOWEST_KEY, isBlackKey, noteName } from '../../midi/notes';
import { screenPress, screenRelease } from '../../input/inputBus';

const WHITE_NAMES = ['C', '', 'D', '', 'E', 'F', '', 'G', '', 'A', '', 'H'];

interface Props {
  /** Gedrückte Tasten (MIDI-Notennummer → Velocity). */
  active: Map<number, number>;
  low?: number;
  high?: number;
  /** „Als Nächstes spielen“ / Ziel-Tasten. */
  marked?: Set<number>;
  /** Schon gefundene/erledigte Tasten. */
  done?: Set<number>;
  /** Zuletzt falsch gespielte Taste. */
  wrong?: number | null;
  /** Fingernummern über Tasten. */
  fingers?: Record<number, number>;
  /** Beschriftung: nur Cs, alle weißen Tasten oder keine. */
  labels?: 'c' | 'white' | 'none';
  /** Tasten antippbar (Bildschirm-Klaviatur). */
  interactive?: boolean;
  size?: 'normal' | 'large';
}

/**
 * Klaviatur als HTML: weiße Tasten im Flex-Layout, schwarze absolut darüber.
 * Skaliert auf jede Breite; mit interactive auch per Touch spielbar.
 */
export function Keyboard(props: Props) {
  const { active, marked, done, wrong, fingers, labels = 'c', interactive = false, size = 'normal' } = props;
  let low = props.low ?? LOWEST_KEY;
  let high = props.high ?? HIGHEST_KEY;
  if (isBlackKey(low)) low -= 1;
  if (isBlackKey(high)) high += 1;

  const whites: number[] = [];
  for (let k = low; k <= high; k++) if (!isBlackKey(k)) whites.push(k);
  const ww = 100 / whites.length;

  const blacks: { note: number; left: number }[] = [];
  for (let k = low; k <= high; k++) {
    if (!isBlackKey(k)) continue;
    const i = whites.indexOf(k - 1);
    if (i >= 0) blacks.push({ note: k, left: (i + 1) * ww - ww * 0.3 });
  }

  const pointers = useRef(new Map<number, number>());
  const onDown = (e: PointerEvent) => {
    if (!interactive) return;
    const el = (e.target as HTMLElement).closest<HTMLElement>('[data-note]');
    if (!el) return;
    e.preventDefault();
    const note = Number(el.dataset.note);
    pointers.current.set(e.pointerId, note);
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    screenPress(note, 80);
  };
  const onUp = (e: PointerEvent) => {
    const note = pointers.current.get(e.pointerId);
    if (note === undefined) return;
    pointers.current.delete(e.pointerId);
    if (![...pointers.current.values()].includes(note)) screenRelease(note);
  };

  const cls = (k: number, base: string) => {
    let c = base;
    if (active.has(k)) c += ' is-down';
    if (wrong === k) c += ' is-wrong';
    else if (marked?.has(k)) c += ' is-marked';
    else if (done?.has(k)) c += ' is-done';
    return c;
  };
  const label = (k: number) => {
    if (labels === 'none') return null;
    if (k % 12 === 0) return noteName(k);
    return labels === 'white' ? WHITE_NAMES[k % 12] : null;
  };
  const finger = (k: number) => (fingers?.[k] ? <span class="key-finger">{fingers[k]}</span> : null);

  return (
    <div
      class={`keyboard${interactive ? ' is-interactive' : ''}${size === 'large' ? ' is-large' : ''}`}
      role="img"
      aria-label={`Klaviatur ${noteName(low)} bis ${noteName(high)}`}
      onPointerDown={onDown}
      onPointerUp={onUp}
      onPointerCancel={onUp}
    >
      {whites.map((k) => (
        <div key={k} data-note={k} class={cls(k, 'key white')} style={{ width: `${ww}%` }}>
          {finger(k)}
          {label(k) && <span class="key-label">{label(k)}</span>}
        </div>
      ))}
      {blacks.map(({ note, left }) => (
        <div key={note} data-note={note} class={cls(note, 'key black')} style={{ left: `${left}%`, width: `${ww * 0.6}%` }}>
          {finger(note)}
        </div>
      ))}
    </div>
  );
}

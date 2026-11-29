import { useEffect, useRef } from 'preact/hooks';
import { isBlackKey, noteName } from '../../midi/notes';

/**
 * Fallende Noten über der Klaviatur. Die Spalten passen exakt zu den Tasten
 * der Keyboard-Komponente mit demselben Bereich (low/high).
 */

export type FallingState = 'offen' | 'genau' | 'knapp' | 'falsch' | 'begleitung';

export interface FallingNote {
  /** null = beliebige Taste (breiter Balken). */
  note: number | null;
  /** Start in ms relativ zu Schlag 1 (nach dem Einzählen). */
  time: number;
  durationMs: number;
  finger?: number;
  state: FallingState;
}

interface Props {
  notes: FallingNote[];
  low: number;
  high: number;
  /** performance.now()-Zeit von Schlag 1; null = Vorschau (Zeit steht bei previewMs). */
  startAt: number | null;
  previewMs?: number;
  beatMs: number;
  beatsPerBar: number;
  /** Sichtbare Vorschau in ms (oberer Rand). */
  lookaheadMs?: number;
}

/** Position einer Taste als Anteil der Breite – gleiche Formel wie in Keyboard. */
export function keyGeometry(lowIn: number, highIn: number) {
  let low = lowIn;
  let high = highIn;
  if (isBlackKey(low)) low -= 1;
  if (isBlackKey(high)) high += 1;
  const whites: number[] = [];
  for (let k = low; k <= high; k++) if (!isBlackKey(k)) whites.push(k);
  const ww = 1 / whites.length;
  return (note: number): { x: number; w: number } | null => {
    if (note < low || note > high) return null;
    if (!isBlackKey(note)) return { x: whites.indexOf(note) * ww, w: ww };
    const i = whites.indexOf(note - 1);
    return { x: (i + 1) * ww - ww * 0.3, w: ww * 0.6 };
  };
}

function readColors() {
  const cs = getComputedStyle(document.documentElement);
  const v = (name: string) => cs.getPropertyValue(name).trim() || '#888';
  return {
    open: v('--chart-1'),
    good: v('--positive'),
    ok: v('--warning'),
    bad: v('--negative'),
    any: v('--chart-2'),
    line: v('--hairline'),
    bar: v('--ink-faint'),
    accomp: v('--chart-3'),
    hit: v('--accent-line'),
    label: v('--on-accent'),
    font: cs.getPropertyValue('--font-sans').trim() || 'sans-serif',
  };
}

export function FallingNotes(props: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const propsRef = useRef(props);
  propsRef.current = props;

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext('2d')!;
    let colors = readColors();
    const onTheme = () => (colors = readColors());
    window.addEventListener('themechange', onTheme);

    let w = 0;
    let h = 0;
    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    let raf = 0;
    const draw = () => {
      raf = requestAnimationFrame(draw);
      const p = propsRef.current;
      const now = p.startAt === null ? (p.previewMs ?? 0) : performance.now() - p.startAt;
      const look = p.lookaheadMs ?? p.beatMs * p.beatsPerBar * 1.5;
      const hitY = h - 4;
      const pxPerMs = (hitY - 4) / look;
      const geo = keyGeometry(p.low, p.high);
      ctx.clearRect(0, 0, w, h);

      // Schlag- und Taktlinien
      const firstBeat = Math.floor((now - 200) / p.beatMs);
      const lastBeat = Math.ceil((now + look) / p.beatMs);
      for (let b = firstBeat; b <= lastBeat; b++) {
        const y = hitY - (b * p.beatMs - now) * pxPerMs;
        if (y < 0 || y > hitY) continue;
        const isBar = ((b % p.beatsPerBar) + p.beatsPerBar) % p.beatsPerBar === 0;
        ctx.fillStyle = isBar ? colors.bar : colors.line;
        ctx.fillRect(0, Math.round(y), w, isBar ? 1.5 : 1);
      }
      // Spaltenlinien an jedem C
      ctx.fillStyle = colors.line;
      for (let k = p.low; k <= p.high; k++) {
        if (k % 12 !== 0) continue;
        const g = geo(k);
        if (g) ctx.fillRect(Math.round(g.x * w), 0, 1, hitY);
      }

      // Noten
      ctx.font = `600 ${Math.max(10, Math.min(16, w / 60))}px ${colors.font}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      for (const n of p.notes) {
        const yBottom = hitY - (n.time - now) * pxPerMs;
        const yTop = yBottom - Math.max(6, n.durationMs * pxPerMs - 3);
        if (yTop > hitY + 2 || yBottom < 0) continue;
        let x: number;
        let nw: number;
        if (n.note === null) {
          x = 8;
          nw = w - 16;
        } else {
          const g = geo(n.note);
          if (!g) continue;
          x = g.x * w + 1.5;
          nw = g.w * w - 3;
        }
        const color =
          n.state === 'begleitung'
            ? colors.accomp
            : n.state === 'genau' ? colors.good : n.state === 'knapp' ? colors.ok : n.state === 'falsch' ? colors.bad : n.note === null ? colors.any : colors.open;
        ctx.globalAlpha = n.state === 'offen' ? 1 : n.state === 'begleitung' ? 0.45 : 0.85;
        ctx.fillStyle = color;
        const top = Math.max(0, yTop);
        const bottom = Math.min(hitY, yBottom);
        roundRect(ctx, x, top, nw, Math.max(2, bottom - top), Math.min(8, nw / 3));
        ctx.globalAlpha = 1;
        if (bottom - top > 20 && nw > 16) {
          ctx.fillStyle = colors.label;
          const label = n.note === null ? 'tippen' : `${noteName(n.note).replace(/-?\d+$/, '')}${n.finger ? ` ${n.finger}` : ''}`;
          ctx.fillText(label, x + nw / 2, bottom - 4, nw - 4);
        }
      }

      // Anschlaglinie
      ctx.fillStyle = colors.hit;
      ctx.fillRect(0, hitY, w, 3);
    };
    draw();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener('themechange', onTheme);
    };
  }, []);

  return <canvas ref={canvasRef} class="falling-notes" aria-hidden="true" />;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.max(0, Math.min(r, h / 2, w / 2));
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
  ctx.fill();
}

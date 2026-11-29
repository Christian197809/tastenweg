import { useEffect, useRef } from 'preact/hooks';
import { isBlackKey, noteName } from '../../midi/notes';
import type { RollNote } from '../../engine/recording';

export type RollState = 'genau' | 'knapp' | 'falsch' | 'neutral';

interface Props {
  played: (RollNote & { state?: RollState })[];
  /** Vorlage (grau im Hintergrund). */
  template?: RollNote[];
  /** Abspielposition: Startzeit (performance.now) der laufenden Wiedergabe. */
  playheadStart?: number | null;
  speed?: number;
  height?: number;
}

function colors() {
  const cs = getComputedStyle(document.documentElement);
  const v = (n: string) => cs.getPropertyValue(n).trim() || '#888';
  return {
    played: v('--chart-1'),
    good: v('--positive'),
    ok: v('--warning'),
    bad: v('--negative'),
    template: v('--chart-3'),
    line: v('--hairline'),
    label: v('--ink-muted'),
    head: v('--chart-2'),
    font: cs.getPropertyValue('--font-sans').trim() || 'sans-serif',
  };
}

/**
 * Pianorolle: Zeit nach rechts, Tonhöhe nach oben. Die Vorlage liegt grau
 * dahinter, darüber die gespielten Töne (farbig nach Bewertung).
 */
export function PianoRoll({ played, template = [], playheadStart = null, speed = 1, height = 240 }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const data = useRef({ played, template, playheadStart, speed });
  data.current = { played, template, playheadStart, speed };

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext('2d')!;
    let c = colors();
    const onTheme = () => (c = colors());
    window.addEventListener('themechange', onTheme);
    let raf = 0;
    const draw = () => {
      raf = requestAnimationFrame(draw);
      const { played: p, template: t, playheadStart: ph, speed: sp } = data.current;
      const dpr = window.devicePixelRatio || 1;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const all = [...p, ...t];
      if (!all.length) {
        ctx.fillStyle = c.label;
        ctx.font = `14px ${c.font}`;
        ctx.fillText('Noch keine Töne', 12, 24);
        return;
      }
      let lo = Math.min(...all.map((n) => n.note)) - 2;
      let hi = Math.max(...all.map((n) => n.note)) + 2;
      if (hi - lo < 14) {
        const mid = (hi + lo) / 2;
        lo = Math.floor(mid - 7);
        hi = Math.ceil(mid + 7);
      }
      const end = Math.max(...all.map((n) => n.time + n.duration)) + 200;
      const labelW = 34;
      const rowH = (h - 8) / (hi - lo + 1);
      const xOf = (ms: number) => labelW + (ms / end) * (w - labelW - 8);
      const yOf = (note: number) => 4 + (hi - note) * rowH;

      // Zeilen (schwarze Tasten dunkler), C-Beschriftung
      ctx.font = `600 ${Math.min(12, rowH)}px ${c.font}`;
      ctx.textBaseline = 'middle';
      for (let k = lo; k <= hi; k++) {
        if (isBlackKey(k)) {
          ctx.fillStyle = c.line;
          ctx.fillRect(labelW, yOf(k), w - labelW, rowH);
        }
        if (k % 12 === 0) {
          ctx.fillStyle = c.label;
          ctx.fillText(noteName(k), 2, yOf(k) + rowH / 2);
          ctx.fillStyle = c.line;
          ctx.fillRect(labelW, yOf(k) + rowH, w - labelW, 1);
        }
      }
      const bar = (n: RollNote, color: string, alpha: number, inset: number) => {
        ctx.globalAlpha = alpha;
        ctx.fillStyle = color;
        const x = xOf(n.time);
        const ww = Math.max(3, xOf(n.time + n.duration) - x);
        ctx.fillRect(x, yOf(n.note) + inset, ww, Math.max(2, rowH - inset * 2));
        ctx.globalAlpha = 1;
      };
      for (const n of t) bar(n, c.template, 0.45, 0);
      for (const n of p) {
        const col = n.state === 'genau' ? c.good : n.state === 'knapp' ? c.ok : n.state === 'falsch' ? c.bad : c.played;
        bar(n, col, 0.95, Math.min(3, rowH * 0.2));
      }
      if (ph !== null && ph !== undefined) {
        const now = (performance.now() - ph) * sp;
        if (now >= 0 && now <= end) {
          ctx.fillStyle = c.head;
          ctx.fillRect(xOf(now), 0, 2, h);
        }
      }
    };
    draw();
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('themechange', onTheme);
    };
  }, []);

  return <canvas ref={ref} class="piano-roll" style={{ height: `${height}px` }} role="img" aria-label="Pianorolle der Aufnahme" />;
}

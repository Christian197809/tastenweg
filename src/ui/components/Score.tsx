import { useEffect, useRef, useState } from 'preact/hooks';
import { isBlackKey } from '../../midi/notes';

/**
 * Notenschrift mit VexFlow (wird erst bei Bedarf geladen, ca. 1 MB inkl. Notenschrift-Font).
 * Farben kommen aus dem Design-System; die aktuelle Note ist hervorgehoben.
 */

export type Clef = 'treble' | 'bass';
export type ScoreNoteState = 'normal' | 'current' | 'done' | 'wrong';

export interface ScoreNote {
  note: number;
  /** Dauer in Schlägen (1 = Viertel). Ohne Angabe: Viertel ohne Taktstriche. */
  duration?: number;
  /** Beginn in Schlägen (für Pausen zwischen Noten). */
  beat?: number;
  state?: ScoreNoteState;
}

interface Props {
  notes: ScoreNote[];
  clef?: Clef;
  beatsPerBar?: number;
  /** Vergrößerung (Standard passt sich der Breite an). */
  scale?: number;
  /** Taktangabe zeichnen (nur mit Dauern). */
  timeSignature?: boolean;
}

type VF = typeof import('vexflow');
let vfPromise: Promise<VF> | null = null;

export function loadVexFlow(): Promise<VF> {
  if (!vfPromise) {
    vfPromise = import('vexflow/bravura').then(async (m) => {
      try {
        await document.fonts.load('30px Bravura');
      } catch {
        /* Schrift kommt notfalls verzögert */
      }
      return m as unknown as VF;
    });
  }
  return vfPromise;
}

const LETTERS = ['c', 'c#', 'd', 'd#', 'e', 'f', 'f#', 'g', 'g#', 'a', 'a#', 'b'];

/** MIDI → VexFlow-Schlüssel, z. B. 60 → "c/4" (VexFlow nutzt englische Namen intern). */
export function vfKey(note: number): string {
  return `${LETTERS[note % 12]}/${Math.floor(note / 12) - 1}`;
}

export function autoClef(notes: number[]): Clef {
  if (!notes.length) return 'treble';
  const avg = notes.reduce((a, b) => a + b, 0) / notes.length;
  return avg < 60 ? 'bass' : 'treble';
}

const DUR: Record<string, string> = { '4': 'w', '3': 'hd', '2': 'h', '1.5': 'qd', '1': 'q', '0.5': '8', '0.25': '16' };

function durCode(beats: number): string {
  return DUR[String(beats)] ?? 'q';
}

function colors() {
  const cs = getComputedStyle(document.documentElement);
  const v = (n: string) => cs.getPropertyValue(n).trim();
  return { ink: v('--ink'), current: v('--chart-2'), done: v('--positive'), wrong: v('--negative') };
}

export function Score({ notes, clef, beatsPerBar = 4, scale, timeSignature = true }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [vf, setVf] = useState<VF | null>(null);
  const [width, setWidth] = useState(0);
  const [themeTick, setThemeTick] = useState(0);

  useEffect(() => {
    let alive = true;
    void loadVexFlow().then((m) => alive && setVf(m));
    const ro = new ResizeObserver(([e]) => setWidth(Math.round(e.contentRect.width)));
    if (ref.current) ro.observe(ref.current);
    const onTheme = () => setThemeTick((t) => t + 1);
    window.addEventListener('themechange', onTheme);
    return () => {
      alive = false;
      ro.disconnect();
      window.removeEventListener('themechange', onTheme);
    };
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!vf || !el || width < 50) return;
    el.innerHTML = '';
    try {
      draw(vf, el, notes, clef ?? autoClef(notes.map((n) => n.note)), beatsPerBar, width, scale, timeSignature);
    } catch (err) {
      console.warn('Notenschrift konnte nicht gezeichnet werden', err);
    }
  }, [vf, width, notes, clef, beatsPerBar, scale, timeSignature, themeTick]);

  return (
    <div class="score" ref={ref} role="img" aria-label="Notenschrift">
      {!vf && <div class="t-micro">Noten werden geladen …</div>}
    </div>
  );
}

function draw(
  vf: VF,
  el: HTMLElement,
  notes: ScoreNote[],
  clef: Clef,
  beatsPerBar: number,
  width: number,
  scaleIn: number | undefined,
  timeSignature: boolean,
) {
  const { Renderer, Stave, StaveNote, Voice, Formatter, Accidental, Beam } = vf;
  const c = colors();
  const s = scaleIn ?? (width > 900 ? 1.6 : width > 600 ? 1.4 : 1.15);
  const logicalW = width / s;
  const timed = notes.length > 0 && notes.every((n) => n.duration !== undefined);

  // In Takte aufteilen (mit Pausen in Lücken), sonst eine Zeile ohne Taktstriche
  type Item = { kind: 'note'; n: ScoreNote } | { kind: 'rest'; beats: number };
  const measures: Item[][] = [];
  if (timed) {
    let pos = 0;
    let current: Item[] = [];
    let inBar = 0;
    const push = (it: Item, beats: number) => {
      current.push(it);
      inBar += beats;
      if (inBar >= beatsPerBar - 1e-6) {
        measures.push(current);
        current = [];
        inBar = 0;
      }
    };
    for (const n of notes) {
      const start = n.beat ?? pos;
      let gap = start - pos;
      while (gap > 1e-6) {
        const r = Math.min(gap, beatsPerBar - inBar, gap >= 2 && inBar % 2 === 0 ? 2 : 1);
        push({ kind: 'rest', beats: r }, r);
        gap -= r;
      }
      push({ kind: 'note', n }, n.duration!);
      pos = start + n.duration!;
    }
    if (current.length) measures.push(current);
  } else {
    measures.push(notes.map((n) => ({ kind: 'note' as const, n })));
  }

  // Zeilen bilden: Taktbreite nach Notenzahl
  const firstExtra = 70 + (timed && timeSignature ? 30 : 0);
  const measureW = (m: Item[], first: boolean) => Math.max(timed ? 120 : 200, m.length * (timed ? 46 : 52)) + (first ? firstExtra : 0);
  const rows: Item[][][] = [];
  let row: Item[][] = [];
  let used = 0;
  for (const m of measures) {
    const w = measureW(m, row.length === 0);
    if (row.length && used + w > logicalW - 10) {
      rows.push(row);
      row = [];
      used = 0;
    }
    row.push(m);
    used += measureW(m, row.length === 1);
  }
  if (row.length) rows.push(row);

  const rowH = 110;
  const renderer = new Renderer(el as HTMLDivElement, Renderer.Backends.SVG);
  renderer.resize(width, Math.ceil(rows.length * rowH * s + 10));
  const ctx = renderer.getContext();
  ctx.scale(s, s);
  ctx.setFillStyle(c.ink);
  ctx.setStrokeStyle(c.ink);

  rows.forEach((r, ri) => {
    const natural = r.map((m, i) => measureW(m, i === 0));
    const total = natural.reduce((a, b) => a + b, 0);
    // Letzte Zeile nicht künstlich strecken, wenn sie kurz ist
    const stretch = ri < rows.length - 1 || total > logicalW * 0.6 ? (logicalW - 10) / total : 1;
    let x = 5;
    r.forEach((m, mi) => {
      const w = natural[mi] * stretch;
      const stave = new Stave(x, ri * rowH, w);
      if (mi === 0) {
        stave.addClef(clef);
        if (ri === 0 && timed && timeSignature) stave.addTimeSignature(`${beatsPerBar}/4`);
      }
      if (!timed) stave.setEndBarType(vf.Barline.type.NONE);
      stave.setContext(ctx).draw();

      const tickables = m.map((it) => {
        if (it.kind === 'rest') {
          return new StaveNote({ keys: [clef === 'bass' ? 'd/3' : 'b/4'], duration: `${durCode(it.beats)}r`, clef });
        }
        const n = it.n;
        const code = timed ? durCode(n.duration!) : 'q';
        const sn = new StaveNote({ keys: [vfKey(n.note)], duration: code, clef, autoStem: true });
        if (code.endsWith('d')) vf.Dot.buildAndAttach([sn], { all: true });
        if (isBlackKey(n.note)) sn.addModifier(new Accidental('#'), 0);
        const col = n.state === 'current' ? c.current : n.state === 'done' ? c.done : n.state === 'wrong' ? c.wrong : c.ink;
        sn.setStyle({ fillStyle: col, strokeStyle: col });
        return sn;
      });
      if (!tickables.length) {
        x += w;
        return;
      }
      const voice = new Voice({ numBeats: beatsPerBar, beatValue: 4 });
      voice.setMode(Voice.Mode.SOFT);
      voice.addTickables(tickables);
      const beams = timed ? Beam.generateBeams(tickables.filter((t) => !t.isRest())) : [];
      new Formatter().joinVoices([voice]).format([voice], w - (mi === 0 ? firstExtra : 0) - 20);
      voice.draw(ctx, stave);
      beams.forEach((b) => b.setStyle({ fillStyle: c.ink, strokeStyle: c.ink }).setContext(ctx).draw());
      x += w;
    });
  });
}

import { useEffect, useRef, useState } from 'preact/hooks';
import { accidentalFor, spell, type KeySig } from '../../midi/spelling';

/**
 * Notenschrift mit VexFlow (wird erst bei Bedarf geladen, ca. 1 MB inkl. Notenschrift-Font).
 * Farben kommen aus dem Design-System; die aktuelle Note ist hervorgehoben.
 */

export type Clef = 'treble' | 'bass';
export type ScoreNoteState = 'normal' | 'current' | 'done' | 'wrong' | 'begleitung';

export interface ScoreNote {
  note: number;
  /** Dauer in Schlägen (1 = Viertel). Ohne Angabe: Viertel ohne Taktstriche. */
  duration?: number;
  /** Beginn in Schlägen (für Pausen zwischen Noten). */
  beat?: number;
  state?: ScoreNoteState;
  /** System im Klaviersatz; ohne Angabe: nach `clef` bzw. Tonhöhe. */
  staff?: Clef;
  dyn?: 'p' | 'mf' | 'f';
  /** „Ped.“ unter die Note schreiben. */
  pedal?: boolean;
  /** Staccato-Punkt. */
  staccato?: boolean;
  /** Zusätzlicher Text unter der Note (z. B. „cresc.“). */
  text?: string;
}

interface Props {
  notes: ScoreNote[];
  clef?: Clef;
  beatsPerBar?: number;
  /** Tonart (Vorzeichen am Zeilenanfang). */
  keySig?: KeySig;
  /** Schwarze Tasten als b statt # schreiben (z. B. Es statt Dis). */
  preferFlats?: boolean;
  /** Auftakt: so viele Schläge vor dem ersten vollen Takt. */
  pickup?: number;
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
  return { ink: v('--ink'), current: v('--chart-2'), done: v('--positive'), wrong: v('--negative'), faint: v('--ink-faint') };
}

export function Score({ notes, clef, beatsPerBar = 4, scale, timeSignature = true, keySig = 'C', preferFlats = false, pickup = 0 }: Props) {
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
      draw(vf, el, notes, clef ?? autoClef(notes.map((n) => n.note)), beatsPerBar, width, scale, timeSignature, keySig, preferFlats, pickup);
    } catch (err) {
      console.warn('Notenschrift konnte nicht gezeichnet werden', err);
    }
  }, [vf, width, notes, clef, beatsPerBar, scale, timeSignature, themeTick, keySig, preferFlats, pickup]);

  return (
    <div class="score" ref={ref} role="img" aria-label="Notenschrift">
      {!vf && <div class="t-micro">Noten werden geladen …</div>}
    </div>
  );
}

type Item = { kind: 'note'; n: ScoreNote; chord: ScoreNote[]; beats: number; tie: boolean } | { kind: 'rest'; beats: number };

const PIECES = [4, 3, 2, 1.5, 1, 0.5, 0.25];

/** Dauer in darstellbare Notenwerte zerlegen (z. B. 2,5 → 2 + 0,5). */
export function splitDuration(d: number): number[] {
  const out: number[] = [];
  let rest = d;
  while (rest > 1e-6) {
    const p = PIECES.find((x) => x <= rest + 1e-6) ?? 0.25;
    out.push(p);
    rest -= p;
  }
  return out;
}

/**
 * Noten eines Systems in Takte aufteilen. Lücken werden mit Pausen gefüllt,
 * Noten über den Taktstrich werden geteilt und mit Haltebogen verbunden.
 */
export function toMeasures(notes: ScoreNote[], beatsPerBar: number, totalBeats: number, pickup = 0): Item[][] {
  const measures: Item[][] = [];
  let current: Item[] = [];
  let inBar = pickup > 0 ? beatsPerBar - pickup : 0;
  let pos = 0;
  const closeIfFull = () => {
    if (inBar >= beatsPerBar - 1e-6) {
      measures.push(current);
      current = [];
      inBar = 0;
    }
  };
  const rest = (until: number) => {
    let gap = until - pos;
    while (gap > 1e-6) {
      const room = beatsPerBar - inBar;
      const r = Math.min(gap, room, inBar === 0 && gap >= beatsPerBar ? beatsPerBar : gap >= 2 && inBar % 2 === 0 ? 2 : 1);
      current.push({ kind: 'rest', beats: r });
      inBar += r;
      gap -= r;
      pos += r;
      closeIfFull();
    }
  };
  // Gleichzeitige Noten gleicher Dauer werden zu einem Akkord
  const sorted = [...notes].sort((a, b) => (a.beat ?? 0) - (b.beat ?? 0) || a.note - b.note);
  const groups: ScoreNote[][] = [];
  for (const x of sorted) {
    const g = groups[groups.length - 1];
    if (g && Math.abs((g[0].beat ?? 0) - (x.beat ?? 0)) < 1e-6 && Math.abs(g[0].duration! - x.duration!) < 1e-6) g.push(x);
    else groups.push([x]);
  }
  for (const chord of groups) {
    const n = chord[0];
    if ((n.beat ?? pos) < pos - 1e-6) continue; // überlappende Stimmen innerhalb eines Systems: nicht darstellbar
    rest(n.beat ?? pos);
    let remaining = n.duration!;
    while (remaining > 1e-6) {
      const chunk = Math.min(remaining, beatsPerBar - inBar);
      const pieces = splitDuration(chunk);
      pieces.forEach((p, i) => {
        const last = i === pieces.length - 1 && remaining - chunk <= 1e-6;
        current.push({ kind: 'note', n, chord, beats: p, tie: !last });
        inBar += p;
      });
      remaining -= chunk;
      pos += chunk;
      closeIfFull();
    }
  }
  rest(totalBeats);
  if (current.length) measures.push(current);
  return measures;
}

function draw(
  vf: VF,
  el: HTMLElement,
  notesIn: ScoreNote[],
  clef: Clef,
  beatsPerBarIn: number,
  width: number,
  scaleIn: number | undefined,
  timeSignatureIn: boolean,
  keySig: KeySig,
  preferFlats: boolean,
  pickup: number,
) {
  const { Renderer, Stave, StaveNote, Voice, Formatter, Accidental, Beam, StaveConnector, StaveTie } = vf;
  const c = colors();
  const s = scaleIn ?? (width > 900 ? 1.6 : width > 600 ? 1.4 : 1.15);

  // Ohne Dauern: Viertel nacheinander, ein „Takt“ ohne Taktangabe und Taktstriche
  const timed = notesIn.length > 0 && notesIn.every((n) => n.duration !== undefined);
  const notes = timed ? notesIn : notesIn.map((n, i) => ({ ...n, beat: i, duration: 1 }));
  const beatsPerBar = timed ? beatsPerBarIn : Math.max(1, notes.length);
  const timeSignature = timed && timeSignatureIn;

  const staffOf = (n: ScoreNote): Clef => n.staff ?? clef;
  const staves: Clef[] = [...new Set(notes.map(staffOf))].sort((a) => (a === 'treble' ? -1 : 1));
  if (!staves.length) staves.push(clef);
  const grand = staves.length > 1;
  // Klaviersatz braucht doppelt so viel Höhe – etwas kleiner zeichnen
  const sc = grand ? Math.min(s, 1.3) : s;
  const pu = timed ? pickup : 0;
  const end = Math.max(...notes.map((n) => (n.beat ?? 0) + n.duration!));
  const total = Math.ceil((end + (beatsPerBar - pu) % beatsPerBar) / beatsPerBar - 1e-9) * beatsPerBar - ((beatsPerBar - pu) % beatsPerBar);
  const perStaff = staves.map((st) => toMeasures(notes.filter((n) => staffOf(n) === st), beatsPerBar, total, pu));
  const measureCount = Math.max(...perStaff.map((m) => m.length));

  const logicalW = width / sc;
  const left = grand ? 22 : 5;
  const keyCount = { C: 0, Am: 0, G: 1, Em: 1, F: 1, Dm: 1, D: 2, Bb: 2 }[keySig] ?? 0;
  const firstExtra = 70 + (timeSignature ? 30 : 0) + keyCount * 12;
  const measureW = (mi: number, first: boolean) => {
    const count = Math.max(...perStaff.map((m) => m[mi]?.length ?? 1));
    return Math.max(timed ? 120 : 200, count * (timed ? 46 : 52)) + (first ? firstExtra : 0);
  };
  const rows: number[][] = [];
  let row: number[] = [];
  let used = 0;
  for (let mi = 0; mi < measureCount; mi++) {
    const w = measureW(mi, row.length === 0);
    if (row.length && used + w > logicalW - left - 5) {
      rows.push(row);
      row = [];
      used = 0;
    }
    row.push(mi);
    used += measureW(mi, row.length === 1);
  }
  if (row.length) rows.push(row);

  const staffGap = 95;
  const rowH = staves.length * staffGap + (grand ? 25 : 15);
  const renderer = new Renderer(el as HTMLDivElement, Renderer.Backends.SVG);
  renderer.resize(width, Math.ceil(rows.length * rowH * sc + 10));
  const ctx = renderer.getContext();
  ctx.scale(sc, sc);
  ctx.setFillStyle(c.ink);
  ctx.setStrokeStyle(c.ink);

  const colorOf = (st?: ScoreNoteState) =>
    st === 'current' ? c.current : st === 'done' ? c.done : st === 'wrong' ? c.wrong : st === 'begleitung' ? c.faint : c.ink;

  // Haltebögen: Noten-Teile, die mit dem nächsten verbunden sind
  const tieChain: { sn: InstanceType<VF['StaveNote']>; tie: boolean; row: number }[] = [];

  rows.forEach((r, ri) => {
    const natural = r.map((mi, i) => measureW(mi, i === 0));
    const sum = natural.reduce((a, b) => a + b, 0);
    const stretch = ri < rows.length - 1 || sum > logicalW * 0.6 ? (logicalW - left - 5) / sum : 1;
    let x = left;
    r.forEach((mi, i) => {
      const w = natural[i] * stretch;
      const staveObjs = staves.map((st, si) => {
        const stave = new Stave(x, ri * rowH + si * staffGap, w);
        if (i === 0) {
          stave.addClef(st);
          if (keySig !== 'C' && keySig !== 'Am') stave.addKeySignature(keySig);
          if (ri === 0 && timeSignature) stave.addTimeSignature(`${beatsPerBar}/4`);
        }
        if (!timed) stave.setEndBarType(vf.Barline.type.NONE);
        stave.setContext(ctx).draw();
        return stave;
      });
      if (grand) {
        if (i === 0) new StaveConnector(staveObjs[0], staveObjs[1]).setType('brace').setContext(ctx).draw();
        new StaveConnector(staveObjs[0], staveObjs[1]).setType('singleLeft').setContext(ctx).draw();
        if (i === r.length - 1) new StaveConnector(staveObjs[0], staveObjs[1]).setType('singleRight').setContext(ctx).draw();
      }

      const voices: InstanceType<VF['Voice']>[] = [];
      const shown = new Map<string, string>();
      const allBeams: InstanceType<VF['Beam']>[] = [];
      staves.forEach((st, si) => {
        const items = perStaff[si][mi] ?? [{ kind: 'rest' as const, beats: beatsPerBar }];
        const tickables = items.map((it) => {
          if (it.kind === 'rest') {
            return new StaveNote({ keys: [st === 'bass' ? 'd/3' : 'b/4'], duration: `${durCode(it.beats)}r`, clef: st });
          }
          const n = it.n;
          const code = durCode(it.beats);
          const sps = it.chord.map((c) => spell(c.note, keySig, preferFlats));
          const sn = new StaveNote({ keys: sps.map((sp) => `${sp.letter}${sp.acc}/${sp.octave}`), duration: code, clef: st, autoStem: true });
          if (code.endsWith('d')) vf.Dot.buildAndAttach([sn], { all: true });
          // Vorzeichen nur, wenn nicht in der Tonart und nicht schon im Takt gesetzt
          sps.forEach((sp, ki) => {
            const need = accidentalFor(sp, keySig);
            const memKey = `${sp.letter}${sp.octave}`;
            const prior = shown.get(memKey);
            if (prior !== undefined ? prior !== (sp.acc || 'n') : need) sn.addModifier(new Accidental(sp.acc === '' ? 'n' : sp.acc), ki);
            shown.set(memKey, sp.acc || 'n');
          });
          tieChain.push({ sn, tie: it.tie, row: ri });
          if (n.staccato) sn.addModifier(new vf.Articulation('a.').setPosition(vf.Modifier.Position.ABOVE), 0);
          const marks = [n.dyn, n.text, n.pedal ? 'Ped.' : null].filter(Boolean).join(' ');
          if (marks) {
            const an = new vf.Annotation(marks).setVerticalJustification(vf.Annotation.VerticalJustify.BOTTOM);
            an.setFont('Academico', 14, n.dyn ? 'bold' : 'normal', 'italic');
            sn.addModifier(an, 0);
          }
          const col = colorOf(n.state);
          sn.setStyle({ fillStyle: col, strokeStyle: col });
          return sn;
        });
        const voice = new Voice({ numBeats: beatsPerBar, beatValue: 4 });
        voice.setMode(Voice.Mode.SOFT);
        voice.addTickables(tickables);
        voices.push(voice);
        if (timed) allBeams.push(...Beam.generateBeams(tickables.filter((t) => !t.isRest())));
      });
      const formatter = new Formatter();
      voices.forEach((v) => formatter.joinVoices([v]));
      formatter.format(voices, w - (i === 0 ? firstExtra : 0) - 20);
      voices.forEach((v, si) => v.draw(ctx, staveObjs[si]));
      allBeams.forEach((b) => b.setStyle({ fillStyle: c.ink, strokeStyle: c.ink }).setContext(ctx).draw());
      x += w;
    });
  });

  // Haltebögen zeichnen (je Stimme ist die Reihenfolge der Teile erhalten)
  for (let k = 0; k < tieChain.length - 1; k++) {
    const a = tieChain[k];
    if (!a.tie) continue;
    const b = tieChain.slice(k + 1).find((x) => x.sn.getKeys()[0] === a.sn.getKeys()[0]);
    if (!b) continue;
    if (a.row === b.row) {
      new StaveTie({ firstNote: a.sn, lastNote: b.sn, firstIndexes: [0], lastIndexes: [0] }).setContext(ctx).draw();
    } else {
      new StaveTie({ firstNote: a.sn, lastNote: null, firstIndexes: [0], lastIndexes: [0] }).setContext(ctx).draw();
      new StaveTie({ firstNote: null, lastNote: b.sn, firstIndexes: [0], lastIndexes: [0] }).setContext(ctx).draw();
    }
  }
}

import type { Illustration as Kind } from '../../content/types';

/** Einfache Linienzeichnungen für Info-Schritte (Farben aus dem Design-System). */
export function Illustration({ kind }: { kind: Kind }) {
  if (kind === 'sitzen') return <Sitting />;
  if (kind === 'handhaltung') return <HandShape />;
  if (kind === 'notenwerte') return <NoteValues />;
  return <FingerNumbers />;
}

const stroke = { fill: 'none', stroke: 'currentColor', 'stroke-width': 2.4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' } as const;

function Sitting() {
  return (
    <svg class="illustration" viewBox="0 0 320 200" role="img" aria-label="Seitenansicht: sitzen am Klavier mit waagerechten Unterarmen">
      {/* Klavier */}
      <rect x="236" y="70" width="70" height="20" rx="3" {...stroke} />
      <path d="M244 90v95M298 90v95" {...stroke} />
      <path d="M236 70h70V20" {...stroke} />
      {/* Bank */}
      <path d="M70 130h80M80 130v55M140 130v55" {...stroke} />
      {/* Person */}
      <circle cx="112" cy="40" r="15" {...stroke} />
      <path d="M112 56 118 126" {...stroke} />
      <path d="M116 72 160 96" {...stroke} />
      <path d="M160 96h76" stroke="var(--accent-line)" stroke-width="4" stroke-linecap="round" />
      <path d="M118 126h66v58" {...stroke} />
      <path d="M184 184h16" {...stroke} />
      <text x="168" y="118" class="illu-label">Unterarm waagerecht</text>
      <text x="196" y="178" class="illu-label">Fuß flach</text>
    </svg>
  );
}

function HandShape() {
  return (
    <svg class="illustration" viewBox="0 0 320 180" role="img" aria-label="Runde Handhaltung über den Tasten">
      <path d="M20 150h280" {...stroke} />
      <path d="M40 150v-14M80 150v-14M120 150v-14M160 150v-14M200 150v-14M240 150v-14M280 150v-14" {...stroke} stroke-width="1.6" />
      <path d="M40 112c20-60 140-80 200-40 18 12 26 30 24 50" {...stroke} />
      <path d="M86 92c-4 20-2 36 6 44M126 80c-4 24-2 44 6 56M166 78c-2 26 0 44 6 58M204 86c0 22 2 38 8 50" stroke="var(--accent-line)" stroke-width="3" fill="none" stroke-linecap="round" />
      <circle cx="160" cy="96" r="22" stroke="var(--chart-2)" stroke-width="2" stroke-dasharray="4 5" fill="none" />
      <text x="190" y="40" class="illu-label">wie ein kleiner Ball</text>
    </svg>
  );
}

function FingerNumbers() {
  const finger = (x: number, h: number, num: number, key: string) => (
    <g key={key}>
      <rect x={x} y={150 - h} width="26" height={h} rx="13" {...stroke} />
      <circle cx={x + 13} cy={150 - h + 16} r="11" fill="var(--accent)" />
      <text x={x + 13} y={150 - h + 21} text-anchor="middle" class="illu-num">{num}</text>
    </g>
  );
  // Linke Hand: 5 4 3 2 1 (Daumen innen), rechte Hand: 1 2 3 4 5
  const left = [
    [20, 60, 5],
    [50, 82, 4],
    [80, 92, 3],
    [110, 84, 2],
    [138, 50, 1],
  ];
  const right = [
    [156, 50, 1],
    [184, 84, 2],
    [214, 92, 3],
    [244, 82, 4],
    [274, 60, 5],
  ];
  return (
    <svg class="illustration" viewBox="0 0 320 190" role="img" aria-label="Fingernummern: Daumen 1 bis kleiner Finger 5, in beiden Händen">
      {left.map(([x, h, num]) => finger(x, h, num, `l${num}`))}
      {right.map(([x, h, num]) => finger(x, h, num, `r${num}`))}
      <path d="M20 150c0 24 140 24 144 0M156 150c4 24 144 24 144 0" {...stroke} />
      <text x="84" y="186" text-anchor="middle" class="illu-label">links</text>
      <text x="236" y="186" text-anchor="middle" class="illu-label">rechts</text>
    </svg>
  );
}

function NoteValues() {
  // Ganze, Halbe, Viertel, Achtel mit Dauer in Schlägen
  const head = (cx: number, filled: boolean) => (
    <ellipse cx={cx} cy="96" rx="11" ry="8" transform={`rotate(-20 ${cx} 96)`} fill={filled ? 'currentColor' : 'none'} stroke="currentColor" stroke-width="2.4" />
  );
  const stem = (cx: number) => <path d={`M${cx + 10} 93V44`} {...stroke} />;
  return (
    <svg class="illustration" viewBox="0 0 320 170" role="img" aria-label="Notenwerte: Ganze Note 4 Schläge, Halbe 2, Viertel 1, Achtel einen halben Schlag">
      {head(40, false)}
      {head(115, false)}
      {stem(115)}
      {head(190, true)}
      {stem(190)}
      {head(265, true)}
      {stem(265)}
      <path d="M275 44c10 8 18 14 14 30" {...stroke} />
      <text x="40" y="132" text-anchor="middle" class="illu-label">Ganze</text>
      <text x="115" y="132" text-anchor="middle" class="illu-label">Halbe</text>
      <text x="190" y="132" text-anchor="middle" class="illu-label">Viertel</text>
      <text x="265" y="132" text-anchor="middle" class="illu-label">Achtel</text>
      <text x="40" y="156" text-anchor="middle" class="illu-strong">4</text>
      <text x="115" y="156" text-anchor="middle" class="illu-strong">2</text>
      <text x="190" y="156" text-anchor="middle" class="illu-strong">1</text>
      <text x="265" y="156" text-anchor="middle" class="illu-strong">½</text>
    </svg>
  );
}

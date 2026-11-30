import { describe, expect, it } from 'vitest';
import { baselineFrom, evaluatePosture, type Point } from './posture';

function body(opts: { shoulderY?: number; tiltDy?: number; noseY?: number; wristDy?: number } = {}): Point[] {
  const p: Point[] = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 0 }));
  const sy = opts.shoulderY ?? 0.6;
  p[0] = { x: 0.5, y: opts.noseY ?? 0.3, visibility: 1 };
  p[7] = { x: 0.45, y: 0.32, visibility: 1 };
  p[8] = { x: 0.55, y: 0.32, visibility: 1 };
  p[11] = { x: 0.35, y: sy, visibility: 1 };
  p[12] = { x: 0.65, y: sy + (opts.tiltDy ?? 0), visibility: 1 };
  p[13] = { x: 0.3, y: 0.8, visibility: 1 };
  p[14] = { x: 0.7, y: 0.8, visibility: 1 };
  p[15] = { x: 0.45, y: 0.8 + (opts.wristDy ?? 0), visibility: 1 };
  p[16] = { x: 0.55, y: 0.8 + (opts.wristDy ?? 0), visibility: 1 };
  return p;
}

describe('Haltungs-Check', () => {
  const base = baselineFrom(body())!;
  it('entspannt ist alles in Ordnung', () => {
    expect(evaluatePosture(body(), base).every((c) => c.ok)).toBe(true);
  });
  it('erkennt hochgezogene und schiefe Schultern', () => {
    const lifted = evaluatePosture(body({ shoulderY: 0.48 }), base);
    expect(lifted.find((c) => c.id === 'schultern-hoch')!.ok).toBe(false);
    const crooked = evaluatePosture(body({ tiltDy: 0.08 }), base);
    expect(crooked.find((c) => c.id === 'schultern-schief')!.ok).toBe(false);
  });
  it('erkennt hängenden Kopf und hängende Handgelenke', () => {
    expect(evaluatePosture(body({ noseY: 0.5 }), base).find((c) => c.id === 'kopf')!.ok).toBe(false);
    expect(evaluatePosture(body({ wristDy: 0.12 }), base).find((c) => c.id === 'handgelenke')!.text).toContain('hängen');
  });
  it('ohne Schultern im Bild keine Aussage', () => {
    expect(evaluatePosture(Array.from({ length: 33 }, () => ({ x: 0, y: 0, visibility: 0 })), null)).toEqual([]);
  });
});

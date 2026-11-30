import { useEffect, useRef, useState } from 'preact/hooks';
import { baselineFrom, evaluatePosture, type Baseline, type Point, type PostureCheck } from '../../engine/posture';
import { profileLocalKey } from '../../storage/profiles';

type Phase = 'aus' | 'laedt' | 'an' | 'fehler';

const WASM = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.2.3/wasm';
const MODEL = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';
const BASE_KEY = 'tw-haltung-basis';

/**
 * Haltungs-Check (experimentell): Die Frontkamera schätzt Schultern, Kopf und
 * Unterarme. Alles läuft auf dem Gerät – es werden keine Bilder gespeichert
 * oder verschickt (nur das Erkennungsmodell wird einmal geladen).
 */
export function PosturePage() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [phase, setPhase] = useState<Phase>('aus');
  const [error, setError] = useState('');
  const [checks, setChecks] = useState<PostureCheck[]>([]);
  const [baseline, setBaseline] = useState<Baseline | null>(() => {
    try {
      return JSON.parse(localStorage.getItem(profileLocalKey(BASE_KEY)) ?? 'null');
    } catch {
      return null;
    }
  });
  const lastLm = useRef<Point[] | null>(null);
  const stopRef = useRef<() => void>(() => undefined);
  const baselineRef = useRef(baseline);
  baselineRef.current = baseline;

  useEffect(() => () => stopRef.current(), []);

  const start = async () => {
    setPhase('laedt');
    setError('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setPhase('fehler');
      setError('Dieser Browser gibt keinen Kamerazugriff frei. Im MIDIWeb Browser fehlt das eventuell – probier Tastenweg dafür in Safari.');
      return;
    }
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: 640, height: 480 }, audio: false });
    } catch {
      setPhase('fehler');
      setError('Die Kamera wurde nicht freigegeben. Erlaube den Kamerazugriff in den Einstellungen des Browsers.');
      return;
    }
    const video = videoRef.current!;
    video.srcObject = stream;
    await video.play();
    let landmarker: { detectForVideo: (v: HTMLVideoElement, t: number) => { landmarks: Point[][] }; close: () => void };
    try {
      const vision = await import('@mediapipe/tasks-vision');
      const fileset = await vision.FilesetResolver.forVisionTasks(WASM);
      landmarker = await vision.PoseLandmarker.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: MODEL, delegate: 'GPU' },
        runningMode: 'VIDEO',
        numPoses: 1,
      });
    } catch {
      stream.getTracks().forEach((t) => t.stop());
      setPhase('fehler');
      setError('Das Erkennungsmodell konnte nicht geladen werden (Internet nötig, ca. 6 MB beim ersten Mal).');
      return;
    }
    setPhase('an');
    let raf = 0;
    let lastRun = 0;
    let lastUi = 0;
    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      if (t - lastRun < 120 || video.readyState < 2) return; // ~8 Bilder pro Sekunde reichen
      lastRun = t;
      const res = landmarker.detectForVideo(video, t);
      const lm = res.landmarks[0];
      lastLm.current = lm ?? null;
      draw(lm);
      if (t - lastUi > 400) {
        lastUi = t;
        setChecks(lm ? evaluatePosture(lm, baselineRef.current) : []);
      }
    };
    raf = requestAnimationFrame(loop);
    stopRef.current = () => {
      cancelAnimationFrame(raf);
      stream.getTracks().forEach((tr) => tr.stop());
      landmarker.close();
      setPhase('aus');
      setChecks([]);
    };
  };

  const draw = (lm?: Point[]) => {
    const c = canvasRef.current;
    const v = videoRef.current;
    if (!c || !v) return;
    c.width = v.videoWidth;
    c.height = v.videoHeight;
    const ctx = c.getContext('2d')!;
    ctx.clearRect(0, 0, c.width, c.height);
    if (!lm) return;
    const css = getComputedStyle(document.documentElement);
    ctx.strokeStyle = css.getPropertyValue('--accent-line').trim() || '#9c3';
    ctx.lineWidth = 4;
    const seg = (a: number, b: number) => {
      if ((lm[a].visibility ?? 1) < 0.5 || (lm[b].visibility ?? 1) < 0.5) return;
      ctx.beginPath();
      ctx.moveTo(lm[a].x * c.width, lm[a].y * c.height);
      ctx.lineTo(lm[b].x * c.width, lm[b].y * c.height);
      ctx.stroke();
    };
    [
      [11, 12],
      [11, 13],
      [13, 15],
      [12, 14],
      [14, 16],
      [7, 11],
      [8, 12],
    ].forEach(([a, b]) => seg(a, b));
  };

  const calibrate = () => {
    const lm = lastLm.current;
    const b = lm ? baselineFrom(lm) : null;
    if (!b) return;
    setBaseline(b);
    try {
      localStorage.setItem(profileLocalKey(BASE_KEY), JSON.stringify(b));
    } catch {
      /* egal */
    }
  };

  return (
    <>
      <div class="page-title">
        <h1>
          Haltungs-Check <span class="chip chip-sm chip-warn">experimentell</span>
        </h1>
        <div class="t-micro">Die iPad-Kamera schätzt Schultern, Kopf und Unterarme. Alles bleibt auf dem Gerät – keine Bilder werden gespeichert oder verschickt.</div>
      </div>
      <section class="glass card stack-v">
        <div class="posture-stage">
          <video ref={videoRef} class="posture-video" playsInline muted />
          <canvas ref={canvasRef} class="posture-canvas" aria-hidden="true" />
          {phase !== 'an' && <div class="posture-placeholder t-body">{phase === 'laedt' ? 'Kamera und Erkennung werden gestartet …' : 'Kamera ist aus'}</div>}
        </div>
        {error && <div class="banner banner-warn">{error}</div>}
        {checks.length > 0 && (
          <div class="statusbar">
            <div>
              {checks.map((c) => (
                <span key={c.id} class={`chip ${c.ok ? 'chip-pos' : 'chip-warn'}`}>
                  {c.text}
                </span>
              ))}
            </div>
          </div>
        )}
        {phase === 'an' && checks.length === 0 && <div class="t-micro">Setz dich so, dass Kopf und Schultern im Bild sind.</div>}
        <div class="button-row">
          {phase === 'an' ? (
            <>
              <button class="btn glass" onClick={calibrate}>
                Entspannte Haltung merken
              </button>
              <button class="btn glass" onClick={() => stopRef.current()}>
                Kamera aus
              </button>
            </>
          ) : (
            <button class="btn btn-primary" onClick={() => void start()} disabled={phase === 'laedt'}>
              Kamera starten
            </button>
          )}
        </div>
        <div class="t-micro">
          {baseline
            ? 'Deine entspannte Haltung ist gespeichert – die Hinweise richten sich danach.'
            : 'Tipp: Setz dich locker und aufrecht hin und tippe „Entspannte Haltung merken“. Dann werden die Hinweise genauer.'}{' '}
          Das ersetzt keinen Blick einer Lehrkraft – es hilft, Verspannungen früh zu bemerken.
        </div>
      </section>
    </>
  );
}

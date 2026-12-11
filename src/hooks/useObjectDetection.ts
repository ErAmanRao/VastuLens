import { useCallback, useEffect, useRef, useState } from 'react';
import type { ObjectDetection } from '@tensorflow-models/coco-ssd';
import { ensureModel } from '@/lib/model';
import { toDetectedObjects, type DetectedObject } from '@/lib/detections';
import type { ClipStatus } from '@/lib/clip';
import { florenceScan, type FlorenceBox, type ScanPhase } from '@/lib/florence';

export type CameraPhase = 'idle' | 'loading-model' | 'starting' | 'live' | 'failed';

export type CameraError =
  | { kind: 'permission'; title: string; message: string }
  | { kind: 'notfound'; title: string; message: string }
  | { kind: 'inuse'; title: string; message: string }
  | { kind: 'insecure'; title: string; message: string }
  | { kind: 'model'; title: string; message: string }
  | { kind: 'unknown'; title: string; message: string };

const DETECT_INTERVAL_MS = 300;
const MIN_SCORE = 0.35;

function describeCameraError(error: unknown): CameraError {
  const name = error instanceof DOMException ? error.name : '';
  if (name === 'NotAllowedError') {
    return {
      kind: 'permission',
      title: 'Camera access denied',
      message:
        'Your browser blocked the camera. Allow camera access for this site in your browser settings, then try again.',
    };
  }
  if (name === 'NotFoundError' || name === 'OverconstrainedError') {
    return {
      kind: 'notfound',
      title: 'No camera found',
      message: 'We could not find a camera on this device. Connect one and try again.',
    };
  }
  if (name === 'NotReadableError') {
    return {
      kind: 'inuse',
      title: 'Camera is in use',
      message: 'Another app or browser tab is using the camera. Close it and try again.',
    };
  }
  return {
    kind: 'unknown',
    title: 'Could not start the camera',
    message: 'Something went wrong while starting the camera. Please try again.',
  };
}

export type DeepScanResult = {
  imageDataUrl: string;
  boxes: FlorenceBox[];
  width: number;
  height: number;
};

export type DeepScanState =
  | { phase: 'idle' }
  | { phase: 'loading-model' }
  | { phase: 'scanning' }
  | { phase: 'failed'; message: string }
  | { phase: 'done'; result: DeepScanResult; seconds: number };

export function useObjectDetection() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const overlayRef = useRef<HTMLCanvasElement | null>(null);
  const captureRef = useRef<HTMLCanvasElement | null>(document.createElement('canvas'));
  const streamRef = useRef<MediaStream | null>(null);
  const sessionRef = useRef(0);
  const rafRef = useRef(0);
  const modelRef = useRef<ObjectDetection | null>(null);
  const busyRef = useRef(false);
  const lastClipRef = useRef(0);
  const labelSmoothingRef = useRef<Map<string, { name: string; hits: number }>>(new Map());

  const [phase, setPhase] = useState<CameraPhase>('idle');
  const [error, setError] = useState<CameraError | null>(null);
  const [detections, setDetections] = useState<DetectedObject[]>([]);
  const [clipStatus, setClipStatus] = useState<ClipStatus>('idle');
  const clipModuleRef = useRef<typeof import('@/lib/clip') | null>(null);
  const clipUnsubscribeRef = useRef<(() => void) | null>(null);
  const scanBusyRef = useRef(false);
  const [deepScan, setDeepScan] = useState<DeepScanState>({ phase: 'idle' });

  // Load the recognizer lazily, after the interface has rendered. Failure is
  // visible in the panel with a retry; detection still works without it.
  useEffect(() => {
    let cancelled = false;
    import('@/lib/clip')
      .then((mod) => {
        if (cancelled) return;
        clipModuleRef.current = mod;
        clipUnsubscribeRef.current = mod.onClipStatus(setClipStatus);
        setClipStatus(mod.getClipStatus());
        void mod.preloadClip().catch(() => undefined);
      })
      .catch(() => {
        if (!cancelled) setClipStatus('failed');
      });
    return () => {
      cancelled = true;
      clipUnsubscribeRef.current?.();
    };
  }, []);

  const stop = useCallback(() => {
    sessionRef.current += 1;
    cancelAnimationFrame(rafRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    const video = videoRef.current;
    if (video) {
      video.pause();
      video.srcObject = null;
    }
    labelSmoothingRef.current.clear();
    scanBusyRef.current = false;
    setDeepScan({ phase: 'idle' });
    setDetections([]);
    setError(null);
    setPhase('idle');
  }, []);

  const drawDetections = useCallback((objects: DetectedObject[]) => {
    const canvas = overlayRef.current;
    const video = videoRef.current;
    if (!canvas || !video) return;
    const w = video.videoWidth;
    const h = video.videoHeight;
    if (w === 0 || h === 0) return;
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, w, h);
    for (const o of objects) {
      const [x, y, width, height] = o.box;
      const pad = Math.max(2, Math.round(w * 0.004));
      ctx.strokeStyle = '#4EE0B8';
      ctx.lineWidth = Math.max(2, Math.round(w * 0.004));
      ctx.strokeRect(x, y, width, height);
      const label = `${o.name} ${Math.round(o.score * 100)}%`;
      ctx.font = `600 ${Math.max(14, Math.round(w * 0.028))}px "Inter", system-ui, sans-serif`;
      const textW = ctx.measureText(label).width;
      const boxH = Math.max(20, Math.round(w * 0.042));
      const boxY = y > boxH + pad ? y - boxH - pad : y + pad;
      ctx.fillStyle = 'rgba(8, 14, 26, 0.88)';
      ctx.fillRect(x, boxY, textW + pad * 3, boxH);
      ctx.fillStyle = '#7CF5D6';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, x + pad * 1.5, boxY + boxH / 2 + 1);
    }
  }, []);

  const runDetectionRef = useRef<(session: number, now: number, nextAt: number) => void>(() => undefined);

  const scheduleNext = useCallback((session: number, nextAt: number) => {
    rafRef.current = requestAnimationFrame((now) => {
      runDetectionRef.current(session, now, nextAt);
    });
  }, []);

  const runDetection = useCallback(
    async (session: number, now: number, nextAt: number) => {
      if (session !== sessionRef.current) return;
      const video = videoRef.current;
      const model = modelRef.current;
      if (!video || !model) return;
      if (video.readyState < 2 || video.videoWidth === 0) {
        scheduleNext(session, nextAt);
        return;
      }
      const wait = nextAt - now;
      if (wait > 0) {
        scheduleNext(session, nextAt);
        return;
      }
      if (busyRef.current) {
        scheduleNext(session, now + DETECT_INTERVAL_MS);
        return;
      }
      busyRef.current = true;
      try {
        const predictions = await model.detect(video, 20, MIN_SCORE);
        if (session !== sessionRef.current) return;
        const objects = toDetectedObjects(predictions);

        // Boxes appear immediately; extended naming runs after this paint so a
        // slow vocabulary pass never delays or overwrites newer detections.
        if (session !== sessionRef.current) return;
        setDetections(objects);
        drawDetections(objects);

        const clipModule = clipModuleRef.current;
        const nowMs = performance.now();
        const shouldClip = clipModule?.clipReady() === true && nowMs - lastClipRef.current > 700;
        if (shouldClip) {
          lastClipRef.current = nowMs;
          const canvas = captureRef.current;
          if (canvas) {
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            const ctx = canvas.getContext('2d');
            if (ctx) {
              ctx.drawImage(video, 0, 0);
              const boxes = objects.map((o) => {
                const [x, y, w, h] = o.box;
                return { x, y, w, h };
              });
              const names = await clipModule.classifyRegions(canvas, boxes, objects);
              if (session !== sessionRef.current) return;
              // Merge names by position: a region keeps its box; only its label
              // and confidence update. Stale frames cannot overwrite newer ones
              // because the loop never awaits this work before the next detect.
              const named = objects.map((o, i) => {
                const n = names[i];
                if (!n) return o;
                return { ...o, name: n.name, score: n.margin > 0 ? Math.min(0.99, 0.5 + n.margin * 4) : o.score };
              });
              setDetections(named);
              drawDetections(named);
            }
          }
        }
      } catch {
        if (session === sessionRef.current) drawDetections([]);
      } finally {
        busyRef.current = false;
      }
      if (session !== sessionRef.current) return;
      scheduleNext(session, performance.now() + DETECT_INTERVAL_MS);
    },
    [drawDetections, scheduleNext],
  );

  runDetectionRef.current = runDetection;

  const startLoop = useCallback((session: number) => {
    rafRef.current = requestAnimationFrame((now) => {
      runDetectionRef.current(session, now, 0);
    });
  }, []);

  const start = useCallback(async () => {
    if (phase === 'loading-model' || phase === 'starting' || phase === 'live') return;
    const session = sessionRef.current + 1;
    sessionRef.current = session;
    setError(null);
    setDetections([]);

    setPhase('loading-model');
    try {
      modelRef.current = await ensureModel();
      if (session !== sessionRef.current) return;
    } catch {
      if (session !== sessionRef.current) return;
      setPhase('failed');
      setError({
        kind: 'model',
        title: 'Detection model failed to load',
        message: 'We could not download the detection model. Check your connection and try again.',
      });
      return;
    }

    setPhase('starting');
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('getUserMedia unavailable');
      }
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        });
      } catch (err) {
        if (err instanceof DOMException && err.name === 'OverconstrainedError') {
          stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        } else {
          throw err;
        }
      }
      if (session !== sessionRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      const video = videoRef.current;
      if (!video) return;
      streamRef.current = stream;
      video.srcObject = stream;
      video.muted = true;
      video.playsInline = true;
      video.controls = false;
      await video.play().catch(() => undefined);
      setPhase('live');
      startLoop(session);
    } catch (err) {
      if (session !== sessionRef.current) return;
      setPhase('failed');
      const described = describeCameraError(err);
      if (described.kind === 'unknown' && !window.isSecureContext) {
        setError({
          kind: 'insecure',
          title: 'Camera needs a secure connection',
          message:
            'Browsers only allow camera access on HTTPS pages (or on localhost). Open this app directly in its own HTTPS browser tab and try again.',
        });
      } else {
        setError(described);
      }
    }
  }, [phase, startLoop]);

  useEffect(() => {
    const handleExit = () => {
      sessionRef.current += 1;
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    };
    window.addEventListener('pagehide', handleExit);
    return () => {
      window.removeEventListener('pagehide', handleExit);
      handleExit();
    };
  }, []);

  const retryClip = useCallback(() => {
    const mod = clipModuleRef.current;
    if (mod) {
      void mod.retryClip().catch(() => undefined);
      return;
    }
    import('@/lib/clip')
      .then((loaded) => {
        clipModuleRef.current = loaded;
        clipUnsubscribeRef.current = loaded.onClipStatus(setClipStatus);
        return loaded.retryClip();
      })
      .catch(() => setClipStatus('failed'));
  }, []);

  const runDeepScan = useCallback(async () => {
    if (scanBusyRef.current) return;
    const video = videoRef.current;
    const canvas = captureRef.current;
    if (phase !== 'live' || !video || video.videoWidth === 0 || !canvas) return;
    scanBusyRef.current = true;
    const session = sessionRef.current;
    try {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Could not capture the frame');
      ctx.drawImage(video, 0, 0);

      const { boxes, seconds } = await florenceScan(canvas, (p: ScanPhase) => {
        if (session !== sessionRef.current) return;
        setDeepScan(p === 'loading-model' ? { phase: 'loading-model' } : { phase: 'scanning' });
      });
      // Session changed (stop/restart) while scanning: discard the late result.
      if (session !== sessionRef.current) return;
      setDeepScan({
        phase: 'done',
        seconds,
        result: {
          imageDataUrl: canvas.toDataURL('image/jpeg', 0.85),
          boxes,
          width: canvas.width,
          height: canvas.height,
        },
      });
    } catch (err) {
      if (session !== sessionRef.current) return;
      setDeepScan({
        phase: 'failed',
        message: err instanceof Error ? err.message : 'Something went wrong during the scan. Please try again.',
      });
    } finally {
      scanBusyRef.current = false;
    }
  }, [phase]);

  const retryDeepScan = useCallback(() => {
    void runDeepScan();
  }, [runDeepScan]);

  return { videoRef, overlayRef, phase, error, detections, clipStatus, retryClip, deepScan, runDeepScan, retryDeepScan, start, stop };
}

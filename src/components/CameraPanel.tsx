import { Camera, CameraOff, Loader2, RotateCcw, ScanSearch, ShieldCheck, Video } from 'lucide-react';
import type { CameraError, CameraPhase } from '@/hooks/useObjectDetection';
import { ScannerIcon } from '@/components/ScannerIcon';

type CameraPanelProps = {
  videoRef: React.MutableRefObject<HTMLVideoElement | null>;
  overlayRef: React.MutableRefObject<HTMLCanvasElement | null>;
  phase: CameraPhase;
  error: CameraError | null;
  onStart: () => void;
  onStop: () => void;
  scanPhase: 'idle' | 'loading-model' | 'scanning' | 'failed' | 'done';
  onDeepScan: () => void;
};

const SPINNER_LABELS: Record<string, string> = {
  'loading-model': 'Preparing the detection model…',
  starting: 'Starting the camera…',
};

export function CameraPanel({ videoRef, overlayRef, phase, error, onStart, onStop, scanPhase, onDeepScan }: CameraPanelProps) {
  const isLive = phase === 'live';
  const spinnerLabel = SPINNER_LABELS[phase];

  return (
    <section
      aria-label="Camera"
      className="relative flex min-h-[320px] flex-1 flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#0C1526]/80 shadow-2xl shadow-black/40"
    >
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <div className="flex items-center gap-2">
          <Video className="h-4 w-4 text-mint" aria-hidden="true" />
          <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-300">Camera</h2>
        </div>
        {isLive && (
          <span
            data-testid="camera-on"
            className="flex items-center gap-1.5 rounded-full border border-mint/30 bg-mint/10 px-2.5 py-1 text-[11px] font-medium text-mint"
          >
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-mint opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-mint" />
            </span>
            Camera on
          </span>
        )}
      </div>

      <div className="relative flex flex-1 items-center justify-center overflow-hidden p-3 sm:p-4">
        <div className="relative w-full">
          <div
            className="relative overflow-hidden rounded-xl bg-[#070D19] ring-1 ring-white/10"
            style={{ aspectRatio: 'var(--camera-ratio, 1.5)' }}
          >
            <video
              ref={videoRef}
              className="absolute inset-0 h-full w-full"
              muted
              playsInline
              autoPlay
              aria-label="Live camera view"
            />
            <canvas
              ref={overlayRef}
              className="pointer-events-none absolute inset-0 h-full w-full"
              aria-hidden="true"
            />

            {!isLive && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-5 bg-[#070D19]/95 px-6 text-center">
                {spinnerLabel ? (
                  <>
                    <Loader2 className="h-10 w-10 animate-spin text-mint" aria-hidden="true" />
                    <p className="text-sm text-slate-300">{spinnerLabel}</p>
                  </>
                ) : error ? (
                  <>
                    <CameraOff className="h-10 w-10 text-rose-300" aria-hidden="true" />
                    <div>
                      <p className="text-base font-semibold text-white">{error.title}</p>
                      <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-slate-400">{error.message}</p>
                    </div>
                    <button
                      type="button"
                      onClick={onStart}
                      className="focus-ring inline-flex items-center gap-2 rounded-full bg-mint px-5 py-2.5 text-sm font-semibold text-[#071018] transition hover:bg-mint/85"
                    >
                      <RotateCcw className="h-4 w-4" aria-hidden="true" />
                      Retry
                    </button>
                  </>
                ) : (
                  <>
                    <ScannerIcon className="h-16 w-16 rounded-xl ring-1 ring-white/10" />
                    <p className="text-sm text-slate-400">Point your camera at an object.</p>
                    <button
                      type="button"
                      onClick={onStart}
                      className="focus-ring inline-flex items-center gap-2 rounded-full bg-mint px-6 py-3 text-sm font-semibold text-[#071018] transition hover:bg-mint/85 hover:shadow-lg hover:shadow-mint/20"
                    >
                      <Camera className="h-4 w-4" aria-hidden="true" />
                      Start Camera
                    </button>
                    <p className="flex items-center gap-1.5 text-xs text-slate-500">
                      <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      Video stays on this device. Nothing is recorded or uploaded.
                    </p>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <p className="text-xs text-slate-500">
          {isLive ? 'Detecting objects in the live view.' : 'Camera is off.'}
        </p>
        <div className="flex items-center gap-2">
          {isLive && (
            <button
              type="button"
              onClick={onDeepScan}
              disabled={scanPhase === 'loading-model' || scanPhase === 'scanning'}
              className="focus-ring inline-flex items-center gap-2 rounded-full border border-violet/40 bg-violet/10 px-4 py-2 text-sm font-medium text-violet transition enabled:hover:bg-violet/20 disabled:cursor-not-allowed disabled:opacity-50"
              title="Deep Scan may take 15–20 seconds or longer on some devices."
            >
              <ScanSearch className="h-4 w-4" aria-hidden="true" />
              {scanPhase === 'loading-model' ? 'Loading model…' : scanPhase === 'scanning' ? 'Scanning…' : 'Deep Scan'}
            </button>
          )}
        {phase !== 'idle' && (
          <button
            type="button"
            onClick={onStop}
            className="focus-ring inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-sm font-medium text-slate-200 transition hover:border-rose-300/40 hover:bg-rose-400/10 hover:text-rose-200"
          >
            <CameraOff className="h-4 w-4" aria-hidden="true" />
            Stop Camera
          </button>
        )}
        </div>
      </div>
    </section>
  );
}

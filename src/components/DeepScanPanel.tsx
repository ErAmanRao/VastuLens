import { Loader2, RotateCcw, ScanSearch } from 'lucide-react';
import type { DeepScanState } from '@/hooks/useObjectDetection';

type DeepScanPanelProps = {
  state: DeepScanState;
  onRetry: () => void;
};

export function DeepScanPanel({ state, onRetry }: DeepScanPanelProps) {
  return (
    <section
      aria-label="Deep Scan result"
      className="rounded-2xl border border-white/10 bg-[#0C1526]/80 shadow-2xl shadow-black/40"
    >
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <div className="flex items-center gap-2">
          <ScanSearch className="h-4 w-4 text-violet" aria-hidden="true" />
          <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-300">Deep Scan result</h2>
        </div>
        {state.phase === 'done' && (
          <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-medium text-slate-300">
            {state.result.boxes.length > 0
              ? `${state.result.boxes.length} objects in ${state.seconds.toFixed(1)}s`
              : `Scanned in ${state.seconds.toFixed(1)}s`}
          </span>
        )}
      </div>

      <div className="px-4 pb-4">
        {state.phase === 'idle' ? (
          <p className="rounded-xl border border-dashed border-white/10 px-4 py-6 text-center text-sm text-slate-500">
            Run a Deep Scan to analyze one frame with a larger model.
          </p>
        ) : state.phase === 'loading-model' ? (
          <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-white/10 px-4 py-8 text-center">
            <Loader2 className="h-7 w-7 animate-spin text-mint" aria-hidden="true" />
            <p className="text-sm text-slate-300">Loading model…</p>
            <p className="text-xs text-slate-500">Deep Scan may take 15–20 seconds or longer on some devices.</p>
          </div>
        ) : state.phase === 'scanning' ? (
          <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-white/10 px-4 py-8 text-center">
            <Loader2 className="h-7 w-7 animate-spin text-mint" aria-hidden="true" />
            <p className="text-sm text-slate-300">Scanning…</p>
            <p className="text-xs text-slate-500">Deep Scan may take 15–20 seconds or longer on some devices.</p>
          </div>
        ) : state.phase === 'failed' ? (
          <div className="flex flex-col items-center gap-3 rounded-xl border border-rose-300/20 bg-rose-400/5 px-4 py-6 text-center">
            <p className="text-sm font-medium text-rose-200">Deep Scan failed</p>
            <p className="text-xs leading-relaxed text-slate-400">{state.message}</p>
            <button
              type="button"
              onClick={onRetry}
              className="focus-ring inline-flex items-center gap-2 rounded-full bg-mint px-4 py-2 text-xs font-semibold text-[#071018] transition hover:bg-mint/85"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Retry
            </button>
          </div>
        ) : state.result.boxes.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-white/10 px-4 py-8 text-center">
            <ScanSearch className="h-7 w-7 text-slate-600" aria-hidden="true" />
            <p className="text-sm text-slate-500">No clear objects found.</p>
            <p className="text-xs text-slate-600">Try again when the scene is steadier or better lit.</p>
          </div>
        ) : (
          <div>
            <div
              className="relative overflow-hidden rounded-xl bg-[#070D19] ring-1 ring-white/10"
              style={{ aspectRatio: `${state.result.width} / ${state.result.height}` }}
            >
              <img
                src={state.result.imageDataUrl}
                alt="Frozen frame from the Deep Scan"
                className="absolute inset-0 h-full w-full object-contain"
              />
              {state.result.boxes.map((b, i) => (
                <div
                  key={`${b.label}-${i}`}
                  className="absolute border-2 border-mint"
                  style={{
                    left: `${((b.box[0]) / state.result.width) * 100}%`,
                    top: `${((b.box[1]) / state.result.height) * 100}%`,
                    width: `${(((b.box[2] - b.box[0])) / state.result.width) * 100}%`,
                    height: `${(((b.box[3] - b.box[1])) / state.result.height) * 100}%`,
                  }}
                >
                  <span className="absolute -top-5 left-0 whitespace-nowrap rounded bg-[#080E1A]/90 px-1.5 py-0.5 text-[11px] font-medium text-mint">
                    {b.label}
                  </span>
                </div>
              ))}
            </div>
            <p className="mt-3 text-[11px] leading-relaxed text-slate-600">
              Analysis of one captured frame. Labels come straight from the model — no confidence scores.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}

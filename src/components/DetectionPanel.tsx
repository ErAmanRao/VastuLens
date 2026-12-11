import { Boxes, ScanSearch } from 'lucide-react';
import { countByName, type DetectedObject } from '@/lib/detections';
import type { ClipStatus } from '@/lib/clip';

type DetectionPanelProps = {
  detections: DetectedObject[];
  live: boolean;
  clipStatus: ClipStatus;
  onRetryModel: () => void;
};

const CLIP_COPY: Record<ClipStatus, string> = {
  idle: 'Starting recognizer…',
  loading: 'Loading open-vocabulary recognizer…',
  ready: 'Recognizing a broad range of everyday objects.',
  failed: 'Extended recognizer unavailable — showing common objects only.',
};

export function DetectionPanel({ detections, live, clipStatus, onRetryModel }: DetectionPanelProps) {
  const counts = countByName(detections);

  return (
    <aside
      aria-label="Detected objects"
      className="flex min-h-[260px] flex-col rounded-2xl border border-white/10 bg-[#0C1526]/80 shadow-2xl shadow-black/40"
    >
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <div className="flex items-center gap-2">
          <Boxes className="h-4 w-4 text-violet" aria-hidden="true" />
          <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-300">Detected objects</h2>
        </div>
        <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-medium text-slate-300">
          {live ? `${detections.length} in frame` : 'Idle'}
        </span>
      </div>

      <div className="flex-1 overflow-y-auto px-4 pb-4">
        {!live ? (
          <div className="flex h-full min-h-[180px] flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-white/10 px-6 text-center">
            <ScanSearch className="h-8 w-8 text-slate-600" aria-hidden="true" />
            <p className="text-sm text-slate-500">Start the camera to see live detections.</p>
          </div>
        ) : counts.length === 0 ? (
          <div className="flex h-full min-h-[180px] flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-white/10 px-6 text-center">
            <ScanSearch className="h-8 w-8 text-slate-600" aria-hidden="true" />
            <p className="text-sm text-slate-500">No supported object detected</p>
            <p className="text-xs text-slate-600">Try moving closer or improving the lighting.</p>
          </div>
        ) : (
          <ul className="space-y-2">
            {counts.map(({ name, count }, i) => (
              <li
                key={name}
                className="detect-in flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5"
                style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}
              >
                <span className="flex items-center gap-2.5 text-sm font-medium text-slate-100">
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${name === 'Unidentified object' ? 'bg-slate-500' : 'bg-mint'}`}
                    aria-hidden="true"
                  />
                  {name}
                </span>
                <span
                  className={`rounded-md px-2 py-0.5 text-xs font-semibold ${
                    count > 1 ? 'bg-mint/15 text-mint' : 'bg-white/5 text-slate-400'
                  }`}
                >
                  ×{count}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="border-t border-white/5 px-4 py-3">
        <p className="text-[11px] leading-relaxed text-slate-600">{CLIP_COPY[clipStatus]}</p>
        {clipStatus === 'failed' && (
          <button
            type="button"
            onClick={onRetryModel}
            className="focus-ring mt-2 rounded-md border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-medium text-slate-300 transition hover:bg-white/10"
          >
            Retry
          </button>
        )}
      </div>
    </aside>
  );
}

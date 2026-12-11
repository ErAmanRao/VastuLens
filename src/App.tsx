import { useEffect, useState } from 'react';
import { Header } from '@/components/Header';
import { CameraPanel } from '@/components/CameraPanel';
import { DetectionPanel } from '@/components/DetectionPanel';
import { DeepScanPanel } from '@/components/DeepScanPanel';
import { useObjectDetection } from '@/hooks/useObjectDetection';

export default function App() {
  const { videoRef, overlayRef, phase, error, detections, clipStatus, retryClip, deepScan, runDeepScan, retryDeepScan, start, stop } = useObjectDetection();
  const [ratio, setRatio] = useState(1.5);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const update = () => {
      const w = video.videoWidth;
      const h = video.videoHeight;
      if (w > 0 && h > 0) setRatio(w / h);
    };
    video.addEventListener('loadedmetadata', update);
    video.addEventListener('resize', update);
    return () => {
      video.removeEventListener('loadedmetadata', update);
      video.removeEventListener('resize', update);
    };
  }, [videoRef, phase]);

  return (
    <div
      className="min-h-screen bg-[#070D19] text-slate-100"
      style={{ ['--camera-ratio' as string]: String(ratio) } as React.CSSProperties}
    >
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(70%_50%_at_50%_0%,rgba(78,224,184,0.07),transparent),radial-gradient(50%_40%_at_80%_100%,rgba(139,124,247,0.06),transparent)]" />
      <div className="relative mx-auto flex min-h-screen w-full max-w-6xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8">
        <Header />
        <main className="flex flex-1 flex-col gap-6 lg:flex-row">
          <CameraPanel
            videoRef={videoRef}
            overlayRef={overlayRef}
            phase={phase}
            error={error}
            onStart={() => void start()}
            onStop={stop}
            scanPhase={deepScan.phase}
            onDeepScan={() => void runDeepScan()}
          />
          <div className="flex flex-1 flex-col gap-6 lg:w-[340px] lg:flex-none">
            <DetectionPanel detections={detections} live={phase === 'live'} clipStatus={clipStatus} onRetryModel={retryClip} />
            <DeepScanPanel state={deepScan} onRetry={retryDeepScan} />
          </div>
        </main>
      </div>
    </div>
  );
}

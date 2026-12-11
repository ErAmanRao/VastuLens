import { ScannerIcon } from '@/components/ScannerIcon';

export function Header() {
  return (
    <header className="flex items-center justify-between gap-4">
      <div className="flex items-center gap-3">
        <ScannerIcon className="h-10 w-10 shrink-0 rounded-xl ring-1 ring-white/10" />
        <div>
          <h1 className="text-lg font-semibold leading-tight tracking-tight text-white">VastuLens</h1>
          <p className="text-xs text-slate-400">Live Object Identification</p>
        </div>
      </div>
      <span className="hidden rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[11px] font-medium text-slate-400 sm:block">
        Runs on-device
      </span>
    </header>
  );
}

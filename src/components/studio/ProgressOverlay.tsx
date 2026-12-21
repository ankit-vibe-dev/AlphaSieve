import { Cpu, DownloadCloud, Lock } from 'lucide-react';
import type { AIModelQuality, AIProgressState } from '../../types/studio';
import { AI_MODEL_CONFIG } from '../../utils/aiEngine';

interface ProgressOverlayProps {
  progress: AIProgressState;
  quality: AIModelQuality;
}

export function ProgressOverlay({ progress, quality }: ProgressOverlayProps) {
  const modelMeta = AI_MODEL_CONFIG[quality];
  const isDownloading = progress.stage === 'downloading';
  const clampedPercent = Math.max(0, Math.min(100, Math.round(progress.percent)));

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={progress.label}
      className="absolute inset-0 z-20 flex items-center justify-center bg-white/82 p-6 backdrop-blur-md transition-opacity duration-200 dark:bg-zinc-950/84"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white/95 p-6 shadow-xl shadow-slate-900/5 dark:border-zinc-800 dark:bg-zinc-900/95 dark:shadow-black/40">
        {/* Stage & Precision Header */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-1 font-mono text-[10px] font-semibold tracking-wider text-indigo-700 uppercase dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300">
            {isDownloading ? (
              <DownloadCloud className="h-3.5 w-3.5 animate-pulse" />
            ) : (
              <Cpu className="h-3.5 w-3.5 animate-pulse" />
            )}
            <span>
              {isDownloading
                ? 'Stage 1 / 2 • Model Cache'
                : 'Stage 2 / 2 • WASM Inference'}
            </span>
          </span>

          <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[11px] font-medium text-slate-700 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-300">
            {modelMeta.displayName}
          </span>
        </div>

        {/* Stage Headline & Micro-Detail */}
        <div className="mt-4">
          <p className="text-sm font-semibold text-slate-950 dark:text-zinc-50">
            {progress.label}
          </p>
          {progress.detail && (
            <p className="mt-1 font-mono text-xs text-slate-500 dark:text-zinc-400">
              {progress.detail}
            </p>
          )}
        </div>

        {/* Animated Progress Track */}
        <div className="mt-5">
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-zinc-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-600 via-indigo-500 to-violet-600 transition-[width] duration-200 ease-out dark:from-indigo-500 dark:to-violet-500"
              style={{ width: `${Math.max(4, clampedPercent)}%` }}
            />
          </div>

          <div className="mt-2.5 flex items-center justify-between font-mono text-xs">
            <span className="text-slate-500 dark:text-zinc-400">
              {isDownloading ? 'Caching local weights' : 'Executing locally'}
            </span>
            <span className="font-semibold text-indigo-600 tabular-nums dark:text-indigo-400">
              {clampedPercent}%
            </span>
          </div>
        </div>

        {/* Local Privacy Reassurance */}
        <div className="mt-5 flex items-center gap-2 rounded-xl border border-emerald-200/80 bg-emerald-50/80 px-3 py-2 text-xs font-medium text-emerald-800 dark:border-emerald-500/25 dark:bg-emerald-500/10 dark:text-emerald-300">
          <Lock className="h-3.5 w-3.5 shrink-0" />
          <span>
            100% Local Processing — Your photo never leaves this device
          </span>
        </div>
      </div>
    </div>
  );
}

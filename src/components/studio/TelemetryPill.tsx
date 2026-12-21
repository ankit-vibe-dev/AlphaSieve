import { useEffect, useState } from 'react';
import { RotateCw } from 'lucide-react';
import type { AIModelQuality, AIRemovalResult } from '../../types/studio';
import { AI_MODEL_CONFIG } from '../../utils/aiEngine';

interface TelemetryPillProps {
  result: AIRemovalResult;
  isProcessing: boolean;
  onRerunQuality: (quality: AIModelQuality) => void;
}

const QUALITY_OPTIONS: AIModelQuality[] = ['fast', 'balanced', 'ultra'];

export function TelemetryPill({
  result,
  isProcessing,
  onRerunQuality,
}: TelemetryPillProps) {
  const [selectedQuality, setSelectedQuality] = useState<AIModelQuality>(
    result.modelUsed,
  );

  useEffect(() => {
    setSelectedQuality(result.modelUsed);
  }, [result.modelUsed]);

  const modelMeta = AI_MODEL_CONFIG[result.modelUsed];
  const durationSeconds = (result.durationMs / 1000).toFixed(
    result.durationMs < 1000 ? 2 : 1,
  );

  return (
    <div className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-xs lg:flex-row lg:items-center dark:border-zinc-800 dark:bg-zinc-900">
      {/* Telemetry Status Pill */}
      <div className="flex flex-wrap items-center gap-2.5">
        <span className="relative flex h-2.5 w-2.5 shrink-0" aria-hidden="true">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
          <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
        </span>

        <p className="font-mono text-xs font-medium text-slate-700 dark:text-zinc-200">
          Processed in{' '}
          <span className="font-semibold text-slate-950 dark:text-white">
            {durationSeconds}s
          </span>{' '}
          • Model:{' '}
          <span className="font-semibold text-indigo-600 dark:text-indigo-400">
            {modelMeta.displayName}
          </span>{' '}
          • 100% On-Device WASM •{' '}
          <span className="text-emerald-600 dark:text-emerald-400">
            0 KB Uploaded
          </span>
        </p>

        {result.wasDownscaled && (
          <span className="rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 font-mono text-[10px] font-medium text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300">
            Scaled safely from {result.originalWidth}×{result.originalHeight} to{' '}
            {result.width}×{result.height}
          </span>
        )}
      </div>

      {/* Re-run with Different AI Quality */}
      <div className="flex flex-wrap items-center gap-2">
        <label
          htmlFor="telemetry-quality-select"
          className="text-xs font-medium text-slate-500 dark:text-zinc-400"
        >
          Re-run with Different AI Quality:
        </label>

        <select
          id="telemetry-quality-select"
          value={selectedQuality}
          disabled={isProcessing}
          onChange={(e) => setSelectedQuality(e.target.value as AIModelQuality)}
          className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-mono text-xs font-medium text-slate-800 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200"
        >
          {QUALITY_OPTIONS.map((opt) => (
            <option key={opt} value={opt}>
              {AI_MODEL_CONFIG[opt].displayName}
            </option>
          ))}
        </select>

        <button
          type="button"
          disabled={isProcessing}
          onClick={() => onRerunQuality(selectedQuality)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 px-3 py-1.5 text-xs font-semibold text-white shadow-2xs transition-all hover:from-indigo-500 hover:to-violet-500 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <RotateCw
            className={`h-3.5 w-3.5 ${isProcessing ? 'animate-spin' : ''}`}
          />
          <span>Re-process</span>
        </button>
      </div>
    </div>
  );
}

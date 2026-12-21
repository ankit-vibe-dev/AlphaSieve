import {
  Brush,
  Droplets,
  Eraser,
  Eye,
  EyeOff,
  Hand,
  Redo2,
  RotateCcw,
  Sparkles,
  Undo2,
} from 'lucide-react';
import type {
  BrushSettings,
  BrushTool,
  MaskRefineSettings,
} from '../../types/studio';

interface BrushToolbarProps {
  brushSettings: BrushSettings;
  refineSettings: MaskRefineSettings;
  canUndo: boolean;
  canRedo: boolean;
  canResetMask: boolean;
  isUpdatingRefinement?: boolean;
  onChangeBrush: (patch: Partial<BrushSettings>) => void;
  onChangeRefine: (patch: Partial<MaskRefineSettings>) => void;
  onUndo: () => void;
  onRedo: () => void;
  onResetMask: () => void;
}

const TOOL_OPTIONS: {
  id: BrushTool;
  label: string;
  icon: typeof Eraser;
  activeClass: string;
}[] = [
  {
    id: 'erase',
    label: 'Erase',
    icon: Eraser,
    activeClass:
      'bg-rose-600 text-white shadow-2xs dark:bg-rose-500',
  },
  {
    id: 'restore',
    label: 'Restore',
    icon: Brush,
    activeClass:
      'bg-emerald-600 text-white shadow-2xs dark:bg-emerald-500',
  },
  {
    id: 'pan',
    label: 'Pan / Hand',
    icon: Hand,
    activeClass:
      'bg-indigo-600 text-white shadow-2xs dark:bg-indigo-500',
  },
];

export function BrushToolbar({
  brushSettings,
  refineSettings,
  canUndo,
  canRedo,
  canResetMask,
  isUpdatingRefinement = false,
  onChangeBrush,
  onChangeRefine,
  onUndo,
  onRedo,
  onResetMask,
}: BrushToolbarProps) {
  return (
    <div className="space-y-2.5 border-b border-slate-200 bg-white px-3.5 py-2.5 select-none sm:px-4 dark:border-zinc-800 dark:bg-zinc-900/95">
      {/* Row 1: Brush Tools + History + Mask Overlay + Reset */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          role="radiogroup"
          aria-label="Mask editing tool"
          className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-0.5 dark:border-zinc-800 dark:bg-zinc-950"
        >
          {TOOL_OPTIONS.map((toolOpt) => {
            const Icon = toolOpt.icon;
            const selected = brushSettings.tool === toolOpt.id;
            return (
              <button
                key={toolOpt.id}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => onChangeBrush({ tool: toolOpt.id })}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all ${
                  selected
                    ? toolOpt.activeClass
                    : 'text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{toolOpt.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {/* Mask Overlay Toggle */}
          <button
            type="button"
            aria-pressed={brushSettings.showMaskOverlay}
            onClick={() =>
              onChangeBrush({
                showMaskOverlay: !brushSettings.showMaskOverlay,
              })
            }
            title="Highlight erased pixels with a subtle red tint to spot missed specks"
            className={`inline-flex h-7 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors ${
              brushSettings.showMaskOverlay
                ? 'border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-500/40 dark:bg-rose-500/15 dark:text-rose-300'
                : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800'
            }`}
          >
            {brushSettings.showMaskOverlay ? (
              <Eye className="h-3.5 w-3.5 text-rose-500" />
            ) : (
              <EyeOff className="h-3.5 w-3.5" />
            )}
            <span>Mask Overlay</span>
          </button>

          {/* Undo / Redo */}
          <div className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-0.5 dark:border-zinc-700 dark:bg-zinc-950">
            <button
              type="button"
              onClick={onUndo}
              disabled={!canUndo}
              title="Undo (Ctrl+Z)"
              aria-label="Undo brush change"
              className="inline-flex h-6 w-7 items-center justify-center rounded-md text-slate-700 transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-40 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              <Undo2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onRedo}
              disabled={!canRedo}
              title="Redo (Ctrl+Y / Ctrl+Shift+Z)"
              aria-label="Redo brush change"
              className="inline-flex h-6 w-7 items-center justify-center rounded-md text-slate-700 transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-40 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              <Redo2 className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={onResetMask}
            disabled={!canResetMask}
            className="inline-flex h-7 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-45 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Reset Mask to AI Default</span>
          </button>
        </div>
      </div>

      {/* Row 2: Brush Size, Hardness, Edge Feather & Fringe Cleanup Sliders */}
      <div className="grid gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-2.5 sm:grid-cols-2 xl:grid-cols-4 dark:border-zinc-800 dark:bg-zinc-950/70">
        {/* Brush Size */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px]">
            <label
              htmlFor="brush-size-slider"
              className="font-medium text-slate-700 dark:text-zinc-300"
            >
              Brush Size <span className="font-mono text-[10px] text-slate-400">([ / ])</span>
            </label>
            <span
              data-testid="brush-size-value"
              className="font-mono font-semibold text-indigo-600 tabular-nums dark:text-indigo-400"
            >
              {brushSettings.size}px
            </span>
          </div>
          <input
            id="brush-size-slider"
            type="range"
            min={5}
            max={150}
            step={1}
            value={brushSettings.size}
            onChange={(e) => onChangeBrush({ size: Number(e.target.value) })}
            className="h-1.5 w-full cursor-pointer accent-indigo-600 dark:accent-indigo-500"
          />
        </div>

        {/* Brush Hardness */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px]">
            <label
              htmlFor="brush-hardness-slider"
              className="font-medium text-slate-700 dark:text-zinc-300"
            >
              Hardness
            </label>
            <span
              data-testid="brush-hardness-value"
              className="font-mono font-semibold text-indigo-600 tabular-nums dark:text-indigo-400"
            >
              {brushSettings.hardness}%
            </span>
          </div>
          <input
            id="brush-hardness-slider"
            type="range"
            min={0}
            max={100}
            step={1}
            value={brushSettings.hardness}
            onChange={(e) =>
              onChangeBrush({ hardness: Number(e.target.value) })
            }
            className="h-1.5 w-full cursor-pointer accent-indigo-600 dark:accent-indigo-500"
          />
        </div>

        {/* Edge Feather */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px]">
            <label
              htmlFor="edge-feather-slider"
              className="inline-flex items-center gap-1 font-medium text-slate-700 dark:text-zinc-300"
            >
              <Droplets className="h-3 w-3 text-indigo-500" />
              <span>Edge Feather</span>
            </label>
            <span
              data-testid="edge-feather-value"
              className="font-mono font-semibold text-violet-600 tabular-nums dark:text-violet-400"
            >
              {refineSettings.edgeFeather.toFixed(1)}px
            </span>
          </div>
          <input
            id="edge-feather-slider"
            type="range"
            min={0}
            max={10}
            step={0.5}
            value={refineSettings.edgeFeather}
            onChange={(e) =>
              onChangeRefine({ edgeFeather: Number(e.target.value) })
            }
            className="h-1.5 w-full cursor-pointer accent-violet-600 dark:accent-violet-500"
          />
        </div>

        {/* Fringe Cleanup / De-fringe */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px]">
            <label
              htmlFor="fringe-cleanup-slider"
              className="inline-flex items-center gap-1 font-medium text-slate-700 dark:text-zinc-300"
            >
              <Sparkles className="h-3 w-3 text-violet-500" />
              <span>Fringe Cleanup</span>
            </label>
            <span
              data-testid="fringe-cleanup-value"
              className="font-mono font-semibold text-violet-600 tabular-nums dark:text-violet-400"
            >
              {refineSettings.fringeCleanup.toFixed(1)}px
              {isUpdatingRefinement ? ' •' : ''}
            </span>
          </div>
          <input
            id="fringe-cleanup-slider"
            type="range"
            min={0}
            max={5}
            step={0.5}
            value={refineSettings.fringeCleanup}
            onChange={(e) =>
              onChangeRefine({ fringeCleanup: Number(e.target.value) })
            }
            className="h-1.5 w-full cursor-pointer accent-violet-600 dark:accent-violet-500"
          />
        </div>
      </div>
    </div>
  );
}

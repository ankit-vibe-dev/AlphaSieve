import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  ArrowLeftRight,
  ArrowUpDown,
  Check,
  Contrast,
  Copy,
  Cpu,
  Crop,
  Crosshair,
  Download,
  Droplet,
  Droplets,
  Gauge,
  ImagePlus,
  Monitor,
  Paintbrush,
  Palette,
  RectangleVertical,
  Redo2,
  RefreshCcw,
  RotateCcw,
  RotateCw,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Square,
  Sun,
  Thermometer,
  Undo2,
  UploadCloud,
  X,
} from 'lucide-react';
import type {
  AIModelQuality,
  AspectRatioPreset,
  BackdropMode,
  LoadedImage,
  MaskRefineSettings,
  StudioCompositionConfig,
  StudioPresetId,
  StudioSidebarTab,
  SubjectLightingConfig,
} from '../../types/studio';
import { AI_MODEL_CONFIG } from '../../utils/aiEngine';
import {
  DEFAULT_LIGHTING_CONFIG,
  GRADIENT_PRESETS,
  OUTLINE_COLOR_PRESETS,
  SOLID_COLOR_PRESETS,
  STUDIO_PRESETS,
} from '../../utils/canvasCompositor';
import { formatBytes, formatMimeBadge } from '../../utils/imageLoader';

const AI_PRECISION_TIERS: AIModelQuality[] = ['fast', 'balanced', 'ultra'];

const ASPECT_RATIO_OPTIONS: {
  id: AspectRatioPreset;
  label: string;
  hint: string;
  icon: typeof Square;
}[] = [
  { id: 'original', label: 'Original', hint: 'Source', icon: Crop },
  { id: '1:1', label: '1:1', hint: 'Square', icon: Square },
  { id: '16:9', label: '16:9', hint: 'YouTube', icon: Monitor },
  { id: '4:5', label: '4:5', hint: 'Portrait', icon: RectangleVertical },
  { id: '9:16', label: '9:16', hint: 'Story', icon: Smartphone },
];

const BACKDROP_MODES: { id: BackdropMode; label: string }[] = [
  { id: 'transparent', label: 'Transparent' },
  { id: 'solid', label: 'Solid' },
  { id: 'gradient', label: 'Gradient' },
  { id: 'blur-original', label: 'Blur Original' },
  { id: 'image', label: 'Custom Photo' },
];

const SIDEBAR_TABS: {
  id: StudioSidebarTab;
  label: string;
  icon: typeof Palette;
}[] = [
  { id: 'backdrop', label: 'Backdrop', icon: Palette },
  { id: 'frame', label: 'Frame & Move', icon: Crop },
  { id: 'effects', label: 'Effects', icon: Sparkles },
  { id: 'refine', label: 'Refine', icon: Paintbrush },
];

interface StudioSidebarProps {
  loadedImage: LoadedImage;
  cutoutWidth: number;
  cutoutHeight: number;
  modelQuality: AIModelQuality;
  lastModelUsed: AIModelQuality | null;
  isProcessing: boolean;
  composition: StudioCompositionConfig;
  refineSettings: MaskRefineSettings;
  isUpdatingRefinement: boolean;
  canUndo: boolean;
  canRedo: boolean;
  canResetMask: boolean;
  isMaskActive: boolean;
  isExporting: boolean;
  onSelectPreset: (presetId: StudioPresetId) => void;
  onUpdateComposition: (
    updater: (prev: StudioCompositionConfig) => StudioCompositionConfig,
  ) => void;
  onUploadBackdropImage: (file: File) => void;
  onClearBackdropImage: () => void;
  onResetAllEffects: () => void;
  onSelectModelQuality: (quality: AIModelQuality) => void;
  onRerunModel: (quality: AIModelQuality) => void;
  onOpenMaskRefine: () => void;
  onChangeRefine: (patch: Partial<MaskRefineSettings>) => void;
  onUndo: () => void;
  onRedo: () => void;
  onResetMask: () => void;
  onDownloadCutoutNoBg: () => void;
  onCopyToClipboard: () => void;
  onOpenExportModal: () => void;
  onNewImage: () => void;
}

export function StudioSidebar({
  loadedImage,
  cutoutWidth,
  cutoutHeight,
  modelQuality,
  lastModelUsed,
  isProcessing,
  composition,
  refineSettings,
  isUpdatingRefinement,
  canUndo,
  canRedo,
  canResetMask,
  isMaskActive,
  isExporting,
  onSelectPreset,
  onUpdateComposition,
  onUploadBackdropImage,
  onClearBackdropImage,
  onResetAllEffects,
  onSelectModelQuality,
  onRerunModel,
  onOpenMaskRefine,
  onChangeRefine,
  onUndo,
  onRedo,
  onResetMask,
  onDownloadCutoutNoBg,
  onCopyToClipboard,
  onOpenExportModal,
  onNewImage,
}: StudioSidebarProps) {
  const [activeTab, setActiveTab] = useState<StudioSidebarTab>('backdrop');
  const [hexDraft, setHexDraft] = useState<string>(
    composition.backdrop.solidColor,
  );
  const bgFileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setHexDraft(composition.backdrop.solidColor);
  }, [composition.backdrop.solidColor]);

  const handleHexInputChange = (val: string) => {
    setHexDraft(val);
    if (/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(val.trim())) {
      onUpdateComposition((prev) => ({
        ...prev,
        activePresetId: null,
        backdrop: {
          ...prev.backdrop,
          mode: 'solid',
          solidColor: val.trim().toLowerCase(),
        },
      }));
    }
  };

  const handleCustomBgFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) {
      onUploadBackdropImage(file);
    }
  };

  const updateLighting = (patch: Partial<SubjectLightingConfig>) => {
    onUpdateComposition((prev) => ({
      ...prev,
      activePresetId: null,
      lighting: { ...prev.lighting, ...patch },
    }));
  };

  const isSubjectCentered =
    Math.abs(composition.transform.offsetX) < 0.002 &&
    Math.abs(composition.transform.offsetY) < 0.002;

  return (
    <aside
      aria-label="Studio Inspector and Controls"
      className="flex min-w-0 flex-col gap-4"
    >
      {/* Top Strip: One-Click Studio Presets */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
            <h2 className="text-xs font-semibold tracking-wide text-slate-900 uppercase dark:text-zinc-100">
              One-Click Presets
            </h2>
          </div>
          <span className="font-mono text-[10px] text-slate-400 dark:text-zinc-500">
            5 STYLES
          </span>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2">
          {STUDIO_PRESETS.map((preset) => {
            const isActive = composition.activePresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => onSelectPreset(preset.id)}
                className={`group flex items-center gap-2 rounded-xl border p-2 text-left transition-all ${
                  preset.id === 'depth' ? 'col-span-2' : ''
                } ${
                  isActive
                    ? 'border-indigo-500 bg-indigo-50/70 ring-1 ring-indigo-500/30 dark:border-indigo-400 dark:bg-indigo-500/15'
                    : 'border-slate-200 bg-slate-50/70 hover:border-slate-300 dark:border-zinc-800 dark:bg-zinc-950/70 dark:hover:border-zinc-700'
                }`}
              >
                <span
                  style={preset.previewStyle}
                  className={`h-7 w-7 shrink-0 rounded-lg border border-slate-300/70 shadow-2xs dark:border-zinc-700 ${preset.previewClass}`}
                  aria-hidden="true"
                />
                <span className="min-w-0 flex-1">
                  <span
                    className={`block truncate text-[11px] font-semibold ${
                      isActive
                        ? 'text-indigo-700 dark:text-indigo-300'
                        : 'text-slate-900 dark:text-zinc-100'
                    }`}
                  >
                    {preset.label}
                  </span>
                  <span className="block truncate text-[10px] text-slate-500 dark:text-zinc-400">
                    {preset.subtitle}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Tabbed Inspector Panel */}
      <div className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
        {/* 4 Inspector Tabs */}
        <div
          role="tablist"
          aria-label="Studio inspector tabs"
          className="grid grid-cols-4 border-b border-slate-200 bg-slate-50/90 p-1 dark:border-zinc-800 dark:bg-zinc-950/80"
        >
          {SIDEBAR_TABS.map((tab) => {
            const Icon = tab.icon;
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveTab(tab.id)}
                className={`flex flex-col items-center gap-1 rounded-lg px-1 py-2 text-[10px] font-semibold transition-all ${
                  selected
                    ? 'bg-white text-indigo-600 shadow-2xs dark:bg-zinc-800 dark:text-indigo-400'
                    : 'text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab Body */}
        <div className="space-y-4 p-4">
          {activeTab === 'backdrop' && (
            <div className="space-y-4">
              {/* Backdrop Mode Pills */}
              <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Backdrop mode">
                {BACKDROP_MODES.map((m) => {
                  const selected = composition.backdrop.mode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() =>
                        onUpdateComposition((prev) => ({
                          ...prev,
                          activePresetId: null,
                          backdrop: { ...prev.backdrop, mode: m.id },
                        }))
                      }
                      className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition-all ${
                        selected
                          ? 'border-indigo-500 bg-indigo-600 text-white dark:border-indigo-400 dark:bg-indigo-500'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:border-zinc-700'
                      }`}
                    >
                      {m.label}
                    </button>
                  );
                })}
              </div>

              {composition.backdrop.mode === 'transparent' && (
                <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-3 text-xs text-slate-600 dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-400">
                  Pure alpha transparency. Displayed over a crisp studio
                  checkerboard in the viewport and preserved in PNG/WebP
                  exports.
                </div>
              )}

              {composition.backdrop.mode === 'solid' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-6 gap-2">
                    {SOLID_COLOR_PRESETS.map((swatch) => {
                      const active =
                        composition.backdrop.solidColor.toLowerCase() ===
                        swatch.hex.toLowerCase();
                      return (
                        <button
                          key={swatch.hex}
                          type="button"
                          title={swatch.label}
                          aria-label={`Set solid color ${swatch.label}`}
                          aria-pressed={active}
                          onClick={() =>
                            onUpdateComposition((prev) => ({
                              ...prev,
                              activePresetId: null,
                              backdrop: {
                                ...prev.backdrop,
                                mode: 'solid',
                                solidColor: swatch.hex,
                              },
                            }))
                          }
                          style={{ backgroundColor: swatch.hex }}
                          className={`relative flex h-8 w-full items-center justify-center rounded-lg border transition-transform hover:scale-105 ${
                            active
                              ? 'border-indigo-500 ring-2 ring-indigo-500/40'
                              : 'border-slate-300 dark:border-zinc-700'
                          }`}
                        >
                          {active && (
                            <Check
                              className={`h-3.5 w-3.5 ${
                                ['#18181b', '#09090b', '#4f46e5', '#7c3aed'].includes(
                                  swatch.hex,
                                )
                                  ? 'text-white'
                                  : 'text-slate-900'
                              }`}
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Custom Color Picker + Hex Input */}
                  <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-2 dark:border-zinc-800 dark:bg-zinc-950/70">
                    <input
                      type="color"
                      aria-label="Custom backdrop color picker"
                      value={composition.backdrop.solidColor}
                      onChange={(e) => handleHexInputChange(e.target.value)}
                      className="h-8 w-10 cursor-pointer rounded border border-slate-300 bg-transparent p-0.5 dark:border-zinc-700"
                    />
                    <div className="min-w-0 flex-1">
                      <label
                        htmlFor="backdrop-hex-input"
                        className="block font-mono text-[10px] text-slate-500 uppercase dark:text-zinc-400"
                      >
                        Custom Hex Color
                      </label>
                      <input
                        id="backdrop-hex-input"
                        type="text"
                        value={hexDraft}
                        onChange={(e) => handleHexInputChange(e.target.value)}
                        placeholder="#ffffff"
                        className="w-full bg-transparent font-mono text-xs font-semibold text-slate-900 outline-none dark:text-zinc-100"
                      />
                    </div>
                  </div>
                </div>
              )}

              {composition.backdrop.mode === 'gradient' && (
                <div className="grid grid-cols-2 gap-2">
                  {GRADIENT_PRESETS.map((grad) => {
                    const active = composition.backdrop.gradientId === grad.id;
                    return (
                      <button
                        key={grad.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() =>
                          onUpdateComposition((prev) => ({
                            ...prev,
                            activePresetId: null,
                            backdrop: {
                              ...prev.backdrop,
                              mode: 'gradient',
                              gradientId: grad.id,
                            },
                          }))
                        }
                        className={`flex items-center gap-2 rounded-xl border p-2 text-left transition-all ${
                          active
                            ? 'border-indigo-500 bg-indigo-50/70 ring-1 ring-indigo-500/30 dark:border-indigo-400 dark:bg-indigo-500/15'
                            : 'border-slate-200 bg-slate-50/60 hover:border-slate-300 dark:border-zinc-800 dark:bg-zinc-950/60 dark:hover:border-zinc-700'
                        }`}
                      >
                        <span
                          style={{ background: grad.cssPreview }}
                          className="h-7 w-7 shrink-0 rounded-lg border border-black/10 shadow-2xs"
                          aria-hidden="true"
                        />
                        <span className="truncate text-[11px] font-medium text-slate-800 dark:text-zinc-200">
                          {grad.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {composition.backdrop.mode === 'blur-original' && (
                <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-zinc-800 dark:bg-zinc-950/70">
                  <div className="flex items-center justify-between text-xs">
                    <label
                      htmlFor="blur-original-slider"
                      className="font-medium text-slate-700 dark:text-zinc-300"
                    >
                      Blur Radius
                    </label>
                    <span className="font-mono font-semibold text-indigo-600 tabular-nums dark:text-indigo-400">
                      {composition.backdrop.blurRadius}px
                    </span>
                  </div>
                  <input
                    id="blur-original-slider"
                    type="range"
                    min={0}
                    max={40}
                    step={1}
                    value={composition.backdrop.blurRadius}
                    onChange={(e) =>
                      onUpdateComposition((prev) => ({
                        ...prev,
                        activePresetId: null,
                        backdrop: {
                          ...prev.backdrop,
                          blurRadius: Number(e.target.value),
                        },
                      }))
                    }
                    className="h-1.5 w-full cursor-pointer accent-indigo-600 dark:accent-indigo-500"
                  />
                  <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                    Draws your original photo behind the isolated subject with
                    smooth depth-of-field blur.
                  </p>
                </div>
              )}

              {composition.backdrop.mode === 'image' && (
                <div className="space-y-3">
                  <input
                    ref={bgFileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/bmp,image/avif"
                    onChange={handleCustomBgFile}
                    className="hidden"
                    aria-label="Upload custom background photo"
                  />

                  {composition.backdrop.customImageUrl ? (
                    <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2.5 dark:border-zinc-800 dark:bg-zinc-950">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <img
                          src={composition.backdrop.customImageUrl}
                          alt="Custom backdrop preview"
                          className="h-10 w-10 shrink-0 rounded-lg border border-slate-200 object-cover dark:border-zinc-700"
                        />
                        <div className="min-w-0">
                          <div className="truncate text-xs font-medium text-slate-900 dark:text-zinc-100">
                            {composition.backdrop.customImageName ||
                              'Custom background'}
                          </div>
                          <button
                            type="button"
                            onClick={() => bgFileInputRef.current?.click()}
                            className="text-[11px] font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                          >
                            Replace photo
                          </button>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={onClearBackdropImage}
                        aria-label="Remove custom background image"
                        className="rounded-md p-1 text-slate-500 hover:bg-slate-200 hover:text-slate-900 dark:text-zinc-400 dark:hover:bg-zinc-800"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => bgFileInputRef.current?.click()}
                      className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50/70 px-4 py-6 text-center transition-colors hover:border-indigo-400 hover:bg-indigo-50/40 dark:border-zinc-700 dark:bg-zinc-950/60 dark:hover:border-indigo-500/60"
                    >
                      <ImagePlus className="h-6 w-6 text-indigo-600 dark:text-indigo-400" />
                      <span className="text-xs font-semibold text-slate-800 dark:text-zinc-200">
                        Upload Background Photo
                      </span>
                      <span className="font-mono text-[10px] text-slate-500 dark:text-zinc-400">
                        JPG • PNG • WEBP
                      </span>
                    </button>
                  )}

                  <div className="space-y-1.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-zinc-800 dark:bg-zinc-950/70">
                    <div className="flex items-center justify-between text-xs">
                      <label
                        htmlFor="custom-bg-blur-slider"
                        className="font-medium text-slate-700 dark:text-zinc-300"
                      >
                        Background Blur
                      </label>
                      <span className="font-mono font-semibold text-indigo-600 tabular-nums dark:text-indigo-400">
                        {composition.backdrop.blurRadius}px
                      </span>
                    </div>
                    <input
                      id="custom-bg-blur-slider"
                      type="range"
                      min={0}
                      max={40}
                      step={1}
                      value={composition.backdrop.blurRadius}
                      onChange={(e) =>
                        onUpdateComposition((prev) => ({
                          ...prev,
                          activePresetId: null,
                          backdrop: {
                            ...prev.backdrop,
                            blurRadius: Number(e.target.value),
                          },
                        }))
                      }
                      className="h-1.5 w-full cursor-pointer accent-indigo-600 dark:accent-indigo-500"
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'frame' && (
            <div className="space-y-4">
              {/* Aspect Ratio Presets */}
              <div>
                <div className="mb-2 text-xs font-semibold text-slate-800 dark:text-zinc-200">
                  Canvas Aspect Ratio
                </div>
                <div className="grid grid-cols-5 gap-1.5">
                  {ASPECT_RATIO_OPTIONS.map((opt) => {
                    const Icon = opt.icon;
                    const active = composition.transform.aspectRatio === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() =>
                          onUpdateComposition((prev) => ({
                            ...prev,
                            activePresetId: null,
                            transform: {
                              ...prev.transform,
                              aspectRatio: opt.id,
                            },
                          }))
                        }
                        className={`flex flex-col items-center gap-1 rounded-lg border px-1 py-2 text-center transition-all ${
                          active
                            ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:border-indigo-400 dark:bg-indigo-500/15 dark:text-indigo-300'
                            : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        <span className="font-mono text-[10px] font-semibold">
                          {opt.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Auto-Trim Toggle */}
              <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-zinc-800 dark:bg-zinc-950/70">
                <div>
                  <div className="text-xs font-semibold text-slate-900 dark:text-zinc-100">
                    Auto-Trim / Tight Crop
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-zinc-400">
                    Removes empty transparent margins around subject
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={composition.transform.autoTrim}
                  onChange={(e) =>
                    onUpdateComposition((prev) => ({
                      ...prev,
                      activePresetId: null,
                      transform: {
                        ...prev.transform,
                        autoTrim: e.target.checked,
                      },
                    }))
                  }
                  className="h-4 w-4 accent-indigo-600"
                />
              </label>

              {/* Scale & Padding Sliders */}
              <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-zinc-800 dark:bg-zinc-950/70">
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <label
                      htmlFor="subject-scale-slider"
                      className="font-medium text-slate-700 dark:text-zinc-300"
                    >
                      Subject Scale
                    </label>
                    <span className="font-mono font-semibold text-indigo-600 tabular-nums dark:text-indigo-400">
                      {composition.transform.scale}%
                    </span>
                  </div>
                  <input
                    id="subject-scale-slider"
                    type="range"
                    min={30}
                    max={200}
                    step={1}
                    value={composition.transform.scale}
                    onChange={(e) =>
                      onUpdateComposition((prev) => ({
                        ...prev,
                        activePresetId: null,
                        transform: {
                          ...prev.transform,
                          scale: Number(e.target.value),
                        },
                      }))
                    }
                    className="h-1.5 w-full cursor-pointer accent-indigo-600 dark:accent-indigo-500"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <label
                      htmlFor="canvas-padding-slider"
                      className="font-medium text-slate-700 dark:text-zinc-300"
                    >
                      Canvas Padding
                    </label>
                    <span className="font-mono font-semibold text-indigo-600 tabular-nums dark:text-indigo-400">
                      {composition.transform.padding}%
                    </span>
                  </div>
                  <input
                    id="canvas-padding-slider"
                    type="range"
                    min={0}
                    max={35}
                    step={1}
                    value={composition.transform.padding}
                    onChange={(e) =>
                      onUpdateComposition((prev) => ({
                        ...prev,
                        activePresetId: null,
                        transform: {
                          ...prev.transform,
                          padding: Number(e.target.value),
                        },
                      }))
                    }
                    className="h-1.5 w-full cursor-pointer accent-indigo-600 dark:accent-indigo-500"
                  />
                </div>
              </div>

              {/* Rotate & Flip */}
              <div>
                <div className="mb-2 text-xs font-semibold text-slate-800 dark:text-zinc-200">
                  Rotate &amp; Flip
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateComposition((prev) => ({
                        ...prev,
                        activePresetId: null,
                        transform: {
                          ...prev.transform,
                          rotation: ((prev.transform.rotation + 270) % 360) as
                            | 0
                            | 90
                            | 180
                            | 270,
                        },
                      }))
                    }
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:bg-zinc-800"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Rotate 90° CCW</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      onUpdateComposition((prev) => ({
                        ...prev,
                        activePresetId: null,
                        transform: {
                          ...prev.transform,
                          rotation: ((prev.transform.rotation + 90) % 360) as
                            | 0
                            | 90
                            | 180
                            | 270,
                        },
                      }))
                    }
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:bg-zinc-800"
                  >
                    <RotateCw className="h-3.5 w-3.5" />
                    <span>Rotate 90° CW</span>
                  </button>

                  <button
                    type="button"
                    aria-pressed={composition.transform.flipX}
                    onClick={() =>
                      onUpdateComposition((prev) => ({
                        ...prev,
                        activePresetId: null,
                        transform: {
                          ...prev.transform,
                          flipX: !prev.transform.flipX,
                        },
                      }))
                    }
                    className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                      composition.transform.flipX
                        ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:border-indigo-400 dark:bg-indigo-500/15 dark:text-indigo-300'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200'
                    }`}
                  >
                    <ArrowLeftRight className="h-3.5 w-3.5" />
                    <span>Flip Horizontal</span>
                  </button>

                  <button
                    type="button"
                    aria-pressed={composition.transform.flipY}
                    onClick={() =>
                      onUpdateComposition((prev) => ({
                        ...prev,
                        activePresetId: null,
                        transform: {
                          ...prev.transform,
                          flipY: !prev.transform.flipY,
                        },
                      }))
                    }
                    className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                      composition.transform.flipY
                        ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:border-indigo-400 dark:bg-indigo-500/15 dark:text-indigo-300'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200'
                    }`}
                  >
                    <ArrowUpDown className="h-3.5 w-3.5" />
                    <span>Flip Vertical</span>
                  </button>
                </div>
              </div>

              <button
                type="button"
                disabled={isSubjectCentered}
                onClick={() =>
                  onUpdateComposition((prev) => ({
                    ...prev,
                    transform: { ...prev.transform, offsetX: 0, offsetY: 0 },
                  }))
                }
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-45 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:bg-zinc-800"
              >
                <Crosshair className="h-3.5 w-3.5" />
                <span>Center Subject</span>
              </button>
            </div>
          )}

          {activeTab === 'effects' && (
            <div className="space-y-4">
              {/* Studio Drop Shadow */}
              <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-zinc-800 dark:bg-zinc-950/70">
                <label className="flex cursor-pointer items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-900 dark:text-zinc-100">
                    Studio Drop Shadow
                  </span>
                  <input
                    type="checkbox"
                    checked={composition.effects.dropShadowEnabled}
                    onChange={(e) =>
                      onUpdateComposition((prev) => ({
                        ...prev,
                        activePresetId: null,
                        effects: {
                          ...prev.effects,
                          dropShadowEnabled: e.target.checked,
                        },
                      }))
                    }
                    className="h-4 w-4 accent-indigo-600"
                  />
                </label>

                {composition.effects.dropShadowEnabled && (
                  <div className="space-y-2.5 pt-1">
                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-slate-600 dark:text-zinc-400">
                          Blur
                        </span>
                        <span className="font-mono font-semibold text-indigo-600 dark:text-indigo-400">
                          {composition.effects.shadowBlur}px
                        </span>
                      </div>
                      <input
                        type="range"
                        aria-label="Drop shadow blur"
                        min={0}
                        max={60}
                        value={composition.effects.shadowBlur}
                        onChange={(e) =>
                          onUpdateComposition((prev) => ({
                            ...prev,
                            activePresetId: null,
                            effects: {
                              ...prev.effects,
                              shadowBlur: Number(e.target.value),
                            },
                          }))
                        }
                        className="h-1.5 w-full cursor-pointer accent-indigo-600"
                      />
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-slate-600 dark:text-zinc-400">
                          Opacity
                        </span>
                        <span className="font-mono font-semibold text-indigo-600 dark:text-indigo-400">
                          {composition.effects.shadowOpacity}%
                        </span>
                      </div>
                      <input
                        type="range"
                        aria-label="Drop shadow opacity"
                        min={0}
                        max={100}
                        value={composition.effects.shadowOpacity}
                        onChange={(e) =>
                          onUpdateComposition((prev) => ({
                            ...prev,
                            activePresetId: null,
                            effects: {
                              ...prev.effects,
                              shadowOpacity: Number(e.target.value),
                            },
                          }))
                        }
                        className="h-1.5 w-full cursor-pointer accent-indigo-600"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <div className="flex justify-between text-[11px]">
                          <span className="text-slate-600 dark:text-zinc-400">
                            Offset X
                          </span>
                          <span className="font-mono text-slate-700 dark:text-zinc-300">
                            {composition.effects.shadowOffsetX}px
                          </span>
                        </div>
                        <input
                          type="range"
                          aria-label="Drop shadow offset X"
                          min={-60}
                          max={60}
                          value={composition.effects.shadowOffsetX}
                          onChange={(e) =>
                            onUpdateComposition((prev) => ({
                              ...prev,
                              activePresetId: null,
                              effects: {
                                ...prev.effects,
                                shadowOffsetX: Number(e.target.value),
                              },
                            }))
                          }
                          className="h-1.5 w-full cursor-pointer accent-indigo-600"
                        />
                      </div>

                      <div className="space-y-1">
                        <div className="flex justify-between text-[11px]">
                          <span className="text-slate-600 dark:text-zinc-400">
                            Offset Y
                          </span>
                          <span className="font-mono text-slate-700 dark:text-zinc-300">
                            {composition.effects.shadowOffsetY}px
                          </span>
                        </div>
                        <input
                          type="range"
                          aria-label="Drop shadow offset Y"
                          min={-60}
                          max={60}
                          value={composition.effects.shadowOffsetY}
                          onChange={(e) =>
                            onUpdateComposition((prev) => ({
                              ...prev,
                              activePresetId: null,
                              effects: {
                                ...prev.effects,
                                shadowOffsetY: Number(e.target.value),
                              },
                            }))
                          }
                          className="h-1.5 w-full cursor-pointer accent-indigo-600"
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[11px] text-slate-600 dark:text-zinc-400">
                        Shadow Color
                      </span>
                      <input
                        type="color"
                        aria-label="Drop shadow color"
                        value={composition.effects.shadowColor}
                        onChange={(e) =>
                          onUpdateComposition((prev) => ({
                            ...prev,
                            activePresetId: null,
                            effects: {
                              ...prev.effects,
                              shadowColor: e.target.value,
                            },
                          }))
                        }
                        className="h-7 w-10 cursor-pointer rounded border border-slate-300 bg-transparent p-0.5 dark:border-zinc-700"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Sticker Outline / Stroke */}
              <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-zinc-800 dark:bg-zinc-950/70">
                <label className="flex cursor-pointer items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-900 dark:text-zinc-100">
                    Sticker Outline / Stroke
                  </span>
                  <input
                    type="checkbox"
                    checked={composition.effects.outlineEnabled}
                    onChange={(e) =>
                      onUpdateComposition((prev) => ({
                        ...prev,
                        activePresetId: null,
                        effects: {
                          ...prev.effects,
                          outlineEnabled: e.target.checked,
                        },
                      }))
                    }
                    className="h-4 w-4 accent-indigo-600"
                  />
                </label>

                {composition.effects.outlineEnabled && (
                  <div className="space-y-2.5 pt-1">
                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-slate-600 dark:text-zinc-400">
                          Thickness
                        </span>
                        <span className="font-mono font-semibold text-violet-600 dark:text-violet-400">
                          {composition.effects.outlineWidth}px
                        </span>
                      </div>
                      <input
                        type="range"
                        aria-label="Sticker outline thickness"
                        min={1}
                        max={30}
                        value={composition.effects.outlineWidth}
                        onChange={(e) =>
                          onUpdateComposition((prev) => ({
                            ...prev,
                            activePresetId: null,
                            effects: {
                              ...prev.effects,
                              outlineWidth: Number(e.target.value),
                            },
                          }))
                        }
                        className="h-1.5 w-full cursor-pointer accent-violet-600"
                      />
                    </div>

                    <div className="flex items-center gap-1.5">
                      {OUTLINE_COLOR_PRESETS.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          aria-label={`Set outline color ${hex}`}
                          onClick={() =>
                            onUpdateComposition((prev) => ({
                              ...prev,
                              activePresetId: null,
                              effects: { ...prev.effects, outlineColor: hex },
                            }))
                          }
                          style={{ backgroundColor: hex }}
                          className={`h-6 w-6 rounded-md border ${
                            composition.effects.outlineColor.toLowerCase() ===
                            hex.toLowerCase()
                              ? 'border-indigo-500 ring-2 ring-indigo-500/40'
                              : 'border-slate-300 dark:border-zinc-700'
                          }`}
                        />
                      ))}
                      <input
                        type="color"
                        aria-label="Custom outline color"
                        value={composition.effects.outlineColor}
                        onChange={(e) =>
                          onUpdateComposition((prev) => ({
                            ...prev,
                            activePresetId: null,
                            effects: {
                              ...prev.effects,
                              outlineColor: e.target.value,
                            },
                          }))
                        }
                        className="ml-auto h-7 w-9 cursor-pointer rounded border border-slate-300 bg-transparent p-0.5 dark:border-zinc-700"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Subject Lighting & Color Match */}
              <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-zinc-800 dark:bg-zinc-950/70">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-semibold text-slate-900 dark:text-zinc-100">
                      Subject Lighting
                    </span>
                    <span className="rounded bg-indigo-50 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                      SUBJECT ONLY
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      updateLighting({ ...DEFAULT_LIGHTING_CONFIG })
                    }
                    className="text-[11px] font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                  >
                    Reset Lighting
                  </button>
                </div>

                {[
                  {
                    id: 'brightness',
                    label: 'Brightness',
                    icon: Sun,
                    min: 50,
                    max: 150,
                    value: composition.lighting.brightness,
                    display: `${composition.lighting.brightness}%`,
                  },
                  {
                    id: 'contrast',
                    label: 'Contrast',
                    icon: Contrast,
                    min: 50,
                    max: 150,
                    value: composition.lighting.contrast,
                    display: `${composition.lighting.contrast}%`,
                  },
                  {
                    id: 'saturation',
                    label: 'Saturation',
                    icon: Droplet,
                    min: 0,
                    max: 200,
                    value: composition.lighting.saturation,
                    display: `${composition.lighting.saturation}%`,
                  },
                  {
                    id: 'temperature',
                    label: 'Temperature',
                    icon: Thermometer,
                    min: -50,
                    max: 50,
                    value: composition.lighting.temperature,
                    display:
                      composition.lighting.temperature > 0
                        ? `+${composition.lighting.temperature}`
                        : String(composition.lighting.temperature),
                  },
                ].map((ctrl) => {
                  const Icon = ctrl.icon;
                  return (
                    <div key={ctrl.id} className="space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="inline-flex items-center gap-1 text-slate-600 dark:text-zinc-400">
                          <Icon className="h-3 w-3" />
                          <span>{ctrl.label}</span>
                        </span>
                        <span className="font-mono font-semibold text-indigo-600 tabular-nums dark:text-indigo-400">
                          {ctrl.display}
                        </span>
                      </div>
                      <input
                        type="range"
                        aria-label={`Subject ${ctrl.label}`}
                        min={ctrl.min}
                        max={ctrl.max}
                        value={ctrl.value}
                        onChange={(e) =>
                          updateLighting({
                            [ctrl.id]: Number(e.target.value),
                          } as Partial<SubjectLightingConfig>)
                        }
                        className="h-1.5 w-full cursor-pointer accent-indigo-600"
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'refine' && (
            <div className="space-y-4">
              {/* Erase / Restore Mask Brush Launcher & History */}
              {isMaskActive && (
                <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-zinc-800 dark:bg-zinc-950/70">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-900 dark:text-zinc-100">
                      Mask Brush &amp; Edge Refine
                    </span>
                    <span className="rounded bg-emerald-50 px-1.5 py-0.5 font-mono text-[10px] font-medium text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                      {canResetMask ? 'MODIFIED' : 'AI DEFAULT'}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={onOpenMaskRefine}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-500"
                  >
                    <Paintbrush className="h-3.5 w-3.5" />
                    <span>Open Mask Refine Brush</span>
                  </button>

                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      onClick={onUndo}
                      disabled={!canUndo}
                      className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[11px] font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
                    >
                      <Undo2 className="h-3 w-3" />
                      <span>Undo</span>
                    </button>
                    <button
                      type="button"
                      onClick={onRedo}
                      disabled={!canRedo}
                      className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[11px] font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
                    >
                      <Redo2 className="h-3 w-3" />
                      <span>Redo</span>
                    </button>
                    <button
                      type="button"
                      onClick={onResetMask}
                      disabled={!canResetMask}
                      className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[11px] font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
                    >
                      <RotateCcw className="h-3 w-3" />
                      <span>Reset</span>
                    </button>
                  </div>

                  {/* Synced Edge Refinement Sliders */}
                  <div className="space-y-2 pt-1">
                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px]">
                        <span className="inline-flex items-center gap-1 text-slate-600 dark:text-zinc-400">
                          <Droplets className="h-3 w-3 text-indigo-500" />
                          Edge Feather
                        </span>
                        <span className="font-mono font-semibold text-violet-600 dark:text-violet-400">
                          {refineSettings.edgeFeather.toFixed(1)}px
                        </span>
                      </div>
                      <input
                        type="range"
                        aria-label="Sidebar edge feather"
                        min={0}
                        max={10}
                        step={0.5}
                        value={refineSettings.edgeFeather}
                        onChange={(e) =>
                          onChangeRefine({
                            edgeFeather: Number(e.target.value),
                          })
                        }
                        className="h-1.5 w-full cursor-pointer accent-violet-600"
                      />
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px]">
                        <span className="inline-flex items-center gap-1 text-slate-600 dark:text-zinc-400">
                          <Sparkles className="h-3 w-3 text-violet-500" />
                          Fringe Cleanup
                        </span>
                        <span className="font-mono font-semibold text-violet-600 dark:text-violet-400">
                          {refineSettings.fringeCleanup.toFixed(1)}px
                          {isUpdatingRefinement ? ' •' : ''}
                        </span>
                      </div>
                      <input
                        type="range"
                        aria-label="Sidebar fringe cleanup"
                        min={0}
                        max={5}
                        step={0.5}
                        value={refineSettings.fringeCleanup}
                        onChange={(e) =>
                          onChangeRefine({
                            fringeCleanup: Number(e.target.value),
                          })
                        }
                        className="h-1.5 w-full cursor-pointer accent-violet-600"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* AI Precision Tier Selector */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-zinc-100">
                    <Cpu className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                    <span>AI Precision Tier</span>
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono text-[10px] text-slate-500 uppercase dark:text-zinc-400">
                    <Gauge className="h-3 w-3" />
                    WASM
                  </span>
                </div>

                <div
                  role="radiogroup"
                  aria-label="Select AI Precision Tier"
                  className="space-y-1.5"
                >
                  {AI_PRECISION_TIERS.map((tierId) => {
                    const tier = AI_MODEL_CONFIG[tierId];
                    const selected = modelQuality === tierId;
                    return (
                      <button
                        key={tierId}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        disabled={isProcessing}
                        onClick={() => onSelectModelQuality(tierId)}
                        className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left transition-all disabled:opacity-60 ${
                          selected
                            ? 'border-indigo-500 bg-indigo-50/70 ring-1 ring-indigo-500/30 dark:border-indigo-400 dark:bg-indigo-500/15'
                            : 'border-slate-200 bg-slate-50/60 hover:border-slate-300 dark:border-zinc-800 dark:bg-zinc-950/60'
                        }`}
                      >
                        <span
                          className={`text-xs font-semibold ${
                            selected
                              ? 'text-indigo-700 dark:text-indigo-300'
                              : 'text-slate-900 dark:text-zinc-100'
                          }`}
                        >
                          {tier.label}
                        </span>
                        <span
                          className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-medium ${
                            selected
                              ? 'bg-indigo-600 text-white dark:bg-indigo-500'
                              : 'bg-slate-200/80 text-slate-600 dark:bg-zinc-800 dark:text-zinc-400'
                          }`}
                        >
                          {tier.shortBadge}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={() => onRerunModel(modelQuality)}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-3 py-2.5 text-xs font-semibold text-white shadow-sm hover:from-indigo-500 hover:to-violet-500 disabled:opacity-60"
                >
                  <RotateCw
                    className={`h-3.5 w-3.5 ${isProcessing ? 'animate-spin' : ''}`}
                  />
                  <span>
                    {isProcessing
                      ? 'Processing Locally...'
                      : lastModelUsed && lastModelUsed !== modelQuality
                        ? `Re-process (${AI_MODEL_CONFIG[modelQuality].label})`
                        : 'Re-process Image'}
                  </span>
                </button>
              </div>

              {/* Source Asset Summary */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-[11px] dark:border-zinc-800 dark:bg-zinc-950/70">
                <div className="truncate font-semibold text-slate-900 dark:text-zinc-100">
                  {loadedImage.name}
                </div>
                <div className="mt-1 font-mono text-slate-500 dark:text-zinc-400">
                  {cutoutWidth} × {cutoutHeight} px •{' '}
                  {formatMimeBadge(loadedImage.mimeType, loadedImage.name)} •{' '}
                  {formatBytes(loadedImage.sizeBytes)}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Persistent Quick Actions */}
      <div className="space-y-2 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
        {isMaskActive && !isProcessing && (
          <>
            <button
              type="button"
              disabled={isExporting}
              onClick={onOpenExportModal}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition-all hover:from-indigo-500 hover:to-violet-500 disabled:opacity-60"
            >
              <SlidersHorizontal className="h-4 w-4" />
              <span>Export Studio Image...</span>
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={isExporting}
                onClick={onDownloadCutoutNoBg}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-2.5 py-2 text-[11px] font-semibold text-emerald-800 transition-colors hover:bg-emerald-100 disabled:opacity-60 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-200"
              >
                <Download className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">Cutout (No BG)</span>
              </button>

              <button
                type="button"
                disabled={isExporting}
                onClick={onCopyToClipboard}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-[11px] font-semibold text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:bg-zinc-800"
              >
                <Copy className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">Copy Image</span>
              </button>
            </div>
          </>
        )}

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onResetAllEffects}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] font-semibold text-slate-700 transition-colors hover:bg-slate-100 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            <RefreshCcw className="h-3.5 w-3.5" />
            <span>Reset Studio</span>
          </button>

          <button
            type="button"
            onClick={onNewImage}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] font-semibold text-slate-700 transition-colors hover:bg-slate-100 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            <UploadCloud className="h-3.5 w-3.5" />
            <span>New Image</span>
          </button>
        </div>
      </div>
    </aside>
  );
}

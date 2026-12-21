import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Contrast,
  Download,
  FileImage,
  Info,
  LoaderCircle,
  Lock,
  LockOpen,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import type {
  ExportFormat,
  ResolutionPresetId,
  StudioCompositionConfig,
  StudioExportConfig,
} from '../../types/studio';
import { renderComposition } from '../../utils/canvasCompositor';
import {
  EXPORT_FORMAT_LIST,
  QUALITY_TIERS,
  RESOLUTION_PRESETS,
  computeTargetExportDimensions,
  createDefaultExportConfig,
  detectAvifEncodingSupport,
  encodeCanvasToFormat,
  getExportFormatInfo,
  sanitizeFilenameBase,
  triggerBlobDownload,
} from '../../utils/fileHelpers';
import { formatBytes } from '../../utils/imageLoader';
import {
  exportCanvasToPngBlob,
  generateBlackWhiteAlphaMask,
  type MaskSession,
} from '../../utils/maskProcessor';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  sourceFilename: string;
  maskSession: MaskSession;
  maskRevision: number;
  composition: StudioCompositionConfig;
  compositionWidth: number;
  compositionHeight: number;
  customBackdropImage: HTMLImageElement | null;
  onExportComplete?: (message: string) => void;
}

const MATTE_SWATCHES = ['#ffffff', '#000000', '#f1f5f9', '#4f46e5'];

export function ExportModal({
  isOpen,
  onClose,
  sourceFilename,
  maskSession,
  maskRevision,
  composition,
  compositionWidth,
  compositionHeight,
  customBackdropImage,
  onExportComplete,
}: ExportModalProps) {
  const [config, setConfig] = useState<StudioExportConfig>(() =>
    createDefaultExportConfig(
      sourceFilename,
      compositionWidth,
      compositionHeight,
    ),
  );
  const [avifSupported, setAvifSupported] = useState<boolean | null>(null);
  const [previewInfo, setPreviewInfo] = useState<{
    sizeBytes: number;
    width: number;
    height: number;
    actualFormat: ExportFormat;
    extension: string;
    fellBackFromAvif: boolean;
    bmpBitDepth?: 24 | 32;
    label: string;
  } | null>(null);
  const [isCalculating, setIsCalculating] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [isDownloadingMask, setIsDownloadingMask] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const composedCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const calcRunIdRef = useRef(0);
  const aspectRatio = useMemo(
    () => Math.max(0.01, compositionWidth / Math.max(1, compositionHeight)),
    [compositionWidth, compositionHeight],
  );

  // Check AVIF canvas encoder support dynamically once
  useEffect(() => {
    let active = true;
    void detectAvifEncodingSupport().then((supported) => {
      if (active) setAvifSupported(supported);
    });
    return () => {
      active = false;
    };
  }, []);

  // Reset export config & render base composition when modal opens
  useEffect(() => {
    if (!isOpen) return;
    setErrorMessage(null);
    setConfig((prev) => ({
      ...createDefaultExportConfig(
        sourceFilename,
        compositionWidth,
        compositionHeight,
      ),
      format: prev.format,
      quality: prev.quality,
      webpLossless: prev.webpLossless,
      matteColor: prev.matteColor,
      highQualityResampling: prev.highQualityResampling,
    }));

    const baseCanvas = document.createElement('canvas');
    renderComposition(baseCanvas, {
      maskSession,
      maskRevision,
      config: composition,
      customBackdropImage,
    });
    composedCanvasRef.current = baseCanvas;
  }, [
    isOpen,
    sourceFilename,
    maskSession,
    maskRevision,
    composition,
    compositionWidth,
    compositionHeight,
    customBackdropImage,
  ]);

  // Escape key closes modal
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  const targetDims = useMemo(
    () =>
      computeTargetExportDimensions(
        compositionWidth,
        compositionHeight,
        config.resolutionPreset,
        config.customWidth,
        config.customHeight,
      ),
    [
      compositionWidth,
      compositionHeight,
      config.resolutionPreset,
      config.customWidth,
      config.customHeight,
    ],
  );

  // Debounced live file size & dimension calculation
  useEffect(() => {
    if (!isOpen || !composedCanvasRef.current) return;
    const runId = ++calcRunIdRef.current;
    setIsCalculating(true);
    setErrorMessage(null);

    const timer = window.setTimeout(() => {
      const source = composedCanvasRef.current;
      if (!source) return;

      void encodeCanvasToFormat(source, {
        format: config.format,
        quality: config.quality,
        webpLossless: config.webpLossless,
        matteColor: config.matteColor,
        highQualityResampling: config.highQualityResampling,
        targetWidth: targetDims.width,
        targetHeight: targetDims.height,
      })
        .then((res) => {
          if (calcRunIdRef.current !== runId) return;
          const formatLabel = res.fellBackFromAvif
            ? 'WebP Fallback'
            : res.actualFormat === 'bmp'
              ? `BMP ${res.bmpBitDepth ?? 24}-bit`
              : getExportFormatInfo(res.actualFormat).label;
          const qualityText =
            res.actualFormat === 'png'
              ? 'Lossless'
              : res.actualFormat === 'webp' && config.webpLossless
                ? 'Lossless'
                : res.actualFormat === 'bmp'
                  ? 'Uncompressed'
                  : `${config.quality}%`;
          setPreviewInfo({
            sizeBytes: res.blob.size,
            width: res.width,
            height: res.height,
            actualFormat: res.actualFormat,
            extension: res.extension,
            fellBackFromAvif: res.fellBackFromAvif,
            bmpBitDepth: res.bmpBitDepth,
            label: `${formatLabel} ${qualityText}`,
          });
        })
        .catch((err) => {
          if (calcRunIdRef.current !== runId) return;
          setErrorMessage(
            err instanceof Error
              ? err.message
              : 'Failed to calculate export preview.',
          );
        })
        .finally(() => {
          if (calcRunIdRef.current === runId) {
            setIsCalculating(false);
          }
        });
    }, 150);

    return () => window.clearTimeout(timer);
  }, [
    isOpen,
    config.format,
    config.quality,
    config.webpLossless,
    config.matteColor,
    config.highQualityResampling,
    targetDims.width,
    targetDims.height,
  ]);

  if (!isOpen) return null;

  const formatInfo = getExportFormatInfo(config.format);
  const showsQualityControls = formatInfo.supportsQuality;
  const showsMatteControls =
    !formatInfo.supportsAlpha || config.format === 'bmp';

  const handleResolutionPreset = (presetId: ResolutionPresetId) => {
    const nextDims = computeTargetExportDimensions(
      compositionWidth,
      compositionHeight,
      presetId,
      config.customWidth,
      config.customHeight,
    );
    setConfig((prev) => ({
      ...prev,
      resolutionPreset: presetId,
      customWidth: nextDims.width,
      customHeight: nextDims.height,
    }));
  };

  const handleCustomWidthChange = (raw: string) => {
    const w = Math.max(1, Math.min(8192, Number(raw) || 1));
    setConfig((prev) => ({
      ...prev,
      resolutionPreset: 'custom',
      customWidth: w,
      customHeight: prev.lockAspectRatio
        ? Math.max(16, Math.min(8192, Math.round(w / aspectRatio)))
        : prev.customHeight,
    }));
  };

  const handleCustomHeightChange = (raw: string) => {
    const h = Math.max(1, Math.min(8192, Number(raw) || 1));
    setConfig((prev) => ({
      ...prev,
      resolutionPreset: 'custom',
      customHeight: h,
      customWidth: prev.lockAspectRatio
        ? Math.max(16, Math.min(8192, Math.round(h * aspectRatio)))
        : prev.customWidth,
    }));
  };

  const handleDownloadStudio = async () => {
    if (!composedCanvasRef.current || isDownloading) return;
    setIsDownloading(true);
    setErrorMessage(null);
    try {
      const encoded = await encodeCanvasToFormat(composedCanvasRef.current, {
        format: config.format,
        quality: config.quality,
        webpLossless: config.webpLossless,
        matteColor: config.matteColor,
        highQualityResampling: config.highQualityResampling,
        targetWidth: targetDims.width,
        targetHeight: targetDims.height,
      });
      const base = sanitizeFilenameBase(config.filename);
      const finalName = `${base}.${encoded.extension}`;
      triggerBlobDownload(encoded.blob, finalName);
      onExportComplete?.(
        encoded.fellBackFromAvif
          ? `Downloaded ${finalName} (WebP fallback — browser lacks AVIF encoding)`
          : `Downloaded ${finalName} (${formatBytes(encoded.blob.size)})`,
      );
      onClose();
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Export failed unexpectedly.',
      );
    } finally {
      setIsDownloading(false);
    }
  };

  const handleDownloadAlphaMask = async () => {
    if (isDownloadingMask) return;
    setIsDownloadingMask(true);
    setErrorMessage(null);
    try {
      const bwCanvas = generateBlackWhiteAlphaMask(maskSession.maskCanvas);
      const blob = await exportCanvasToPngBlob(bwCanvas);
      const maskFilename = `${sanitizeFilenameBase(config.filename)}-alpha-mask.png`;
      triggerBlobDownload(blob, maskFilename);
      onExportComplete?.(`Downloaded B&W Alpha Mask: ${maskFilename}`);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Failed to export alpha mask.',
      );
    } finally {
      setIsDownloadingMask(false);
    }
  };

  const displayExtension = previewInfo?.extension ?? formatInfo.extension;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
    >
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-zinc-800 dark:bg-zinc-900">
        {/* Modal Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/90 px-5 py-4 dark:border-zinc-800 dark:bg-zinc-950/90">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-xs">
              <SlidersHorizontal className="h-4 w-4" />
            </div>
            <div>
              <h2
                id="export-modal-title"
                className="text-base font-semibold text-slate-950 dark:text-zinc-50"
              >
                Export Studio Image
              </h2>
              <p className="font-mono text-[11px] text-slate-500 dark:text-zinc-400">
                100% client-side encoding • Zero uploads
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close export modal"
            className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-200 hover:text-slate-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
          {/* Live Output File Size & Dimension Preview */}
          <div
            data-testid="export-live-preview"
            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-indigo-200 bg-indigo-50/70 px-4 py-3 dark:border-indigo-500/30 dark:bg-indigo-500/10"
          >
            <div className="flex items-center gap-2">
              {isCalculating ? (
                <LoaderCircle className="h-4 w-4 animate-spin text-indigo-600 dark:text-indigo-400" />
              ) : (
                <FileImage className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              )}
              <span className="font-mono text-xs font-semibold text-slate-900 dark:text-zinc-100">
                {previewInfo
                  ? `${previewInfo.width} × ${previewInfo.height} px • ${formatBytes(previewInfo.sizeBytes)} • ${previewInfo.label}`
                  : `${targetDims.width} × ${targetDims.height} px • Calculating...`}
              </span>
            </div>

            {previewInfo?.fellBackFromAvif && (
              <span className="rounded-md bg-amber-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
                Browser fallback → WebP
              </span>
            )}
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200"
            >
              {errorMessage}
            </div>
          )}

          {/* 1. Format Selector */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-900 dark:text-zinc-100">
                Output Format
              </span>
              <span className="text-[11px] text-slate-500 dark:text-zinc-400">
                {formatInfo.description}
              </span>
            </div>

            <div
              role="radiogroup"
              aria-label="Export file format"
              className="grid grid-cols-3 gap-2 sm:grid-cols-6"
            >
              {EXPORT_FORMAT_LIST.map((fmt) => {
                const selected = config.format === fmt.id;
                const isAvifFallback =
                  fmt.id === 'avif' && avifSupported === false;
                return (
                  <button
                    key={fmt.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    title={
                      isAvifFallback
                        ? 'AVIF encoding unsupported in this browser — falls back cleanly to WebP'
                        : fmt.description
                    }
                    onClick={() =>
                      setConfig((prev) => ({ ...prev, format: fmt.id }))
                    }
                    className={`relative flex flex-col items-center justify-center rounded-xl border px-2 py-2.5 transition-all ${
                      selected
                        ? 'border-indigo-500 bg-indigo-600 text-white shadow-xs dark:border-indigo-400 dark:bg-indigo-500'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:border-zinc-700'
                    }`}
                  >
                    <span className="font-mono text-xs font-bold">
                      {fmt.label}
                    </span>
                    <span
                      className={`mt-0.5 text-[9px] ${
                        selected
                          ? 'text-indigo-100'
                          : 'text-slate-400 dark:text-zinc-500'
                      }`}
                    >
                      {isAvifFallback
                        ? '→ WebP'
                        : fmt.supportsAlpha
                          ? 'Alpha'
                          : 'Matte'}
                    </span>
                  </button>
                );
              })}
            </div>

            {config.format === 'avif' && avifSupported === false && (
              <div className="mt-2 flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-[11px] text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300">
                <Info className="h-3.5 w-3.5 shrink-0" />
                <span>
                  This browser lacks native HTML5 Canvas AVIF encoding. Exporting
                  will gracefully fall back to WebP.
                </span>
              </div>
            )}

            {/* Matte Fallback Color (for JPG, JPEG, or 24-bit BMP fallback) */}
            {showsMatteControls && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5 dark:border-zinc-800 dark:bg-zinc-950/70">
                <div>
                  <span className="text-xs font-semibold text-slate-800 dark:text-zinc-200">
                    Matte Fallback Background
                  </span>
                  <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                    Used behind transparent regions for {formatInfo.label}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  {MATTE_SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      aria-label={`Set matte color ${hex}`}
                      onClick={() =>
                        setConfig((prev) => ({ ...prev, matteColor: hex }))
                      }
                      style={{ backgroundColor: hex }}
                      className={`h-6 w-6 rounded-md border ${
                        config.matteColor.toLowerCase() === hex.toLowerCase()
                          ? 'border-indigo-500 ring-2 ring-indigo-500/30'
                          : 'border-slate-300 dark:border-zinc-700'
                      }`}
                    />
                  ))}
                  <input
                    type="color"
                    aria-label="Custom matte fallback color"
                    value={config.matteColor}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        matteColor: e.target.value,
                      }))
                    }
                    className="h-7 w-9 cursor-pointer rounded border border-slate-300 bg-transparent p-0.5 dark:border-zinc-700"
                  />
                </div>
              </div>
            )}
          </div>

          {/* 2. Quality Tiers + Fine Slider */}
          <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-950/70">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-900 dark:text-zinc-100">
                Photo Quality Options
              </span>
              {config.format === 'webp' && (
                <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-medium text-slate-700 dark:text-zinc-300">
                  <input
                    type="checkbox"
                    checked={config.webpLossless}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        webpLossless: e.target.checked,
                        quality: e.target.checked ? 100 : prev.quality,
                      }))
                    }
                    className="h-3.5 w-3.5 accent-indigo-600"
                  />
                  <span>WebP Lossless</span>
                </label>
              )}
            </div>

            {showsQualityControls ? (
              <>
                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-5">
                  {QUALITY_TIERS.map((tier) => {
                    const active = config.quality === tier.value;
                    return (
                      <button
                        key={tier.id}
                        type="button"
                        aria-pressed={active}
                        title={tier.hint}
                        onClick={() =>
                          setConfig((prev) => ({
                            ...prev,
                            quality: tier.value,
                            webpLossless:
                              prev.format === 'webp' && tier.value === 100,
                          }))
                        }
                        className={`rounded-lg border px-2 py-2 text-center transition-all ${
                          active
                            ? 'border-indigo-500 bg-indigo-50 text-indigo-700 ring-1 ring-indigo-500/30 dark:border-indigo-400 dark:bg-indigo-500/15 dark:text-indigo-300'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300'
                        }`}
                      >
                        <div className="text-[11px] font-semibold">
                          {tier.shortLabel}
                        </div>
                        <div className="font-mono text-[10px] opacity-75">
                          {tier.value}%
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="space-y-1 pt-1">
                  <div className="flex items-center justify-between text-xs">
                    <label
                      htmlFor="export-quality-slider"
                      className="font-medium text-slate-700 dark:text-zinc-300"
                    >
                      Fine Quality Slider
                    </label>
                    <span
                      data-testid="export-quality-readout"
                      className="font-mono font-semibold text-indigo-600 tabular-nums dark:text-indigo-400"
                    >
                      {config.quality}%
                    </span>
                  </div>
                  <input
                    id="export-quality-slider"
                    type="range"
                    min={1}
                    max={100}
                    step={1}
                    value={config.quality}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        quality: Number(e.target.value),
                        webpLossless: false,
                      }))
                    }
                    className="h-1.5 w-full cursor-pointer accent-indigo-600 dark:accent-indigo-500"
                  />
                </div>
              </>
            ) : (
              <p className="text-xs text-slate-600 dark:text-zinc-400">
                {config.format === 'png'
                  ? 'PNG is always lossless with crisp 32-bit RGBA alpha transparency.'
                  : 'BMP exports uncompressed bitmap data (32-bit BGRA when transparent, 24-bit BGR when opaque).'}
              </p>
            )}

            <label className="flex cursor-pointer items-center justify-between border-t border-slate-200 pt-2.5 text-xs dark:border-zinc-800">
              <span className="font-medium text-slate-700 dark:text-zinc-300">
                High-Quality Resampling (
                <code className="font-mono text-[10px]">high</code>)
              </span>
              <input
                type="checkbox"
                checked={config.highQualityResampling}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    highQualityResampling: e.target.checked,
                  }))
                }
                className="h-4 w-4 accent-indigo-600"
              />
            </label>
          </div>

          {/* 3. Output Resolution Resizer */}
          <div className="space-y-3">
            <span className="text-xs font-semibold text-slate-900 dark:text-zinc-100">
              Output Resolution Resizer
            </span>

            <div className="flex flex-wrap gap-1.5">
              {RESOLUTION_PRESETS.map((preset) => {
                const active = config.resolutionPreset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleResolutionPreset(preset.id)}
                    className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition-all ${
                      active
                        ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:border-indigo-400 dark:bg-indigo-500/15 dark:text-indigo-300'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-end gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-zinc-800 dark:bg-zinc-950/70">
              <div className="min-w-[110px] flex-1">
                <label
                  htmlFor="export-width-input"
                  className="block font-mono text-[10px] text-slate-500 uppercase dark:text-zinc-400"
                >
                  Width (px)
                </label>
                <input
                  id="export-width-input"
                  type="number"
                  min={16}
                  max={8192}
                  value={targetDims.width}
                  onChange={(e) => handleCustomWidthChange(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs font-semibold text-slate-900 outline-none focus:border-indigo-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                />
              </div>

              <button
                type="button"
                aria-pressed={config.lockAspectRatio}
                title={
                  config.lockAspectRatio
                    ? 'Unlock aspect ratio'
                    : 'Lock aspect ratio'
                }
                aria-label={
                  config.lockAspectRatio
                    ? 'Unlock aspect ratio'
                    : 'Lock aspect ratio'
                }
                onClick={() =>
                  setConfig((prev) => ({
                    ...prev,
                    lockAspectRatio: !prev.lockAspectRatio,
                  }))
                }
                className={`mb-0.5 inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-colors ${
                  config.lockAspectRatio
                    ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:border-indigo-400 dark:bg-indigo-500/15 dark:text-indigo-300'
                    : 'border-slate-200 bg-white text-slate-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-400'
                }`}
              >
                {config.lockAspectRatio ? (
                  <Lock className="h-3.5 w-3.5" />
                ) : (
                  <LockOpen className="h-3.5 w-3.5" />
                )}
              </button>

              <div className="min-w-[110px] flex-1">
                <label
                  htmlFor="export-height-input"
                  className="block font-mono text-[10px] text-slate-500 uppercase dark:text-zinc-400"
                >
                  Height (px)
                </label>
                <input
                  id="export-height-input"
                  type="number"
                  min={16}
                  max={8192}
                  value={targetDims.height}
                  onChange={(e) => handleCustomHeightChange(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs font-semibold text-slate-900 outline-none focus:border-indigo-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                />
              </div>
            </div>
          </div>

          {/* 4. Custom Filename */}
          <div>
            <label
              htmlFor="export-filename-input"
              className="block text-xs font-semibold text-slate-900 dark:text-zinc-100"
            >
              Filename
            </label>
            <div className="mt-1.5 flex overflow-hidden rounded-xl border border-slate-200 bg-slate-50 focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/20 dark:border-zinc-800 dark:bg-zinc-950">
              <input
                id="export-filename-input"
                type="text"
                value={config.filename}
                onChange={(e) =>
                  setConfig((prev) => ({ ...prev, filename: e.target.value }))
                }
                placeholder="alphasieve-studio"
                className="flex-1 bg-transparent px-3 py-2 font-mono text-xs text-slate-900 outline-none dark:text-zinc-100"
              />
              <span className="flex items-center border-l border-slate-200 bg-slate-100 px-3 font-mono text-xs font-semibold text-slate-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
                .{displayExtension}
              </span>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-col-reverse gap-2.5 border-t border-slate-200 bg-slate-50/90 px-5 py-4 sm:flex-row sm:items-center sm:justify-between dark:border-zinc-800 dark:bg-zinc-950/90">
          <button
            type="button"
            disabled={isDownloadingMask}
            onClick={() => void handleDownloadAlphaMask()}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            <Contrast className="h-4 w-4 text-slate-500 dark:text-zinc-400" />
            <span>
              {isDownloadingMask
                ? 'Generating Mask...'
                : 'Download Alpha Mask (B&W PNG)'}
            </span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex flex-1 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 sm:flex-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isDownloading || isCalculating}
              onClick={() => void handleDownloadStudio()}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition-all hover:from-indigo-500 hover:to-violet-500 disabled:opacity-60 sm:flex-none"
            >
              {isDownloading ? (
                <LoaderCircle className="h-4 w-4 animate-spin" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              <span>
                {previewInfo
                  ? `Download .${displayExtension.toUpperCase()}`
                  : 'Download Image'}
              </span>
              {!isDownloading && <Check className="hidden h-3.5 w-3.5" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

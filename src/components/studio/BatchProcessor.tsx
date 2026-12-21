import { useCallback, useEffect, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import JSZip from 'jszip';
import {
  AlertCircle,
  Archive,
  ArrowUpRight,
  Ban,
  Check,
  Download,
  FolderArchive,
  FolderOpen,
  LoaderCircle,
  Play,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import type {
  AIModelQuality,
  BatchExportFormat,
  BatchQueueItem,
  LoadedImage,
} from '../../types/studio';
import { AI_MODEL_CONFIG, runLocalBackgroundRemoval } from '../../utils/aiEngine';
import {
  QUALITY_TIERS,
  dedupeFilename,
  encodeCanvasToFormat,
  sanitizeFilenameBase,
  stripFileExtension,
  triggerBlobDownload,
} from '../../utils/fileHelpers';
import {
  ACCEPTED_FILE_INPUT,
  formatBytes,
  loadImageFromFile,
} from '../../utils/imageLoader';

const MAX_BATCH_IMAGES = 20;

interface BatchProcessorProps {
  onOpenInSingleStudio: (file: File, modelQuality: AIModelQuality) => void;
  onToast?: (message: string) => void;
}

async function encodeCutoutBlobToFormat(
  cutoutBlob: Blob,
  format: BatchExportFormat,
  quality: number,
): Promise<{ blob: Blob; extension: string }> {
  if (format === 'png') {
    return { blob: cutoutBlob, extension: 'png' };
  }
  const url = URL.createObjectURL(cutoutBlob);
  try {
    const img = new Image();
    img.src = url;
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('Failed to decode cutout blob.'));
    });
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth || img.width;
    canvas.height = img.naturalHeight || img.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable.');
    ctx.drawImage(img, 0, 0);
    const encoded = await encodeCanvasToFormat(canvas, {
      format,
      quality,
      matteColor: '#ffffff',
      highQualityResampling: true,
    });
    return { blob: encoded.blob, extension: encoded.extension };
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function BatchProcessor({
  onOpenInSingleStudio,
  onToast,
}: BatchProcessorProps) {
  const [items, setItems] = useState<BatchQueueItem[]>([]);
  const [modelQuality, setModelQuality] = useState<AIModelQuality>('balanced');
  const [outputFormat, setOutputFormat] = useState<BatchExportFormat>('png');
  const [outputQuality, setOutputQuality] = useState<number>(90);
  const [isDragging, setIsDragging] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [isZipping, setIsZipping] = useState(false);
  const [alertMessage, setAlertMessage] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState<number>(-1);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const dragCounterRef = useRef(0);
  const cancelRequestedRef = useRef(false);
  const itemsRef = useRef<BatchQueueItem[]>([]);
  itemsRef.current = items;

  const revokeItemUrls = (item: BatchQueueItem) => {
    URL.revokeObjectURL(item.sourceUrl);
    if (item.cutoutUrl) {
      URL.revokeObjectURL(item.cutoutUrl);
    }
  };

  useEffect(() => {
    return () => {
      cancelRequestedRef.current = true;
      for (const item of itemsRef.current) {
        revokeItemUrls(item);
      }
    };
  }, []);

  const addFilesToQueue = useCallback(async (fileList: FileList | File[]) => {
    setAlertMessage(null);
    const incoming = Array.from(fileList);
    if (incoming.length === 0) return;

    const currentCount = itemsRef.current.length;
    const remainingSlots = Math.max(0, MAX_BATCH_IMAGES - currentCount);
    if (remainingSlots === 0) {
      setAlertMessage(
        `Batch limit reached (${MAX_BATCH_IMAGES} images max). Remove or clear items before adding more.`,
      );
      return;
    }

    const toProcess = incoming.slice(0, remainingSlots);
    const skippedForLimit = incoming.length - toProcess.length;
    const errors: string[] = [];
    const added: BatchQueueItem[] = [];

    for (const file of toProcess) {
      try {
        const loaded: LoadedImage = await loadImageFromFile(file);
        added.push({
          id: loaded.id,
          file: loaded.file,
          name: loaded.name,
          sourceUrl: loaded.objectUrl,
          width: loaded.width,
          height: loaded.height,
          sizeBytes: loaded.sizeBytes,
          mimeType: loaded.mimeType,
          status: 'queued',
          progressPercent: 0,
          progressStageLabel: 'Queued',
          cutoutBlob: null,
          cutoutUrl: null,
          outputBlob: null,
          outputExtension: outputFormat,
          outputSizeBytes: null,
          durationMs: null,
          modelUsed: null,
          errorMessage: null,
        });
      } catch (err) {
        errors.push(
          err instanceof Error ? err.message : `Skipped "${file.name}".`,
        );
      }
    }

    if (added.length > 0) {
      setItems((prev) => [...prev, ...added]);
    }

    const notices: string[] = [];
    if (skippedForLimit > 0) {
      notices.push(
        `Added ${added.length} image(s); skipped ${skippedForLimit} because batches are capped at ${MAX_BATCH_IMAGES} images.`,
      );
    }
    if (errors.length > 0) {
      notices.push(errors.slice(0, 2).join(' '));
    }
    if (notices.length > 0) {
      setAlertMessage(notices.join(' '));
    }
  }, [outputFormat]);

  const handleFileInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (files && files.length > 0) {
      void addFilesToQueue(files);
    }
    event.target.value = '';
  };

  const handleDragEnter = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    dragCounterRef.current += 1;
    if (Array.from(event.dataTransfer?.types ?? []).includes('Files')) {
      setIsDragging(true);
    }
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    event.dataTransfer.dropEffect = 'copy';
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    dragCounterRef.current = Math.max(0, dragCounterRef.current - 1);
    if (dragCounterRef.current === 0) {
      setIsDragging(false);
    }
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    dragCounterRef.current = 0;
    setIsDragging(false);
    if (event.dataTransfer.files && event.dataTransfer.files.length > 0) {
      void addFilesToQueue(event.dataTransfer.files);
    }
  };

  const handleRemoveItem = (id: string) => {
    if (isRunning) return;
    setItems((prev) => {
      const target = prev.find((i) => i.id === id);
      if (target) revokeItemUrls(target);
      return prev.filter((i) => i.id !== id);
    });
  };

  const handleClearQueue = () => {
    if (isRunning) return;
    for (const item of itemsRef.current) {
      revokeItemUrls(item);
    }
    setItems([]);
    setAlertMessage(null);
  };

  const handleCancelQueue = () => {
    cancelRequestedRef.current = true;
    setItems((prev) =>
      prev.map((item) =>
        item.status === 'queued'
          ? { ...item, status: 'cancelled', progressStageLabel: 'Cancelled' }
          : item,
      ),
    );
  };

  const handleProcessAll = async () => {
    if (isRunning) return;
    const queueSnapshot = itemsRef.current;
    const hasPending = queueSnapshot.some(
      (i) =>
        i.status === 'queued' ||
        i.status === 'error' ||
        i.status === 'cancelled',
    );
    if (!hasPending) return;

    cancelRequestedRef.current = false;
    setIsRunning(true);
    setAlertMessage(null);

    // Reset errored/cancelled items back to queued for retry
    setItems((prev) =>
      prev.map((i) =>
        i.status === 'error' || i.status === 'cancelled'
          ? {
              ...i,
              status: 'queued',
              progressPercent: 0,
              progressStageLabel: 'Queued',
              errorMessage: null,
            }
          : i,
      ),
    );

    const runQuality = modelQuality;
    const runFormat = outputFormat;
    const runOutputQuality = outputQuality;

    for (let idx = 0; idx < queueSnapshot.length; idx++) {
      const currentItem = itemsRef.current.find(
        (x) => x.id === queueSnapshot[idx].id,
      );
      if (!currentItem || currentItem.status === 'done') continue;
      if (cancelRequestedRef.current) {
        setItems((prev) =>
          prev.map((it) =>
            it.id === currentItem.id
              ? { ...it, status: 'cancelled', progressStageLabel: 'Cancelled' }
              : it,
          ),
        );
        continue;
      }

      setActiveIndex(idx);
      setItems((prev) =>
        prev.map((it) =>
          it.id === currentItem.id
            ? {
                ...it,
                status: 'processing',
                progressPercent: 4,
                progressStageLabel: 'Starting...',
                errorMessage: null,
              }
            : it,
        ),
      );

      try {
        const loaded: LoadedImage = {
          id: currentItem.id,
          file: currentItem.file,
          name: currentItem.name,
          objectUrl: currentItem.sourceUrl,
          width: currentItem.width,
          height: currentItem.height,
          sizeBytes: currentItem.sizeBytes,
          mimeType: currentItem.mimeType,
        };

        const result = await runLocalBackgroundRemoval({
          image: loaded,
          quality: runQuality,
          isCancelled: () => cancelRequestedRef.current,
          onProgress: (p) => {
            if (p.stage === 'finalizing') return;
            setItems((prev) =>
              prev.map((it) =>
                it.id === currentItem.id && it.status === 'processing'
                  ? {
                      ...it,
                      progressPercent: Math.max(4, Math.min(99, p.percent)),
                      progressStageLabel:
                        p.stage === 'downloading'
                          ? `Caching model ${p.percent}%`
                          : `Segmenting ${p.percent}%`,
                    }
                  : it,
              ),
            );
          },
        });

        if (cancelRequestedRef.current) {
          URL.revokeObjectURL(result.cutoutUrl);
          setItems((prev) =>
            prev.map((it) =>
              it.id === currentItem.id
                ? { ...it, status: 'cancelled', progressStageLabel: 'Cancelled' }
                : it,
            ),
          );
          break;
        }

        const encoded = await encodeCutoutBlobToFormat(
          result.cutoutBlob,
          runFormat,
          runOutputQuality,
        );

        setItems((prev) =>
          prev.map((it) => {
            if (it.id !== currentItem.id) return it;
            if (it.cutoutUrl) URL.revokeObjectURL(it.cutoutUrl);
            return {
              ...it,
              status: 'done',
              progressPercent: 100,
              progressStageLabel: 'Done',
              cutoutBlob: result.cutoutBlob,
              cutoutUrl: result.cutoutUrl,
              outputBlob: encoded.blob,
              outputExtension: encoded.extension,
              outputSizeBytes: encoded.blob.size,
              durationMs: result.durationMs,
              modelUsed: runQuality,
              errorMessage: null,
            };
          }),
        );
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Batch processing failed.';
        const cancelled = cancelRequestedRef.current;
        setItems((prev) =>
          prev.map((it) =>
            it.id === currentItem.id
              ? {
                  ...it,
                  status: cancelled ? 'cancelled' : 'error',
                  progressStageLabel: cancelled ? 'Cancelled' : 'Error',
                  errorMessage: cancelled ? null : message,
                }
              : it,
          ),
        );
      }
    }

    setActiveIndex(-1);
    setIsRunning(false);
  };

  const handleDownloadSingle = async (item: BatchQueueItem) => {
    if (!item.cutoutBlob) return;
    const base = sanitizeFilenameBase(stripFileExtension(item.name));
    if (item.outputBlob && item.outputExtension === outputFormat) {
      const name = `${base}-cutout.${item.outputExtension}`;
      triggerBlobDownload(item.outputBlob, name);
      onToast?.(`Downloaded ${name}`);
      return;
    }
    const encoded = await encodeCutoutBlobToFormat(
      item.cutoutBlob,
      outputFormat,
      outputQuality,
    );
    const name = `${base}-cutout.${encoded.extension}`;
    triggerBlobDownload(encoded.blob, name);
    onToast?.(`Downloaded ${name}`);
  };

  const handleDownloadZip = async () => {
    const completed = items.filter((i) => i.status === 'done' && i.cutoutBlob);
    if (completed.length === 0 || isZipping) return;
    setIsZipping(true);
    setAlertMessage(null);
    try {
      const zip = new JSZip();
      const usedNames = new Set<string>();

      for (const item of completed) {
        const base = sanitizeFilenameBase(stripFileExtension(item.name));
        const blob =
          item.outputBlob && item.outputExtension === outputFormat
            ? item.outputBlob
            : (await encodeCutoutBlobToFormat(item.cutoutBlob!, outputFormat, outputQuality))
                .blob;
        const filename = dedupeFilename(
          `${base}-cutout.${outputFormat}`,
          usedNames,
        );
        zip.file(filename, blob);
      }

      const zipBlob = await zip.generateAsync({ type: 'blob' });
      triggerBlobDownload(zipBlob, 'alphasieve-batch-cutouts.zip');
      onToast?.(
        `Batch ZIP ready: alphasieve-batch-cutouts.zip (${completed.length} cutout${completed.length === 1 ? '' : 's'})`,
      );
    } catch (err) {
      setAlertMessage(
        err instanceof Error
          ? err.message
          : 'Failed to generate client-side ZIP archive.',
      );
    } finally {
      setIsZipping(false);
    }
  };

  const doneCount = items.filter((i) => i.status === 'done').length;
  const errorCount = items.filter((i) => i.status === 'error').length;
  const pendingCount = items.filter(
    (i) =>
      i.status === 'queued' || i.status === 'error' || i.status === 'cancelled',
  ).length;
  const overallPercent =
    items.length === 0
      ? 0
      : Math.round(
          (items.reduce(
            (sum, it) =>
              sum +
              (it.status === 'done'
                ? 100
                : it.status === 'processing'
                  ? it.progressPercent
                  : 0),
            0,
          ) /
            (items.length * 100)) *
            100,
        );

  return (
    <div className="mt-6 space-y-5">
      {/* Batch Controls Header */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <div className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold text-violet-600 uppercase dark:text-violet-400">
              <FolderArchive className="h-4 w-4" />
              <span>Sequential Local Queue • Up to {MAX_BATCH_IMAGES} Images</span>
            </div>
            <h2 className="mt-1 text-lg font-semibold text-slate-950 dark:text-zinc-50">
              Batch Mode &amp; ZIP Export
            </h2>
            <p className="text-xs text-slate-600 dark:text-zinc-400">
              Processes images one-by-one locally in WebAssembly to protect
              browser memory, then packages cutouts into{' '}
              <code className="font-mono">alphasieve-batch-cutouts.zip</code>.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* AI Precision Tier */}
            <label className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-zinc-800 dark:bg-zinc-950">
              <span className="text-slate-500 dark:text-zinc-400">Model:</span>
              <select
                aria-label="Batch AI precision tier"
                disabled={isRunning}
                value={modelQuality}
                onChange={(e) =>
                  setModelQuality(e.target.value as AIModelQuality)
                }
                className="bg-transparent font-mono font-semibold text-slate-900 outline-none dark:text-zinc-100"
              >
                <option value="fast">Fast (QUINT8)</option>
                <option value="balanced">Balanced (FP16)</option>
                <option value="ultra">Ultra (FP32)</option>
              </select>
            </label>

            {/* Output Format */}
            <label className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-zinc-800 dark:bg-zinc-950">
              <span className="text-slate-500 dark:text-zinc-400">Format:</span>
              <select
                aria-label="Batch output format"
                disabled={isRunning}
                value={outputFormat}
                onChange={(e) =>
                  setOutputFormat(e.target.value as BatchExportFormat)
                }
                className="bg-transparent font-mono font-semibold text-slate-900 uppercase outline-none dark:text-zinc-100"
              >
                <option value="png">PNG</option>
                <option value="webp">WebP</option>
                <option value="jpg">JPG</option>
              </select>
            </label>

            {/* Output Quality (for WebP / JPG) */}
            {outputFormat !== 'png' && (
              <label className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-zinc-800 dark:bg-zinc-950">
                <span className="text-slate-500 dark:text-zinc-400">
                  Quality:
                </span>
                <select
                  aria-label="Batch output quality"
                  disabled={isRunning}
                  value={outputQuality}
                  onChange={(e) => setOutputQuality(Number(e.target.value))}
                  className="bg-transparent font-mono font-semibold text-slate-900 outline-none dark:text-zinc-100"
                >
                  {QUALITY_TIERS.map((tier) => (
                    <option key={tier.id} value={tier.value}>
                      {tier.shortLabel} ({tier.value}%)
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>
        </div>

        {/* Action Strip */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4 dark:border-zinc-800">
          <div className="flex flex-wrap items-center gap-2">
            {!isRunning ? (
              <button
                type="button"
                disabled={pendingCount === 0}
                onClick={() => void handleProcessAll()}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition-all hover:from-indigo-500 hover:to-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Play className="h-3.5 w-3.5" />
                <span>Process All Locally ({pendingCount})</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleCancelQueue}
                className="inline-flex items-center gap-2 rounded-xl border border-rose-300 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-500/40 dark:bg-rose-500/15 dark:text-rose-300"
              >
                <Ban className="h-3.5 w-3.5" />
                <span>Cancel Queue</span>
              </button>
            )}

            <button
              type="button"
              disabled={doneCount === 0 || isZipping}
              onClick={() => void handleDownloadZip()}
              className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-200"
            >
              {isZipping ? (
                <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Archive className="h-3.5 w-3.5" />
              )}
              <span>
                {isZipping
                  ? 'Building ZIP...'
                  : `Download All as ZIP (${doneCount})`}
              </span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <span className="font-mono text-xs text-slate-500 dark:text-zinc-400">
              {items.length}/{MAX_BATCH_IMAGES} images
              {errorCount > 0 ? ` • ${errorCount} error` : ''}
            </span>
            {items.length > 0 && !isRunning && (
              <button
                type="button"
                onClick={handleClearQueue}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-300"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Clear Queue</span>
              </button>
            )}
          </div>
        </div>

        {/* Overall Batch Progress Bar */}
        {items.length > 0 && (isRunning || doneCount > 0) && (
          <div className="mt-4 space-y-1.5">
            <div className="flex items-center justify-between font-mono text-[11px] text-slate-600 dark:text-zinc-400">
              <span>
                {isRunning
                  ? `Processing item ${Math.min(activeIndex + 1, items.length)} of ${items.length} (${AI_MODEL_CONFIG[modelQuality].displayName})...`
                  : `Batch complete: ${doneCount} of ${items.length} cutouts ready`}
              </span>
              <span className="font-semibold text-indigo-600 tabular-nums dark:text-indigo-400">
                {overallPercent}%
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-zinc-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 transition-[width] duration-200 ease-out"
                style={{ width: `${overallPercent}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Inline Alert */}
      {alertMessage && (
        <div
          role="alert"
          className="flex items-start justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200"
        >
          <div className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{alertMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setAlertMessage(null)}
            aria-label="Dismiss batch alert"
            className="rounded p-0.5 hover:bg-amber-200/60 dark:hover:bg-amber-500/20"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Multi-File Drag & Drop Zone */}
      <div
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-8 text-center transition-all ${
          isDragging
            ? 'border-indigo-500 bg-indigo-50/80 ring-4 ring-indigo-500/15 dark:border-indigo-400 dark:bg-indigo-500/10'
            : 'border-slate-300 bg-white hover:border-indigo-300 dark:border-zinc-700 dark:bg-zinc-900 dark:hover:border-indigo-500/50'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept={ACCEPTED_FILE_INPUT}
          onChange={handleFileInputChange}
          aria-label="Select multiple images for batch background removal"
          className="hidden"
        />

        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600/10 to-violet-600/10 text-indigo-600 ring-1 ring-indigo-500/20 dark:text-indigo-400">
          <UploadCloud className="h-6 w-6" />
        </div>
        <h3 className="mt-3 text-sm font-semibold text-slate-950 dark:text-zinc-50">
          Drop multiple images here to queue (max {MAX_BATCH_IMAGES})
        </h3>
        <p className="mt-1 text-xs text-slate-500 dark:text-zinc-400">
          Accepts PNG, JPG, JPEG, WebP, BMP, AVIF • Processed 100% locally
        </p>

        <button
          type="button"
          disabled={isRunning || items.length >= MAX_BATCH_IMAGES}
          onClick={() => fileInputRef.current?.click()}
          className="mt-4 inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-100 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:bg-zinc-800"
        >
          <FolderOpen className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
          <span>Add Images to Batch</span>
        </button>
      </div>

      {/* Checkerboard Thumbnail Grid */}
      {items.length > 0 && (
        <div
          data-testid="batch-items-grid"
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
        >
          {items.map((item) => {
            const previewUrl = item.cutoutUrl ?? item.sourceUrl;
            const statusBadge =
              item.status === 'done'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300'
                : item.status === 'processing'
                  ? 'border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300'
                  : item.status === 'error'
                    ? 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300'
                    : item.status === 'cancelled'
                      ? 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300'
                      : 'border-slate-200 bg-slate-100 text-slate-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300';

            return (
              <article
                key={item.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-zinc-800 dark:bg-zinc-900"
              >
                <div className="bg-checkerboard relative aspect-square overflow-hidden">
                  <img
                    src={previewUrl}
                    alt={item.name}
                    className="h-full w-full object-contain p-2"
                  />

                  {/* Status Pill */}
                  <span
                    className={`absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold backdrop-blur-sm ${statusBadge}`}
                  >
                    {item.status === 'processing' && (
                      <LoaderCircle className="h-3 w-3 animate-spin" />
                    )}
                    {item.status === 'done' && <Check className="h-3 w-3" />}
                    <span>
                      {item.status === 'done' ? 'Done' : item.progressStageLabel}
                    </span>
                  </span>

                  {!isRunning && (
                    <button
                      type="button"
                      onClick={() => handleRemoveItem(item.id)}
                      aria-label={`Remove ${item.name} from queue`}
                      className="absolute top-2.5 right-2.5 inline-flex h-6 w-6 items-center justify-center rounded-full bg-slate-950/70 text-white backdrop-blur-sm transition-colors hover:bg-rose-600"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}

                  {item.status === 'processing' && (
                    <div className="absolute inset-x-2.5 bottom-2.5 h-1.5 overflow-hidden rounded-full bg-slate-900/20 backdrop-blur-xs">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-[width] duration-150"
                        style={{ width: `${item.progressPercent}%` }}
                      />
                    </div>
                  )}
                </div>

                <div className="flex flex-1 flex-col p-3.5">
                  <h4
                    title={item.name}
                    className="truncate text-xs font-semibold text-slate-950 dark:text-zinc-100"
                  >
                    {item.name}
                  </h4>
                  <p className="mt-0.5 font-mono text-[10px] text-slate-500 dark:text-zinc-400">
                    {item.width} × {item.height} px •{' '}
                    {formatBytes(item.outputSizeBytes ?? item.sizeBytes)}
                    {item.durationMs
                      ? ` • ${(item.durationMs / 1000).toFixed(1)}s`
                      : ''}
                  </p>

                  {item.errorMessage && (
                    <p className="mt-1.5 text-[11px] text-rose-600 dark:text-rose-400">
                      {item.errorMessage}
                    </p>
                  )}

                  <div className="mt-3 flex flex-col gap-1.5 pt-1">
                    {item.status === 'done' && (
                      <button
                        type="button"
                        onClick={() => void handleDownloadSingle(item)}
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-200"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>Download .{outputFormat.toUpperCase()}</span>
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={isRunning}
                      onClick={() =>
                        onOpenInSingleStudio(
                          item.file,
                          item.modelUsed ?? modelQuality,
                        )
                      }
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:bg-zinc-800"
                    >
                      <span>Open in Single Studio</span>
                      <ArrowUpRight className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

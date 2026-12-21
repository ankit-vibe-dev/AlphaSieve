import { useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import {
  AlertCircle,
  Clipboard,
  FileImage,
  FolderOpen,
  Loader2,
  Sparkles,
  UploadCloud,
  X,
} from 'lucide-react';
import type { LoadedImage, SampleDemoItem } from '../../types/studio';
import {
  ACCEPTED_FILE_INPUT,
  SAMPLE_DEMOS,
  loadImageFromFile,
  loadSampleDemoFile,
} from '../../utils/imageLoader';

interface UploadZoneProps {
  onImageLoaded: (image: LoadedImage) => void;
  externalError?: string | null;
  onClearExternalError?: () => void;
}

export function UploadZone({
  onImageLoaded,
  externalError = null,
  onClearExternalError,
}: UploadZoneProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const dragCounterRef = useRef(0);

  const [isDragging, setIsDragging] = useState(false);
  const [isDecoding, setIsDecoding] = useState(false);
  const [loadingSampleId, setLoadingSampleId] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);

  const displayError = localError ?? externalError;

  const dismissError = () => {
    setLocalError(null);
    onClearExternalError?.();
  };

  const handleFile = async (file: File) => {
    dismissError();
    setIsDecoding(true);
    try {
      const loaded = await loadImageFromFile(file);
      onImageLoaded(loaded);
    } catch (err) {
      setLocalError(
        err instanceof Error ? err.message : 'Unable to load the selected file.',
      );
    } finally {
      setIsDecoding(false);
    }
  };

  const handleFileInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) {
      void handleFile(file);
    }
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

    const file = event.dataTransfer.files?.[0];
    if (file) {
      void handleFile(file);
    }
  };

  const handleSampleClick = async (sample: SampleDemoItem) => {
    if (loadingSampleId || isDecoding) return;
    dismissError();
    setLoadingSampleId(sample.id);
    try {
      const loaded = await loadSampleDemoFile(sample);
      onImageLoaded(loaded);
    } catch (err) {
      setLocalError(
        err instanceof Error
          ? err.message
          : 'Failed to load sample demo image.',
      );
    } finally {
      setLoadingSampleId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Inline Validation Error Banner */}
      {displayError && (
        <div
          role="alert"
          className="flex items-start justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
            <span>{displayError}</span>
          </div>
          <button
            type="button"
            onClick={dismissError}
            aria-label="Dismiss error message"
            className="rounded-md p-1 text-rose-600 transition-colors hover:bg-rose-100 dark:text-rose-300 dark:hover:bg-rose-500/20"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Drag & Drop / File Picker Zone */}
      <div
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`relative flex min-h-[340px] flex-col items-center justify-center rounded-2xl border-2 border-dashed p-8 text-center transition-all duration-200 sm:p-12 ${
          isDragging
            ? 'border-indigo-500 bg-indigo-50/80 ring-4 ring-indigo-500/15 dark:border-indigo-400 dark:bg-indigo-500/10 dark:ring-indigo-400/15'
            : 'border-slate-300 bg-white/95 hover:border-indigo-300 dark:border-zinc-700 dark:bg-zinc-900/95 dark:hover:border-indigo-500/50'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept={ACCEPTED_FILE_INPUT}
          onChange={handleFileInputChange}
          aria-label="Choose an image file to upload"
          className="hidden"
        />

        <div
          className={`flex h-16 w-16 items-center justify-center rounded-2xl transition-transform duration-200 ${
            isDragging
              ? 'scale-110 bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-500/25'
              : 'bg-gradient-to-br from-indigo-600/10 to-violet-600/10 text-indigo-600 ring-1 ring-indigo-500/20 dark:from-indigo-500/15 dark:to-violet-500/15 dark:text-indigo-400'
          }`}
        >
          {isDecoding ? (
            <Loader2 className="h-8 w-8 animate-spin" />
          ) : (
            <UploadCloud className="h-8 w-8" />
          )}
        </div>

        <h2 className="mt-5 text-xl font-semibold tracking-tight text-slate-950 dark:text-zinc-50">
          {isDragging
            ? 'Drop your image to load into Studio'
            : 'Drop an image here, or browse from your device'}
        </h2>

        <p className="mt-2 max-w-md text-sm text-slate-600 dark:text-zinc-400">
          Processed 100% locally inside your browser. Zero cloud uploads, zero
          server queues, up to 25 MB per image.
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isDecoding || Boolean(loadingSampleId)}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition-all hover:from-indigo-500 hover:to-violet-500 hover:shadow disabled:cursor-not-allowed disabled:opacity-60"
          >
            <FolderOpen className="h-4 w-4" />
            <span>Browse Files</span>
          </button>

          <span className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-medium text-slate-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300">
            <Clipboard className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
            <span>Press Ctrl+V anywhere to paste an image</span>
          </span>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-2 font-mono text-[11px] text-slate-500 dark:text-zinc-400">
          <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 dark:border-zinc-800 dark:bg-zinc-950">
            <FileImage className="h-3 w-3" />
            JPG • JPEG • PNG • WEBP • BMP • AVIF
          </span>
          <span className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 dark:border-zinc-800 dark:bg-zinc-950">
            MAX 25 MB
          </span>
        </div>
      </div>

      {/* Instant 1-Click Local Demo Bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            <h3 className="text-sm font-semibold text-slate-950 dark:text-zinc-50">
              Try an Instant Demo Image
            </h3>
          </div>
          <span className="font-mono text-[11px] text-slate-500 dark:text-zinc-400">
            BUNDLED LOCALLY • ZERO EXTERNAL CALLS
          </span>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {SAMPLE_DEMOS.map((sample) => {
            const isLoadingThis = loadingSampleId === sample.id;
            return (
              <button
                key={sample.id}
                type="button"
                onClick={() => void handleSampleClick(sample)}
                disabled={Boolean(loadingSampleId) || isDecoding}
                className="group flex items-center gap-3.5 rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 text-left transition-all hover:border-indigo-400 hover:bg-indigo-50/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-60 dark:border-zinc-800 dark:bg-zinc-950/70 dark:hover:border-indigo-500/60 dark:hover:bg-indigo-500/10"
              >
                <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100 dark:border-zinc-800 dark:bg-zinc-900">
                  <img
                    src={sample.relativePath}
                    alt={`${sample.label} studio sample`}
                    className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                  />
                  {isLoadingThis && (
                    <div className="absolute inset-0 flex items-center justify-center bg-slate-950/50 text-white">
                      <Loader2 className="h-4 w-4 animate-spin" />
                    </div>
                  )}
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-slate-950 group-hover:text-indigo-700 dark:text-zinc-50 dark:group-hover:text-indigo-300">
                    {sample.label}
                  </div>
                  <div className="truncate text-xs text-slate-500 dark:text-zinc-400">
                    {sample.subtitle}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

import type {
  AIModelId,
  AIModelQuality,
  AIProgressState,
  AIRemovalResult,
  LoadedImage,
} from '../types/studio';

export const MAX_INFERENCE_DIMENSION = 3000;

export const AI_MODEL_CONFIG: Record<
  AIModelQuality,
  {
    modelId: AIModelId;
    label: string;
    shortBadge: string;
    displayName: string;
    description: string;
  }
> = {
  fast: {
    modelId: 'isnet_quint8',
    label: 'Fast',
    shortBadge: 'QUINT8',
    displayName: 'Fast (QUINT8)',
    description:
      'Quantized 8-bit model for rapid segmentation and lowest memory footprint.',
  },
  balanced: {
    modelId: 'isnet_fp16',
    label: 'Balanced',
    shortBadge: 'FP16',
    displayName: 'Balanced (FP16)',
    description:
      'Half-precision default balancing crisp silhouette edges and fast local inference.',
  },
  ultra: {
    modelId: 'isnet',
    label: 'Ultra Precision',
    shortBadge: 'FP32',
    displayName: 'Ultra Precision (FP32)',
    description:
      'Full-precision neural matting tuned for fine hair strands, fur, and intricate contours.',
  },
};

export class AIEngineError extends Error {
  readonly canRetryFast: boolean;

  constructor(message: string, canRetryFast = true) {
    super(message);
    this.name = 'AIEngineError';
    this.canRetryFast = canRetryFast;
  }
}

async function prepareInferenceSource(image: LoadedImage): Promise<{
  sourceBlob: Blob;
  targetWidth: number;
  targetHeight: number;
  wasDownscaled: boolean;
}> {
  const longestSide = Math.max(image.width, image.height);
  if (longestSide <= MAX_INFERENCE_DIMENSION) {
    return {
      sourceBlob: image.file,
      targetWidth: image.width,
      targetHeight: image.height,
      wasDownscaled: false,
    };
  }

  const scale = MAX_INFERENCE_DIMENSION / longestSide;
  const targetWidth = Math.max(1, Math.round(image.width * scale));
  const targetHeight = Math.max(1, Math.round(image.height * scale));

  const img = new Image();
  img.src = image.objectUrl;
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () =>
      reject(new AIEngineError('Unable to prepare image for local WASM resizing.', false));
  });

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new AIEngineError(
      'HTML5 Canvas 2D context is unavailable for safe large-image scaling.',
      false,
    );
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

  const downscaledBlob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(
            new AIEngineError(
              'Failed to encode scaled image buffer for local segmentation.',
              false,
            ),
          );
        }
      },
      'image/png',
      1,
    );
  });

  return {
    sourceBlob: downscaledBlob,
    targetWidth,
    targetHeight,
    wasDownscaled: true,
  };
}

function toReadableAIError(
  error: unknown,
  quality: AIModelQuality,
): AIEngineError {
  if (error instanceof AIEngineError) {
    return error;
  }

  const rawMessage = error instanceof Error ? error.message : String(error ?? '');
  const lower = rawMessage.toLowerCase();

  if (
    lower.includes('out of memory') ||
    lower.includes('oom') ||
    lower.includes('memory') ||
    lower.includes('allocation')
  ) {
    return new AIEngineError(
      'Browser WebAssembly memory limit reached while processing this image. Try switching to Fast (QUINT8) mode.',
      quality !== 'fast',
    );
  }

  if (
    lower.includes('failed to fetch') ||
    lower.includes('network') ||
    lower.includes('resource metadata') ||
    lower.includes('resources.json')
  ) {
    return new AIEngineError(
      'Unable to download the offline AI model assets on first run. Check your internet connection once so the browser can cache the WASM weights locally.',
      quality !== 'fast',
    );
  }

  if (lower.includes('webassembly') || lower.includes('wasm') || lower.includes('session')) {
    return new AIEngineError(
      'WebAssembly AI runtime initialization failed in this browser session. Please retry or switch to Fast (QUINT8) mode.',
      quality !== 'fast',
    );
  }

  return new AIEngineError(
    rawMessage
      ? `Local AI processing encountered an error: ${rawMessage}`
      : 'Local AI processing failed unexpectedly. Please retry or switch to Fast Mode.',
    quality !== 'fast',
  );
}

export interface RunBackgroundRemovalOptions {
  image: LoadedImage;
  quality: AIModelQuality;
  onProgress?: (state: AIProgressState) => void;
  isCancelled?: () => boolean;
}

// @imgly/background-removal memoizes init() via JSON.stringify(config), which drops
// function references like `progress`. Use a stable forwarding function so every
// subsequent call (including Batch Mode items) reports progress to its own listener.
let activeLibraryProgressListener:
  | ((key: string, current: number, total: number) => void)
  | null = null;

function forwardLibraryProgress(
  key: string,
  current: number,
  total: number,
): void {
  activeLibraryProgressListener?.(key, current, total);
}

export async function runLocalBackgroundRemoval({
  image,
  quality,
  onProgress,
  isCancelled,
}: RunBackgroundRemovalOptions): Promise<AIRemovalResult> {
  const modelMeta = AI_MODEL_CONFIG[quality];
  const fetchProgressMap = new Map<string, { current: number; total: number }>();
  let maxFetchPercent = 0;
  let maxComputePercent = 0;
  let inferenceCreepTimer: number | undefined;

  const emitProgress = (next: AIProgressState) => {
    if (isCancelled?.()) return;
    onProgress?.(next);
  };

  const stopInferenceCreep = () => {
    if (inferenceCreepTimer !== undefined) {
      window.clearInterval(inferenceCreepTimer);
      inferenceCreepTimer = undefined;
    }
  };

  emitProgress({
    stage: 'downloading',
    percent: 4,
    label: 'Downloading Offline AI Model (cached locally after first run)...',
    detail: `Preparing ${modelMeta.displayName} runtime`,
  });

  try {
    const [{ removeBackground }, prepared] = await Promise.all([
      import('@imgly/background-removal'),
      prepareInferenceSource(image),
    ]);

    if (isCancelled?.()) {
      throw new AIEngineError('Background removal cancelled.', false);
    }

    const startTime = performance.now();

    const runProgressListener = (
      key: string,
      current: number,
      total: number,
    ) => {
      if (isCancelled?.()) return;

      if (key.startsWith('fetch:')) {
        stopInferenceCreep();
        const safeTotal = Math.max(total || 0, 1);
        const safeCurrent = Math.min(Math.max(current || 0, 0), safeTotal);
        fetchProgressMap.set(key, { current: safeCurrent, total: safeTotal });

        let sumCurrent = 0;
        let sumTotal = 0;
        for (const entry of fetchProgressMap.values()) {
          sumCurrent += entry.current;
          sumTotal += entry.total;
        }

        const rawPercent =
          sumTotal > 0 ? Math.round((sumCurrent / sumTotal) * 100) : 0;
        maxFetchPercent = Math.max(maxFetchPercent, Math.min(100, rawPercent));

        emitProgress({
          stage: 'downloading',
          percent: maxFetchPercent,
          label:
            'Downloading Offline AI Model (cached locally after first run)...',
          detail: key.includes('models')
            ? `Loading ${modelMeta.displayName} weights`
            : 'Loading WebAssembly runtime',
        });
        return;
      }

      if (key.startsWith('compute:')) {
        let targetPercent = maxComputePercent;
        let detail = 'Running neural matte inference...';

        if (key === 'compute:decode') {
          targetPercent = Math.max(maxComputePercent, 15);
          detail = 'Decoding image tensor locally...';
        } else if (key === 'compute:inference') {
          targetPercent = Math.max(maxComputePercent, 32);
          detail = `Segmenting foreground (${modelMeta.displayName})...`;
          if (inferenceCreepTimer === undefined) {
            inferenceCreepTimer = window.setInterval(() => {
              if (isCancelled?.()) {
                stopInferenceCreep();
                return;
              }
              if (maxComputePercent < 78) {
                maxComputePercent = Math.min(78, maxComputePercent + 3);
                emitProgress({
                  stage: 'segmenting',
                  percent: maxComputePercent,
                  label: 'Running On-Device WASM Segmentation...',
                  detail: `Segmenting foreground (${modelMeta.displayName})...`,
                });
              }
            }, 260);
          }
        } else if (key === 'compute:mask') {
          stopInferenceCreep();
          targetPercent = Math.max(maxComputePercent, 85);
          detail = 'Compositing alpha mask onto pixels...';
        } else if (key === 'compute:encode') {
          stopInferenceCreep();
          const ratio = total > 0 ? current / total : 1;
          targetPercent = Math.max(
            maxComputePercent,
            ratio >= 1 ? 100 : 94,
          );
          detail = 'Encoding transparent PNG output...';
        } else if (total > 0) {
          targetPercent = Math.max(
            maxComputePercent,
            Math.round((current / total) * 100),
          );
        }

        maxComputePercent = Math.min(100, targetPercent);
        emitProgress({
          stage: 'segmenting',
          percent: maxComputePercent,
          label: 'Running On-Device WASM Segmentation...',
          detail,
        });
      }
    };

    activeLibraryProgressListener = runProgressListener;

    let cutoutBlob: Blob;
    try {
      cutoutBlob = await removeBackground(prepared.sourceBlob, {
        model: modelMeta.modelId,
        device: 'cpu',
        output: {
          format: 'image/png',
          quality: 1,
        },
        progress: forwardLibraryProgress,
      });
    } finally {
      if (activeLibraryProgressListener === runProgressListener) {
        activeLibraryProgressListener = null;
      }
    }

    stopInferenceCreep();

    const durationMs = Math.max(1, Math.round(performance.now() - startTime));
    const cutoutUrl = URL.createObjectURL(cutoutBlob);

    if (isCancelled?.()) {
      URL.revokeObjectURL(cutoutUrl);
      throw new AIEngineError('Background removal cancelled.', false);
    }

    emitProgress({
      stage: 'finalizing',
      percent: 100,
      label: 'Running On-Device WASM Segmentation...',
      detail: 'Alpha cutout ready',
    });

    return {
      cutoutBlob,
      cutoutUrl,
      durationMs,
      modelUsed: quality,
      modelId: modelMeta.modelId,
      width: prepared.targetWidth,
      height: prepared.targetHeight,
      wasDownscaled: prepared.wasDownscaled,
      originalWidth: image.width,
      originalHeight: image.height,
    };
  } catch (error) {
    stopInferenceCreep();
    throw toReadableAIError(error, quality);
  }
}

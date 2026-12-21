import type {
  ExportFormat,
  ResolutionPresetId,
  StudioExportConfig,
} from '../types/studio';
import { computeAutoTrimBounds, type MaskSession } from './maskProcessor';

export interface ExportFormatInfo {
  id: ExportFormat;
  label: string;
  extension: string;
  mimeType: string;
  supportsAlpha: boolean;
  supportsQuality: boolean;
  description: string;
}

export const EXPORT_FORMAT_LIST: ExportFormatInfo[] = [
  {
    id: 'png',
    label: 'PNG',
    extension: 'png',
    mimeType: 'image/png',
    supportsAlpha: true,
    supportsQuality: false,
    description: 'Lossless with full alpha transparency',
  },
  {
    id: 'jpg',
    label: 'JPG',
    extension: 'jpg',
    mimeType: 'image/jpeg',
    supportsAlpha: false,
    supportsQuality: true,
    description: 'Compact lossy format with matte fallback',
  },
  {
    id: 'jpeg',
    label: 'JPEG',
    extension: 'jpeg',
    mimeType: 'image/jpeg',
    supportsAlpha: false,
    supportsQuality: true,
    description: 'Standard JPEG extension with matte fallback',
  },
  {
    id: 'webp',
    label: 'WebP',
    extension: 'webp',
    mimeType: 'image/webp',
    supportsAlpha: true,
    supportsQuality: true,
    description: 'Modern web alpha + lossless option',
  },
  {
    id: 'avif',
    label: 'AVIF',
    extension: 'avif',
    mimeType: 'image/avif',
    supportsAlpha: true,
    supportsQuality: true,
    description: 'Next-gen compression (browser checked)',
  },
  {
    id: 'bmp',
    label: 'BMP',
    extension: 'bmp',
    mimeType: 'image/bmp',
    supportsAlpha: true,
    supportsQuality: false,
    description: 'Uncompressed pure-JS 24/32-bit bitmap',
  },
];

export function getExportFormatInfo(format: ExportFormat): ExportFormatInfo {
  return (
    EXPORT_FORMAT_LIST.find((f) => f.id === format) ?? EXPORT_FORMAT_LIST[0]
  );
}

export interface QualityTierOption {
  id: string;
  label: string;
  shortLabel: string;
  value: number;
  hint: string;
}

export const QUALITY_TIERS: QualityTierOption[] = [
  {
    id: 'draft',
    label: 'Draft (60%)',
    shortLabel: 'Draft',
    value: 60,
    hint: 'Tiny file size for fast sharing',
  },
  {
    id: 'web',
    label: 'Web Optimized (75%)',
    shortLabel: 'Web',
    value: 75,
    hint: 'Balanced web publishing',
  },
  {
    id: 'high',
    label: 'High (90%)',
    shortLabel: 'High',
    value: 90,
    hint: 'Crisp social & portfolio quality',
  },
  {
    id: 'studio',
    label: 'Studio (95%)',
    shortLabel: 'Studio',
    value: 95,
    hint: 'Near-lossless visual fidelity',
  },
  {
    id: 'max',
    label: 'Maximum / Lossless (100%)',
    shortLabel: 'Max',
    value: 100,
    hint: 'Full uncompressed/max quality',
  },
];

export interface ResolutionPresetOption {
  id: ResolutionPresetId;
  label: string;
  maxSide: number | null;
}

export const RESOLUTION_PRESETS: ResolutionPresetOption[] = [
  { id: 'original', label: 'Original', maxSide: null },
  { id: '4k', label: '4K UHD (3840px)', maxSide: 3840 },
  { id: '2k', label: '2K QHD (2560px)', maxSide: 2560 },
  { id: 'fhd', label: 'Full HD (1920px)', maxSide: 1920 },
  { id: 'hd', label: 'HD (1080px)', maxSide: 1080 },
  { id: 'web', label: 'Web (720px)', maxSide: 720 },
  { id: 'custom', label: 'Custom W×H', maxSide: null },
];

export function stripFileExtension(filename: string): string {
  const trimmed = filename.trim();
  const dotIdx = trimmed.lastIndexOf('.');
  if (dotIdx <= 0) return trimmed || 'alphasieve-export';
  return trimmed.slice(0, dotIdx);
}

export function sanitizeFilenameBase(name: string): string {
  const cleaned = name
    .trim()
    .replace(/[<>:"/\\|?*\u0000-\u001f]+/g, '-')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return cleaned || 'alphasieve-export';
}

export function dedupeFilename(filename: string, usedNames: Set<string>): string {
  const lower = filename.toLowerCase();
  if (!usedNames.has(lower)) {
    usedNames.add(lower);
    return filename;
  }
  const dotIdx = filename.lastIndexOf('.');
  const base = dotIdx > 0 ? filename.slice(0, dotIdx) : filename;
  const ext = dotIdx > 0 ? filename.slice(dotIdx) : '';
  let counter = 2;
  while (usedNames.has(`${base}-${counter}${ext}`.toLowerCase())) {
    counter += 1;
  }
  const candidate = `${base}-${counter}${ext}`;
  usedNames.add(candidate.toLowerCase());
  return candidate;
}

export function createDefaultExportConfig(
  sourceFilename: string,
  width: number,
  height: number,
): StudioExportConfig {
  return {
    format: 'png',
    quality: 90,
    webpLossless: false,
    matteColor: '#ffffff',
    highQualityResampling: true,
    resolutionPreset: 'original',
    customWidth: Math.max(16, Math.round(width)),
    customHeight: Math.max(16, Math.round(height)),
    lockAspectRatio: true,
    filename: `${sanitizeFilenameBase(stripFileExtension(sourceFilename))}-studio`,
  };
}

let avifSupportPromise: Promise<boolean> | null = null;

export function detectAvifEncodingSupport(): Promise<boolean> {
  if (avifSupportPromise) {
    return avifSupportPromise;
  }
  avifSupportPromise = new Promise<boolean>((resolve) => {
    try {
      const testCanvas = document.createElement('canvas');
      testCanvas.width = 4;
      testCanvas.height = 4;
      const ctx = testCanvas.getContext('2d');
      if (!ctx) {
        resolve(false);
        return;
      }
      ctx.fillStyle = '#4f46e5';
      ctx.fillRect(0, 0, 4, 4);
      testCanvas.toBlob(
        (blob) => {
          resolve(Boolean(blob && blob.type === 'image/avif' && blob.size > 0));
        },
        'image/avif',
        0.8,
      );
    } catch {
      resolve(false);
    }
  });
  return avifSupportPromise;
}

export function computeTargetExportDimensions(
  baseWidth: number,
  baseHeight: number,
  preset: ResolutionPresetId,
  customWidth: number,
  customHeight: number,
): { width: number; height: number } {
  const safeBaseW = Math.max(1, Math.round(baseWidth));
  const safeBaseH = Math.max(1, Math.round(baseHeight));

  if (preset === 'original') {
    return { width: safeBaseW, height: safeBaseH };
  }

  if (preset === 'custom') {
    return {
      width: Math.max(16, Math.min(8192, Math.round(customWidth || safeBaseW))),
      height: Math.max(16, Math.min(8192, Math.round(customHeight || safeBaseH))),
    };
  }

  const presetInfo = RESOLUTION_PRESETS.find((p) => p.id === preset);
  const maxSide = presetInfo?.maxSide;
  if (!maxSide) {
    return { width: safeBaseW, height: safeBaseH };
  }

  const longest = Math.max(safeBaseW, safeBaseH);
  const scale = maxSide / longest;
  return {
    width: Math.max(1, Math.round(safeBaseW * scale)),
    height: Math.max(1, Math.round(safeBaseH * scale)),
  };
}

export function scaleCanvas(
  sourceCanvas: HTMLCanvasElement,
  targetWidth: number,
  targetHeight: number,
  highQualityResampling: boolean,
): HTMLCanvasElement {
  const w = Math.max(1, Math.round(targetWidth));
  const h = Math.max(1, Math.round(targetHeight));
  if (sourceCanvas.width === w && sourceCanvas.height === h) {
    return sourceCanvas;
  }

  const output = document.createElement('canvas');
  output.width = w;
  output.height = h;
  const ctx = output.getContext('2d');
  if (!ctx) return sourceCanvas;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = highQualityResampling ? 'high' : 'low';
  ctx.drawImage(sourceCanvas, 0, 0, w, h);
  return output;
}

export function flattenCanvasOntoMatte(
  sourceCanvas: HTMLCanvasElement,
  matteColor: string,
): HTMLCanvasElement {
  const flat = document.createElement('canvas');
  flat.width = sourceCanvas.width;
  flat.height = sourceCanvas.height;
  const ctx = flat.getContext('2d');
  if (!ctx) return sourceCanvas;

  ctx.fillStyle = matteColor || '#ffffff';
  ctx.fillRect(0, 0, flat.width, flat.height);
  ctx.drawImage(sourceCanvas, 0, 0);
  return flat;
}

function canvasHasTransparency(canvas: HTMLCanvasElement): boolean {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return false;
  const { width, height } = canvas;
  // Sample quickly across pixels
  const data = ctx.getImageData(0, 0, width, height).data;
  const stride = width * height > 500_000 ? 16 : 4;
  for (let i = 3; i < data.length; i += stride) {
    if (data[i] < 250) {
      return true;
    }
  }
  return false;
}

/**
 * Pure-JS BMP encoder supporting 24-bit BGR (universal opaque) and
 * 32-bit BGRA BITMAPV4HEADER (preserves alpha transparency across modern viewers).
 */
export function encodeCanvasToBmpBlob(
  sourceCanvas: HTMLCanvasElement,
  matteColor = '#ffffff',
  includeAlpha = false,
): Blob {
  const width = sourceCanvas.width;
  const height = sourceCanvas.height;
  const hasAlpha = includeAlpha;
  const workCanvas = hasAlpha
    ? sourceCanvas
    : flattenCanvasOntoMatte(sourceCanvas, matteColor);

  const ctx = workCanvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    throw new Error('Unable to read canvas pixels for BMP encoding.');
  }
  const rgba = ctx.getImageData(0, 0, width, height).data;

  const fileHeaderSize = 14;
  const infoHeaderSize = hasAlpha ? 108 : 40; // BITMAPV4HEADER for 32-bit alpha
  const bytesPerPixel = hasAlpha ? 4 : 3;
  const rowStride = hasAlpha ? width * 4 : Math.ceil((width * 3) / 4) * 4;
  const pixelArraySize = rowStride * height;
  const fileSize = fileHeaderSize + infoHeaderSize + pixelArraySize;

  const buffer = new ArrayBuffer(fileSize);
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);

  // BITMAPFILEHEADER (14 bytes)
  view.setUint8(0, 0x42); // 'B'
  view.setUint8(1, 0x4d); // 'M'
  view.setUint32(2, fileSize, true);
  view.setUint16(6, 0, true);
  view.setUint16(8, 0, true);
  view.setUint32(10, fileHeaderSize + infoHeaderSize, true);

  // DIB Header
  view.setUint32(14, infoHeaderSize, true);
  view.setInt32(18, width, true);
  view.setInt32(22, height, true); // positive = bottom-up rows
  view.setUint16(26, 1, true); // color planes
  view.setUint16(28, bytesPerPixel * 8, true); // bpp
  view.setUint32(30, hasAlpha ? 3 : 0, true); // BI_BITFIELDS (3) or BI_RGB (0)
  view.setUint32(34, pixelArraySize, true);
  view.setInt32(38, 2835, true); // ~72 DPI X
  view.setInt32(42, 2835, true); // ~72 DPI Y
  view.setUint32(46, 0, true);
  view.setUint32(50, 0, true);

  if (hasAlpha) {
    // Explicit BGRA channel masks (BITMAPV4HEADER)
    view.setUint32(54, 0x00ff0000, true); // Red mask
    view.setUint32(58, 0x0000ff00, true); // Green mask
    view.setUint32(62, 0x000000ff, true); // Blue mask
    view.setUint32(66, 0xff000000, true); // Alpha mask
    view.setUint32(70, 0x73524742, true); // LCS_sRGB ('sRGB')
  }

  // Pixel data (bottom-up scanlines)
  const dataOffset = fileHeaderSize + infoHeaderSize;
  for (let y = 0; y < height; y++) {
    const srcRow = (height - 1 - y) * width * 4;
    const dstRow = dataOffset + y * rowStride;
    if (hasAlpha) {
      for (let x = 0; x < width; x++) {
        const s = srcRow + x * 4;
        const d = dstRow + x * 4;
        bytes[d] = rgba[s + 2]; // B
        bytes[d + 1] = rgba[s + 1]; // G
        bytes[d + 2] = rgba[s]; // R
        bytes[d + 3] = rgba[s + 3]; // A
      }
    } else {
      for (let x = 0; x < width; x++) {
        const s = srcRow + x * 4;
        const d = dstRow + x * 3;
        bytes[d] = rgba[s + 2]; // B
        bytes[d + 1] = rgba[s + 1]; // G
        bytes[d + 2] = rgba[s]; // R
      }
    }
  }

  return new Blob([buffer], { type: 'image/bmp' });
}

function canvasToBlobAsync(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality?: number,
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob(
      (blob) => resolve(blob),
      mimeType,
      quality,
    );
  });
}

export interface EncodeCanvasResult {
  blob: Blob;
  actualFormat: ExportFormat;
  extension: string;
  width: number;
  height: number;
  fellBackFromAvif: boolean;
  bmpBitDepth?: 24 | 32;
}

export interface EncodeCanvasOptions {
  format: ExportFormat;
  quality: number;
  webpLossless?: boolean;
  matteColor?: string;
  highQualityResampling?: boolean;
  targetWidth?: number;
  targetHeight?: number;
}

export async function encodeCanvasToFormat(
  sourceCanvas: HTMLCanvasElement,
  options: EncodeCanvasOptions,
): Promise<EncodeCanvasResult> {
  const {
    format,
    quality,
    webpLossless = false,
    matteColor = '#ffffff',
    highQualityResampling = true,
    targetWidth = sourceCanvas.width,
    targetHeight = sourceCanvas.height,
  } = options;

  const sizedCanvas = scaleCanvas(
    sourceCanvas,
    targetWidth,
    targetHeight,
    highQualityResampling,
  );
  const clampedQuality = Math.max(0.01, Math.min(1, quality / 100));

  if (format === 'png') {
    const blob = await canvasToBlobAsync(sizedCanvas, 'image/png', 1);
    if (!blob) throw new Error('Failed to encode PNG output.');
    return {
      blob,
      actualFormat: 'png',
      extension: 'png',
      width: sizedCanvas.width,
      height: sizedCanvas.height,
      fellBackFromAvif: false,
    };
  }

  if (format === 'jpg' || format === 'jpeg') {
    const flatCanvas = flattenCanvasOntoMatte(sizedCanvas, matteColor);
    const blob = await canvasToBlobAsync(
      flatCanvas,
      'image/jpeg',
      clampedQuality,
    );
    if (!blob) throw new Error('Failed to encode JPEG output.');
    return {
      blob,
      actualFormat: format,
      extension: format,
      width: flatCanvas.width,
      height: flatCanvas.height,
      fellBackFromAvif: false,
    };
  }

  if (format === 'webp') {
    const webpQuality = webpLossless ? 1 : clampedQuality;
    const blob = await canvasToBlobAsync(sizedCanvas, 'image/webp', webpQuality);
    if (!blob) throw new Error('Failed to encode WebP output.');
    return {
      blob,
      actualFormat: 'webp',
      extension: 'webp',
      width: sizedCanvas.width,
      height: sizedCanvas.height,
      fellBackFromAvif: false,
    };
  }

  if (format === 'avif') {
    const avifSupported = await detectAvifEncodingSupport();
    if (avifSupported) {
      const avifBlob = await canvasToBlobAsync(
        sizedCanvas,
        'image/avif',
        clampedQuality,
      );
      if (avifBlob && avifBlob.type === 'image/avif' && avifBlob.size > 0) {
        return {
          blob: avifBlob,
          actualFormat: 'avif',
          extension: 'avif',
          width: sizedCanvas.width,
          height: sizedCanvas.height,
          fellBackFromAvif: false,
        };
      }
    }
    // Dynamic graceful fallback to WebP when AVIF encoding is unsupported
    const fallbackBlob = await canvasToBlobAsync(
      sizedCanvas,
      'image/webp',
      clampedQuality,
    );
    if (!fallbackBlob) throw new Error('Failed to encode WebP fallback output.');
    return {
      blob: fallbackBlob,
      actualFormat: 'webp',
      extension: 'webp',
      width: sizedCanvas.width,
      height: sizedCanvas.height,
      fellBackFromAvif: true,
    };
  }

  // BMP pure-JS encoder (32-bit BGRA if alpha present, 24-bit BGR otherwise)
  const hasAlpha = canvasHasTransparency(sizedCanvas);
  const bmpBlob = encodeCanvasToBmpBlob(sizedCanvas, matteColor, hasAlpha);
  return {
    blob: bmpBlob,
    actualFormat: 'bmp',
    extension: 'bmp',
    width: sizedCanvas.width,
    height: sizedCanvas.height,
    fellBackFromAvif: false,
    bmpBitDepth: hasAlpha ? 32 : 24,
  };
}

/**
 * Always renders the pure backgroundless transparent cutout (preserving Phase 5
 * brush/edge refinements and optional Auto-Trim bounds, ignoring backdrop/FX).
 */
export function renderTransparentCutoutCanvas(
  maskSession: MaskSession,
  autoTrim: boolean,
): HTMLCanvasElement {
  let cropX = 0;
  let cropY = 0;
  let cropW = maskSession.width;
  let cropH = maskSession.height;

  if (autoTrim) {
    const bounds = computeAutoTrimBounds(maskSession.compositeCanvas);
    if (!bounds.isEmpty) {
      cropX = bounds.x;
      cropY = bounds.y;
      cropW = bounds.width;
      cropH = bounds.height;
    }
  }

  const out = document.createElement('canvas');
  out.width = cropW;
  out.height = cropH;
  const ctx = out.getContext('2d');
  if (ctx) {
    ctx.drawImage(
      maskSession.compositeCanvas,
      cropX,
      cropY,
      cropW,
      cropH,
      0,
      0,
      cropW,
      cropH,
    );
  }
  return out;
}

export async function copyCanvasToClipboard(
  canvas: HTMLCanvasElement,
): Promise<void> {
  if (
    typeof navigator === 'undefined' ||
    !navigator.clipboard ||
    typeof navigator.clipboard.write !== 'function' ||
    typeof ClipboardItem === 'undefined'
  ) {
    throw new Error(
      'Direct image clipboard copy is not supported in this browser context.',
    );
  }
  const blob = await canvasToBlobAsync(canvas, 'image/png', 1);
  if (!blob) {
    throw new Error('Failed to encode canvas image for clipboard.');
  }
  await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1200);
}

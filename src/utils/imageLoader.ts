import type { LoadedImage, SampleDemoItem } from '../types/studio';

export const MAX_IMAGE_SIZE_BYTES = 25 * 1024 * 1024; // 25 MB

export const ACCEPTED_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/bmp',
  'image/avif',
] as const;

export const ACCEPTED_FILE_INPUT =
  'image/jpeg,image/png,image/webp,image/bmp,image/avif,.jpg,.jpeg,.png,.webp,.bmp,.avif';

const EXTENSION_TO_MIME: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  bmp: 'image/bmp',
  avif: 'image/avif',
};

const MIME_ALIASES: Record<string, string> = {
  'image/jpg': 'image/jpeg',
  'image/pjpeg': 'image/jpeg',
  'image/x-ms-bmp': 'image/bmp',
  'image/x-bmp': 'image/bmp',
};

const BASE_PREFIX = import.meta.env.BASE_URL.endsWith('/')
  ? import.meta.env.BASE_URL
  : `${import.meta.env.BASE_URL}/`;

export const SAMPLE_DEMOS: SampleDemoItem[] = [
  {
    id: 'portrait',
    label: 'Portrait',
    subtitle: 'Hair & studio backdrop',
    filename: 'sample-portrait.png',
    relativePath: `${BASE_PREFIX}samples/sample-portrait.png`,
  },
  {
    id: 'product',
    label: 'Product',
    subtitle: 'Hard edges & studio curves',
    filename: 'sample-product.png',
    relativePath: `${BASE_PREFIX}samples/sample-product.png`,
  },
  {
    id: 'pet',
    label: 'Pet',
    subtitle: 'Fine fur & contrast',
    filename: 'sample-pet.png',
    relativePath: `${BASE_PREFIX}samples/sample-pet.png`,
  },
];

export function formatBytes(bytes: number): string {
  if (bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const exponent = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1,
  );
  const value = bytes / Math.pow(1024, exponent);
  return `${exponent === 0 ? value : value.toFixed(value >= 100 ? 0 : value >= 10 ? 1 : 2)} ${units[exponent]}`;
}

export function formatMimeBadge(mimeType: string, filename: string): string {
  const normalized = MIME_ALIASES[mimeType.toLowerCase()] ?? mimeType.toLowerCase();
  if (normalized === 'image/jpeg') return 'JPEG';
  if (normalized === 'image/png') return 'PNG';
  if (normalized === 'image/webp') return 'WEBP';
  if (normalized === 'image/bmp') return 'BMP';
  if (normalized === 'image/avif') return 'AVIF';
  const ext = filename.split('.').pop()?.toUpperCase();
  return ext || 'IMAGE';
}

function resolveValidatedMimeType(file: File): string | null {
  const rawMime = file.type.trim().toLowerCase();
  const normalizedMime = MIME_ALIASES[rawMime] ?? rawMime;

  if (normalizedMime) {
    if (
      (ACCEPTED_IMAGE_MIME_TYPES as readonly string[]).includes(normalizedMime)
    ) {
      return normalizedMime;
    }
    return null;
  }

  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  return EXTENSION_TO_MIME[ext] ?? null;
}

function decodeImageDimensions(
  objectUrl: string,
): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      if (img.naturalWidth > 0 && img.naturalHeight > 0) {
        resolve({ width: img.naturalWidth, height: img.naturalHeight });
      } else {
        reject(new Error('Image dimensions are invalid (0 × 0).'));
      }
    };
    img.onerror = () => {
      reject(new Error('Unable to decode image data.'));
    };
    img.src = objectUrl;
  });
}

export async function loadImageFromFile(file: File): Promise<LoadedImage> {
  if (file.size === 0) {
    throw new Error(
      `"${file.name || 'Selected file'}" is empty (0 bytes) and cannot be loaded.`,
    );
  }

  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    throw new Error(
      `"${file.name || 'Selected file'}" (${formatBytes(file.size)}) exceeds the 25 MB limit. Please choose a smaller image.`,
    );
  }

  const mimeType = resolveValidatedMimeType(file);
  if (!mimeType) {
    throw new Error(
      `Unsupported format for "${file.name || 'file'}". Please use JPG, JPEG, PNG, WEBP, BMP, or AVIF.`,
    );
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const { width, height } = await decodeImageDimensions(objectUrl);
    const id =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `img-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    const fallbackExt = mimeType.split('/')[1] || 'png';
    const safeName = file.name?.trim() || `clipboard-image.${fallbackExt}`;

    return {
      id,
      file,
      name: safeName,
      objectUrl,
      width,
      height,
      sizeBytes: file.size,
      mimeType,
    };
  } catch {
    URL.revokeObjectURL(objectUrl);
    throw new Error(
      `"${file.name || 'Selected file'}" appears corrupted or is not a valid image.`,
    );
  }
}

export async function loadSampleDemoFile(
  sample: SampleDemoItem,
): Promise<LoadedImage> {
  const response = await fetch(sample.relativePath);
  if (!response.ok) {
    throw new Error(`Could not load the ${sample.label} demo image.`);
  }
  const blob = await response.blob();
  const file = new File([blob], sample.filename, {
    type: blob.type || 'image/png',
  });
  return loadImageFromFile(file);
}

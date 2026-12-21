import type { AutoTrimBounds, BrushTool } from '../types/studio';

export const MAX_MASK_HISTORY_STEPS = 25;

export interface MaskSession {
  width: number;
  height: number;
  originalCanvas: HTMLCanvasElement;
  originalPixels: Uint8ClampedArray;
  maskCanvas: HTMLCanvasElement;
  aiDefaultAlpha: Uint8ClampedArray;
  compositeCanvas: HTMLCanvasElement;
  compositeImageData: ImageData;
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () =>
      reject(new Error(`Failed to decode image into canvas: ${src}`));
    img.src = src;
  });
}

function createSizedCanvas(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

export async function createMaskSession(
  originalImageUrl: string,
  cutoutImageUrl: string,
  width: number,
  height: number,
): Promise<MaskSession> {
  const [originalImg, cutoutImg] = await Promise.all([
    loadImageElement(originalImageUrl),
    loadImageElement(cutoutImageUrl),
  ]);

  const originalCanvas = createSizedCanvas(width, height);
  const origCtx = originalCanvas.getContext('2d', { willReadFrequently: true });
  if (!origCtx) {
    throw new Error('Unable to acquire 2D canvas context for original image.');
  }
  origCtx.drawImage(originalImg, 0, 0, width, height);
  const originalPixels = origCtx.getImageData(0, 0, width, height).data;

  const tempCutoutCanvas = createSizedCanvas(width, height);
  const tempCtx = tempCutoutCanvas.getContext('2d', {
    willReadFrequently: true,
  });
  if (!tempCtx) {
    throw new Error('Unable to acquire 2D canvas context for cutout mask.');
  }
  tempCtx.drawImage(cutoutImg, 0, 0, width, height);
  const cutoutPixels = tempCtx.getImageData(0, 0, width, height).data;

  const totalPixels = width * height;
  const aiDefaultAlpha = new Uint8ClampedArray(totalPixels);
  const maskCanvas = createSizedCanvas(width, height);
  const maskCtx = maskCanvas.getContext('2d', { willReadFrequently: true });
  if (!maskCtx) {
    throw new Error('Unable to acquire 2D canvas context for editable mask.');
  }

  const maskImageData = maskCtx.createImageData(width, height);
  const maskData = maskImageData.data;

  const compositeCanvas = createSizedCanvas(width, height);
  const compCtx = compositeCanvas.getContext('2d', {
    willReadFrequently: true,
  });
  if (!compCtx) {
    throw new Error('Unable to acquire 2D canvas context for composite output.');
  }
  const compositeImageData = compCtx.createImageData(width, height);
  const compData = compositeImageData.data;

  for (let i = 0; i < totalPixels; i++) {
    const p4 = i * 4;
    const alpha = cutoutPixels[p4 + 3];
    aiDefaultAlpha[i] = alpha;

    maskData[p4] = 255;
    maskData[p4 + 1] = 255;
    maskData[p4 + 2] = 255;
    maskData[p4 + 3] = alpha;

    compData[p4] = originalPixels[p4];
    compData[p4 + 1] = originalPixels[p4 + 1];
    compData[p4 + 2] = originalPixels[p4 + 2];
    compData[p4 + 3] = alpha;
  }

  maskCtx.putImageData(maskImageData, 0, 0);
  compCtx.putImageData(compositeImageData, 0, 0);

  return {
    width,
    height,
    originalCanvas,
    originalPixels,
    maskCanvas,
    aiDefaultAlpha,
    compositeCanvas,
    compositeImageData,
  };
}

export function captureMaskAlphaSnapshot(
  maskCanvas: HTMLCanvasElement,
): Uint8ClampedArray {
  const ctx = maskCanvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    return new Uint8ClampedArray(maskCanvas.width * maskCanvas.height);
  }
  const data = ctx.getImageData(0, 0, maskCanvas.width, maskCanvas.height).data;
  const totalPixels = maskCanvas.width * maskCanvas.height;
  const alpha = new Uint8ClampedArray(totalPixels);
  for (let i = 0; i < totalPixels; i++) {
    alpha[i] = data[i * 4 + 3];
  }
  return alpha;
}

export function applyMaskAlphaSnapshot(
  maskCanvas: HTMLCanvasElement,
  alphaSnapshot: Uint8ClampedArray,
): void {
  const ctx = maskCanvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return;

  const { width, height } = maskCanvas;
  const imageData = ctx.createImageData(width, height);
  const data = imageData.data;
  const totalPixels = width * height;

  for (let i = 0; i < totalPixels; i++) {
    const p4 = i * 4;
    data[p4] = 255;
    data[p4 + 1] = 255;
    data[p4 + 2] = 255;
    data[p4 + 3] = alphaSnapshot[i];
  }
  ctx.putImageData(imageData, 0, 0);
}

export function areAlphaSnapshotsEqual(
  a: Uint8ClampedArray,
  b: Uint8ClampedArray,
): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

function drawBrushStamp(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  hardness: number,
  isErase: boolean,
): void {
  if (hardness >= 99) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = isErase ? '#000000' : '#ffffff';
    ctx.fill();
    return;
  }

  const grad = ctx.createRadialGradient(x, y, 0, x, y, radius);
  const innerStop = Math.max(0, Math.min(0.95, hardness / 100));
  const rgb = isErase ? '0, 0, 0' : '255, 255, 255';
  grad.addColorStop(0, `rgba(${rgb}, 1)`);
  if (innerStop > 0.01) {
    grad.addColorStop(innerStop, `rgba(${rgb}, 1)`);
  }
  grad.addColorStop(1, `rgba(${rgb}, 0)`);

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

export function paintBrushStrokeSegment(
  maskCanvas: HTMLCanvasElement,
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  tool: BrushTool,
  size: number,
  hardness: number,
): void {
  if (tool === 'pan') return;
  const ctx = maskCanvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return;

  const isErase = tool === 'erase';
  const radius = Math.max(1, size / 2);
  const dx = toX - fromX;
  const dy = toY - fromY;
  const dist = Math.hypot(dx, dy);
  const stepSize = Math.max(1, radius * 0.22);
  const steps = Math.max(1, Math.ceil(dist / stepSize));

  ctx.save();
  ctx.globalCompositeOperation = isErase ? 'destination-out' : 'source-over';

  for (let s = 0; s <= steps; s++) {
    const t = steps === 0 ? 0 : s / steps;
    const x = fromX + dx * t;
    const y = fromY + dy * t;
    drawBrushStamp(ctx, x, y, radius, hardness, isErase);
  }

  ctx.restore();
}

function erodeAlphaCircularInt(
  src: Uint8ClampedArray,
  width: number,
  height: number,
  radius: number,
): Uint8ClampedArray {
  if (radius <= 0) return src;
  const total = width * height;

  // Fast 2-pass separable square min-filter as an exact lower-bound screen
  const horiz = new Uint8ClampedArray(total);
  for (let y = 0; y < height; y++) {
    const rowStart = y * width;
    for (let x = 0; x < width; x++) {
      const idx = rowStart + x;
      if (src[idx] === 0) {
        horiz[idx] = 0;
        continue;
      }
      const x0 = Math.max(0, x - radius);
      const x1 = Math.min(width - 1, x + radius);
      let minVal = 255;
      for (let kx = x0; kx <= x1; kx++) {
        const v = src[rowStart + kx];
        if (v < minVal) {
          minVal = v;
          if (minVal === 0) break;
        }
      }
      horiz[idx] = minVal;
    }
  }

  const squareMin = new Uint8ClampedArray(total);
  for (let y = 0; y < height; y++) {
    const y0 = Math.max(0, y - radius);
    const y1 = Math.min(height - 1, y + radius);
    const rowStart = y * width;
    for (let x = 0; x < width; x++) {
      const idx = rowStart + x;
      if (src[idx] === 0) {
        squareMin[idx] = 0;
        continue;
      }
      let minVal = 255;
      for (let ky = y0; ky <= y1; ky++) {
        const v = horiz[ky * width + x];
        if (v < minVal) {
          minVal = v;
          if (minVal === 0) break;
        }
      }
      squareMin[idx] = minVal;
    }
  }

  if (radius <= 1) {
    // Radius 1 Euclidean disk is the 4-connected cross (+), refine corners only on edge pixels
    const out = new Uint8ClampedArray(total);
    for (let y = 0; y < height; y++) {
      const rowStart = y * width;
      for (let x = 0; x < width; x++) {
        const idx = rowStart + x;
        const center = src[idx];
        if (squareMin[idx] === center) {
          out[idx] = center;
          continue;
        }
        let minVal = center;
        if (x > 0 && src[idx - 1] < minVal) minVal = src[idx - 1];
        if (x < width - 1 && src[idx + 1] < minVal) minVal = src[idx + 1];
        if (y > 0 && src[idx - width] < minVal) minVal = src[idx - width];
        if (y < height - 1 && src[idx + width] < minVal) minVal = src[idx + width];
        out[idx] = minVal;
      }
    }
    return out;
  }

  // Exact Euclidean disk erosion only for boundary pixels where squareMin < src[idx]
  const offsets: Array<[number, number]> = [];
  const rSq = radius * radius;
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      if (dx * dx + dy * dy <= rSq) {
        offsets.push([dx, dy]);
      }
    }
  }

  const out = new Uint8ClampedArray(total);
  for (let y = 0; y < height; y++) {
    const rowStart = y * width;
    for (let x = 0; x < width; x++) {
      const idx = rowStart + x;
      const center = src[idx];
      if (center === 0 || squareMin[idx] === center) {
        out[idx] = center;
        continue;
      }
      let minVal = center;
      for (let k = 0; k < offsets.length; k++) {
        const nx = x + offsets[k][0];
        const ny = y + offsets[k][1];
        if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
          const v = src[ny * width + nx];
          if (v < minVal) {
            minVal = v;
            if (minVal === 0) break;
          }
        }
      }
      out[idx] = minVal;
    }
  }
  return out;
}

function erodeAlphaFractional(
  src: Uint8ClampedArray,
  width: number,
  height: number,
  fringeCleanup: number,
): Uint8ClampedArray {
  if (fringeCleanup <= 0) return src;
  const rFloor = Math.floor(fringeCleanup);
  const rCeil = Math.ceil(fringeCleanup);
  if (rFloor === rCeil) {
    return erodeAlphaCircularInt(src, width, height, rFloor);
  }
  const t = fringeCleanup - rFloor;
  const low = erodeAlphaCircularInt(src, width, height, rFloor);
  const high = erodeAlphaCircularInt(src, width, height, rCeil);
  const blended = new Uint8ClampedArray(src.length);
  for (let i = 0; i < src.length; i++) {
    blended[i] = Math.round(low[i] * (1 - t) + high[i] * t);
  }
  return blended;
}

function boxBlurPass(
  src: Uint8ClampedArray,
  width: number,
  height: number,
  radius: number,
): Uint8ClampedArray {
  if (radius <= 0) return src;
  const total = width * height;
  const horiz = new Float32Array(total);
  const windowSize = radius * 2 + 1;

  // Horizontal sliding window
  for (let y = 0; y < height; y++) {
    const rowStart = y * width;
    let sum = 0;
    for (let kx = -radius; kx <= radius; kx++) {
      const cx = Math.max(0, Math.min(width - 1, kx));
      sum += src[rowStart + cx];
    }
    for (let x = 0; x < width; x++) {
      horiz[rowStart + x] = sum / windowSize;
      const outX = Math.max(0, x - radius);
      const inX = Math.min(width - 1, x + radius + 1);
      sum += src[rowStart + inX] - src[rowStart + outX];
    }
  }

  // Vertical sliding window
  const out = new Uint8ClampedArray(total);
  for (let x = 0; x < width; x++) {
    let sum = 0;
    for (let ky = -radius; ky <= radius; ky++) {
      const cy = Math.max(0, Math.min(height - 1, ky));
      sum += horiz[cy * width + x];
    }
    for (let y = 0; y < height; y++) {
      out[y * width + x] = Math.round(sum / windowSize);
      const outY = Math.max(0, y - radius);
      const inY = Math.min(height - 1, y + radius + 1);
      sum += horiz[inY * width + x] - horiz[outY * width + x];
    }
  }

  return out;
}

function featherAlphaInteriorSharp(
  src: Uint8ClampedArray,
  width: number,
  height: number,
  edgeFeather: number,
): Uint8ClampedArray {
  if (edgeFeather <= 0) return src;
  const radius = Math.max(1, Math.round(edgeFeather));
  // Two fast box passes approximate smooth Gaussian feathering
  const pass1 = boxBlurPass(src, width, height, radius);
  const blurred = boxBlurPass(pass1, width, height, Math.max(1, Math.round(radius * 0.7)));

  const out = new Uint8ClampedArray(src.length);
  for (let i = 0; i < src.length; i++) {
    // Keep interior opaque and prevent background halo leakage outside mask
    out[i] = Math.min(src[i], blurred[i]);
  }
  return out;
}

export function fastCompositeRawMask(session: MaskSession): void {
  const { width, height, maskCanvas, originalPixels, compositeCanvas, compositeImageData } =
    session;
  const totalPixels = width * height;
  const rawAlpha = captureMaskAlphaSnapshot(maskCanvas);
  const compData = compositeImageData.data;

  for (let i = 0; i < totalPixels; i++) {
    const p4 = i * 4;
    compData[p4] = originalPixels[p4];
    compData[p4 + 1] = originalPixels[p4 + 1];
    compData[p4 + 2] = originalPixels[p4 + 2];
    compData[p4 + 3] = rawAlpha[i];
  }

  const compCtx = compositeCanvas.getContext('2d');
  if (compCtx) {
    compCtx.putImageData(compositeImageData, 0, 0);
  }
}

export function applyEdgeRefinementAndComposite(
  session: MaskSession,
  edgeFeather: number,
  fringeCleanup: number,
): void {
  const { width, height, maskCanvas, originalPixels, compositeCanvas, compositeImageData } =
    session;
  const totalPixels = width * height;
  const rawAlpha = captureMaskAlphaSnapshot(maskCanvas);

  const shrunkAlpha =
    fringeCleanup > 0
      ? erodeAlphaFractional(rawAlpha, width, height, fringeCleanup)
      : rawAlpha;

  const refinedAlpha =
    edgeFeather > 0
      ? featherAlphaInteriorSharp(shrunkAlpha, width, height, edgeFeather)
      : shrunkAlpha;

  const compData = compositeImageData.data;
  for (let i = 0; i < totalPixels; i++) {
    const p4 = i * 4;
    compData[p4] = originalPixels[p4];
    compData[p4 + 1] = originalPixels[p4 + 1];
    compData[p4 + 2] = originalPixels[p4 + 2];
    compData[p4 + 3] = refinedAlpha[i];
  }

  const compCtx = compositeCanvas.getContext('2d');
  if (compCtx) {
    compCtx.putImageData(compositeImageData, 0, 0);
  }
}

export function renderDisplayCanvas(
  targetCanvas: HTMLCanvasElement,
  session: MaskSession,
  showMaskOverlay: boolean,
): void {
  const ctx = targetCanvas.getContext('2d');
  if (!ctx) return;
  const { width, height } = session;
  ctx.clearRect(0, 0, width, height);
  ctx.drawImage(session.compositeCanvas, 0, 0);

  if (!showMaskOverlay) return;

  // Render semi-transparent red tint over erased/transparent regions to spotlight specks
  const compData = session.compositeImageData.data;
  const overlayData = ctx.getImageData(0, 0, width, height);
  const out = overlayData.data;

  for (let i = 0; i < width * height; i++) {
    const p4 = i * 4;
    const alpha = compData[p4 + 3];
    if (alpha < 250) {
      const erasedRatio = (255 - alpha) / 255;
      const tintAlpha = Math.round(erasedRatio * 115); // ~45% red tint on fully erased pixels
      if (alpha === 0) {
        out[p4] = 239;
        out[p4 + 1] = 68;
        out[p4 + 2] = 68;
        out[p4 + 3] = tintAlpha;
      } else {
        const fgWeight = alpha / 255;
        const bgWeight = tintAlpha / 255;
        const combinedA = fgWeight + bgWeight * (1 - fgWeight);
        if (combinedA > 0) {
          out[p4] = Math.round(
            (out[p4] * fgWeight + 239 * bgWeight * (1 - fgWeight)) / combinedA,
          );
          out[p4 + 1] = Math.round(
            (out[p4 + 1] * fgWeight + 68 * bgWeight * (1 - fgWeight)) / combinedA,
          );
          out[p4 + 2] = Math.round(
            (out[p4 + 2] * fgWeight + 68 * bgWeight * (1 - fgWeight)) / combinedA,
          );
          out[p4 + 3] = Math.round(combinedA * 255);
        }
      }
    }
  }
  ctx.putImageData(overlayData, 0, 0);
}

export function generateBlackWhiteAlphaMask(
  maskCanvas: HTMLCanvasElement,
): HTMLCanvasElement {
  const { width, height } = maskCanvas;
  const output = createSizedCanvas(width, height);
  const srcCtx = maskCanvas.getContext('2d', { willReadFrequently: true });
  const dstCtx = output.getContext('2d');
  if (!srcCtx || !dstCtx) return output;

  const srcData = srcCtx.getImageData(0, 0, width, height).data;
  const dstImage = dstCtx.createImageData(width, height);
  const dstData = dstImage.data;
  const totalPixels = width * height;

  for (let i = 0; i < totalPixels; i++) {
    const p4 = i * 4;
    const alpha = srcData[p4 + 3];
    dstData[p4] = alpha;
    dstData[p4 + 1] = alpha;
    dstData[p4 + 2] = alpha;
    dstData[p4 + 3] = 255;
  }

  dstCtx.putImageData(dstImage, 0, 0);
  return output;
}

export function computeAutoTrimBounds(
  maskCanvas: HTMLCanvasElement,
  alphaThreshold = 8,
): AutoTrimBounds {
  const { width, height } = maskCanvas;
  const ctx = maskCanvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    return { x: 0, y: 0, width, height, isEmpty: true };
  }

  const data = ctx.getImageData(0, 0, width, height).data;
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < height; y++) {
    const rowStart = y * width;
    for (let x = 0; x < width; x++) {
      const alpha = data[(rowStart + x) * 4 + 3];
      if (alpha >= alphaThreshold) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX < minX || maxY < minY) {
    return { x: 0, y: 0, width, height, isEmpty: true };
  }

  return {
    x: minX,
    y: minY,
    width: maxX - minX + 1,
    height: maxY - minY + 1,
    isEmpty: false,
  };
}

export function exportCanvasToPngBlob(
  canvas: HTMLCanvasElement,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Failed to encode refined cutout canvas to PNG.'));
          return;
        }
        resolve(blob);
      },
      'image/png',
      1,
    );
  });
}

export async function exportCanvasToPngBlobUrl(
  canvas: HTMLCanvasElement,
): Promise<{ blob: Blob; url: string }> {
  const blob = await exportCanvasToPngBlob(canvas);
  return { blob, url: URL.createObjectURL(blob) };
}

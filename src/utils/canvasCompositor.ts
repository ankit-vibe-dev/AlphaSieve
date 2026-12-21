import type { CSSProperties } from 'react';
import type {
  AspectRatioPreset,
  StudioCompositionConfig,
  StudioGradientPreset,
  StudioPresetId,
  SubjectLightingConfig,
} from '../types/studio';
import { computeAutoTrimBounds, type MaskSession } from './maskProcessor';

export const SOLID_COLOR_PRESETS: Array<{ hex: string; label: string }> = [
  { hex: '#ffffff', label: 'Pure White' },
  { hex: '#f8fafc', label: 'Soft Studio' },
  { hex: '#e2e8f0', label: 'Cool Mist' },
  { hex: '#18181b', label: 'Studio Dark' },
  { hex: '#09090b', label: 'Pitch Black' },
  { hex: '#eef2ff', label: 'Ice Indigo' },
  { hex: '#4f46e5', label: 'Studio Indigo' },
  { hex: '#7c3aed', label: 'Electric Violet' },
  { hex: '#fef3c7', label: 'Warm Cream' },
  { hex: '#ffe4e6', label: 'Blush Rose' },
  { hex: '#dcfce7', label: 'Mint Sage' },
  { hex: '#bae6fd', label: 'Sky Studio' },
];

export const OUTLINE_COLOR_PRESETS: string[] = [
  '#ffffff',
  '#09090b',
  '#4f46e5',
  '#facc15',
  '#f43f5e',
  '#10b981',
];

export const GRADIENT_PRESETS: StudioGradientPreset[] = [
  {
    id: 'indigo-dusk',
    label: 'Indigo Dusk',
    kind: 'linear',
    angle: 135,
    stops: [
      { offset: 0, color: '#312e81' },
      { offset: 0.55, color: '#4f46e5' },
      { offset: 1, color: '#7c3aed' },
    ],
    cssPreview: 'linear-gradient(135deg, #312e81 0%, #4f46e5 55%, #7c3aed 100%)',
  },
  {
    id: 'soft-peach',
    label: 'Soft Peach',
    kind: 'linear',
    angle: 135,
    stops: [
      { offset: 0, color: '#fef3c7' },
      { offset: 0.5, color: '#fed7aa' },
      { offset: 1, color: '#fda4af' },
    ],
    cssPreview: 'linear-gradient(135deg, #fef3c7 0%, #fed7aa 50%, #fda4af 100%)',
  },
  {
    id: 'studio-gray',
    label: 'Studio Gray',
    kind: 'radial',
    stops: [
      { offset: 0, color: '#f8fafc' },
      { offset: 0.55, color: '#cbd5e1' },
      { offset: 1, color: '#64748b' },
    ],
    cssPreview:
      'radial-gradient(circle at 50% 42%, #f8fafc 0%, #cbd5e1 55%, #64748b 100%)',
  },
  {
    id: 'emerald-glow',
    label: 'Emerald Glow',
    kind: 'linear',
    angle: 135,
    stops: [
      { offset: 0, color: '#064e3b' },
      { offset: 0.55, color: '#059669' },
      { offset: 1, color: '#34d399' },
    ],
    cssPreview: 'linear-gradient(135deg, #064e3b 0%, #059669 55%, #34d399 100%)',
  },
  {
    id: 'cyber-violet',
    label: 'Cyber Violet',
    kind: 'linear',
    angle: 135,
    stops: [
      { offset: 0, color: '#0f172a' },
      { offset: 0.5, color: '#5b21b6' },
      { offset: 1, color: '#ec4899' },
    ],
    cssPreview: 'linear-gradient(135deg, #0f172a 0%, #5b21b6 50%, #ec4899 100%)',
  },
  {
    id: 'sunset-coral',
    label: 'Sunset Coral',
    kind: 'linear',
    angle: 135,
    stops: [
      { offset: 0, color: '#7c2d12' },
      { offset: 0.52, color: '#ea580c' },
      { offset: 1, color: '#fb7185' },
    ],
    cssPreview: 'linear-gradient(135deg, #7c2d12 0%, #ea580c 52%, #fb7185 100%)',
  },
  {
    id: 'slate-darkroom',
    label: 'Slate Darkroom',
    kind: 'radial',
    stops: [
      { offset: 0, color: '#334155' },
      { offset: 0.55, color: '#0f172a' },
      { offset: 1, color: '#020617' },
    ],
    cssPreview:
      'radial-gradient(circle at 50% 42%, #334155 0%, #0f172a 55%, #020617 100%)',
  },
  {
    id: 'arctic-blue',
    label: 'Arctic Blue',
    kind: 'linear',
    angle: 135,
    stops: [
      { offset: 0, color: '#e0f2fe' },
      { offset: 0.55, color: '#7dd3fc' },
      { offset: 1, color: '#0284c7' },
    ],
    cssPreview: 'linear-gradient(135deg, #e0f2fe 0%, #7dd3fc 55%, #0284c7 100%)',
  },
  {
    id: 'warm-sand',
    label: 'Warm Sand',
    kind: 'radial',
    stops: [
      { offset: 0, color: '#fffbeb' },
      { offset: 0.6, color: '#fde68a' },
      { offset: 1, color: '#d97706' },
    ],
    cssPreview:
      'radial-gradient(circle at 50% 42%, #fffbeb 0%, #fde68a 60%, #d97706 100%)',
  },
  {
    id: 'neon-aurora',
    label: 'Neon Aurora',
    kind: 'linear',
    angle: 135,
    stops: [
      { offset: 0, color: '#0f172a' },
      { offset: 0.48, color: '#0d9488' },
      { offset: 1, color: '#6366f1' },
    ],
    cssPreview: 'linear-gradient(135deg, #0f172a 0%, #0d9488 48%, #6366f1 100%)',
  },
];

export const DEFAULT_LIGHTING_CONFIG: SubjectLightingConfig = {
  brightness: 100,
  contrast: 100,
  saturation: 100,
  temperature: 0,
};

export const DEFAULT_COMPOSITION_CONFIG: StudioCompositionConfig = {
  activePresetId: 'transparent',
  backdrop: {
    mode: 'transparent',
    solidColor: '#ffffff',
    gradientId: 'indigo-dusk',
    blurRadius: 14,
    customImageUrl: null,
    customImageName: null,
  },
  transform: {
    aspectRatio: 'original',
    autoTrim: false,
    scale: 100,
    padding: 0,
    offsetX: 0,
    offsetY: 0,
    rotation: 0,
    flipX: false,
    flipY: false,
  },
  effects: {
    dropShadowEnabled: false,
    shadowBlur: 24,
    shadowOpacity: 32,
    shadowOffsetX: 0,
    shadowOffsetY: 14,
    shadowColor: '#0f172a',
    outlineEnabled: false,
    outlineColor: '#ffffff',
    outlineWidth: 10,
  },
  lighting: { ...DEFAULT_LIGHTING_CONFIG },
};

export interface StudioPresetDefinition {
  id: StudioPresetId;
  label: string;
  subtitle: string;
  previewClass: string;
  previewStyle?: CSSProperties;
  apply: (current: StudioCompositionConfig) => StudioCompositionConfig;
}

export const STUDIO_PRESETS: StudioPresetDefinition[] = [
  {
    id: 'transparent',
    label: 'Transparent Cutout',
    subtitle: 'Clean alpha, zero FX',
    previewClass: 'bg-checkerboard-sm',
    apply: (current) => ({
      ...DEFAULT_COMPOSITION_CONFIG,
      activePresetId: 'transparent',
      backdrop: {
        ...DEFAULT_COMPOSITION_CONFIG.backdrop,
        customImageUrl: current.backdrop.customImageUrl,
        customImageName: current.backdrop.customImageName,
      },
    }),
  },
  {
    id: 'linkedin',
    label: 'LinkedIn Headshot',
    subtitle: '1:1 studio gradient',
    previewClass: '',
    previewStyle: {
      background:
        'radial-gradient(circle at 50% 42%, #f8fafc 0%, #cbd5e1 55%, #64748b 100%)',
    },
    apply: (current) => ({
      activePresetId: 'linkedin',
      backdrop: {
        ...current.backdrop,
        mode: 'gradient',
        gradientId: 'studio-gray',
      },
      transform: {
        aspectRatio: '1:1',
        autoTrim: true,
        scale: 108,
        padding: 6,
        offsetX: 0,
        offsetY: 0,
        rotation: 0,
        flipX: false,
        flipY: false,
      },
      effects: {
        ...current.effects,
        dropShadowEnabled: true,
        shadowBlur: 24,
        shadowOpacity: 28,
        shadowOffsetX: 0,
        shadowOffsetY: 12,
        shadowColor: '#0f172a',
        outlineEnabled: false,
      },
      lighting: {
        brightness: 102,
        contrast: 105,
        saturation: 102,
        temperature: 4,
      },
    }),
  },
  {
    id: 'ecommerce',
    label: 'E-Commerce White',
    subtitle: '1:1 #FFF + soft shadow',
    previewClass: 'bg-white',
    apply: (current) => ({
      activePresetId: 'ecommerce',
      backdrop: {
        ...current.backdrop,
        mode: 'solid',
        solidColor: '#ffffff',
      },
      transform: {
        aspectRatio: '1:1',
        autoTrim: true,
        scale: 100,
        padding: 12,
        offsetX: 0,
        offsetY: 0,
        rotation: 0,
        flipX: false,
        flipY: false,
      },
      effects: {
        ...current.effects,
        dropShadowEnabled: true,
        shadowBlur: 28,
        shadowOpacity: 24,
        shadowOffsetX: 0,
        shadowOffsetY: 16,
        shadowColor: '#0f172a',
        outlineEnabled: false,
      },
      lighting: { ...DEFAULT_LIGHTING_CONFIG },
    }),
  },
  {
    id: 'youtube',
    label: 'YouTube Sticker',
    subtitle: '16:9 + 12px outline',
    previewClass: '',
    previewStyle: {
      background:
        'linear-gradient(135deg, #0f172a 0%, #5b21b6 50%, #ec4899 100%)',
    },
    apply: (current) => ({
      activePresetId: 'youtube',
      backdrop: {
        ...current.backdrop,
        mode: 'gradient',
        gradientId: 'cyber-violet',
      },
      transform: {
        aspectRatio: '16:9',
        autoTrim: true,
        scale: 100,
        padding: 10,
        offsetX: 0,
        offsetY: 0,
        rotation: 0,
        flipX: false,
        flipY: false,
      },
      effects: {
        ...current.effects,
        dropShadowEnabled: true,
        shadowBlur: 26,
        shadowOpacity: 42,
        shadowOffsetX: 0,
        shadowOffsetY: 10,
        shadowColor: '#020617',
        outlineEnabled: true,
        outlineColor: '#ffffff',
        outlineWidth: 12,
      },
      lighting: {
        brightness: 102,
        contrast: 108,
        saturation: 112,
        temperature: 0,
      },
    }),
  },
  {
    id: 'depth',
    label: 'Depth Portrait',
    subtitle: 'Original + 14px blur',
    previewClass: '',
    previewStyle: {
      background:
        'linear-gradient(135deg, #b89f82 0%, #8d735b 50%, #4f3929 100%)',
    },
    apply: (current) => ({
      activePresetId: 'depth',
      backdrop: {
        ...current.backdrop,
        mode: 'blur-original',
        blurRadius: 14,
      },
      transform: {
        aspectRatio: 'original',
        autoTrim: false,
        scale: 100,
        padding: 0,
        offsetX: 0,
        offsetY: 0,
        rotation: 0,
        flipX: false,
        flipY: false,
      },
      effects: {
        ...current.effects,
        dropShadowEnabled: false,
        outlineEnabled: false,
      },
      lighting: {
        brightness: 102,
        contrast: 104,
        saturation: 104,
        temperature: 12,
      },
    }),
  },
];

const MAX_COMPOSITION_SIDE = 3000;

export function computeCompositionDimensions(
  srcWidth: number,
  srcHeight: number,
  aspectRatio: AspectRatioPreset,
): { width: number; height: number } {
  const safeW = Math.max(1, srcWidth);
  const safeH = Math.max(1, srcHeight);

  let width = safeW;
  let height = safeH;

  if (aspectRatio === '1:1') {
    const side = Math.max(safeW, safeH);
    width = side;
    height = side;
  } else if (aspectRatio === '16:9') {
    const ratio = 16 / 9;
    if (safeW / safeH >= ratio) {
      width = safeW;
      height = Math.round(safeW / ratio);
    } else {
      height = safeH;
      width = Math.round(safeH * ratio);
    }
  } else if (aspectRatio === '4:5') {
    const ratio = 4 / 5;
    if (safeW / safeH >= ratio) {
      width = safeW;
      height = Math.round(safeW / ratio);
    } else {
      height = safeH;
      width = Math.round(safeH * ratio);
    }
  } else if (aspectRatio === '9:16') {
    const ratio = 9 / 16;
    if (safeW / safeH >= ratio) {
      width = safeW;
      height = Math.round(safeW / ratio);
    } else {
      height = safeH;
      width = Math.round(safeH * ratio);
    }
  }

  const maxSide = Math.max(width, height);
  if (maxSide > MAX_COMPOSITION_SIDE) {
    const downscale = MAX_COMPOSITION_SIDE / maxSide;
    width = Math.max(1, Math.round(width * downscale));
    height = Math.max(1, Math.round(height * downscale));
  }

  return { width, height };
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '').trim();
  const normalized =
    clean.length === 3
      ? clean
          .split('')
          .map((ch) => ch + ch)
          .join('')
      : clean;
  const r = parseInt(normalized.slice(0, 2), 16);
  const g = parseInt(normalized.slice(2, 4), 16);
  const b = parseInt(normalized.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) {
    return `rgba(15, 23, 42, ${alpha})`;
  }
  return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha))})`;
}

function createCanvasGradient(
  ctx: CanvasRenderingContext2D,
  preset: StudioGradientPreset,
  width: number,
  height: number,
): CanvasGradient {
  if (preset.kind === 'radial') {
    const cx = width / 2;
    const cy = height * 0.42;
    const r = Math.hypot(width, height) * 0.62;
    const grad = ctx.createRadialGradient(cx, cy, r * 0.05, cx, cy, r);
    for (const stop of preset.stops) {
      grad.addColorStop(stop.offset, stop.color);
    }
    return grad;
  }

  const rad = (((preset.angle ?? 135) - 90) * Math.PI) / 180;
  const halfDiag = Math.hypot(width, height) / 2;
  const x0 = width / 2 - Math.cos(rad) * halfDiag;
  const y0 = height / 2 - Math.sin(rad) * halfDiag;
  const x1 = width / 2 + Math.cos(rad) * halfDiag;
  const y1 = height / 2 + Math.sin(rad) * halfDiag;
  const grad = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const stop of preset.stops) {
    grad.addColorStop(stop.offset, stop.color);
  }
  return grad;
}

function drawCoverWithOptionalBlur(
  ctx: CanvasRenderingContext2D,
  source: HTMLCanvasElement | HTMLImageElement,
  srcW: number,
  srcH: number,
  dstW: number,
  dstH: number,
  blurRadius: number,
): void {
  const safeBlur = Math.max(0, blurRadius);
  const overscan = safeBlur > 0 ? Math.ceil(safeBlur * 2.2) : 0;
  const targetW = dstW + overscan * 2;
  const targetH = dstH + overscan * 2;

  const scale = Math.max(targetW / srcW, targetH / srcH);
  const drawW = srcW * scale;
  const drawH = srcH * scale;
  const drawX = (dstW - drawW) / 2;
  const drawY = (dstH - drawH) / 2;

  ctx.save();
  ctx.filter = safeBlur > 0 ? `blur(${safeBlur}px)` : 'none';
  ctx.drawImage(source, drawX, drawY, drawW, drawH);
  ctx.restore();
}

function buildLitSubjectCanvas(
  sourceCanvas: HTMLCanvasElement,
  cropX: number,
  cropY: number,
  cropW: number,
  cropH: number,
  lighting: SubjectLightingConfig,
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = cropW;
  canvas.height = cropH;
  const ctx = canvas.getContext('2d', { willReadFrequently: lighting.temperature !== 0 });
  if (!ctx) return canvas;

  const hasCssFilter =
    lighting.brightness !== 100 ||
    lighting.contrast !== 100 ||
    lighting.saturation !== 100;

  ctx.save();
  ctx.filter = hasCssFilter
    ? `brightness(${lighting.brightness}%) contrast(${lighting.contrast}%) saturate(${lighting.saturation}%)`
    : 'none';
  ctx.drawImage(
    sourceCanvas,
    cropX,
    cropY,
    cropW,
    cropH,
    0,
    0,
    cropW,
    cropH,
  );
  ctx.restore();

  if (lighting.temperature !== 0) {
    const imgData = ctx.getImageData(0, 0, cropW, cropH);
    const data = imgData.data;
    const temp = lighting.temperature;
    const redShift = temp >= 0 ? temp * 1.1 : temp * 0.9;
    const greenShift = temp >= 0 ? temp * 0.25 : temp * 0.1;
    const blueShift = temp >= 0 ? -temp * 1.0 : -temp * 1.15;

    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] === 0) continue;
      data[i] = Math.max(0, Math.min(255, Math.round(data[i] + redShift)));
      data[i + 1] = Math.max(
        0,
        Math.min(255, Math.round(data[i + 1] + greenShift)),
      );
      data[i + 2] = Math.max(
        0,
        Math.min(255, Math.round(data[i + 2] + blueShift)),
      );
    }
    ctx.putImageData(imgData, 0, 0);
  }

  return canvas;
}

function buildOutlinedSubjectCanvas(
  subjectCanvas: HTMLCanvasElement,
  outlineColor: string,
  outlineWidth: number,
): { canvas: HTMLCanvasElement; pad: number } {
  const pad = Math.max(1, Math.ceil(outlineWidth));
  const outW = subjectCanvas.width + pad * 2;
  const outH = subjectCanvas.height + pad * 2;

  // Create solid-color silhouette matching subject alpha
  const silhouette = document.createElement('canvas');
  silhouette.width = subjectCanvas.width;
  silhouette.height = subjectCanvas.height;
  const silCtx = silhouette.getContext('2d');
  if (silCtx) {
    silCtx.drawImage(subjectCanvas, 0, 0);
    silCtx.globalCompositeOperation = 'source-in';
    silCtx.fillStyle = outlineColor;
    silCtx.fillRect(0, 0, silhouette.width, silhouette.height);
  }

  const outCanvas = document.createElement('canvas');
  outCanvas.width = outW;
  outCanvas.height = outH;
  const ctx = outCanvas.getContext('2d');
  if (!ctx) return { canvas: subjectCanvas, pad: 0 };

  // Multi-angle concentric stamping produces smooth, gap-free sticker borders
  const rings =
    outlineWidth > 14 ? [1, 0.65, 0.35] : outlineWidth > 6 ? [1, 0.55] : [1];
  for (const ratio of rings) {
    const r = outlineWidth * ratio;
    const steps = Math.max(24, Math.ceil(2 * Math.PI * r));
    for (let i = 0; i < steps; i++) {
      const angle = (i / steps) * Math.PI * 2;
      const dx = Math.cos(angle) * r;
      const dy = Math.sin(angle) * r;
      ctx.drawImage(silhouette, pad + dx, pad + dy);
    }
  }

  // Draw crisp subject directly on top
  ctx.drawImage(subjectCanvas, pad, pad);
  return { canvas: outCanvas, pad };
}

export interface RenderCompositionParams {
  maskSession: MaskSession;
  maskRevision?: number;
  config: StudioCompositionConfig;
  customBackdropImage?: HTMLImageElement | null;
}

let spriteCache: {
  session: MaskSession;
  revision: number;
  autoTrim: boolean;
  lightingKey: string;
  outlineKey: string;
  cropW: number;
  cropH: number;
  canvas: HTMLCanvasElement;
  pad: number;
} | null = null;

export function renderComposition(
  targetCanvas: HTMLCanvasElement,
  params: RenderCompositionParams,
): { width: number; height: number } {
  const {
    maskSession,
    maskRevision = 0,
    config,
    customBackdropImage = null,
  } = params;
  const { backdrop, transform, effects, lighting } = config;

  const { width: outW, height: outH } = computeCompositionDimensions(
    maskSession.width,
    maskSession.height,
    transform.aspectRatio,
  );

  if (targetCanvas.width !== outW || targetCanvas.height !== outH) {
    targetCanvas.width = outW;
    targetCanvas.height = outH;
  }

  const ctx = targetCanvas.getContext('2d');
  if (!ctx) {
    return { width: outW, height: outH };
  }

  // 1. Clear canvas (preserves pure alpha for Transparent mode)
  ctx.clearRect(0, 0, outW, outH);

  // 2. Render Background Layer
  if (backdrop.mode === 'solid') {
    ctx.fillStyle = backdrop.solidColor;
    ctx.fillRect(0, 0, outW, outH);
  } else if (backdrop.mode === 'gradient') {
    const preset =
      GRADIENT_PRESETS.find((g) => g.id === backdrop.gradientId) ??
      GRADIENT_PRESETS[0];
    ctx.fillStyle = createCanvasGradient(ctx, preset, outW, outH);
    ctx.fillRect(0, 0, outW, outH);
  } else if (backdrop.mode === 'blur-original') {
    drawCoverWithOptionalBlur(
      ctx,
      maskSession.originalCanvas,
      maskSession.originalCanvas.width,
      maskSession.originalCanvas.height,
      outW,
      outH,
      backdrop.blurRadius,
    );
  } else if (backdrop.mode === 'image' && customBackdropImage) {
    const imgW = customBackdropImage.naturalWidth || customBackdropImage.width;
    const imgH =
      customBackdropImage.naturalHeight || customBackdropImage.height;
    if (imgW > 0 && imgH > 0) {
      drawCoverWithOptionalBlur(
        ctx,
        customBackdropImage,
        imgW,
        imgH,
        outW,
        outH,
        backdrop.blurRadius,
      );
    }
  }

  // 3–6. Resolve cached lit + optionally outlined subject sprite for 60fps Drag-to-Move / Transforms
  const lightingKey = `${lighting.brightness}|${lighting.contrast}|${lighting.saturation}|${lighting.temperature}`;
  const outlineKey =
    effects.outlineEnabled && effects.outlineWidth > 0
      ? `${effects.outlineColor}|${effects.outlineWidth}`
      : 'none';

  let drawSpriteCanvas: HTMLCanvasElement;
  let cropW: number;
  let cropH: number;

  if (
    spriteCache &&
    spriteCache.session === maskSession &&
    spriteCache.revision === maskRevision &&
    spriteCache.autoTrim === transform.autoTrim &&
    spriteCache.lightingKey === lightingKey &&
    spriteCache.outlineKey === outlineKey
  ) {
    drawSpriteCanvas = spriteCache.canvas;
    cropW = spriteCache.cropW;
    cropH = spriteCache.cropH;
  } else {
    let cropX = 0;
    let cropY = 0;
    cropW = maskSession.width;
    cropH = maskSession.height;

    if (transform.autoTrim) {
      const bounds = computeAutoTrimBounds(maskSession.compositeCanvas);
      if (!bounds.isEmpty) {
        cropX = bounds.x;
        cropY = bounds.y;
        cropW = bounds.width;
        cropH = bounds.height;
      }
    }

    const litSubject = buildLitSubjectCanvas(
      maskSession.compositeCanvas,
      cropX,
      cropY,
      cropW,
      cropH,
      lighting,
    );

    const drawSprite =
      effects.outlineEnabled && effects.outlineWidth > 0
        ? buildOutlinedSubjectCanvas(
            litSubject,
            effects.outlineColor,
            effects.outlineWidth,
          )
        : { canvas: litSubject, pad: 0 };

    drawSpriteCanvas = drawSprite.canvas;
    spriteCache = {
      session: maskSession,
      revision: maskRevision,
      autoTrim: transform.autoTrim,
      lightingKey,
      outlineKey,
      cropW,
      cropH,
      canvas: drawSprite.canvas,
      pad: drawSprite.pad,
    };
  }

  // Compute Subject Scale, Rotation, Padding & Position
  const rotated90 = transform.rotation === 90 || transform.rotation === 270;
  const effW = rotated90 ? cropH : cropW;
  const effH = rotated90 ? cropW : cropH;

  const padX = outW * (Math.max(0, Math.min(35, transform.padding)) / 100);
  const padY = outH * (Math.max(0, Math.min(35, transform.padding)) / 100);
  const availW = Math.max(16, outW - padX * 2);
  const availH = Math.max(16, outH - padY * 2);
  const baseScale = Math.min(availW / effW, availH / effH);
  const finalScale = baseScale * (transform.scale / 100);

  const spriteW = drawSpriteCanvas.width * finalScale;
  const spriteH = drawSpriteCanvas.height * finalScale;

  const centerX = outW / 2 + transform.offsetX * outW;
  const centerY = outH / 2 + transform.offsetY * outH;

  // 7. Render Subject (+ Optional Studio Drop Shadow around combined sprite)
  ctx.save();
  if (effects.dropShadowEnabled && effects.shadowOpacity > 0) {
    ctx.shadowColor = hexToRgba(
      effects.shadowColor,
      effects.shadowOpacity / 100,
    );
    ctx.shadowBlur = effects.shadowBlur;
    ctx.shadowOffsetX = effects.shadowOffsetX;
    ctx.shadowOffsetY = effects.shadowOffsetY;
  }

  ctx.translate(centerX, centerY);
  ctx.rotate((transform.rotation * Math.PI) / 180);
  ctx.scale(transform.flipX ? -1 : 1, transform.flipY ? -1 : 1);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(
    drawSpriteCanvas,
    -spriteW / 2,
    -spriteH / 2,
    spriteW,
    spriteH,
  );
  ctx.restore();

  return { width: outW, height: outH };
}

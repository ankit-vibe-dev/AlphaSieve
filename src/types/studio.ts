export type StudioMode = 'single' | 'batch';

export type ViewportMode = 'compare' | 'studio' | 'brush';

export type StudioInteractTool = 'move' | 'pan';

export type BrushTool = 'erase' | 'restore' | 'pan';

export interface BrushSettings {
  tool: BrushTool;
  size: number;
  hardness: number;
  showMaskOverlay: boolean;
}

export interface MaskRefineSettings {
  edgeFeather: number;
  fringeCleanup: number;
}

export interface AutoTrimBounds {
  x: number;
  y: number;
  width: number;
  height: number;
  isEmpty: boolean;
}

export type AIModelQuality = 'fast' | 'balanced' | 'ultra';

export type AIModelId = 'isnet_quint8' | 'isnet_fp16' | 'isnet';

export type AIProgressStage = 'idle' | 'downloading' | 'segmenting' | 'finalizing';

export interface AIProgressState {
  stage: AIProgressStage;
  percent: number;
  label: string;
  detail?: string;
}

export interface AIRemovalResult {
  cutoutBlob: Blob;
  cutoutUrl: string;
  durationMs: number;
  modelUsed: AIModelQuality;
  modelId: AIModelId;
  width: number;
  height: number;
  wasDownscaled: boolean;
  originalWidth: number;
  originalHeight: number;
}

export type ExportFormat = 'png' | 'jpg' | 'jpeg' | 'webp' | 'avif' | 'bmp';

export type ResolutionPresetId =
  | 'original'
  | '4k'
  | '2k'
  | 'fhd'
  | 'hd'
  | 'web'
  | 'custom';

export type BatchExportFormat = 'png' | 'webp' | 'jpg';

export type BatchItemStatus =
  | 'queued'
  | 'processing'
  | 'done'
  | 'error'
  | 'cancelled';

export interface BatchQueueItem {
  id: string;
  file: File;
  name: string;
  sourceUrl: string;
  width: number;
  height: number;
  sizeBytes: number;
  mimeType: string;
  status: BatchItemStatus;
  progressPercent: number;
  progressStageLabel: string;
  cutoutBlob: Blob | null;
  cutoutUrl: string | null;
  outputBlob: Blob | null;
  outputExtension: string;
  outputSizeBytes: number | null;
  durationMs: number | null;
  modelUsed: AIModelQuality | null;
  errorMessage: string | null;
}

export type AspectRatioPreset = 'original' | '1:1' | '16:9' | '4:5' | '9:16';

export type BackdropMode =
  | 'transparent'
  | 'solid'
  | 'gradient'
  | 'blur-original'
  | 'image';

export interface StudioGradientPreset {
  id: string;
  label: string;
  kind: 'linear' | 'radial';
  angle?: number;
  stops: Array<{ offset: number; color: string }>;
  cssPreview: string;
}

export interface StudioBackdropConfig {
  mode: BackdropMode;
  solidColor: string;
  gradientId: string;
  blurRadius: number;
  customImageUrl: string | null;
  customImageName: string | null;
}

export interface SubjectTransformConfig {
  aspectRatio: AspectRatioPreset;
  autoTrim: boolean;
  scale: number;
  padding: number;
  /** Normalized offset relative to output canvas width (-0.5 .. 0.5) */
  offsetX: number;
  /** Normalized offset relative to output canvas height (-0.5 .. 0.5) */
  offsetY: number;
  rotation: 0 | 90 | 180 | 270;
  flipX: boolean;
  flipY: boolean;
}

export interface StudioEffectsConfig {
  dropShadowEnabled: boolean;
  shadowBlur: number;
  shadowOpacity: number;
  shadowOffsetX: number;
  shadowOffsetY: number;
  shadowColor: string;
  outlineEnabled: boolean;
  outlineColor: string;
  outlineWidth: number;
}

export interface SubjectLightingConfig {
  brightness: number;
  contrast: number;
  saturation: number;
  temperature: number;
}

export type StudioPresetId =
  | 'transparent'
  | 'linkedin'
  | 'ecommerce'
  | 'youtube'
  | 'depth';

export type StudioSidebarTab = 'backdrop' | 'frame' | 'effects' | 'refine';

export interface StudioCompositionConfig {
  activePresetId: StudioPresetId | null;
  backdrop: StudioBackdropConfig;
  transform: SubjectTransformConfig;
  effects: StudioEffectsConfig;
  lighting: SubjectLightingConfig;
}

export interface LoadedImage {
  id: string;
  file: File;
  name: string;
  objectUrl: string;
  width: number;
  height: number;
  sizeBytes: number;
  mimeType: string;
}

export interface SampleDemoItem {
  id: 'portrait' | 'product' | 'pet';
  label: string;
  subtitle: string;
  filename: string;
  relativePath: string;
}

export interface StudioExportConfig {
  format: ExportFormat;
  quality: number;
  webpLossless: boolean;
  matteColor: string;
  highQualityResampling: boolean;
  resolutionPreset: ResolutionPresetId;
  customWidth: number;
  customHeight: number;
  lockAspectRatio: boolean;
  filename: string;
}

export interface StudioWorkspaceState {
  mode: StudioMode;
  loadedImage: LoadedImage | null;
  modelQuality: AIModelQuality;
  backdropMode: BackdropMode;
  backdropColor: string;
  effects: StudioEffectsConfig;
  exportConfig: StudioExportConfig;
  isProcessing: boolean;
  errorMessage: string | null;
}

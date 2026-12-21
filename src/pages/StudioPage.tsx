import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CircleQuestionMark,
  Clipboard,
  Copy,
  Download,
  Image as ImageIcon,
  Layers,
  ShieldCheck,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { BatchProcessor } from '../components/studio/BatchProcessor';
import { ExportModal } from '../components/studio/ExportModal';
import { ShortcutsModal } from '../components/studio/ShortcutsModal';
import { StudioSidebar } from '../components/studio/StudioSidebar';
import { TelemetryPill } from '../components/studio/TelemetryPill';
import { UploadZone } from '../components/studio/UploadZone';
import { ViewportCanvas } from '../components/studio/ViewportCanvas';
import type {
  AIModelQuality,
  AIProgressState,
  AIRemovalResult,
  BrushSettings,
  LoadedImage,
  MaskRefineSettings,
  StudioCompositionConfig,
  StudioMode,
  StudioPresetId,
  ViewportMode,
} from '../types/studio';
import {
  AI_MODEL_CONFIG,
  AIEngineError,
  MAX_INFERENCE_DIMENSION,
  runLocalBackgroundRemoval,
} from '../utils/aiEngine';
import {
  DEFAULT_COMPOSITION_CONFIG,
  STUDIO_PRESETS,
  computeCompositionDimensions,
  renderComposition,
} from '../utils/canvasCompositor';
import {
  copyCanvasToClipboard,
  renderTransparentCutoutCanvas,
  sanitizeFilenameBase,
  stripFileExtension,
  triggerBlobDownload,
} from '../utils/fileHelpers';
import { loadImageFromFile } from '../utils/imageLoader';
import {
  MAX_MASK_HISTORY_STEPS,
  applyEdgeRefinementAndComposite,
  applyMaskAlphaSnapshot,
  areAlphaSnapshotsEqual,
  captureMaskAlphaSnapshot,
  createMaskSession,
  exportCanvasToPngBlob,
  exportCanvasToPngBlobUrl,
  type MaskSession,
} from '../utils/maskProcessor';

const IDLE_PROGRESS: AIProgressState = {
  stage: 'idle',
  percent: 0,
  label: '',
};

const DEFAULT_BRUSH_SETTINGS: BrushSettings = {
  tool: 'erase',
  size: 28,
  hardness: 75,
  showMaskOverlay: false,
};

const DEFAULT_REFINE_SETTINGS: MaskRefineSettings = {
  edgeFeather: 0,
  fringeCleanup: 0,
};

function buildCutoutFilename(originalName: string): string {
  return `${sanitizeFilenameBase(stripFileExtension(originalName))}-cutout-nobg.png`;
}

function extractClipboardImageFile(event: ClipboardEvent): File | null {
  const clipboardData = event.clipboardData;
  if (!clipboardData) return null;

  if (clipboardData.items && clipboardData.items.length > 0) {
    for (const item of Array.from(clipboardData.items)) {
      if (item.kind === 'file' && item.type.startsWith('image/')) {
        const file = item.getAsFile();
        if (file) return file;
      }
    }
    for (const item of Array.from(clipboardData.items)) {
      if (item.kind === 'file') {
        const file = item.getAsFile();
        if (file) return file;
      }
    }
  }

  if (clipboardData.files && clipboardData.files.length > 0) {
    return clipboardData.files[0];
  }

  return null;
}

export function StudioPage() {
  const [mode, setMode] = useState<StudioMode>('single');
  const [loadedImage, setLoadedImage] = useState<LoadedImage | null>(null);
  const [modelQuality, setModelQuality] = useState<AIModelQuality>('balanced');
  const [processingQuality, setProcessingQuality] =
    useState<AIModelQuality>('balanced');
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState<AIProgressState>(IDLE_PROGRESS);
  const [cutoutResult, setCutoutResult] = useState<AIRemovalResult | null>(null);
  const [aiError, setAiError] = useState<{
    message: string;
    canRetryFast: boolean;
  } | null>(null);

  const [viewportMode, setViewportMode] = useState<ViewportMode>('compare');
  const [isInspectorOpen, setIsInspectorOpen] = useState(true);
  const [pasteError, setPasteError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Phase 5: Mask Session, History & Edge Refinement
  const [maskSession, setMaskSession] = useState<MaskSession | null>(null);
  const [maskRevision, setMaskRevision] = useState(0);
  const [brushSettings, setBrushSettings] = useState<BrushSettings>(
    DEFAULT_BRUSH_SETTINGS,
  );
  const [refineSettings, setRefineSettings] = useState<MaskRefineSettings>(
    DEFAULT_REFINE_SETTINGS,
  );
  const [refinedOutput, setRefinedOutput] = useState<{
    url: string;
    sizeBytes: number;
  } | null>(null);
  const [isUpdatingRefinement, setIsUpdatingRefinement] = useState(false);
  const [historyMeta, setHistoryMeta] = useState<{
    canUndo: boolean;
    canRedo: boolean;
    isMaskDirty: boolean;
  }>({ canUndo: false, canRedo: false, isMaskDirty: false });

  // Phase 6: Unified Studio Composition (Backdrop, Transform, Effects, Lighting)
  const [composition, setComposition] = useState<StudioCompositionConfig>(
    DEFAULT_COMPOSITION_CONFIG,
  );
  const [customBackdropImage, setCustomBackdropImage] =
    useState<HTMLImageElement | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);

  const activeSourceUrlRef = useRef<string | null>(null);
  const activeCutoutUrlRef = useRef<string | null>(null);
  const activeRefinedUrlRef = useRef<string | null>(null);
  const activeCustomBgUrlRef = useRef<string | null>(null);
  const runIdRef = useRef<number>(0);
  const exportVersionRef = useRef<number>(0);
  const refineDebounceRef = useRef<number | undefined>(undefined);

  const maskHistoryRef = useRef<{
    snapshots: Uint8ClampedArray[];
    index: number;
  }>({ snapshots: [], index: -1 });

  const revokeSourceUrl = useCallback(() => {
    if (activeSourceUrlRef.current) {
      URL.revokeObjectURL(activeSourceUrlRef.current);
      activeSourceUrlRef.current = null;
    }
  }, []);

  const revokeCutoutUrl = useCallback(() => {
    if (activeCutoutUrlRef.current) {
      URL.revokeObjectURL(activeCutoutUrlRef.current);
      activeCutoutUrlRef.current = null;
    }
  }, []);

  const revokeRefinedUrl = useCallback(() => {
    if (activeRefinedUrlRef.current) {
      URL.revokeObjectURL(activeRefinedUrlRef.current);
      activeRefinedUrlRef.current = null;
    }
  }, []);

  const revokeCustomBgUrl = useCallback(() => {
    if (activeCustomBgUrlRef.current) {
      URL.revokeObjectURL(activeCustomBgUrlRef.current);
      activeCustomBgUrlRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      runIdRef.current += 1;
      exportVersionRef.current += 1;
      if (refineDebounceRef.current !== undefined) {
        window.clearTimeout(refineDebounceRef.current);
      }
      revokeSourceUrl();
      revokeCutoutUrl();
      revokeRefinedUrl();
      revokeCustomBgUrl();
    };
  }, [revokeSourceUrl, revokeCutoutUrl, revokeRefinedUrl, revokeCustomBgUrl]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 2600);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const syncHistoryMeta = useCallback((session: MaskSession | null) => {
    if (!session) {
      setHistoryMeta({ canUndo: false, canRedo: false, isMaskDirty: false });
      return;
    }
    const { snapshots, index } = maskHistoryRef.current;
    const currentSnapshot = snapshots[index];
    const isMaskDirty = currentSnapshot
      ? !areAlphaSnapshotsEqual(currentSnapshot, session.aiDefaultAlpha)
      : false;
    setHistoryMeta({
      canUndo: index > 0,
      canRedo: index >= 0 && index < snapshots.length - 1,
      isMaskDirty,
    });
  }, []);

  const publishRefinedCanvas = useCallback(
    async (
      session: MaskSession,
      refine: MaskRefineSettings,
      forceUseDefaultCutout = false,
    ) => {
      const exportVer = ++exportVersionRef.current;
      const currentSnapshot =
        maskHistoryRef.current.snapshots[maskHistoryRef.current.index];
      const matchesDefault =
        forceUseDefaultCutout ||
        (refine.edgeFeather === 0 &&
          refine.fringeCleanup === 0 &&
          currentSnapshot !== undefined &&
          areAlphaSnapshotsEqual(currentSnapshot, session.aiDefaultAlpha));

      if (matchesDefault) {
        revokeRefinedUrl();
        setRefinedOutput(null);
        setMaskRevision((r) => r + 1);
        return;
      }

      const { blob, url } = await exportCanvasToPngBlobUrl(
        session.compositeCanvas,
      );
      if (exportVersionRef.current !== exportVer) {
        URL.revokeObjectURL(url);
        return;
      }
      revokeRefinedUrl();
      activeRefinedUrlRef.current = url;
      setRefinedOutput({ url, sizeBytes: blob.size });
      setMaskRevision((r) => r + 1);
    },
    [revokeRefinedUrl],
  );

  const startSegmentation = useCallback(
    async (image: LoadedImage, quality: AIModelQuality) => {
      const currentRunId = ++runIdRef.current;
      if (refineDebounceRef.current !== undefined) {
        window.clearTimeout(refineDebounceRef.current);
      }

      revokeCutoutUrl();
      revokeRefinedUrl();
      setCutoutResult(null);
      setMaskSession(null);
      setRefinedOutput(null);
      setRefineSettings(DEFAULT_REFINE_SETTINGS);
      maskHistoryRef.current = { snapshots: [], index: -1 };
      syncHistoryMeta(null);

      setAiError(null);
      setProcessingQuality(quality);
      setIsProcessing(true);
      setProgress({
        stage: 'downloading',
        percent: 4,
        label:
          'Downloading Offline AI Model (cached locally after first run)...',
        detail: `Initializing ${AI_MODEL_CONFIG[quality].displayName}`,
      });

      try {
        const result = await runLocalBackgroundRemoval({
          image,
          quality,
          onProgress: (nextState) => {
            if (runIdRef.current === currentRunId) {
              setProgress(nextState);
            }
          },
          isCancelled: () => runIdRef.current !== currentRunId,
        });

        if (runIdRef.current !== currentRunId) {
          URL.revokeObjectURL(result.cutoutUrl);
          return;
        }

        const session = await createMaskSession(
          image.objectUrl,
          result.cutoutUrl,
          result.width,
          result.height,
        );

        if (runIdRef.current !== currentRunId) {
          URL.revokeObjectURL(result.cutoutUrl);
          return;
        }

        activeCutoutUrlRef.current = result.cutoutUrl;
        maskHistoryRef.current = {
          snapshots: [new Uint8ClampedArray(session.aiDefaultAlpha)],
          index: 0,
        };
        setMaskSession(session);
        setMaskRevision((r) => r + 1);
        syncHistoryMeta(session);
        setCutoutResult(result);
        setProgress(IDLE_PROGRESS);
      } catch (err) {
        if (runIdRef.current !== currentRunId) {
          return;
        }
        const canRetryFast =
          err instanceof AIEngineError ? err.canRetryFast : quality !== 'fast';
        setAiError({
          message:
            err instanceof Error
              ? err.message
              : 'Local WebAssembly background removal failed.',
          canRetryFast,
        });
        setProgress(IDLE_PROGRESS);
      } finally {
        if (runIdRef.current === currentRunId) {
          setIsProcessing(false);
        }
      }
    },
    [revokeCutoutUrl, revokeRefinedUrl, syncHistoryMeta],
  );

  const handleImageLoaded = useCallback(
    (nextImage: LoadedImage) => {
      revokeSourceUrl();
      revokeCutoutUrl();
      revokeRefinedUrl();
      activeSourceUrlRef.current = nextImage.objectUrl;
      setLoadedImage(nextImage);
      setViewportMode('compare');
      setPasteError(null);
      setComposition((prev) => ({
        ...prev,
        transform: { ...prev.transform, offsetX: 0, offsetY: 0 },
      }));
      void startSegmentation(nextImage, modelQuality);
    },
    [
      revokeSourceUrl,
      revokeCutoutUrl,
      revokeRefinedUrl,
      startSegmentation,
      modelQuality,
    ],
  );

  const handleClearImage = useCallback(() => {
    runIdRef.current += 1;
    exportVersionRef.current += 1;
    if (refineDebounceRef.current !== undefined) {
      window.clearTimeout(refineDebounceRef.current);
    }
    revokeSourceUrl();
    revokeCutoutUrl();
    revokeRefinedUrl();
    revokeCustomBgUrl();
    maskHistoryRef.current = { snapshots: [], index: -1 };
    setMaskSession(null);
    setRefinedOutput(null);
    setRefineSettings(DEFAULT_REFINE_SETTINGS);
    setComposition(DEFAULT_COMPOSITION_CONFIG);
    setCustomBackdropImage(null);
    setIsExportModalOpen(false);
    syncHistoryMeta(null);
    setLoadedImage(null);
    setCutoutResult(null);
    setAiError(null);
    setIsProcessing(false);
    setProgress(IDLE_PROGRESS);
    setPasteError(null);
    setViewportMode('compare');
  }, [
    revokeSourceUrl,
    revokeCutoutUrl,
    revokeRefinedUrl,
    revokeCustomBgUrl,
    syncHistoryMeta,
  ]);

  const handleRerunWithQuality = useCallback(
    (targetQuality: AIModelQuality) => {
      if (!loadedImage || isProcessing) return;
      setModelQuality(targetQuality);
      void startSegmentation(loadedImage, targetQuality);
    },
    [loadedImage, isProcessing, startSegmentation],
  );

  const handleRetryFastMode = useCallback(() => {
    if (!loadedImage || isProcessing) return;
    setModelQuality('fast');
    void startSegmentation(loadedImage, 'fast');
  }, [loadedImage, isProcessing, startSegmentation]);

  // Phase 5 Mask Handlers
  const handleChangeBrush = useCallback((patch: Partial<BrushSettings>) => {
    setBrushSettings((prev) => ({
      ...prev,
      ...patch,
      size:
        patch.size !== undefined
          ? Math.max(5, Math.min(150, Math.round(patch.size)))
          : prev.size,
      hardness:
        patch.hardness !== undefined
          ? Math.max(0, Math.min(100, Math.round(patch.hardness)))
          : prev.hardness,
    }));
  }, []);

  const handleChangeRefine = useCallback(
    (patch: Partial<MaskRefineSettings>) => {
      if (!maskSession) return;
      const nextRefine: MaskRefineSettings = {
        edgeFeather: patch.edgeFeather ?? refineSettings.edgeFeather,
        fringeCleanup: patch.fringeCleanup ?? refineSettings.fringeCleanup,
      };
      setRefineSettings(nextRefine);
      setIsUpdatingRefinement(true);

      if (refineDebounceRef.current !== undefined) {
        window.clearTimeout(refineDebounceRef.current);
      }

      refineDebounceRef.current = window.setTimeout(() => {
        applyEdgeRefinementAndComposite(
          maskSession,
          nextRefine.edgeFeather,
          nextRefine.fringeCleanup,
        );
        setMaskRevision((r) => r + 1);
        void publishRefinedCanvas(maskSession, nextRefine).finally(() => {
          setIsUpdatingRefinement(false);
        });
      }, 65);
    },
    [maskSession, refineSettings, publishRefinedCanvas],
  );

  const handleCommitBrushStroke = useCallback(() => {
    if (!maskSession) return;
    const nextSnapshot = captureMaskAlphaSnapshot(maskSession.maskCanvas);
    const { snapshots, index } = maskHistoryRef.current;
    const currentSnapshot = snapshots[index];

    if (
      currentSnapshot &&
      areAlphaSnapshotsEqual(currentSnapshot, nextSnapshot)
    ) {
      return;
    }

    const trimmed = snapshots.slice(0, index + 1);
    trimmed.push(nextSnapshot);
    while (trimmed.length > MAX_MASK_HISTORY_STEPS + 1) {
      trimmed.shift();
    }

    maskHistoryRef.current = {
      snapshots: trimmed,
      index: trimmed.length - 1,
    };
    syncHistoryMeta(maskSession);

    applyEdgeRefinementAndComposite(
      maskSession,
      refineSettings.edgeFeather,
      refineSettings.fringeCleanup,
    );
    void publishRefinedCanvas(maskSession, refineSettings);
  }, [maskSession, refineSettings, syncHistoryMeta, publishRefinedCanvas]);

  const handleUndo = useCallback(() => {
    if (!maskSession || isProcessing) return;
    const { snapshots, index } = maskHistoryRef.current;
    if (index <= 0) return;

    const nextIndex = index - 1;
    maskHistoryRef.current = { snapshots, index: nextIndex };
    applyMaskAlphaSnapshot(maskSession.maskCanvas, snapshots[nextIndex]);
    applyEdgeRefinementAndComposite(
      maskSession,
      refineSettings.edgeFeather,
      refineSettings.fringeCleanup,
    );
    syncHistoryMeta(maskSession);
    void publishRefinedCanvas(maskSession, refineSettings);
  }, [
    maskSession,
    isProcessing,
    refineSettings,
    syncHistoryMeta,
    publishRefinedCanvas,
  ]);

  const handleRedo = useCallback(() => {
    if (!maskSession || isProcessing) return;
    const { snapshots, index } = maskHistoryRef.current;
    if (index < 0 || index >= snapshots.length - 1) return;

    const nextIndex = index + 1;
    maskHistoryRef.current = { snapshots, index: nextIndex };
    applyMaskAlphaSnapshot(maskSession.maskCanvas, snapshots[nextIndex]);
    applyEdgeRefinementAndComposite(
      maskSession,
      refineSettings.edgeFeather,
      refineSettings.fringeCleanup,
    );
    syncHistoryMeta(maskSession);
    void publishRefinedCanvas(maskSession, refineSettings);
  }, [
    maskSession,
    isProcessing,
    refineSettings,
    syncHistoryMeta,
    publishRefinedCanvas,
  ]);

  const handleResetMask = useCallback(() => {
    if (!maskSession || isProcessing) return;
    if (refineDebounceRef.current !== undefined) {
      window.clearTimeout(refineDebounceRef.current);
      setIsUpdatingRefinement(false);
    }

    const { snapshots, index } = maskHistoryRef.current;
    const currentSnapshot = snapshots[index];
    const maskChanged =
      !currentSnapshot ||
      !areAlphaSnapshotsEqual(currentSnapshot, maskSession.aiDefaultAlpha);

    if (maskChanged) {
      const resetSnapshot = new Uint8ClampedArray(maskSession.aiDefaultAlpha);
      const trimmed = snapshots.slice(0, index + 1);
      trimmed.push(resetSnapshot);
      while (trimmed.length > MAX_MASK_HISTORY_STEPS + 1) {
        trimmed.shift();
      }
      maskHistoryRef.current = {
        snapshots: trimmed,
        index: trimmed.length - 1,
      };
      applyMaskAlphaSnapshot(maskSession.maskCanvas, resetSnapshot);
    }

    setRefineSettings(DEFAULT_REFINE_SETTINGS);
    applyEdgeRefinementAndComposite(maskSession, 0, 0);
    syncHistoryMeta(maskSession);
    void publishRefinedCanvas(maskSession, DEFAULT_REFINE_SETTINGS, true);
  }, [maskSession, isProcessing, syncHistoryMeta, publishRefinedCanvas]);

  // Phase 6 Studio Composition Handlers
  const handleSelectPreset = useCallback((presetId: StudioPresetId) => {
    const preset = STUDIO_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setComposition((prev) => preset.apply(prev));
    setToastMessage(`Applied preset: ${preset.label}`);
  }, []);

  const handleUpdateComposition = useCallback(
    (updater: (prev: StudioCompositionConfig) => StudioCompositionConfig) => {
      setComposition(updater);
    },
    [],
  );

  const handleUploadBackdropImage = useCallback(
    async (file: File) => {
      let pendingObjectUrl: string | null = null;
      try {
        const bgLoaded = await loadImageFromFile(file);
        pendingObjectUrl = bgLoaded.objectUrl;
        const img = new Image();
        img.src = bgLoaded.objectUrl;
        await new Promise<void>((resolve, reject) => {
          img.onload = () => resolve();
          img.onerror = () =>
            reject(new Error('Could not decode custom background photo.'));
        });

        revokeCustomBgUrl();
        activeCustomBgUrlRef.current = bgLoaded.objectUrl;
        pendingObjectUrl = null;
        setCustomBackdropImage(img);
        setComposition((prev) => ({
          ...prev,
          activePresetId: null,
          backdrop: {
            ...prev.backdrop,
            mode: 'image',
            customImageUrl: bgLoaded.objectUrl,
            customImageName: bgLoaded.name,
          },
        }));
        setPasteError(null);
        setToastMessage(`Loaded background "${bgLoaded.name}"`);
      } catch (err) {
        if (pendingObjectUrl) {
          URL.revokeObjectURL(pendingObjectUrl);
        }
        setPasteError(
          err instanceof Error
            ? err.message
            : 'Unable to load custom background image.',
        );
      }
    },
    [revokeCustomBgUrl],
  );

  const handleClearBackdropImage = useCallback(() => {
    revokeCustomBgUrl();
    setCustomBackdropImage(null);
    setComposition((prev) => ({
      ...prev,
      activePresetId: null,
      backdrop: {
        ...prev.backdrop,
        mode: prev.backdrop.mode === 'image' ? 'transparent' : prev.backdrop.mode,
        customImageUrl: null,
        customImageName: null,
      },
    }));
  }, [revokeCustomBgUrl]);

  const handleMoveSubject = useCallback((offsetX: number, offsetY: number) => {
    setComposition((prev) => ({
      ...prev,
      activePresetId: null,
      transform: { ...prev.transform, offsetX, offsetY },
    }));
  }, []);

  const handleCenterSubject = useCallback(() => {
    setComposition((prev) => ({
      ...prev,
      transform: { ...prev.transform, offsetX: 0, offsetY: 0 },
    }));
  }, []);

  const handleResetAllEffects = useCallback(() => {
    revokeCustomBgUrl();
    setCustomBackdropImage(null);
    setComposition(DEFAULT_COMPOSITION_CONFIG);
    setToastMessage('Reset all studio backdrop & effect settings');
  }, [revokeCustomBgUrl]);

  const handleDownloadCutoutNoBg = useCallback(async () => {
    if (!maskSession || !loadedImage || isExporting) return;
    setIsExporting(true);
    try {
      const cutoutCanvas = renderTransparentCutoutCanvas(
        maskSession,
        composition.transform.autoTrim,
      );
      const blob = await exportCanvasToPngBlob(cutoutCanvas);
      const filename = buildCutoutFilename(loadedImage.name);
      triggerBlobDownload(blob, filename);
      setToastMessage(`Downloaded transparent cutout: ${filename}`);
    } catch (err) {
      setPasteError(
        err instanceof Error
          ? err.message
          : 'Failed to export transparent cutout PNG.',
      );
    } finally {
      setIsExporting(false);
    }
  }, [maskSession, loadedImage, isExporting, composition.transform.autoTrim]);

  const handleCopyToClipboard = useCallback(async () => {
    if (!maskSession || !loadedImage || isExporting) return;
    setIsExporting(true);
    try {
      const canvas = document.createElement('canvas');
      renderComposition(canvas, {
        maskSession,
        maskRevision,
        config: composition,
        customBackdropImage,
      });
      await copyCanvasToClipboard(canvas);
      setToastMessage('Copied image to clipboard');
    } catch (err) {
      setPasteError(
        err instanceof Error
          ? err.message
          : 'Clipboard image copy is not supported in this browser.',
      );
    } finally {
      setIsExporting(false);
    }
  }, [
    maskSession,
    maskRevision,
    loadedImage,
    isExporting,
    composition,
    customBackdropImage,
  ]);

  const handleOpenFromBatch = useCallback(
    async (file: File, targetQuality: AIModelQuality) => {
      try {
        const loaded = await loadImageFromFile(file);
        setMode('single');
        setModelQuality(targetQuality);
        revokeSourceUrl();
        revokeCutoutUrl();
        revokeRefinedUrl();
        activeSourceUrlRef.current = loaded.objectUrl;
        setLoadedImage(loaded);
        setViewportMode('compare');
        setPasteError(null);
        setComposition((prev) => ({
          ...prev,
          transform: { ...prev.transform, offsetX: 0, offsetY: 0 },
        }));
        void startSegmentation(loaded, targetQuality);
      } catch (err) {
        setPasteError(
          err instanceof Error
            ? err.message
            : 'Unable to open batch item in Single Studio.',
        );
      }
    },
    [revokeSourceUrl, revokeCutoutUrl, revokeRefinedUrl, startSegmentation],
  );

  // Global Studio Keyboard Shortcuts: ? (Shortcuts), Ctrl+Z / Ctrl+Y / [ / ]
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isTextField =
        target &&
        (target.tagName === 'TEXTAREA' ||
          target.isContentEditable ||
          (target.tagName === 'INPUT' &&
            ['text', 'email', 'search', 'url', 'password', 'number'].includes(
              (target as HTMLInputElement).type,
            )));
      if (isTextField) return;

      const mod = event.ctrlKey || event.metaKey;
      if (!mod && !event.altKey && event.key === '?' && !isExportModalOpen) {
        event.preventDefault();
        setIsShortcutsOpen((prev) => !prev);
        return;
      }

      if (
        mode !== 'single' ||
        !loadedImage ||
        !maskSession ||
        isProcessing ||
        isExportModalOpen ||
        isShortcutsOpen
      ) {
        return;
      }

      const keyLower = event.key.toLowerCase();

      if (mod && keyLower === 'z' && !event.shiftKey) {
        event.preventDefault();
        handleUndo();
        return;
      }

      if (
        (mod && keyLower === 'y') ||
        (mod && event.shiftKey && keyLower === 'z')
      ) {
        event.preventDefault();
        handleRedo();
        return;
      }

      if (!mod && !event.altKey && (event.key === '[' || event.key === ']')) {
        if (viewportMode !== 'brush') return;
        event.preventDefault();
        const delta = event.shiftKey ? 10 : 5;
        handleChangeBrush({
          size:
            event.key === '['
              ? brushSettings.size - delta
              : brushSettings.size + delta,
        });
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    mode,
    loadedImage,
    maskSession,
    isProcessing,
    isExportModalOpen,
    isShortcutsOpen,
    viewportMode,
    brushSettings.size,
    handleUndo,
    handleRedo,
    handleChangeBrush,
  ]);

  // Global Ctrl+V / Cmd+V clipboard paste listener while on Studio page
  useEffect(() => {
    const handlePaste = async (event: ClipboardEvent) => {
      if (mode !== 'single') return;

      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'TEXTAREA' ||
          target.isContentEditable ||
          (target.tagName === 'INPUT' &&
            (target as HTMLInputElement).type !== 'file'))
      ) {
        return;
      }

      const file = extractClipboardImageFile(event);
      if (!file) return;

      event.preventDefault();
      try {
        const loaded = await loadImageFromFile(file);
        handleImageLoaded(loaded);
        setToastMessage(`Pasted "${loaded.name}" from clipboard`);
      } catch (err) {
        setPasteError(
          err instanceof Error
            ? err.message
            : 'Unable to load pasted clipboard image.',
        );
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [mode, handleImageLoaded]);

  const effectiveCutoutUrl =
    refinedOutput?.url ?? cutoutResult?.cutoutUrl ?? null;
  const effectiveCutoutSizeBytes =
    refinedOutput?.sizeBytes ?? cutoutResult?.cutoutBlob.size ?? null;

  const canResetMask =
    historyMeta.isMaskDirty ||
    refineSettings.edgeFeather > 0 ||
    refineSettings.fringeCleanup > 0;

  const { width: compositionWidth, height: compositionHeight } = useMemo(() => {
    if (!loadedImage) return { width: 800, height: 800 };
    return computeCompositionDimensions(
      cutoutResult?.width ?? loadedImage.width,
      cutoutResult?.height ?? loadedImage.height,
      composition.transform.aspectRatio,
    );
  }, [loadedImage, cutoutResult, composition.transform.aspectRatio]);

  const isLargeImage =
    loadedImage !== null &&
    Math.max(loadedImage.width, loadedImage.height) > MAX_INFERENCE_DIMENSION;

  return (
    <div className="mx-auto max-w-7xl overflow-x-hidden px-4 py-8 sm:px-6 lg:px-8">
      {/* Studio Workspace Header Bar */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:px-6 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-lg font-semibold tracking-tight text-slate-950 dark:text-zinc-50">
            Photo Studio
          </h1>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 font-mono text-[11px] font-medium text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-300">
            <span className="h-1.5 w-1.5 rounded-full bg-indigo-500" />
            LOCAL WASM ENGINE
          </span>
          <span className="hidden items-center gap-1 font-mono text-[11px] text-slate-500 sm:inline-flex dark:text-zinc-400">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
            100% ON-DEVICE
          </span>
        </div>

        {/* Single Studio / Batch Mode Header Tabs + Shortcuts Trigger */}
        <div className="flex items-center gap-2">
          <div
            role="tablist"
            aria-label="Studio workspace mode"
            className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-zinc-800 dark:bg-zinc-950"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'single'}
              onClick={() => setMode('single')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-all sm:gap-2 sm:px-4 sm:py-2 sm:text-sm ${
                mode === 'single'
                  ? 'bg-white text-slate-950 shadow-xs dark:bg-zinc-800 dark:text-zinc-50'
                  : 'text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-100'
              }`}
            >
              <ImageIcon className="h-3.5 w-3.5 shrink-0 text-indigo-600 sm:h-4 sm:w-4 dark:text-indigo-400" />
              <span>Single Studio</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={mode === 'batch'}
              onClick={() => setMode('batch')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-all sm:gap-2 sm:px-4 sm:py-2 sm:text-sm ${
                mode === 'batch'
                  ? 'bg-white text-slate-950 shadow-xs dark:bg-zinc-800 dark:text-zinc-50'
                  : 'text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-100'
              }`}
            >
              <Layers className="h-3.5 w-3.5 shrink-0 text-violet-600 sm:h-4 sm:w-4 dark:text-violet-400" />
              <span>Batch Mode</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setIsShortcutsOpen(true)}
            aria-label="Keyboard shortcuts"
            title="Keyboard Shortcuts (?)"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 transition-colors hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 sm:h-10 sm:w-10 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:border-indigo-500/40 dark:hover:bg-indigo-500/10 dark:hover:text-indigo-300"
          >
            <CircleQuestionMark className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Mode Content */}
      {mode === 'single' ? (
        loadedImage ? (
          <div className="mt-6 space-y-5">
            {/* Local Telemetry Pill rendered above workspace once segmentation completes */}
            {cutoutResult && (
              <TelemetryPill
                result={cutoutResult}
                isProcessing={isProcessing}
                onRerunQuality={handleRerunWithQuality}
              />
            )}

            {/* Prominent Quick-Export Action Bar */}
            {maskSession && !isProcessing && (
              <div
                aria-label="Quick export actions"
                className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-xs sm:flex-row sm:items-center dark:border-zinc-800 dark:bg-zinc-900"
              >
                <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-zinc-400">
                  <span className="font-mono text-[11px] font-semibold tracking-wider text-slate-800 uppercase dark:text-zinc-200">
                    Export Actions
                  </span>
                  <span className="hidden sm:inline">•</span>
                  <span className="hidden sm:inline">
                    Pure alpha cutout, clipboard copy, or multi-format studio export
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={isExporting}
                    onClick={() => void handleDownloadCutoutNoBg()}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-100 disabled:opacity-60 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-200 dark:hover:bg-emerald-500/25"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Download Cutout (No BG)</span>
                  </button>

                  <button
                    type="button"
                    disabled={isExporting}
                    onClick={() => void handleCopyToClipboard()}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:bg-zinc-800"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy to Clipboard</span>
                  </button>

                  <button
                    type="button"
                    disabled={isExporting}
                    onClick={() => setIsExportModalOpen(true)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition-all hover:from-indigo-500 hover:to-violet-500 disabled:opacity-60"
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5" />
                    <span>Export Studio Image...</span>
                  </button>
                </div>
              </div>
            )}

            {/* Large-image RAM protection notice while scaling/processing */}
            {isLargeImage && !cutoutResult && (
              <div className="flex items-center gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                <span>
                  Large image detected ({loadedImage.width} ×{' '}
                  {loadedImage.height} px). Scaling safely to max{' '}
                  {MAX_INFERENCE_DIMENSION}px on the longest side to protect
                  browser WebAssembly memory.
                </span>
              </div>
            )}

            {/* Clipboard paste / background upload / export error banner */}
            {pasteError && (
              <div
                role="alert"
                className="flex items-start justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200"
              >
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
                  <span>{pasteError}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setPasteError(null)}
                  aria-label="Dismiss error"
                  className="rounded-md p-1 text-rose-600 hover:bg-rose-100 dark:text-rose-300 dark:hover:bg-rose-500/20"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            {/* Responsive 2-Column Studio Workspace (~70% Viewport Left / Collapsible ~30% Sidebar Right) */}
            <div
              className={`grid items-start gap-6 ${
                isInspectorOpen
                  ? 'lg:grid-cols-[minmax(0,7fr)_minmax(310px,3fr)]'
                  : 'grid-cols-1'
              }`}
            >
              {/* Left Column: Interactive Before/After + Studio Composition + Mask Refine Viewport */}
              <ViewportCanvas
                loadedImage={loadedImage}
                cutoutResult={cutoutResult}
                effectiveCutoutUrl={effectiveCutoutUrl}
                effectiveCutoutSizeBytes={effectiveCutoutSizeBytes}
                isProcessing={isProcessing}
                progress={progress}
                processingQuality={processingQuality}
                aiError={aiError}
                onRetry={() => void startSegmentation(loadedImage, modelQuality)}
                onRetryFastMode={handleRetryFastMode}
                onNewImage={handleClearImage}
                isInspectorOpen={isInspectorOpen}
                onToggleInspector={() =>
                  setIsInspectorOpen((prev) => !prev)
                }
                viewportMode={viewportMode}
                onChangeViewportMode={setViewportMode}
                maskSession={maskSession}
                maskRevision={maskRevision}
                brushSettings={brushSettings}
                refineSettings={refineSettings}
                canUndo={historyMeta.canUndo}
                canRedo={historyMeta.canRedo}
                canResetMask={canResetMask}
                isUpdatingRefinement={isUpdatingRefinement}
                onChangeBrush={handleChangeBrush}
                onChangeRefine={handleChangeRefine}
                onUndo={handleUndo}
                onRedo={handleRedo}
                onResetMask={handleResetMask}
                onCommitBrushStroke={handleCommitBrushStroke}
                composition={composition}
                compositionWidth={compositionWidth}
                compositionHeight={compositionHeight}
                customBackdropImage={customBackdropImage}
                onMoveSubject={handleMoveSubject}
                onCenterSubject={handleCenterSubject}
              />

              {/* Right Column: Collapsible Tabbed Studio Sidebar with Presets */}
              {isInspectorOpen && (
                <StudioSidebar
                  loadedImage={loadedImage}
                  cutoutWidth={cutoutResult?.width ?? loadedImage.width}
                  cutoutHeight={cutoutResult?.height ?? loadedImage.height}
                  modelQuality={modelQuality}
                  lastModelUsed={cutoutResult?.modelUsed ?? null}
                  isProcessing={isProcessing}
                  composition={composition}
                  refineSettings={refineSettings}
                  isUpdatingRefinement={isUpdatingRefinement}
                  canUndo={historyMeta.canUndo}
                  canRedo={historyMeta.canRedo}
                  canResetMask={canResetMask}
                  isMaskActive={Boolean(maskSession)}
                  isExporting={isExporting}
                  onSelectPreset={handleSelectPreset}
                  onUpdateComposition={handleUpdateComposition}
                  onUploadBackdropImage={(file) =>
                    void handleUploadBackdropImage(file)
                  }
                  onClearBackdropImage={handleClearBackdropImage}
                  onResetAllEffects={handleResetAllEffects}
                  onSelectModelQuality={setModelQuality}
                  onRerunModel={handleRerunWithQuality}
                  onOpenMaskRefine={() => setViewportMode('brush')}
                  onChangeRefine={handleChangeRefine}
                  onUndo={handleUndo}
                  onRedo={handleRedo}
                  onResetMask={handleResetMask}
                  onDownloadCutoutNoBg={() => void handleDownloadCutoutNoBg()}
                  onCopyToClipboard={() => void handleCopyToClipboard()}
                  onOpenExportModal={() => setIsExportModalOpen(true)}
                  onNewImage={handleClearImage}
                />
              )}
            </div>
          </div>
        ) : (
          <div className="mt-6">
            <UploadZone
              onImageLoaded={handleImageLoaded}
              externalError={pasteError}
              onClearExternalError={() => setPasteError(null)}
            />
          </div>
        )
      ) : (
        <BatchProcessor
          onOpenInSingleStudio={(file, quality) =>
            void handleOpenFromBatch(file, quality)
          }
          onToast={(msg) => setToastMessage(msg)}
        />
      )}

      {/* Keyboard Shortcuts Reference Modal */}
      <ShortcutsModal
        isOpen={isShortcutsOpen}
        onClose={() => setIsShortcutsOpen(false)}
      />

      {/* Phase 7 Multi-Format Export Modal */}
      {maskSession && loadedImage && (
        <ExportModal
          isOpen={isExportModalOpen}
          onClose={() => setIsExportModalOpen(false)}
          sourceFilename={loadedImage.name}
          maskSession={maskSession}
          maskRevision={maskRevision}
          composition={composition}
          compositionWidth={compositionWidth}
          compositionHeight={compositionHeight}
          customBackdropImage={customBackdropImage}
          onExportComplete={(msg) => setToastMessage(msg)}
        />
      )}

      {/* Studio Toast Feedback */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed right-5 bottom-5 z-50 flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-900 px-4 py-3 text-sm font-medium text-white shadow-lg dark:border-zinc-700 dark:bg-zinc-100 dark:text-zinc-950"
        >
          <Clipboard className="h-4 w-4 text-indigo-400 dark:text-indigo-600" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}

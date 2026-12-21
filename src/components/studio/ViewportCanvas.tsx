import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Clipboard,
  Columns2,
  Crosshair,
  Eye,
  Hand,
  Maximize2,
  Minus,
  Move,
  Paintbrush,
  PanelRightClose,
  PanelRightOpen,
  Plus,
  RotateCcw,
  RotateCw,
  Sparkles,
  UploadCloud,
  ZoomIn,
} from 'lucide-react';
import type {
  AIModelQuality,
  AIProgressState,
  AIRemovalResult,
  BrushSettings,
  LoadedImage,
  MaskRefineSettings,
  StudioCompositionConfig,
  StudioInteractTool,
  ViewportMode,
} from '../../types/studio';
import { renderComposition } from '../../utils/canvasCompositor';
import { formatBytes, formatMimeBadge } from '../../utils/imageLoader';
import {
  fastCompositeRawMask,
  paintBrushStrokeSegment,
  renderDisplayCanvas,
  type MaskSession,
} from '../../utils/maskProcessor';
import { BrushToolbar } from './BrushToolbar';
import { ProgressOverlay } from './ProgressOverlay';

const MIN_MANUAL_ZOOM = 0.5;
const MAX_MANUAL_ZOOM = 4.0;
const ZOOM_STEPS = [0.5, 0.75, 1, 1.25, 1.5, 2, 3, 4] as const;

interface ViewportCanvasProps {
  loadedImage: LoadedImage;
  cutoutResult: AIRemovalResult | null;
  effectiveCutoutUrl: string | null;
  effectiveCutoutSizeBytes: number | null;
  isProcessing: boolean;
  progress: AIProgressState;
  processingQuality: AIModelQuality;
  aiError: { message: string; canRetryFast: boolean } | null;
  onRetry: () => void;
  onRetryFastMode: () => void;
  onNewImage: () => void;
  isInspectorOpen?: boolean;
  onToggleInspector?: () => void;
  // Phase 5 Mask Refine Props
  viewportMode: ViewportMode;
  onChangeViewportMode: (mode: ViewportMode) => void;
  maskSession: MaskSession | null;
  maskRevision: number;
  brushSettings: BrushSettings;
  refineSettings: MaskRefineSettings;
  canUndo: boolean;
  canRedo: boolean;
  canResetMask: boolean;
  isUpdatingRefinement: boolean;
  onChangeBrush: (patch: Partial<BrushSettings>) => void;
  onChangeRefine: (patch: Partial<MaskRefineSettings>) => void;
  onUndo: () => void;
  onRedo: () => void;
  onResetMask: () => void;
  onCommitBrushStroke: () => void;
  // Phase 6 Studio Composition Props
  composition: StudioCompositionConfig;
  compositionWidth: number;
  compositionHeight: number;
  customBackdropImage: HTMLImageElement | null;
  onMoveSubject: (offsetX: number, offsetY: number) => void;
  onCenterSubject: () => void;
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function ViewportCanvas({
  loadedImage,
  cutoutResult,
  effectiveCutoutUrl,
  effectiveCutoutSizeBytes,
  isProcessing,
  progress,
  processingQuality,
  aiError,
  onRetry,
  onRetryFastMode,
  onNewImage,
  isInspectorOpen = true,
  onToggleInspector,
  viewportMode,
  onChangeViewportMode,
  maskSession,
  maskRevision,
  brushSettings,
  refineSettings,
  canUndo,
  canRedo,
  canResetMask,
  isUpdatingRefinement,
  onChangeBrush,
  onChangeRefine,
  onUndo,
  onRedo,
  onResetMask,
  onCommitBrushStroke,
  composition,
  compositionWidth,
  compositionHeight,
  customBackdropImage,
  onMoveSubject,
  onCenterSubject,
}: ViewportCanvasProps) {
  const [splitPercent, setSplitPercent] = useState<number>(50);
  const [isPeekingOriginal, setIsPeekingOriginal] = useState<boolean>(false);
  const [studioTool, setStudioTool] = useState<StudioInteractTool>('move');

  const [containerSize, setContainerSize] = useState<{
    width: number;
    height: number;
  }>({ width: 720, height: 500 });

  const [isFitMode, setIsFitMode] = useState<boolean>(true);
  const [manualZoom, setManualZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDraggingCompare, setIsDraggingCompare] = useState<boolean>(false);
  const [isPanning, setIsPanning] = useState<boolean>(false);
  const [isMovingSubject, setIsMovingSubject] = useState<boolean>(false);
  const [isSpacePressed, setIsSpacePressed] = useState<boolean>(false);

  const [cursorRing, setCursorRing] = useState<{
    x: number;
    y: number;
    visible: boolean;
  }>({ x: 0, y: 0, visible: false });

  const stageRef = useRef<HTMLDivElement | null>(null);
  const compareFrameRef = useRef<HTMLDivElement | null>(null);
  const compareCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const studioCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const brushCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const isBrushingRef = useRef<boolean>(false);
  const lastBrushPointRef = useRef<{ x: number; y: number } | null>(null);
  const panStartRef = useRef<{
    pointerX: number;
    pointerY: number;
    originX: number;
    originY: number;
  } | null>(null);
  const moveStartRef = useRef<{
    pointerX: number;
    pointerY: number;
    startOffsetX: number;
    startOffsetY: number;
  } | null>(null);

  const isBrushMode = viewportMode === 'brush';
  const isStudioMode = viewportMode === 'studio';
  const isCompareMode = viewportMode === 'compare';
  const isZoomableMode = isStudioMode || isBrushMode;

  const activeFrameWidth = isBrushMode
    ? cutoutResult?.width ?? loadedImage.width
    : compositionWidth;
  const activeFrameHeight = isBrushMode
    ? cutoutResult?.height ?? loadedImage.height
    : compositionHeight;

  // Measure responsive stage dimensions for Fit-to-Screen & Compare frame
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setContainerSize({ width: rect.width, height: rect.height });
      }
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Compute responsive Fit-to-Screen zoom factor
  const fitZoom = useMemo(() => {
    const pad = containerSize.width < 520 ? 24 : 44;
    const availW = Math.max(120, containerSize.width - pad);
    const availH = Math.max(120, containerSize.height - pad);
    const rawScale = Math.min(availW / activeFrameWidth, availH / activeFrameHeight);
    return clamp(rawScale, 0.15, 1.5);
  }, [containerSize.width, containerSize.height, activeFrameWidth, activeFrameHeight]);

  const activeZoom = isFitMode ? fitZoom : manualZoom;
  const compareBoxWidth = Math.max(120, Math.round(activeFrameWidth * fitZoom));
  const compareBoxHeight = Math.max(120, Math.round(activeFrameHeight * fitZoom));

  const isBrushPanActive =
    isBrushMode && (brushSettings.tool === 'pan' || isSpacePressed);
  const isStudioPanActive = isStudioMode && (studioTool === 'pan' || isSpacePressed);
  const isStudioMoveActive =
    isStudioMode && !isSpacePressed && studioTool === 'move' && Boolean(maskSession);
  const canPan = isBrushMode ? isBrushPanActive : isStudioPanActive;

  // Reset pan & fit when a new source image loads
  useEffect(() => {
    setIsFitMode(true);
    setManualZoom(1);
    setPan({ x: 0, y: 0 });
    setSplitPercent(50);
    setIsPeekingOriginal(false);
    setCursorRing((prev) => ({ ...prev, visible: false }));
  }, [loadedImage.id]);

  // Render composed Studio image into Compare right-hand canvas or Studio live canvas
  useEffect(() => {
    if (!maskSession || isProcessing) return;

    if (isCompareMode && compareCanvasRef.current) {
      renderComposition(compareCanvasRef.current, {
        maskSession,
        maskRevision,
        config: composition,
        customBackdropImage,
      });
    } else if (isStudioMode && studioCanvasRef.current) {
      if (isPeekingOriginal) {
        const canvas = studioCanvasRef.current;
        if (
          canvas.width !== maskSession.originalCanvas.width ||
          canvas.height !== maskSession.originalCanvas.height
        ) {
          canvas.width = maskSession.originalCanvas.width;
          canvas.height = maskSession.originalCanvas.height;
        }
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(maskSession.originalCanvas, 0, 0);
        }
      } else {
        renderComposition(studioCanvasRef.current, {
          maskSession,
          maskRevision,
          config: composition,
          customBackdropImage,
        });
      }
    }
  }, [
    maskSession,
    maskRevision,
    composition,
    customBackdropImage,
    isCompareMode,
    isStudioMode,
    isPeekingOriginal,
    isProcessing,
  ]);

  // Redraw interactive Mask Refine canvas whenever session/revision/overlay changes
  useEffect(() => {
    const canvas = brushCanvasRef.current;
    if (!canvas || !maskSession || !isBrushMode) return;
    if (isPeekingOriginal) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, maskSession.width, maskSession.height);
        ctx.drawImage(maskSession.originalCanvas, 0, 0);
      }
      return;
    }
    renderDisplayCanvas(canvas, maskSession, brushSettings.showMaskOverlay);
  }, [
    maskSession,
    maskRevision,
    isBrushMode,
    brushSettings.showMaskOverlay,
    isPeekingOriginal,
  ]);

  // Safety cleanup for "Hold to Peek Original" on pointer release anywhere
  useEffect(() => {
    if (!isPeekingOriginal) return;
    const stopPeek = () => setIsPeekingOriginal(false);
    window.addEventListener('pointerup', stopPeek);
    window.addEventListener('pointercancel', stopPeek);
    window.addEventListener('blur', stopPeek);
    return () => {
      window.removeEventListener('pointerup', stopPeek);
      window.removeEventListener('pointercancel', stopPeek);
      window.removeEventListener('blur', stopPeek);
    };
  }, [isPeekingOriginal]);

  // Spacebar + Drag panning support in Studio View and Mask Refine mode
  useEffect(() => {
    if (!isZoomableMode) {
      setIsSpacePressed(false);
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.code !== 'Space') return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.tagName === 'BUTTON' ||
          target.isContentEditable)
      ) {
        return;
      }
      event.preventDefault();
      setIsSpacePressed(true);
    };

    const handleKeyUp = (event: KeyboardEvent) => {
      if (event.code === 'Space') {
        setIsSpacePressed(false);
      }
    };

    const handleBlur = () => setIsSpacePressed(false);

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
    };
  }, [isZoomableMode]);

  const clampPan = useCallback(
    (nextX: number, nextY: number, zoomValue: number) => {
      const scaledW = activeFrameWidth * zoomValue;
      const scaledH = activeFrameHeight * zoomValue;
      const maxOffsetX = Math.max(
        40,
        (scaledW + containerSize.width) / 2 - 48,
      );
      const maxOffsetY = Math.max(
        40,
        (scaledH + containerSize.height) / 2 - 48,
      );
      return {
        x: clamp(nextX, -maxOffsetX, maxOffsetX),
        y: clamp(nextY, -maxOffsetY, maxOffsetY),
      };
    },
    [activeFrameWidth, activeFrameHeight, containerSize.width, containerSize.height],
  );

  // Non-passive Ctrl + Mouse Wheel zoom around cursor in Studio View & Mask Refine
  useEffect(() => {
    const el = stageRef.current;
    if (!el || !isZoomableMode || isProcessing) return;

    const handleWheel = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();

      const rect = el.getBoundingClientRect();
      const cursorOffsetX = event.clientX - (rect.left + rect.width / 2);
      const cursorOffsetY = event.clientY - (rect.top + rect.height / 2);

      const minZoom = Math.min(MIN_MANUAL_ZOOM, fitZoom);
      const zoomFactor = Math.exp(-event.deltaY * 0.0025);
      const prevZoom = activeZoom;
      const nextZoom = clamp(
        Number((prevZoom * zoomFactor).toFixed(3)),
        minZoom,
        MAX_MANUAL_ZOOM,
      );

      if (Math.abs(nextZoom - prevZoom) < 0.001) return;

      const scaleRatio = nextZoom / prevZoom;
      const nextPanX = cursorOffsetX - (cursorOffsetX - pan.x) * scaleRatio;
      const nextPanY = cursorOffsetY - (cursorOffsetY - pan.y) * scaleRatio;

      setIsFitMode(false);
      setManualZoom(nextZoom);
      setPan(clampPan(nextPanX, nextPanY, nextZoom));
    };

    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, [
    isZoomableMode,
    isProcessing,
    activeZoom,
    fitZoom,
    pan.x,
    pan.y,
    clampPan,
  ]);

  const handleFitToScreen = useCallback(() => {
    setIsFitMode(true);
    setManualZoom(fitZoom);
    setPan({ x: 0, y: 0 });
  }, [fitZoom]);

  const handleResetView = useCallback(() => {
    setSplitPercent(50);
    setIsFitMode(true);
    setManualZoom(fitZoom);
    setPan({ x: 0, y: 0 });
    setIsPeekingOriginal(false);
  }, [fitZoom]);

  const applyZoomLevel = useCallback(
    (nextZoom: number) => {
      const minZoom = Math.min(MIN_MANUAL_ZOOM, fitZoom);
      const clampedZoom = clamp(nextZoom, minZoom, MAX_MANUAL_ZOOM);
      setIsFitMode(false);
      setManualZoom(clampedZoom);
      if (clampedZoom <= fitZoom + 0.01) {
        setPan({ x: 0, y: 0 });
      } else {
        setPan((prev) => clampPan(prev.x, prev.y, clampedZoom));
      }
    },
    [fitZoom, clampPan],
  );

  const handleStepZoom = (direction: 'in' | 'out') => {
    const current = activeZoom;
    if (direction === 'in') {
      const nextStep = ZOOM_STEPS.find((step) => step > current + 0.02);
      applyZoomLevel(nextStep ?? MAX_MANUAL_ZOOM);
    } else {
      const reversed = [...ZOOM_STEPS].reverse();
      const prevStep = reversed.find((step) => step < current - 0.02);
      applyZoomLevel(prevStep ?? Math.min(MIN_MANUAL_ZOOM, fitZoom));
    }
  };

  // Compare Mode pointer drag handlers
  const updateSplitFromClientX = useCallback((clientX: number) => {
    const frame = compareFrameRef.current;
    if (!frame) return;
    const rect = frame.getBoundingClientRect();
    if (rect.width <= 0) return;
    const percent = ((clientX - rect.left) / rect.width) * 100;
    setSplitPercent(clamp(Math.round(percent * 10) / 10, 0, 100));
  }, []);

  const handleComparePointerDown = (
    event: ReactPointerEvent<HTMLDivElement>,
  ) => {
    if (!effectiveCutoutUrl || isProcessing || isPeekingOriginal) return;
    event.preventDefault();
    event.currentTarget.focus({ preventScroll: true });
    setIsDraggingCompare(true);
    event.currentTarget.setPointerCapture(event.pointerId);
    updateSplitFromClientX(event.clientX);
  };

  const handleComparePointerMove = (
    event: ReactPointerEvent<HTMLDivElement>,
  ) => {
    if (!isDraggingCompare) return;
    updateSplitFromClientX(event.clientX);
  };

  const handleComparePointerUp = () => {
    setIsDraggingCompare(false);
  };

  const handleCompareKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (!effectiveCutoutUrl || isProcessing) return;
    const step = event.shiftKey ? 8 : 2;
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      setSplitPercent((prev) => clamp(prev - step, 0, 100));
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      setSplitPercent((prev) => clamp(prev + step, 0, 100));
    } else if (event.key === 'Home') {
      event.preventDefault();
      setSplitPercent(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      setSplitPercent(100);
    }
  };

  // Coordinate mapping helper: screen pointer -> full-res mask canvas pixel coords
  const mapPointerToCanvas = useCallback(
    (clientX: number, clientY: number): { x: number; y: number } | null => {
      const canvas = brushCanvasRef.current;
      if (!canvas) return null;
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      return {
        x: ((clientX - rect.left) / rect.width) * canvas.width,
        y: ((clientY - rect.top) / rect.height) * canvas.height,
      };
    },
    [],
  );

  const updateCursorOverlay = useCallback(
    (clientX: number, clientY: number, pointerType: string) => {
      if (!isBrushMode || isBrushPanActive || pointerType === 'touch') {
        setCursorRing((prev) => (prev.visible ? { ...prev, visible: false } : prev));
        return;
      }
      const stage = stageRef.current;
      if (!stage) return;
      const rect = stage.getBoundingClientRect();
      setCursorRing({
        x: clientX - rect.left,
        y: clientY - rect.top,
        visible: true,
      });
    },
    [isBrushMode, isBrushPanActive],
  );

  // Unified pointer handlers for Studio View (Move Subject / Pan) & Mask Refine (Brush / Pan)
  const handleZoomStagePointerDown = (
    event: ReactPointerEvent<HTMLDivElement>,
  ) => {
    if (isProcessing) return;

    // 1. Viewport Panning
    if (canPan) {
      if (event.button !== 0 && event.pointerType === 'mouse') return;
      event.preventDefault();
      setIsPanning(true);
      event.currentTarget.setPointerCapture(event.pointerId);
      panStartRef.current = {
        pointerX: event.clientX,
        pointerY: event.clientY,
        originX: pan.x,
        originY: pan.y,
      };
      return;
    }

    // 2. Studio View Drag-to-Move Subject
    if (isStudioMoveActive && !isPeekingOriginal) {
      if (event.button !== 0 && event.pointerType === 'mouse') return;
      event.preventDefault();
      setIsMovingSubject(true);
      event.currentTarget.setPointerCapture(event.pointerId);
      moveStartRef.current = {
        pointerX: event.clientX,
        pointerY: event.clientY,
        startOffsetX: composition.transform.offsetX,
        startOffsetY: composition.transform.offsetY,
      };
      return;
    }

    // 3. Mask Refine Painting
    if (
      isBrushMode &&
      maskSession &&
      brushCanvasRef.current &&
      !isPeekingOriginal
    ) {
      if (event.button !== 0 && event.pointerType === 'mouse') return;
      event.preventDefault();
      const pt = mapPointerToCanvas(event.clientX, event.clientY);
      if (!pt) return;

      isBrushingRef.current = true;
      lastBrushPointRef.current = pt;
      event.currentTarget.setPointerCapture(event.pointerId);

      paintBrushStrokeSegment(
        maskSession.maskCanvas,
        pt.x,
        pt.y,
        pt.x,
        pt.y,
        brushSettings.tool,
        brushSettings.size,
        brushSettings.hardness,
      );
      fastCompositeRawMask(maskSession);
      renderDisplayCanvas(
        brushCanvasRef.current,
        maskSession,
        brushSettings.showMaskOverlay,
      );
    }
  };

  const handleZoomStagePointerMove = (
    event: ReactPointerEvent<HTMLDivElement>,
  ) => {
    updateCursorOverlay(event.clientX, event.clientY, event.pointerType);

    if (isPanning && panStartRef.current) {
      const dx = event.clientX - panStartRef.current.pointerX;
      const dy = event.clientY - panStartRef.current.pointerY;
      setPan(
        clampPan(
          panStartRef.current.originX + dx,
          panStartRef.current.originY + dy,
          activeZoom,
        ),
      );
      return;
    }

    if (isMovingSubject && moveStartRef.current) {
      const dx = event.clientX - moveStartRef.current.pointerX;
      const dy = event.clientY - moveStartRef.current.pointerY;
      const scaledW = Math.max(1, compositionWidth * activeZoom);
      const scaledH = Math.max(1, compositionHeight * activeZoom);
      const nextOffsetX = clamp(
        moveStartRef.current.startOffsetX + dx / scaledW,
        -0.65,
        0.65,
      );
      const nextOffsetY = clamp(
        moveStartRef.current.startOffsetY + dy / scaledH,
        -0.65,
        0.65,
      );
      onMoveSubject(nextOffsetX, nextOffsetY);
      return;
    }

    if (
      isBrushMode &&
      isBrushingRef.current &&
      maskSession &&
      brushCanvasRef.current &&
      lastBrushPointRef.current
    ) {
      const pt = mapPointerToCanvas(event.clientX, event.clientY);
      if (!pt) return;
      paintBrushStrokeSegment(
        maskSession.maskCanvas,
        lastBrushPointRef.current.x,
        lastBrushPointRef.current.y,
        pt.x,
        pt.y,
        brushSettings.tool,
        brushSettings.size,
        brushSettings.hardness,
      );
      lastBrushPointRef.current = pt;
      fastCompositeRawMask(maskSession);
      renderDisplayCanvas(
        brushCanvasRef.current,
        maskSession,
        brushSettings.showMaskOverlay,
      );
    }
  };

  const handleZoomStagePointerUp = () => {
    if (isPanning) {
      setIsPanning(false);
      panStartRef.current = null;
    }
    if (isMovingSubject) {
      setIsMovingSubject(false);
      moveStartRef.current = null;
    }
    if (isBrushingRef.current) {
      isBrushingRef.current = false;
      lastBrushPointRef.current = null;
      onCommitBrushStroke();
    }
  };

  const handleZoomStagePointerLeave = () => {
    setCursorRing((prev) => (prev.visible ? { ...prev, visible: false } : prev));
  };

  const handleStudioDoubleClick = () => {
    if (isProcessing || isBrushMode) return;
    if (activeZoom < 1.8) {
      applyZoomLevel(2.0);
    } else {
      handleFitToScreen();
    }
  };

  const zoomDropdownValue = isFitMode
    ? 'fit'
    : ZOOM_STEPS.some((s) => Math.abs(s - activeZoom) < 0.01)
      ? String(Math.round(activeZoom * 100))
      : 'custom';

  const originalBadgeVisible =
    isPeekingOriginal || (splitPercent / 100) * compareBoxWidth >= 96;
  const cutoutBadgeVisible =
    !isPeekingOriginal &&
    ((100 - splitPercent) / 100) * compareBoxWidth >= 156;

  const isSubjectOffCenter =
    Math.abs(composition.transform.offsetX) > 0.002 ||
    Math.abs(composition.transform.offsetY) > 0.002;

  const brushRingDiameter = Math.max(4, brushSettings.size * activeZoom);

  return (
    <section
      aria-label="Interactive Studio Viewport"
      className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-zinc-800 dark:bg-zinc-900"
    >
      {/* Workspace Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-200 bg-slate-50/95 px-3.5 py-2.5 select-none sm:px-4 dark:border-zinc-800 dark:bg-zinc-950/90">
        {/* Left: Mode Toggle (Compare | Studio View | Mask Refine) */}
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="tablist"
            aria-label="Canvas inspection mode"
            className="inline-flex rounded-xl border border-slate-200 bg-slate-100/90 p-0.5 dark:border-zinc-800 dark:bg-zinc-900"
          >
            <button
              type="button"
              role="tab"
              aria-selected={isCompareMode}
              onClick={() => onChangeViewportMode('compare')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                isCompareMode
                  ? 'bg-white text-slate-950 shadow-2xs dark:bg-zinc-800 dark:text-zinc-50'
                  : 'text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-100'
              }`}
            >
              <Columns2 className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
              <span>Compare (Split)</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={isStudioMode}
              onClick={() => onChangeViewportMode('studio')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                isStudioMode
                  ? 'bg-white text-slate-950 shadow-2xs dark:bg-zinc-800 dark:text-zinc-50'
                  : 'text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-100'
              }`}
            >
              <ZoomIn className="h-3.5 w-3.5 text-violet-600 dark:text-violet-400" />
              <span>Studio View</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={isBrushMode}
              disabled={!maskSession || isProcessing}
              onClick={() => onChangeViewportMode('brush')}
              title="Erase/Restore mask brush and edge refinement"
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all disabled:cursor-not-allowed disabled:opacity-45 ${
                isBrushMode
                  ? 'bg-white text-slate-950 shadow-2xs dark:bg-zinc-800 dark:text-zinc-50'
                  : 'text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-100'
              }`}
            >
              <Paintbrush className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Mask Refine</span>
            </button>
          </div>
        </div>

        {/* Right: Hold to Peek Original + New Image + Inspector Toggle */}
        <div className="flex flex-wrap items-center gap-2">
          {effectiveCutoutUrl && !isProcessing && (
            <button
              type="button"
              onPointerDown={() => setIsPeekingOriginal(true)}
              onPointerUp={() => setIsPeekingOriginal(false)}
              onPointerLeave={() => setIsPeekingOriginal(false)}
              onPointerCancel={() => setIsPeekingOriginal(false)}
              onKeyDown={(e) => {
                if (e.key === ' ' || e.key === 'Enter') {
                  e.preventDefault();
                  setIsPeekingOriginal(true);
                }
              }}
              onKeyUp={(e) => {
                if (e.key === ' ' || e.key === 'Enter') {
                  setIsPeekingOriginal(false);
                }
              }}
              aria-pressed={isPeekingOriginal}
              title="Press and hold to inspect the original unedited photo"
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors select-none ${
                isPeekingOriginal
                  ? 'border-indigo-500 bg-indigo-600 text-white shadow-xs dark:border-indigo-400 dark:bg-indigo-500'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800'
              }`}
            >
              <Eye className="h-3.5 w-3.5" />
              <span>
                {isPeekingOriginal
                  ? 'Peeking Original'
                  : 'Hold to Peek Original'}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={onNewImage}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-indigo-300 hover:bg-indigo-50/50 hover:text-indigo-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-indigo-500/40 dark:hover:bg-indigo-500/10 dark:hover:text-indigo-300"
          >
            <UploadCloud className="h-3.5 w-3.5" />
            <span>New Image</span>
          </button>

          {onToggleInspector && (
            <button
              type="button"
              onClick={onToggleInspector}
              aria-expanded={isInspectorOpen}
              aria-label={
                isInspectorOpen
                  ? 'Collapse inspector sidebar'
                  : 'Expand inspector sidebar'
              }
              title={
                isInspectorOpen
                  ? 'Collapse inspector sidebar'
                  : 'Expand inspector sidebar'
              }
              className="hidden items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 lg:inline-flex dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              {isInspectorOpen ? (
                <PanelRightClose className="h-3.5 w-3.5" />
              ) : (
                <>
                  <PanelRightOpen className="h-3.5 w-3.5" />
                  <span>Inspector</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Phase 5 Mask Refine Toolbar */}
      {isBrushMode && maskSession && !isProcessing && (
        <BrushToolbar
          brushSettings={brushSettings}
          refineSettings={refineSettings}
          canUndo={canUndo}
          canRedo={canRedo}
          canResetMask={canResetMask}
          isUpdatingRefinement={isUpdatingRefinement}
          onChangeBrush={onChangeBrush}
          onChangeRefine={onChangeRefine}
          onUndo={onUndo}
          onRedo={onRedo}
          onResetMask={onResetMask}
        />
      )}

      {/* Zoom & Pan (+ Move Subject toggle in Studio View) Strip */}
      {isZoomableMode && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-3.5 py-2 select-none sm:px-4 dark:border-zinc-800 dark:bg-zinc-900/95">
          <div className="flex flex-wrap items-center gap-1.5">
            {isStudioMode && maskSession && (
              <div
                role="radiogroup"
                aria-label="Studio drag interaction tool"
                className="mr-1 inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 dark:border-zinc-800 dark:bg-zinc-950"
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={studioTool === 'move'}
                  onClick={() => setStudioTool('move')}
                  className={`inline-flex h-6 items-center gap-1 rounded-md px-2 text-[11px] font-semibold transition-colors ${
                    studioTool === 'move'
                      ? 'bg-indigo-600 text-white shadow-2xs dark:bg-indigo-500'
                      : 'text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                  }`}
                >
                  <Move className="h-3 w-3" />
                  <span>Move</span>
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={studioTool === 'pan'}
                  onClick={() => setStudioTool('pan')}
                  className={`inline-flex h-6 items-center gap-1 rounded-md px-2 text-[11px] font-semibold transition-colors ${
                    studioTool === 'pan'
                      ? 'bg-indigo-600 text-white shadow-2xs dark:bg-indigo-500'
                      : 'text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                  }`}
                >
                  <Hand className="h-3 w-3" />
                  <span>Pan</span>
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => handleStepZoom('out')}
              aria-label="Zoom out"
              disabled={activeZoom <= Math.min(MIN_MANUAL_ZOOM, fitZoom) + 0.005}
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-45 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>

            <select
              aria-label="Zoom preset"
              value={zoomDropdownValue}
              onChange={(e) => {
                const val = e.target.value;
                if (val === 'fit') {
                  handleFitToScreen();
                } else if (val !== 'custom') {
                  applyZoomLevel(Number(val) / 100);
                }
              }}
              className="h-7 rounded-lg border border-slate-200 bg-slate-50 px-2 font-mono text-xs font-semibold text-slate-800 outline-none focus:border-indigo-500 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200"
            >
              <option value="fit">Fit ({Math.round(fitZoom * 100)}%)</option>
              <option value="50">50%</option>
              <option value="100">100%</option>
              <option value="200">200%</option>
              <option value="400">400%</option>
              {zoomDropdownValue === 'custom' && (
                <option value="custom">{Math.round(activeZoom * 100)}%</option>
              )}
            </select>

            <button
              type="button"
              onClick={() => handleStepZoom('in')}
              aria-label="Zoom in"
              disabled={activeZoom >= MAX_MANUAL_ZOOM - 0.005}
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-45 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>

            <span
              data-testid="studio-zoom-readout"
              className="ml-1 rounded-md border border-indigo-200 bg-indigo-50/70 px-2 py-0.5 font-mono text-[11px] font-semibold text-indigo-700 tabular-nums dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-300"
            >
              {Math.round(activeZoom * 100)}%
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {isStudioMode && isSubjectOffCenter && (
              <button
                type="button"
                onClick={onCenterSubject}
                className="inline-flex h-7 items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 text-xs font-medium text-indigo-700 hover:bg-indigo-100 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300"
              >
                <Crosshair className="h-3 w-3" />
                <span>Center Subject</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleFitToScreen}
              className="inline-flex h-7 items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              <Maximize2 className="h-3 w-3" />
              <span>Fit to Screen</span>
            </button>

            <button
              type="button"
              onClick={handleResetView}
              className="inline-flex h-7 items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Reset View</span>
            </button>
          </div>
        </div>
      )}

      {/* Main Interactive Stage */}
      <div
        ref={stageRef}
        className="relative flex h-[400px] w-full items-center justify-center overflow-hidden bg-slate-100/80 select-none sm:h-[500px] lg:h-[560px] dark:bg-zinc-950/90"
      >
        {isCompareMode ? (
          <div className="bg-studio-dots flex h-full w-full items-center justify-center p-3 sm:p-5">
            <div
              ref={compareFrameRef}
              role="slider"
              tabIndex={effectiveCutoutUrl && !isProcessing ? 0 : -1}
              aria-label="Before and after comparison slider"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(splitPercent)}
              onPointerDown={handleComparePointerDown}
              onPointerMove={handleComparePointerMove}
              onPointerUp={handleComparePointerUp}
              onPointerCancel={handleComparePointerUp}
              onKeyDown={handleCompareKeyDown}
              style={{
                width: `${compareBoxWidth}px`,
                height: `${compareBoxHeight}px`,
              }}
              className={`bg-checkerboard relative overflow-hidden rounded-xl border border-slate-200/90 shadow-lg outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-zinc-700/80 ${
                effectiveCutoutUrl && !isProcessing && !isPeekingOriginal
                  ? 'cursor-ew-resize touch-none'
                  : ''
              }`}
            >
              {/* Right / Base Layer: Full Composed Studio Canvas */}
              {maskSession && !isProcessing ? (
                <canvas
                  ref={compareCanvasRef}
                  data-testid="compare-composition-canvas"
                  className="pointer-events-none h-full w-full object-contain"
                />
              ) : (
                <img
                  src={loadedImage.objectUrl}
                  alt={`Source preview of ${loadedImage.name}`}
                  draggable={false}
                  className="pointer-events-none h-full w-full object-contain"
                />
              )}

              {/* Left Clipped Layer: Original Image */}
              {effectiveCutoutUrl && (
                <div
                  className={`pointer-events-none absolute inset-0 ${
                    composition.transform.aspectRatio !== 'original'
                      ? 'bg-slate-200 dark:bg-zinc-900'
                      : ''
                  }`}
                  style={{
                    clipPath: isPeekingOriginal
                      ? 'inset(0 0 0 0)'
                      : `inset(0 ${100 - splitPercent}% 0 0)`,
                  }}
                >
                  <img
                    src={loadedImage.objectUrl}
                    alt={`Original ${loadedImage.name}`}
                    draggable={false}
                    className="h-full w-full object-contain"
                  />
                </div>
              )}

              {/* Auto-hiding Corner Labels */}
              {effectiveCutoutUrl && !isProcessing && (
                <>
                  <span
                    className={`pointer-events-none absolute top-3 left-3 z-10 rounded-md bg-slate-950/75 px-2.5 py-1 font-mono text-[10px] font-semibold tracking-wider text-white uppercase backdrop-blur-sm transition-opacity duration-150 ${
                      originalBadgeVisible ? 'opacity-100' : 'opacity-0'
                    }`}
                  >
                    Original
                  </span>

                  <span
                    className={`pointer-events-none absolute top-3 right-3 z-10 rounded-md bg-gradient-to-r from-indigo-600/95 to-violet-600/95 px-2.5 py-1 font-mono text-[10px] font-semibold tracking-wider text-white uppercase shadow-sm backdrop-blur-sm transition-opacity duration-150 ${
                      cutoutBadgeVisible ? 'opacity-100' : 'opacity-0'
                    }`}
                  >
                    {composition.backdrop.mode === 'transparent' &&
                    !composition.effects.dropShadowEnabled &&
                    !composition.effects.outlineEnabled
                      ? 'AlphaSieve Cutout'
                      : 'Studio Composition'}
                  </span>
                </>
              )}

              {/* Vertical Split Divider + Circular Indigo/Violet Grab Handle */}
              {effectiveCutoutUrl && !isProcessing && !isPeekingOriginal && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 z-20 w-0.5 bg-white shadow-[0_0_12px_rgba(0,0,0,0.45)]"
                  style={{
                    left: `${splitPercent}%`,
                    transform: 'translateX(-50%)',
                  }}
                >
                  <div className="absolute top-1/2 left-1/2 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-lg ring-2 ring-white dark:ring-zinc-950">
                    <ChevronLeft className="-mr-1 h-4 w-4" />
                    <ChevronRight className="-ml-1 h-4 w-4" />
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          /* Studio View (Live Composed Canvas + Move/Pan/Zoom) OR Mask Refine (Interactive Brush Canvas) */
          <div
            onPointerDown={handleZoomStagePointerDown}
            onPointerMove={handleZoomStagePointerMove}
            onPointerUp={handleZoomStagePointerUp}
            onPointerCancel={handleZoomStagePointerUp}
            onPointerLeave={handleZoomStagePointerLeave}
            onDoubleClick={handleStudioDoubleClick}
            className={`bg-checkerboard relative flex h-full w-full items-center justify-center overflow-hidden ${
              isPanning || isMovingSubject
                ? 'cursor-grabbing touch-none'
                : canPan
                  ? 'cursor-grab touch-none'
                  : isStudioMoveActive && !isPeekingOriginal
                    ? 'cursor-move touch-none'
                    : isBrushMode && !isPeekingOriginal
                      ? 'cursor-none touch-none'
                      : 'cursor-zoom-in'
            }`}
          >
            <div
              style={{
                width: `${activeFrameWidth}px`,
                height: `${activeFrameHeight}px`,
                transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${activeZoom})`,
                transformOrigin: 'center center',
              }}
              className="pointer-events-none shrink-0 will-change-transform"
            >
              {isBrushMode && maskSession ? (
                <canvas
                  ref={brushCanvasRef}
                  width={maskSession.width}
                  height={maskSession.height}
                  data-testid="mask-refine-canvas"
                  style={{
                    imageRendering: activeZoom >= 1.75 ? 'pixelated' : 'auto',
                  }}
                  className="h-full w-full drop-shadow-md"
                />
              ) : maskSession ? (
                <canvas
                  ref={studioCanvasRef}
                  width={compositionWidth}
                  height={compositionHeight}
                  data-testid="studio-composition-canvas"
                  style={{
                    imageRendering: activeZoom >= 1.75 ? 'pixelated' : 'auto',
                  }}
                  className="h-full w-full rounded-sm shadow-lg"
                />
              ) : (
                <img
                  src={loadedImage.objectUrl}
                  alt={`Source preview of ${loadedImage.name}`}
                  draggable={false}
                  className="h-full w-full object-contain drop-shadow-md"
                />
              )}
            </div>

            {/* Live Scaled Brush Cursor Ring Overlay */}
            {isBrushMode &&
              cursorRing.visible &&
              !isBrushPanActive &&
              !isPeekingOriginal && (
                <div
                  aria-hidden="true"
                  data-testid="brush-cursor-ring"
                  style={{
                    left: `${cursorRing.x}px`,
                    top: `${cursorRing.y}px`,
                    width: `${brushRingDiameter}px`,
                    height: `${brushRingDiameter}px`,
                    transform: 'translate(-50%, -50%)',
                  }}
                  className={`pointer-events-none absolute z-30 rounded-full border-2 shadow-[0_0_0_1px_rgba(15,23,42,0.55)] ${
                    brushSettings.tool === 'erase'
                      ? 'border-rose-400 bg-rose-500/10'
                      : 'border-emerald-400 bg-emerald-500/10'
                  }`}
                >
                  <span className="absolute top-1/2 left-1/2 h-1 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow" />
                </div>
              )}

            {isPeekingOriginal && (
              <span className="pointer-events-none absolute top-3 left-3 z-10 rounded-md bg-slate-950/80 px-2.5 py-1 font-mono text-[10px] font-semibold tracking-wider text-white uppercase backdrop-blur-sm">
                Peeking Original
              </span>
            )}
          </div>
        )}

        {/* Phase 3 Progress Overlay */}
        {isProcessing && (
          <ProgressOverlay progress={progress} quality={processingQuality} />
        )}

        {/* Phase 3 Local AI Error Recovery Overlay */}
        {aiError && !isProcessing && (
          <div
            role="alert"
            className="absolute inset-0 z-20 flex items-center justify-center bg-white/88 p-6 backdrop-blur-md dark:bg-zinc-950/88"
          >
            <div className="w-full max-w-md rounded-2xl border border-rose-200 bg-white p-6 text-center shadow-lg dark:border-rose-500/30 dark:bg-zinc-900">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400">
                <AlertCircle className="h-6 w-6" />
              </div>
              <h2 className="mt-4 text-base font-semibold text-slate-950 dark:text-zinc-50">
                Local Segmentation Interrupted
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-zinc-400">
                {aiError.message}
              </p>

              <div className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
                <button
                  type="button"
                  onClick={onRetry}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100 dark:hover:bg-zinc-700"
                >
                  <RotateCw className="h-3.5 w-3.5" />
                  <span>Retry</span>
                </button>

                {aiError.canRetryFast && (
                  <button
                    type="button"
                    onClick={onRetryFastMode}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:from-indigo-500 hover:to-violet-500"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Retry (Switch to Fast Mode)</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Telemetry & Navigation Hints Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50/95 px-4 py-2.5 font-mono text-[11px] text-slate-600 dark:border-zinc-800 dark:bg-zinc-950/90 dark:text-zinc-400">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold text-slate-800 dark:text-zinc-200">
            {loadedImage.name}
          </span>
          <span className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] dark:border-zinc-800 dark:bg-zinc-900">
            {composition.backdrop.mode === 'transparent'
              ? 'ALPHA PNG'
              : composition.transform.aspectRatio.toUpperCase()}
          </span>
          <span>
            {maskSession
              ? `${activeFrameWidth} × ${activeFrameHeight} px${effectiveCutoutSizeBytes ? ` • ${formatBytes(effectiveCutoutSizeBytes)}` : ''}`
              : `${loadedImage.width} × ${loadedImage.height} px • ${formatMimeBadge(loadedImage.mimeType, loadedImage.name)}`}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {isCompareMode && effectiveCutoutUrl && (
            <span className="text-indigo-600 dark:text-indigo-400">
              SPLIT: {Math.round(splitPercent)}% • DRAG OR ← / →
            </span>
          )}
          {isStudioMode && (
            <span className="text-indigo-600 dark:text-indigo-400">
              ZOOM: {Math.round(activeZoom * 100)}% •{' '}
              {studioTool === 'move' ? 'DRAG SUBJECT' : 'DRAG TO PAN'} • SPACE+DRAG
            </span>
          )}
          {isBrushMode && (
            <span className="text-emerald-600 dark:text-emerald-400">
              REFINE: {brushSettings.tool.toUpperCase()} {brushSettings.size}PX
              • ZOOM {Math.round(activeZoom * 100)}% • CTRL+Z/Y
            </span>
          )}
          <span className="hidden items-center gap-1 sm:inline-flex">
            <Clipboard className="h-3 w-3" />
            Ctrl+V to replace
          </span>
        </div>
      </div>
    </section>
  );
}

import { useCallback, useId, useRef, useState } from 'react';
import { MoveHorizontal, RotateCcw, ShieldCheck } from 'lucide-react';

type BackdropPreset = 'checkerboard' | 'indigo' | 'white' | 'obsidian';

const BACKDROP_OPTIONS: {
  id: BackdropPreset;
  label: string;
  swatchClass: string;
}[] = [
  {
    id: 'checkerboard',
    label: 'Transparent',
    swatchClass: 'bg-checkerboard-sm border-slate-300 dark:border-zinc-700',
  },
  {
    id: 'indigo',
    label: 'Studio Violet',
    swatchClass: 'bg-gradient-to-br from-indigo-600 to-violet-600 border-indigo-500',
  },
  {
    id: 'white',
    label: 'Paper White',
    swatchClass: 'bg-white border-slate-300 dark:border-zinc-600',
  },
  {
    id: 'obsidian',
    label: 'Obsidian',
    swatchClass: 'bg-zinc-900 border-zinc-700',
  },
];

function StudioHeadphonesSubject({
  withRoomScene,
}: {
  withRoomScene: boolean;
}) {
  const uid = useId().replace(/:/g, '');

  return (
    <svg
      viewBox="0 0 640 460"
      className="h-full w-full select-none"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`wall-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#d6c7b2" />
          <stop offset="55%" stopColor="#b89f82" />
          <stop offset="100%" stopColor="#8d735b" />
        </linearGradient>
        <linearGradient id={`desk-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#7a5b43" />
          <stop offset="100%" stopColor="#4f3929" />
        </linearGradient>
        <radialGradient id={`bokeh1-${uid}`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0%" stopColor="#fff7ed" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#fff7ed" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`band-${uid}`} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#27272a" />
          <stop offset="50%" stopColor="#52525b" />
          <stop offset="100%" stopColor="#18181b" />
        </linearGradient>
        <linearGradient id={`cup-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#4f46e5" />
          <stop offset="55%" stopColor="#312e81" />
          <stop offset="100%" stopColor="#1e1b4b" />
        </linearGradient>
        <linearGradient id={`metal-${uid}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#a1a1aa" />
          <stop offset="45%" stopColor="#f4f4f5" />
          <stop offset="100%" stopColor="#71717a" />
        </linearGradient>
        <radialGradient id={`shadow-${uid}`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0%" stopColor="#09090b" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#09090b" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Cluttered background layer (only in Before view) */}
      {withRoomScene && (
        <g>
          <rect width="640" height="460" fill={`url(#wall-${uid})`} />
          {/* Window light beams */}
          <polygon
            points="0,0 240,0 130,320 0,320"
            fill="#fffbeb"
            fillOpacity="0.22"
          />
          <circle cx="115" cy="95" r="64" fill={`url(#bokeh1-${uid})`} />
          <circle cx="535" cy="110" r="48" fill={`url(#bokeh1-${uid})`} />

          {/* Background shelf + props */}
          <rect
            x="40"
            y="148"
            width="175"
            height="12"
            rx="2"
            fill="#5c4230"
            opacity="0.7"
          />
          <rect
            x="64"
            y="84"
            width="32"
            height="64"
            rx="3"
            fill="#64748b"
            opacity="0.75"
          />
          <rect
            x="100"
            y="94"
            width="24"
            height="54"
            rx="3"
            fill="#94a3b8"
            opacity="0.7"
          />
          <circle cx="168" cy="126" r="22" fill="#475569" opacity="0.55" />

          {/* Framed studio poster on right wall */}
          <rect
            x="458"
            y="58"
            width="120"
            height="150"
            rx="4"
            fill="#f5f5f4"
            fillOpacity="0.45"
            stroke="#57534e"
            strokeOpacity="0.35"
            strokeWidth="4"
          />
          <rect
            x="476"
            y="78"
            width="84"
            height="92"
            rx="2"
            fill="#78716c"
            fillOpacity="0.32"
          />

          {/* Wooden desk surface */}
          <rect x="0" y="315" width="640" height="145" fill={`url(#desk-${uid})`} />
          <line
            x1="0"
            y1="315"
            x2="640"
            y2="315"
            stroke="#3d2b1f"
            strokeOpacity="0.6"
            strokeWidth="3"
          />
          {/* Background mug & notebook props on desk */}
          <rect
            x="56"
            y="282"
            width="46"
            height="56"
            rx="6"
            fill="#e7e5e4"
            opacity="0.85"
          />
          <rect
            x="488"
            y="330"
            width="110"
            height="34"
            rx="4"
            fill="#334155"
            opacity="0.65"
          />
        </g>
      )}

      {/* Ground contact shadow under isolated subject */}
      <ellipse cx="320" cy="378" rx="135" ry="22" fill={`url(#shadow-${uid})`} />

      {/* Crisp isolated subject: Studio Reference Headphones */}
      <g>
        {/* Outer headband arch */}
        <path
          d="M210 220 C210 112, 430 112, 430 220"
          fill="none"
          stroke={`url(#band-${uid})`}
          strokeWidth="26"
          strokeLinecap="round"
        />
        {/* Inner cushion highlight */}
        <path
          d="M225 196 C235 124, 405 124, 415 196"
          fill="none"
          stroke="#71717a"
          strokeOpacity="0.45"
          strokeWidth="7"
          strokeLinecap="round"
        />
        {/* Top specular highlight */}
        <path
          d="M250 132 C290 112, 350 112, 390 132"
          fill="none"
          stroke="#ffffff"
          strokeOpacity="0.28"
          strokeWidth="3"
          strokeLinecap="round"
        />

        {/* Metallic yokes / sliders */}
        <rect
          x="198"
          y="202"
          width="14"
          height="58"
          rx="7"
          fill={`url(#metal-${uid})`}
        />
        <rect
          x="428"
          y="202"
          width="14"
          height="58"
          rx="7"
          fill={`url(#metal-${uid})`}
        />

        {/* Left Ear Cushion */}
        <rect
          x="212"
          y="224"
          width="36"
          height="112"
          rx="18"
          fill="#18181b"
        />
        <rect
          x="220"
          y="236"
          width="10"
          height="88"
          rx="5"
          fill="#3f3f46"
          fillOpacity="0.65"
        />

        {/* Left Ear Cup Shell */}
        <rect
          x="166"
          y="228"
          width="54"
          height="104"
          rx="27"
          fill={`url(#cup-${uid})`}
          stroke="#818cf8"
          strokeOpacity="0.4"
          strokeWidth="2"
        />
        <circle
          cx="192"
          cy="280"
          r="15"
          fill="#0f172a"
          fillOpacity="0.45"
          stroke="#a5b4fc"
          strokeOpacity="0.5"
          strokeWidth="1.5"
        />
        <circle cx="192" cy="280" r="4" fill="#c7d2fe" fillOpacity="0.85" />

        {/* Right Ear Cushion */}
        <rect
          x="392"
          y="224"
          width="36"
          height="112"
          rx="18"
          fill="#18181b"
        />
        <rect
          x="410"
          y="236"
          width="10"
          height="88"
          rx="5"
          fill="#3f3f46"
          fillOpacity="0.65"
        />

        {/* Right Ear Cup Shell */}
        <rect
          x="420"
          y="228"
          width="54"
          height="104"
          rx="27"
          fill={`url(#cup-${uid})`}
          stroke="#818cf8"
          strokeOpacity="0.4"
          strokeWidth="2"
        />
        <circle
          cx="448"
          cy="280"
          r="15"
          fill="#0f172a"
          fillOpacity="0.45"
          stroke="#a5b4fc"
          strokeOpacity="0.5"
          strokeWidth="1.5"
        />
        <circle cx="448" cy="280" r="4" fill="#c7d2fe" fillOpacity="0.85" />
      </g>
    </svg>
  );
}

export function HeroShowcase() {
  const [splitPercent, setSplitPercent] = useState(52);
  const [backdrop, setBackdrop] = useState<BackdropPreset>('checkerboard');
  const stageRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);

  const updateSplitFromClientX = useCallback((clientX: number) => {
    const stage = stageRef.current;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    if (rect.width <= 0) return;
    const raw = ((clientX - rect.left) / rect.width) * 100;
    const clamped = Math.max(8, Math.min(92, Math.round(raw)));
    setSplitPercent(clamped);
  }, []);

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    draggingRef.current = true;
    event.currentTarget.setPointerCapture(event.pointerId);
    updateSplitFromClientX(event.clientX);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    updateSplitFromClientX(event.clientX);
  };

  const handlePointerUp = () => {
    draggingRef.current = false;
  };

  const getBackdropClass = () => {
    switch (backdrop) {
      case 'indigo':
        return 'bg-gradient-to-br from-indigo-600 via-indigo-700 to-violet-700';
      case 'white':
        return 'bg-white';
      case 'obsidian':
        return 'bg-zinc-900';
      case 'checkerboard':
      default:
        return 'bg-checkerboard';
    }
  };

  return (
    <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl shadow-slate-200/60 dark:border-zinc-800 dark:bg-zinc-900 dark:shadow-black/40">
      {/* Studio Window Top Chrome */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/90 px-4 py-3 dark:border-zinc-800 dark:bg-zinc-950/80">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            <span className="h-2.5 w-2.5 rounded-full bg-slate-300 dark:bg-zinc-700" />
            <span className="h-2.5 w-2.5 rounded-full bg-slate-300 dark:bg-zinc-700" />
            <span className="h-2.5 w-2.5 rounded-full bg-slate-300 dark:bg-zinc-700" />
          </div>
          <span className="ml-1 rounded-md border border-slate-200 bg-white px-2 py-0.5 font-mono text-[11px] font-medium text-slate-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
            studio-headset.png
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 font-mono text-[10px] font-semibold tracking-wide text-emerald-700 uppercase dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300">
            <ShieldCheck className="h-3 w-3" />
            0 KB Uploaded
          </span>
        </div>
      </div>

      {/* Interactive Split-Compare Stage */}
      <div
        ref={stageRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="relative aspect-[16/11] w-full cursor-ew-resize touch-none overflow-hidden select-none"
      >
        {/* Base Layer: Isolated Subject over Selected Backdrop */}
        <div className={`absolute inset-0 transition-colors duration-300 ${getBackdropClass()}`}>
          <StudioHeadphonesSubject withRoomScene={false} />
        </div>

        {/* Clipped Left Layer: Original Cluttered Scene */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{ clipPath: `inset(0 ${100 - splitPercent}% 0 0)` }}
        >
          <StudioHeadphonesSubject withRoomScene />
        </div>

        {/* Stage Corner Labels */}
        <div className="pointer-events-none absolute top-3 left-3 z-10">
          <span className="rounded-md bg-slate-950/75 px-2.5 py-1 font-mono text-[10px] font-semibold tracking-wider text-white uppercase backdrop-blur-sm">
            Original Scene
          </span>
        </div>

        <div className="pointer-events-none absolute top-3 right-3 z-10">
          <span className="rounded-md bg-indigo-600/90 px-2.5 py-1 font-mono text-[10px] font-semibold tracking-wider text-white uppercase shadow-sm backdrop-blur-sm">
            Alpha Matte • WASM
          </span>
        </div>

        {/* Draggable Split Divider Line & Handle */}
        <div
          className="pointer-events-none absolute inset-y-0 z-20 w-0.5 bg-white shadow-[0_0_12px_rgba(0,0,0,0.45)]"
          style={{ left: `${splitPercent}%`, transform: 'translateX(-50%)' }}
        >
          <div className="absolute top-1/2 left-1/2 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-indigo-200 bg-white text-indigo-600 shadow-lg dark:border-indigo-400/50 dark:bg-zinc-900 dark:text-indigo-400">
            <MoveHorizontal className="h-4 w-4" />
          </div>
        </div>
      </div>

      {/* Studio Backdrop & Split Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-200 bg-slate-50/90 px-4 py-3 dark:border-zinc-800 dark:bg-zinc-950/80">
        {/* Backdrop Switcher */}
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Preview studio backdrop">
          {BACKDROP_OPTIONS.map((option) => {
            const selected = backdrop === option.id;
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => setBackdrop(option.id)}
                title={option.label}
                aria-label={`Preview ${option.label} backdrop`}
                aria-pressed={selected}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-xs font-medium whitespace-nowrap transition-all ${
                  selected
                    ? 'border-indigo-500 bg-indigo-50 text-indigo-700 ring-1 ring-indigo-500/30 dark:border-indigo-400 dark:bg-indigo-500/15 dark:text-indigo-300'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:border-zinc-700'
                }`}
              >
                <span
                  className={`h-3 w-3 shrink-0 rounded-sm border ${option.swatchClass}`}
                  aria-hidden="true"
                />
                <span className="hidden sm:inline">{option.label}</span>
              </button>
            );
          })}
        </div>

        {/* Keyboard-accessible Split Slider + Reset */}
        <div className="flex shrink-0 items-center gap-2">
          <label
            htmlFor="hero-split-range"
            className="font-mono text-[11px] text-slate-500 tabular-nums dark:text-zinc-400"
          >
            {splitPercent}%
          </label>
          <input
            id="hero-split-range"
            type="range"
            min={8}
            max={92}
            value={splitPercent}
            onChange={(e) => setSplitPercent(Number(e.target.value))}
            aria-label="Adjust before and after comparison split"
            className="h-1.5 w-24 cursor-pointer accent-indigo-600 dark:accent-indigo-500"
          />
          <button
            type="button"
            onClick={() => {
              setSplitPercent(52);
              setBackdrop('checkerboard');
            }}
            title="Reset preview"
            aria-label="Reset preview split and backdrop"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-500 transition-colors hover:text-slate-900 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}

import { useEffect, useState } from 'react';

const PRELOADER_SESSION_KEY = 'alphasieve-preloader-seen';
const ANIMATION_DURATION_MS = 1400;

const SIEVE_CELLS = [
  { x: 18, y: 18, delay: '0ms', targetOpacity: 0.28 },
  { x: 34, y: 18, delay: '70ms', targetOpacity: 0.72 },
  { x: 50, y: 18, delay: '140ms', targetOpacity: 0.28 },
  { x: 18, y: 34, delay: '100ms', targetOpacity: 0.72 },
  { x: 50, y: 34, delay: '180ms', targetOpacity: 0.72 },
  { x: 18, y: 50, delay: '160ms', targetOpacity: 0.28 },
  { x: 34, y: 50, delay: '220ms', targetOpacity: 0.72 },
  { x: 50, y: 50, delay: '280ms', targetOpacity: 0.28 },
];

function shouldShowPreloaderInitially(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  try {
    return window.sessionStorage.getItem(PRELOADER_SESSION_KEY) !== '1';
  } catch {
    return true;
  }
}

export function Preloader() {
  const [visible, setVisible] = useState<boolean>(shouldShowPreloaderInitially);
  const [progress, setProgress] = useState<number>(0);
  const [exiting, setExiting] = useState<boolean>(false);

  useEffect(() => {
    if (!visible) {
      return;
    }

    let rafId = 0;
    let holdTimer: number | undefined;
    let exitTimer: number | undefined;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const linear = Math.min(elapsed / ANIMATION_DURATION_MS, 1);
      // Smooth ease-out curve for crisp sweeping progress
      const eased = 1 - Math.pow(1 - linear, 2.4);
      const nextProgress = Math.min(100, Math.round(eased * 100));
      setProgress(nextProgress);

      if (linear < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        setProgress(100);
        holdTimer = window.setTimeout(() => {
          setExiting(true);
          try {
            window.sessionStorage.setItem(PRELOADER_SESSION_KEY, '1');
          } catch {
            // Ignore sessionStorage restrictions
          }
          exitTimer = window.setTimeout(() => {
            setVisible(false);
          }, 460);
        }, 160);
      }
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      if (holdTimer !== undefined) window.clearTimeout(holdTimer);
      if (exitTimer !== undefined) window.clearTimeout(exitTimer);
    };
  }, [visible]);

  if (!visible) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading AlphaSieve Studio"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-slate-50 px-6 transition-all duration-500 ease-out dark:bg-zinc-950 ${
        exiting
          ? 'pointer-events-none -translate-y-2 scale-[1.015] opacity-0'
          : 'translate-y-0 scale-100 opacity-100'
      }`}
    >
      {/* Subtle architectural background glow & grid */}
      <div className="bg-studio-dots pointer-events-none absolute inset-0 opacity-60" />
      <div className="pointer-events-none absolute h-80 w-80 rounded-full bg-indigo-500/10 blur-3xl dark:bg-indigo-500/15" />

      <div className="relative flex w-full max-w-sm flex-col items-center">
        {/* Layered Sieve / Alpha-Grid Animated Emblem */}
        <div className="relative mb-6 flex items-center justify-center">
          <div className="absolute -inset-3 rounded-3xl bg-gradient-to-tr from-indigo-600/20 to-violet-600/20 blur-xl dark:from-indigo-500/25 dark:to-violet-500/25" />
          <svg
            width="84"
            height="84"
            viewBox="0 0 80 80"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="relative drop-shadow-sm"
            aria-hidden="true"
          >
            <defs>
              <linearGradient
                id="preloader-prism-grad"
                x1="14"
                y1="14"
                x2="66"
                y2="66"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor="#4f46e5" />
                <stop offset="100%" stopColor="#7c3aed" />
              </linearGradient>
              <linearGradient
                id="preloader-ring-grad"
                x1="4"
                y1="4"
                x2="76"
                y2="76"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor="#6366f1" stopOpacity="0.55" />
                <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0.2" />
              </linearGradient>
            </defs>

            <rect
              x="3"
              y="3"
              width="74"
              height="74"
              rx="20"
              className="fill-slate-900 dark:fill-zinc-900"
              stroke="url(#preloader-ring-grad)"
              strokeWidth="1.5"
            />

            {SIEVE_CELLS.map((cell) => (
              <rect
                key={`${cell.x}-${cell.y}`}
                x={cell.x}
                y={cell.y}
                width="12"
                height="12"
                rx="3"
                fill="#e2e8f0"
                fillOpacity={cell.targetOpacity}
                style={{ animationDelay: cell.delay }}
                className="as-animate-cell"
              />
            ))}

            {/* Layered sieve diamond prism */}
            <path
              d="M40 15L65 40L40 65L15 40L40 15Z"
              fill="url(#preloader-prism-grad)"
              fillOpacity="0.24"
              stroke="url(#preloader-prism-grad)"
              strokeWidth="3"
              strokeLinejoin="round"
              className="as-animate-prism"
            />

            {/* Crisp optical center node */}
            <circle
              cx="40"
              cy="40"
              r="6.5"
              fill="#ffffff"
              className="as-animate-core"
            />
          </svg>
        </div>

        {/* Brand wordmark + spec badge */}
        <div className="mb-7 text-center">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-zinc-50">
            Alpha
            <span className="bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent dark:from-indigo-400 dark:to-violet-400">
              Sieve
            </span>
          </h1>
          <div className="mt-2 inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white/90 px-3 py-1 font-mono text-[11px] font-medium tracking-wider text-slate-600 uppercase shadow-xs dark:border-zinc-800 dark:bg-zinc-900/90 dark:text-zinc-400">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-indigo-500" />
            Offline WASM Studio • Zero Uploads
          </div>
        </div>

        {/* Sweeping progress bar */}
        <div className="w-full">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-zinc-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-600 via-indigo-500 to-violet-600 transition-[width] duration-75 ease-out dark:from-indigo-500 dark:to-violet-500"
              style={{ width: `${progress}%` }}
            />
          </div>

          <div className="mt-3 flex items-center justify-between text-xs">
            <span className="font-medium text-slate-600 dark:text-zinc-400">
              Initializing Offline Studio Engine...
            </span>
            <span className="font-mono font-semibold text-indigo-600 tabular-nums dark:text-indigo-400">
              {progress}%
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

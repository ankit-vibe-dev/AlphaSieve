import { useId } from 'react';

interface AlphaSieveMarkProps {
  className?: string;
  size?: number;
}

export function AlphaSieveMark({
  className = '',
  size = 32,
}: AlphaSieveMarkProps) {
  const uid = useId().replace(/:/g, '');
  const gradId = `as-grad-${uid}`;
  const frameGradId = `as-frame-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id={gradId}
          x1="6"
          y1="6"
          x2="34"
          y2="34"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#4f46e5" />
          <stop offset="100%" stopColor="#7c3aed" />
        </linearGradient>
        <linearGradient
          id={frameGradId}
          x1="2"
          y1="2"
          x2="38"
          y2="38"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#6366f1" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0.2" />
        </linearGradient>
      </defs>

      <rect
        x="1.5"
        y="1.5"
        width="37"
        height="37"
        rx="10"
        className="fill-slate-900 dark:fill-zinc-900"
        stroke={`url(#${frameGradId})`}
        strokeWidth="1.5"
      />

      {/* Precision alpha sieve grid */}
      <rect x="9" y="9" width="5" height="5" rx="1.2" fill="#e2e8f0" fillOpacity="0.24" />
      <rect x="17.5" y="9" width="5" height="5" rx="1.2" fill="#e2e8f0" fillOpacity="0.58" />
      <rect x="26" y="9" width="5" height="5" rx="1.2" fill="#e2e8f0" fillOpacity="0.24" />

      <rect x="9" y="17.5" width="5" height="5" rx="1.2" fill="#e2e8f0" fillOpacity="0.58" />
      <rect x="26" y="17.5" width="5" height="5" rx="1.2" fill="#e2e8f0" fillOpacity="0.58" />

      <rect x="9" y="26" width="5" height="5" rx="1.2" fill="#e2e8f0" fillOpacity="0.24" />
      <rect x="17.5" y="26" width="5" height="5" rx="1.2" fill="#e2e8f0" fillOpacity="0.58" />
      <rect x="26" y="26" width="5" height="5" rx="1.2" fill="#e2e8f0" fillOpacity="0.24" />

      {/* Central optical sieve prism */}
      <path
        d="M20 8L32 20L20 32L8 20L20 8Z"
        fill={`url(#${gradId})`}
        fillOpacity="0.28"
        stroke={`url(#${gradId})`}
        strokeWidth="2.1"
        strokeLinejoin="round"
      />
      <circle cx="20" cy="20" r="3.2" fill="#ffffff" />
    </svg>
  );
}

interface AlphaSieveLogoProps {
  className?: string;
  size?: number;
  showTag?: boolean;
}

export function AlphaSieveLogo({
  className = '',
  size = 32,
  showTag = false,
}: AlphaSieveLogoProps) {
  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <AlphaSieveMark size={size} />
      <span className="flex items-baseline gap-1.5">
        <span className="text-[1.125rem] font-semibold tracking-tight text-slate-900 dark:text-zinc-50">
          Alpha
          <span className="bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent dark:from-indigo-400 dark:to-violet-400">
            Sieve
          </span>
        </span>
        {showTag && (
          <span className="rounded border border-slate-200 bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-medium tracking-wider text-slate-600 uppercase dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
            Offline
          </span>
        )}
      </span>
    </span>
  );
}

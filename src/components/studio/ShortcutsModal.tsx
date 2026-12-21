import { useEffect } from 'react';
import { Keyboard, X } from 'lucide-react';

interface ShortcutsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const SHORTCUT_GROUPS: Array<{
  title: string;
  items: Array<{ keys: string[]; label: string }>;
}> = [
  {
    title: 'Input & Global',
    items: [
      { keys: ['Ctrl', 'V'], label: 'Paste image from clipboard into Studio' },
      { keys: ['?'], label: 'Toggle this Keyboard Shortcuts panel' },
      { keys: ['Esc'], label: 'Close open modal or mobile drawer' },
    ],
  },
  {
    title: 'Mask Refine & History',
    items: [
      { keys: ['Ctrl', 'Z'], label: 'Undo last brush stroke or reset' },
      { keys: ['Ctrl', 'Y'], label: 'Redo undone mask edit (or Ctrl+Shift+Z)' },
      { keys: ['['], label: 'Decrease brush size (-5px, Shift: -10px)' },
      { keys: [']'], label: 'Increase brush size (+5px, Shift: +10px)' },
    ],
  },
  {
    title: 'Viewport & Inspection',
    items: [
      { keys: ['←', '→'], label: 'Nudge Compare slider (when focused)' },
      { keys: ['Ctrl', 'Scroll'], label: 'Zoom in/out smoothly around cursor' },
      { keys: ['Space', 'Drag'], label: 'Pan viewport while zoomed in' },
    ],
  },
];

export function ShortcutsModal({ isOpen, onClose }: ShortcutsModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="shortcuts-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/90 px-5 py-4 dark:border-zinc-800 dark:bg-zinc-950/90">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-xs">
              <Keyboard className="h-4 w-4" />
            </div>
            <div>
              <h2
                id="shortcuts-modal-title"
                className="text-sm font-semibold text-slate-950 dark:text-zinc-50"
              >
                Keyboard Shortcuts
              </h2>
              <p className="font-mono text-[10px] text-slate-500 dark:text-zinc-400">
                Use Cmd instead of Ctrl on macOS
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close keyboard shortcuts"
            className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-200 hover:text-slate-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[75vh] space-y-5 overflow-y-auto p-5">
          {SHORTCUT_GROUPS.map((group) => (
            <div key={group.title}>
              <h3 className="mb-2.5 font-mono text-[11px] font-semibold tracking-wider text-indigo-600 uppercase dark:text-indigo-400">
                {group.title}
              </h3>
              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-slate-50/60 dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-950/60">
                {group.items.map((item) => (
                  <div
                    key={item.label}
                    className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs"
                  >
                    <span className="text-slate-700 dark:text-zinc-300">
                      {item.label}
                    </span>
                    <span className="flex shrink-0 items-center gap-1">
                      {item.keys.map((k, idx) => (
                        <span key={`${k}-${idx}`} className="inline-flex items-center gap-1">
                          {idx > 0 && (
                            <span className="text-[10px] text-slate-400">+</span>
                          )}
                          <kbd className="rounded-md border border-slate-300 bg-white px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-800 shadow-2xs dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200">
                            {k}
                          </kbd>
                        </span>
                      ))}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

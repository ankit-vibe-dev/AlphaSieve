import { Link } from 'react-router-dom';
import { ExternalLink, ShieldCheck } from 'lucide-react';
import { AlphaSieveLogo } from '../brand/AlphaSieveLogo';
import { GitHubIcon } from '../brand/GitHubIcon';

const FOOTER_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'Photo Studio', to: '/studio' },
  { label: 'About Us', to: '/about' },
  { label: 'Contact Us', to: '/contact' },
];

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white transition-colors duration-200 dark:border-zinc-800 dark:bg-zinc-950">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-8 md:flex-row md:items-center">
          {/* Left: Brand + Privacy Badge */}
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <Link
                to="/"
                className="rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              >
                <AlphaSieveLogo size={28} />
              </Link>

              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                <span>100% On-Device • Zero Uploads</span>
              </span>
            </div>

            <p className="max-w-md text-sm text-slate-600 dark:text-zinc-400">
              Pure client-side AI background removal &amp; photo studio powered by
              WebAssembly and HTML5 Canvas.
            </p>
          </div>

          {/* Right: Quick Links + GitHub */}
          <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:gap-6">
            <nav
              aria-label="Footer navigation"
              className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm"
            >
              {FOOTER_LINKS.map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  className="font-medium text-slate-600 transition-colors hover:text-indigo-600 dark:text-zinc-400 dark:hover:text-indigo-400"
                >
                  {link.label}
                </Link>
              ))}
            </nav>

            <a
              href="https://github.com/ankit-vibe-dev"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-100 hover:text-slate-950 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-50"
            >
              <GitHubIcon className="h-3.5 w-3.5" />
              <span>ankit-vibe-dev</span>
              <ExternalLink className="h-3 w-3 opacity-60" />
            </a>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-start justify-between gap-2 border-t border-slate-200/80 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center dark:border-zinc-800/80 dark:text-zinc-500">
          <p>
            &copy; {new Date().getFullYear()} AlphaSieve. Crafted by Ankit •
            Static Client-Side Architecture.
          </p>
          <p className="font-mono">
            LOCAL WASM RUNTIME • NO SERVER • NO TELEMETRY
          </p>
        </div>
      </div>
    </footer>
  );
}

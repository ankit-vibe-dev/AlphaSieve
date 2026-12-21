import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Cpu,
  FileOutput,
  FolderArchive,
  Infinity as InfinityIcon,
  Layers,
  Lock,
  Paintbrush,
  Palette,
  ShieldCheck,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { HeroShowcase } from '../components/home/HeroShowcase';

const PILLARS = [
  {
    icon: Lock,
    badge: 'PRIVACY FIRST',
    title: 'Zero Cloud Uploads',
    description:
      'Every neural pass and canvas composite stays inside your browser RAM. Not a single pixel or metadata byte ever leaves your device.',
  },
  {
    icon: InfinityIcon,
    badge: 'UNRESTRICTED',
    title: 'Unlimited Free Usage',
    description:
      'Process high-resolution portraits, product shots, and graphics with zero credit packs, zero sign-up walls, and zero watermarks.',
  },
  {
    icon: Layers,
    badge: 'STUDIO PIPELINE',
    title: 'Multi-Format Studio Export',
    description:
      'Download lossless transparent PNGs, ultra-lean WebP assets, or crisp studio-backed JPEGs engineered directly on HTML5 Canvas.',
  },
];

const FEATURES = [
  {
    icon: Cpu,
    spec: 'ISNET / WASM',
    title: 'Precision AI Tiers',
    description:
      'Switch effortlessly between rapid preview segmentation and high-precision matting tuned for hair strands, soft edges, and complex contours.',
  },
  {
    icon: Paintbrush,
    spec: 'NON-DESTRUCTIVE',
    title: 'Brush Refinement',
    description:
      'Fine-tune alpha masks after inference using smooth restore and erase brushes with adjustable radius, feathering, and zoom inspection.',
  },
  {
    icon: Sparkles,
    spec: 'LIVE COMPOSITOR',
    title: 'Studio Effects',
    description:
      'Elevate isolated subjects with realistic directional drop shadows, crisp colored sticker outlines, and studio depth polish.',
  },
  {
    icon: Palette,
    spec: 'BACKDROP ENGINE',
    title: 'Custom Studio Backdrops',
    description:
      'Swap transparency checkerboards for calibrated studio solids, editorial gradients, or custom brand colors in one click.',
  },
  {
    icon: FileOutput,
    spec: 'PNG • WEBP • JPG',
    title: 'Multi-Format Quality Control',
    description:
      'Balance visual fidelity and file weight with real-time compression sliders, background flattening, and sharp DPI retention.',
  },
  {
    icon: FolderArchive,
    spec: 'JSZIP ARCHIVE',
    title: 'Batch ZIP Processing',
    description:
      'Drop entire product folders into Batch Mode to remove backgrounds sequentially offline and bundle every cutout into one clean ZIP.',
  },
];

export function HomePage() {
  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
        <div className="bg-studio-dots pointer-events-none absolute inset-0 opacity-60" />
        <div className="pointer-events-none absolute -top-24 right-0 h-96 w-96 rounded-full bg-indigo-500/10 blur-3xl dark:bg-indigo-500/15" />
        <div className="pointer-events-none absolute -bottom-24 left-0 h-80 w-80 rounded-full bg-violet-500/10 blur-3xl dark:bg-violet-500/15" />

        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
          <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-10">
            {/* Left Copy */}
            <div className="lg:col-span-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50/80 px-3.5 py-1 font-mono text-[11px] font-semibold tracking-wider text-indigo-700 uppercase dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-300">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>100% Client-Side • WebAssembly Powered</span>
              </div>

              <h1 className="mt-6 text-4xl font-bold tracking-tight text-slate-950 sm:text-5xl lg:text-[3.25rem] lg:leading-[1.1] dark:text-zinc-50">
                Studio-Grade AI Background Removal.{' '}
                <span className="bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent dark:from-indigo-400 dark:to-violet-400">
                  100% Inside Your Browser.
                </span>
              </h1>

              <p className="mt-6 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg dark:text-zinc-400">
                AlphaSieve executes neural alpha matting and studio compositing
                offline via WebAssembly and HTML5 Canvas. Keep sensitive
                portraits, product prototypes, and client assets strictly on
                your own machine—with zero server uploads or upload queues.
              </p>

              {/* CTAs */}
              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                <Link
                  to="/studio"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-6 py-3.5 text-sm font-semibold text-white shadow-md shadow-indigo-600/20 transition-all hover:from-indigo-500 hover:to-violet-500 hover:shadow-lg hover:shadow-indigo-600/25 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-950"
                >
                  <Wand2 className="h-4 w-4" />
                  <span>Open Photo Studio</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>

                <Link
                  to="/about"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-6 py-3.5 text-sm font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-950 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-zinc-700 dark:hover:bg-zinc-800"
                >
                  <span>How Offline AI Works</span>
                </Link>
              </div>

              {/* Micro Specs */}
              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-slate-200/80 pt-6 font-mono text-xs text-slate-500 dark:border-zinc-800/80 dark:text-zinc-400">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  ZERO CLOUD UPLOADS
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-indigo-500" />
                  NO SIGN-UP REQUIRED
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-violet-500" />
                  PNG • WEBP • JPG • ZIP
                </span>
              </div>
            </div>

            {/* Right Interactive Showcase Card */}
            <div className="lg:col-span-6">
              <HeroShowcase />
            </div>
          </div>
        </div>
      </section>

      {/* Why AlphaSieve? 3-Pillar Privacy & Speed Band */}
      <section className="border-b border-slate-200 bg-slate-50 py-16 sm:py-20 dark:border-zinc-800 dark:bg-zinc-950/60">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <span className="font-mono text-xs font-semibold tracking-wider text-indigo-600 uppercase dark:text-indigo-400">
              Privacy &amp; Speed Architecture
            </span>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl dark:text-zinc-50">
              Why AlphaSieve?
            </h2>
            <p className="mt-3 text-base text-slate-600 dark:text-zinc-400">
              Traditional background removers upload your private files to
              remote GPU farms and meter every export. AlphaSieve brings the
              entire studio directly to your CPU and browser Canvas.
            </p>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <article
                  key={pillar.title}
                  className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition-all hover:border-indigo-300/80 hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-indigo-500/40"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600/10 to-violet-600/10 text-indigo-600 ring-1 ring-indigo-500/20 dark:from-indigo-500/15 dark:to-violet-500/15 dark:text-indigo-400">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[10px] font-medium tracking-wider text-slate-500 uppercase dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400">
                      {pillar.badge}
                    </span>
                  </div>

                  <h3 className="mt-5 text-lg font-semibold text-slate-950 dark:text-zinc-50">
                    {pillar.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-zinc-400">
                    {pillar.description}
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* 6-Card Feature Highlights Grid */}
      <section className="bg-white py-16 sm:py-20 dark:bg-zinc-950">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="max-w-2xl">
              <span className="font-mono text-xs font-semibold tracking-wider text-indigo-600 uppercase dark:text-indigo-400">
                Studio Capabilities
              </span>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl dark:text-zinc-50">
                Complete offline editing &amp; export toolkit
              </h2>
              <p className="mt-3 text-base text-slate-600 dark:text-zinc-400">
                Built cleanly around local inference, live canvas compositing,
                and zero-dependency client packaging.
              </p>
            </div>

            <Link
              to="/studio"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 transition-colors hover:text-indigo-500 dark:text-indigo-400 dark:hover:text-indigo-300"
            >
              <span>Preview Studio Workspace</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <article
                  key={feature.title}
                  className="flex flex-col rounded-2xl border border-slate-200 bg-slate-50/70 p-6 transition-colors hover:border-slate-300 hover:bg-white dark:border-zinc-800 dark:bg-zinc-900/60 dark:hover:border-zinc-700 dark:hover:bg-zinc-900"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-indigo-600 shadow-2xs dark:border-zinc-800 dark:bg-zinc-950 dark:text-indigo-400">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="font-mono text-[11px] font-medium text-slate-500 dark:text-zinc-400">
                      {feature.spec}
                    </span>
                  </div>

                  <h3 className="mt-4 text-base font-semibold text-slate-950 dark:text-zinc-50">
                    {feature.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-zinc-400">
                    {feature.description}
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Bottom Studio CTA Strip */}
      <section className="border-t border-slate-200 bg-slate-50 py-14 dark:border-zinc-800 dark:bg-zinc-950/80">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-8 shadow-sm sm:p-10 dark:border-zinc-800 dark:bg-zinc-900">
            <div className="pointer-events-none absolute -top-16 -right-16 h-64 w-64 rounded-full bg-gradient-to-br from-indigo-500/15 to-violet-500/15 blur-2xl" />
            <div className="relative flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
              <div className="max-w-xl">
                <h2 className="text-2xl font-bold tracking-tight text-slate-950 dark:text-zinc-50">
                  Ready to inspect the offline Studio workspace?
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base dark:text-zinc-400">
                  Explore Single Studio and Batch Mode layouts or dive into the
                  WebAssembly architecture powering AlphaSieve.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <Link
                  to="/studio"
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:from-indigo-500 hover:to-violet-500"
                >
                  <span>Open Studio Shell</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/about"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
                >
                  <span>Architecture &amp; Privacy</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

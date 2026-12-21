import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Cpu,
  Download,
  ExternalLink,
  FileCode2,
  FolderArchive,
  HardDrive,
  Layers,
  Lock,
  Paintbrush,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { GitHubIcon } from '../components/brand/GitHubIcon';

const PIPELINE_STEPS = [
  {
    step: '01',
    icon: HardDrive,
    title: 'Local In-Memory File Read',
    tag: 'BROWSER FILE API',
    description:
      'When you drop a photo into AlphaSieve, the browser reads its raw bytes directly into local RAM as an ArrayBuffer or ImageBitmap. No network request is ever dispatched.',
  },
  {
    step: '02',
    icon: Cpu,
    title: 'WebAssembly Neural Inference',
    tag: '@IMGLY/BACKGROUND-REMOVAL',
    description:
      'The ONNX segmentation model runs locally inside a WebAssembly runtime on your device CPU/GPU threads, predicting a crisp pixel-level foreground alpha matte.',
  },
  {
    step: '03',
    icon: Paintbrush,
    title: 'HTML5 Canvas Alpha Sieving',
    tag: 'HTML5 2D CANVAS',
    description:
      'Your original high-resolution pixels composite against the inferred alpha mask inside an offscreen HTML5 Canvas—enabling brush touchups, shadows, and custom studio backdrops.',
  },
  {
    step: '04',
    icon: Download,
    title: 'Direct Client-Side Export',
    tag: 'CANVAS BLOB / JSZIP',
    description:
      'Finished cutouts encode directly inside the browser to transparent PNG, WebP, or JPEG—or bundle locally via JSZip into a single instant download.',
  },
];

const TECH_STACK = [
  {
    name: 'React',
    role: 'UI Architecture',
    detail: 'Component-driven studio shell and reactive state controls.',
    icon: Layers,
  },
  {
    name: 'TypeScript',
    role: 'Type Safety',
    detail: 'Strict compile-time contracts across canvas, state, and routing.',
    icon: FileCode2,
  },
  {
    name: 'Vite',
    role: 'Static Bundler',
    detail: 'Fast static output configured with relative base paths.',
    icon: Sparkles,
  },
  {
    name: 'Tailwind CSS',
    role: 'Design System',
    detail: 'Crisp Studio Minimal tokens with class-based Light & Dark themes.',
    icon: Layers,
  },
  {
    name: 'WebAssembly',
    role: 'Offline AI Engine',
    detail: 'Near-native local neural background segmentation with @imgly/background-removal.',
    icon: Cpu,
  },
  {
    name: 'HTML5 Canvas',
    role: 'Image Compositor',
    detail: 'Pixel-accurate alpha masking, brush refinement, and studio FX.',
    icon: Paintbrush,
  },
  {
    name: 'JSZip',
    role: 'Batch Packaging',
    detail: 'Client-side ZIP compression for multi-image batch downloads.',
    icon: FolderArchive,
  },
];

export function AboutPage() {
  return (
    <div>
      {/* Privacy Philosophy Header */}
      <section className="border-b border-slate-200 bg-white py-16 sm:py-20 dark:border-zinc-800 dark:bg-zinc-950">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1 font-mono text-[11px] font-semibold tracking-wider text-emerald-700 uppercase dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300">
              <Lock className="h-3.5 w-3.5" />
              <span>Privacy-First Philosophy</span>
            </div>

            <h1 className="mt-5 text-3xl font-bold tracking-tight text-slate-950 sm:text-5xl dark:text-zinc-50">
              Your photos never touch a server.
            </h1>

            <p className="mt-5 text-base leading-relaxed text-slate-600 sm:text-lg dark:text-zinc-400">
              Most online background removers require uploading your personal
              portraits, ID documents, or unreleased product photography to
              cloud servers. AlphaSieve flips that model completely: the AI
              comes to your browser, runs offline inside WebAssembly, and leaves
              zero trace on any external infrastructure.
            </p>

            <div className="mt-8 grid gap-4 sm:grid-cols-3">
              {[
                { label: 'Server Storage', value: '0 Bytes' },
                { label: 'Upload Latency', value: '0 ms' },
                { label: 'Processing Location', value: 'Your Device' },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-zinc-800 dark:bg-zinc-900"
                >
                  <div className="font-mono text-xs text-slate-500 uppercase dark:text-zinc-400">
                    {stat.label}
                  </div>
                  <div className="mt-1 text-xl font-bold text-slate-950 dark:text-zinc-50">
                    {stat.value}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Step-by-Step Local Processing Diagram */}
      <section className="border-b border-slate-200 bg-slate-50 py-16 sm:py-20 dark:border-zinc-800 dark:bg-zinc-950/60">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <span className="font-mono text-xs font-semibold tracking-wider text-indigo-600 uppercase dark:text-indigo-400">
              Under the Hood
            </span>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl dark:text-zinc-50">
              How WebAssembly &amp; HTML5 Canvas work locally
            </h2>
            <p className="mt-3 text-base text-slate-600 dark:text-zinc-400">
              Every cutout flows through a deterministic 4-stage client-side
              pipeline powered by{' '}
              <code className="rounded bg-slate-200/70 px-1.5 py-0.5 font-mono text-xs text-slate-800 dark:bg-zinc-800 dark:text-zinc-200">
                @imgly/background-removal
              </code>{' '}
              and native browser graphics APIs.
            </p>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {PIPELINE_STEPS.map((item, idx) => {
              const Icon = item.icon;
              return (
                <article
                  key={item.step}
                  className="relative flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-zinc-800 dark:bg-zinc-900"
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-xs">
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="font-mono text-xs font-bold text-indigo-600 dark:text-indigo-400">
                      STEP {item.step}
                    </span>
                  </div>

                  <span className="mt-5 inline-block w-fit rounded border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[10px] font-medium text-slate-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400">
                    {item.tag}
                  </span>

                  <h3 className="mt-3 text-base font-semibold text-slate-950 dark:text-zinc-50">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-zinc-400">
                    {item.description}
                  </p>

                  {idx < PIPELINE_STEPS.length - 1 && (
                    <div
                      aria-hidden="true"
                      className="mt-auto hidden pt-4 text-right font-mono text-xs text-slate-400 lg:block dark:text-zinc-600"
                    >
                      &rarr; next stage
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Tech Stack Grid */}
      <section className="border-b border-slate-200 bg-white py-16 sm:py-20 dark:border-zinc-800 dark:bg-zinc-950">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <span className="font-mono text-xs font-semibold tracking-wider text-indigo-600 uppercase dark:text-indigo-400">
              Pure Static Stack
            </span>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl dark:text-zinc-50">
              Built for speed, portability &amp; zero backend
            </h2>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {TECH_STACK.map((tech) => {
              const Icon = tech.icon;
              return (
                <div
                  key={tech.name}
                  className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5 transition-colors hover:border-indigo-300 hover:bg-white dark:border-zinc-800 dark:bg-zinc-900/60 dark:hover:border-indigo-500/40 dark:hover:bg-zinc-900"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-base font-semibold text-slate-950 dark:text-zinc-50">
                      {tech.name}
                    </span>
                    <Icon className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                  </div>
                  <div className="mt-1 font-mono text-[11px] font-medium text-indigo-600 uppercase dark:text-indigo-400">
                    {tech.role}
                  </div>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-zinc-400">
                    {tech.detail}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Creator Spotlight */}
      <section className="bg-slate-50 py-16 sm:py-20 dark:bg-zinc-950/60">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <div className="grid items-center gap-8 p-8 sm:p-10 lg:grid-cols-12">
              <div className="lg:col-span-8">
                <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 font-mono text-[11px] font-semibold text-indigo-700 uppercase dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-300">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>Creator Spotlight</span>
                </div>

                <h2 className="mt-4 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl dark:text-zinc-50">
                  Crafted by Ankit • AI-Built Projects Hub
                </h2>
                <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base dark:text-zinc-400">
                  AlphaSieve is part of Ankit&apos;s collection of focused,
                  privacy-respecting web utilities built with modern AI
                  engineering workflows—proving polished creative tools don&apos;t
                  need invasive servers or subscription paywalls.
                </p>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <a
                    href="https://github.com/ankit-vibe-dev"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-slate-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white"
                  >
                    <GitHubIcon className="h-4 w-4" />
                    <span>Explore ankit-vibe-dev on GitHub</span>
                    <ExternalLink className="h-3.5 w-3.5 opacity-75" />
                  </a>

                  <Link
                    to="/contact"
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
                  >
                    <span>Get in Touch</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-4">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 font-mono text-xs dark:border-zinc-800 dark:bg-zinc-950">
                  <div className="text-slate-400 dark:text-zinc-500">
                    // creator.profile
                  </div>
                  <div className="mt-2 space-y-1.5 text-slate-700 dark:text-zinc-300">
                    <div>
                      <span className="text-indigo-600 dark:text-indigo-400">
                        handle:
                      </span>{' '}
                      @ankit-vibe-dev
                    </div>
                    <div>
                      <span className="text-indigo-600 dark:text-indigo-400">
                        focus:
                      </span>{' '}
                      Client-Side AI &amp; Web Tools
                    </div>
                    <div>
                      <span className="text-indigo-600 dark:text-indigo-400">
                        hosting:
                      </span>{' '}
                      GitHub Pages / Netlify Static
                    </div>
                    <div>
                      <span className="text-indigo-600 dark:text-indigo-400">
                        backend:
                      </span>{' '}
                      none (100% browser)
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

<div align="center">

<img src="./public/favicon.svg" alt="AlphaSieve Logo" width="76" height="76" />

# AlphaSieve

### 100% Offline AI Background Remover & Photo Studio

**Studio-grade neural background removal, mask refinement, compositing, multi-format export, and batch ZIP processing — running entirely inside your browser via WebAssembly & HTML5 Canvas. Zero servers. Zero cloud uploads. Zero API keys.**

<p align="center">
  <img src="https://img.shields.io/badge/React-19.3-61DAFB?style=flat-square&logo=react&logoColor=0f172a" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-7.0-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Vite-8.4-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-4.3-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/WebAssembly-ONNX_Runtime-654FF0?style=flat-square&logo=webassembly&logoColor=white" alt="WebAssembly" />
  <img src="https://img.shields.io/badge/100%25_Client--Side-0_KB_Uploaded-10B981?style=flat-square" alt="100% Client-Side" />
  <img src="https://img.shields.io/badge/Hosting-Static_Only_(No_PWA)-4F46E5?style=flat-square" alt="Static Hosting Ready" />
  <img src="https://img.shields.io/badge/License-AGPL--3.0-slate?style=flat-square" alt="AGPL-3.0 License" />
</p>

</div>

---

## Privacy-First Architecture

Most online background removers require uploading private portraits, unreleased product shots, or client assets to remote GPU servers. **AlphaSieve flips that model completely**:

- **0 KB Uploaded:** When you drop, select, or paste an image, raw bytes are read directly into browser RAM using the native File API and Canvas API.
- **Local WebAssembly Inference:** Segmentation executes directly on your device via [`@imgly/background-removal`](https://github.com/imgly/background-removal-js) and `onnxruntime-web`. On the first run, the open-source ONNX model weights and WASM runtime are cached by the browser for fast subsequent offline runs.
- **Zero Backend, Zero Paid APIs, Zero Tracking:** No server, no database, no `.env` secrets, no sign-up walls, no watermarks, and no PWA/service-worker lock-in — just a pure static web application ready for GitHub Pages and Netlify.

---

## Complete Feature Matrix

### AI Segmentation & Local Telemetry
- **3 Selectable AI Precision Tiers:**
  - **Fast (`isnet_quint8`)** — Lowest memory footprint and rapid local cutouts.
  - **Balanced (`isnet_fp16`)** — Default tier delivering crisp silhouettes with balanced speed.
  - **Ultra Precision (`isnet` FP32)** — Full-precision matting tuned for hair strands, fine fur, and complex edges.
- **Two-Stage Progress Reporting:** Transparent progress overlay separating Stage 1 (local model weight caching) from Stage 2 (on-device WASM segmentation).
- **Large-Image RAM Guard:** Automatically protects browser memory when images exceed `3000px` on the longest side.
- **Live Telemetry Pill:** Reports exact elapsed inference duration, active model precision, `100% On-Device WASM`, and `0 KB Uploaded`, with one-click re-processing across tiers.
- **Graceful Error Recovery:** Readable error states with instant **Retry** and **Retry (Switch to Fast Mode)** actions.

### Interactive Viewport & Pixel Inspector
- **Before / After Split Compare Slider:** Lag-free drag slider (mouse, mobile touch, and `ArrowLeft`/`ArrowRight` keyboard controls) with auto-hiding `Original` / `AlphaSieve Cutout` / `Studio Composition` corner labels.
- **50%–400% Zoom & Pan Pixel Inspector:** Toolbar `-` / `+` buttons, presets (`Fit`, `50%`, `100%`, `200%`, `400%`), cursor-centered `Ctrl + Scroll` zoom, `Space + Drag` pan, crisp pixelated rendering at high zoom (`>= 175%`), **Fit to Screen**, and **Reset View**.
- **Hold to Peek Original:** Press-and-hold eye button to flash the unmodified source photo at any time.
- **Responsive 70/30 Collapsible Workspace:** Full-width desktop Studio with a collapsible inspector sidebar that stacks cleanly on tablet and mobile viewports.

### Precision Mask Editing & Edge Refinement
- **Full-Resolution Erase & Restore Brush:** Paint away stray specks or restore accidentally removed original pixels seamlessly at up to **400% zoom**.
- **Brush Controls:** `Erase`, `Restore`, and `Pan / Hand` tools; **Size (`5px–150px`, `[` / `]` shortcuts)**; **Hardness (`0%–100%`)**; scaled **Live Cursor Ring**; and optional red-tint **Mask Overlay** toggle.
- **25-Step Undo / Redo History:** Compact `Uint8ClampedArray` alpha snapshot stack with `Ctrl+Z` / `Cmd+Z` (Undo), `Ctrl+Y` / `Cmd+Shift+Z` (Redo), and **Reset Mask to AI Default**.
- **Edge Refinement Algorithms:** Debounced **Edge Feather (`0px–10px`)** keeping interiors sharp and **Fringe Cleanup / Mask Shrink (`0px–5px`)** using circular boundary erosion to strip background halos.

### Background Studio, Transforms, Lighting & Presets
- **Unified Full-Resolution Canvas Compositor:** Shared `renderComposition()` pipeline guaranteeing WYSIWYG parity between preview and exported files.
- **5 Backdrop Modes:** **Transparent**, **Solid Color** (12 studio presets + native picker + hex input), **10 Curated Studio Gradients**, **Blurred Original Background** (`0px–40px` blur slider), and **Custom Background Photo Upload** (cover-fit + optional blur).
- **Framing & Transforms:** Aspect ratios (`Original`, `1:1`, `16:9`, `4:5`, `9:16`), **Auto-Trim / Tight Crop**, **Scale (`30%–200%`)**, **Padding (`0%–35%`)**, **Rotate 90° CW/CCW**, **Flip Horizontal / Vertical**, and **Drag-to-Move** subject positioning with **Center Subject**.
- **Visual Effects & Subject-Only Lighting:** **Studio Drop Shadow** (blur, opacity, X/Y offset, color), gap-free **Sticker Outline / Stroke (`1–30px`)**, and subject-only **Brightness**, **Contrast**, **Saturation**, and **Temperature** sliders.
- **5 One-Click Studio Presets:** *Transparent Cutout*, *LinkedIn Headshot*, *E-Commerce White*, *YouTube Sticker*, and *Depth Portrait*.

### Pro Multi-Format Export Suite & Batch Mode
- **6 Export Formats:** **PNG** (lossless alpha), **JPG** & **JPEG** (customizable matte fallback color), **WebP** (alpha + explicit Lossless option), **AVIF** (dynamic browser encoder detection with graceful fallback to WebP), and **BMP** (pure-JS 24-bit BGR / 32-bit BGRA `BITMAPV4HEADER` encoder).
- **5 Quick Quality Tiers + Fine Controls:** **Draft (60%)**, **Web Optimized (75%)**, **High (90%)**, **Studio (95%)**, **Maximum / Lossless (100%)**, plus a `1%–100%` slider and **High-Quality Resampling** toggle.
- **Resolution Resizer:** Presets (`Original`, `4K UHD 3840px`, `2K QHD 2560px`, `Full HD 1920px`, `HD 1080px`, `Web 720px`) plus custom `W × H` inputs with **Aspect Ratio Lock**.
- **Live Output Preview:** Debounced exact dimensions and byte size (e.g. `1200 × 675 px • 966 KB • PNG Lossless`).
- **Quick-Export Actions:**
  - **Download Cutout (No BG)** — always downloads a pure transparent PNG (preserving brush/edge refinements and Auto-Trim) even while previewing a studio background.
  - **Copy to Clipboard** — copies the composed canvas directly to the system clipboard.
  - **Download Alpha Mask (B&W PNG)** — exports the raw grayscale segmentation mask for external tools like Photoshop or Blender.
- **Sequential Batch Mode + ZIP Download:** Drop up to **20 images**, choose AI tier / format / quality, process sequentially one-by-one with cancellation and per-item status badges, open any item in Single Studio, and download everything as `alphasieve-batch-cutouts.zip` via **JSZip**.

### Input Convenience, Theme & UX
- **Multi-Source Input:** Drag & Drop, File Picker (`JPG`, `JPEG`, `PNG`, `WEBP`, `BMP`, `AVIF`), global **`Ctrl+V` / `Cmd+V`** clipboard paste, and **3 locally bundled demo images** (`Portrait`, `Product`, `Pet`) with zero external CORS failures.
- **Crisp Studio Minimal UI:** Class-based Light / Dark mode persisted in `localStorage` (respecting system preference), self-hosted **Inter** & **JetBrains Mono** variable fonts, session-scoped animated **Preloader**, keyboard shortcuts modal (`?`), and toast notifications.

---

## Tech Stack & Folder Architecture

| Layer | Technology |
| --- | --- |
| UI Framework | React 19 + TypeScript 7 |
| Build Tooling | Vite 8 (`base: './'` static relative output) |
| Routing | React Router 7 (`HashRouter` for zero-404 static hosting) |
| Styling & Icons | Tailwind CSS 4 + `lucide-react` + Fontsource Variable Fonts |
| Local AI Runtime | `@imgly/background-removal` + `onnxruntime-web` (WebAssembly) |
| Graphics Pipeline | HTML5 2D Canvas API (masking, compositing, BMP encoding) |
| Batch Archiving | `jszip` (100% client-side ZIP generation) |

```text
AlphaSieve/
├── index.html                        # Static entry with flash-free theme script
├── vite.config.ts                    # base: './' & WASM/ONNX asset settings
├── public/
│   ├── favicon.svg                   # Vector AlphaSieve emblem
│   └── samples/                      # 3 locally bundled studio sample PNGs
│       ├── sample-portrait.png
│       ├── sample-product.png
│       └── sample-pet.png
└── src/
    ├── App.tsx                       # HashRouter & route definitions
    ├── index.css                     # Tailwind v4 tokens, checkerboard & animations
    ├── main.tsx                      # Self-hosted Inter & JetBrains Mono imports
    ├── context/
    │   └── ThemeContext.tsx          # Light/Dark mode state & localStorage sync
    ├── types/
    │   └── studio.ts                 # Shared Studio, Mask, Export & Batch types
    ├── utils/
    │   ├── imageLoader.ts            # Format/size/integrity validation & demos
    │   ├── aiEngine.ts               # @imgly WASM wrapper & progress forwarding
    │   ├── maskProcessor.ts          # Brush, feather, de-fringe, alpha mask & trim
    │   ├── canvasCompositor.ts       # Full-res WYSIWYG studio compositor & presets
    │   └── fileHelpers.ts            # Multi-format export, pure-JS BMP & clipboard
    ├── components/
    │   ├── brand/                    # AlphaSieveLogo & GitHubIcon SVGs
    │   ├── home/                     # Interactive Hero before/after showcase
    │   ├── layout/                   # Preloader, Navbar, Footer & Layout shell
    │   └── studio/                   # UploadZone, ViewportCanvas, BrushToolbar,
    │                                 # StudioSidebar, ProgressOverlay, TelemetryPill,
    │                                 # ExportModal, BatchProcessor & ShortcutsModal
    └── pages/
        ├── HomePage.tsx              # Landing page & feature overview
        ├── StudioPage.tsx            # Single Studio & Batch workspace controller
        ├── AboutPage.tsx             # Privacy philosophy, WASM pipeline & stack
        └── ContactPage.tsx           # Copyable contact cards & mailto draft form
```

---

## Local Development

```bash
# 1. Install dependencies
npm install

# 2. Start local dev server
npm run dev

# 3. Type-check and build pure static production bundle (dist/)
npm run build

# 4. Preview production build locally
npm run preview
```

---

## Static Deployment Guide

AlphaSieve compiles to a pure static `dist/` folder with `base: './'` and `HashRouter` — **no server rewrite rules, no environment variables, and no PWA/service-worker configuration required**.

### Deploy to GitHub Pages
1. Build the static bundle: `npm run build`
2. Publish the contents of `dist/` to the `gh-pages` branch (or via a GitHub Actions workflow uploading `./dist` with `actions/upload-pages-artifact` and `actions/deploy-pages`).
3. Relative paths (`./assets/...`, `./samples/...`) and hash routes (`#/studio`, `#/about`, `#/contact`) work seamlessly on both root domains and repository subpaths (`https://<username>.github.io/<repo>/`).

### Deploy to Netlify
1. Connect your GitHub repository to Netlify (or drag-and-drop the generated `dist/` folder directly in Netlify Drop).
2. Configure build settings:
   - **Build command:** `npm run build`
   - **Publish directory:** `dist`
3. Deploy — zero redirects file or backend functions needed.

> **First-Run Model Note:** Because `@imgly/background-removal` downloads its open-source ONNX/WASM model assets once into browser cache on first inference, visitors need an internet connection for that initial load. Your uploaded photos themselves are **never** transmitted over the network at any point.

---

## How It Was Built with Google Antigravity

AlphaSieve was architected, implemented, verified, and refined across **8 disciplined engineering phases** using **Google Antigravity** (agentic IDE workflow combining parallel file authoring, TypeScript verification, Vite production bundling, and live automated browser testing):

1. **Phase 1 — Foundation & Crisp Studio Minimal Shell:** Static Vite + React + Tailwind scaffold, Light/Dark `ThemeContext`, session-scoped SVG Preloader, responsive glassmorphism Navbar/Footer, and Home, About, Contact & Studio shell pages under `HashRouter`.
2. **Phase 2 — Input Pipeline & Local Sample Demos:** Shared TypeScript contracts, 3 locally bundled studio PNG samples, strict drag-and-drop / file picker / `Ctrl+V` clipboard validation (up to 25 MB), and zero-leak object URL lifecycle management.
3. **Phase 3 — Offline WebAssembly AI Engine & Telemetry:** `@imgly/background-removal` integration with Fast/Balanced/Ultra precision tiers, 3000px RAM safety guard, two-stage progress overlay, elapsed-time Telemetry Pill, and Fast-mode error recovery.
4. **Phase 4 — Interactive Compare Slider & 400% Pixel Inspector:** Smooth mouse/touch/keyboard Before/After split slider, `50%–400%` cursor-centered zoom and pan inspector, Hold to Peek Original, and collapsible 70/30 responsive layout.
5. **Phase 5 — Precision Mask Editing & Edge Refinement:** Full-resolution alpha mask canvas with Erase/Restore brushes, scaled live cursor ring, red-tint Mask Overlay, 25-step Undo/Redo (`Ctrl+Z`/`Ctrl+Y`), Edge Feather, and circular Fringe Cleanup erosion.
6. **Phase 6 — Background Studio, Transforms, Effects & Presets:** Unified WYSIWYG canvas compositor with 5 backdrop modes, Auto-Trim, Drag-to-Move, Rotate/Flip, Drop Shadow, gap-free Sticker Outline, subject-only lighting sliders, and 5 One-Click Studio Presets.
7. **Phase 7 — Multi-Format Export Suite & Batch ZIP Mode:** Client-side `jszip` batch queue, 6 export formats (including a pure-JS 24/32-bit BMP encoder and dynamic AVIF-to-WebP fallback), 5 quality tiers, resolution resizer with aspect lock, live byte-size preview, `Cutout (No BG)`, Clipboard Copy, and B&W Alpha Mask export — plus a module-level progress-forwarding fix for `@imgly`'s memoized `init()` callback.
8. **Phase 8 — Final Polish, Accessibility, Static Audit & Documentation:** Keyboard Shortcuts modal (`?`), Batch ZIP toast feedback, full `URL.createObjectURL` leak audit, multi-viewport (`375px` / `768px` / `1440px`) responsive verification, static constraint audit, and this portfolio-ready `README.md`.

---

## License & Third-Party Notices

Copyright (C) 2026 **Ankit Sadhukhan** (`ankit-vibe-dev`).

AlphaSieve is distributed under the **GNU Affero General Public License v3.0 (AGPL-3.0)** — see the full text in [LICENSE](./LICENSE). This license matches and preserves compatibility with `@imgly/background-removal` (AGPL-3.0).

Key open-source dependencies used by AlphaSieve:
- [`@imgly/background-removal`](https://github.com/imgly/background-removal-js) — **AGPL-3.0**
- `onnxruntime-web` — **MIT**
- `jszip` — **MIT OR GPL-3.0-or-later**
- `react`, `react-dom`, `react-router-dom`, `tailwindcss`, `vite` — **MIT**
- `lucide-react` — **ISC**
- `@fontsource-variable/inter`, `@fontsource-variable/jetbrains-mono` — **OFL-1.1**

---

## Author & Contact

- **Creator:** Ankit
- **GitHub:** [@ankit-vibe-dev](https://github.com/ankit-vibe-dev)
- **Email:** [ankitsadhukhan2013@gmail.com](mailto:ankitsadhukhan2013@gmail.com)

---

<p align="center">
  Built for privacy, speed, and zero-server creative freedom.
</p>

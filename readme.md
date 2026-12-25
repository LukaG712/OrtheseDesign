<div align="center">
  <img width="128" alt="Gosseye Design" src="build/icon.png" />
  <h1 align="center">Gosseye Design</h1>
  <p align="center">
    <strong>The local-first visual design studio for React, Tailwind &amp; AI agents</strong>
    <br />
    Design on an obsidian infinite canvas, install live UI kits &amp; display fonts without rebuilding, and edit real React + Tailwind codebases visually.
    <br />
    <br />
    <a href="https://github.com/LukaG712/OrtheseDesign/releases/latest"><strong>→ Download Gosseye Design</strong></a>
    &nbsp;&nbsp;·&nbsp;&nbsp;
    <a href="https://frontwork-page.vercel.app/"><strong>→ Browse Live UI Kits</strong></a>
    &nbsp;&nbsp;·&nbsp;&nbsp;
    <a href="https://github.com/LukaG712/OrtheseDesign/issues">Report Issue</a>
  </p>

  <p align="center">
    <a href="https://github.com/LukaG712/OrtheseDesign/releases/latest"><img alt="Latest Release" src="https://img.shields.io/github/v/release/LukaG712/OrtheseDesign?style=flat-square&color=3b82f6" /></a>
    <a href="https://github.com/LukaG712/OrtheseDesign/actions/workflows/ci.yml"><img alt="CI Status" src="https://img.shields.io/github/actions/workflow/status/LukaG712/OrtheseDesign/ci.yml?style=flat-square&label=CI" /></a>
    <img alt="Platforms" src="https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Linux-18181b?style=flat-square" />
    <a href="https://frontwork-page.vercel.app/"><img alt="Live UI Kits" src="https://img.shields.io/badge/UI%20Kits-199%20Components-3b82f6?style=flat-square" /></a>
  </p>
</div>

---

# A Local-First, Visual-First Studio for Interfaces & Code

Craft dashboards, landing pages, and interactive prototypes on a dark-mode-only matte-obsidian canvas branded with the Gosseye geometric orbital mark. Preview your live React + Vite + Tailwind app side by side, inspect & patch real source files with AST diffs, and let your own AI models generate or critique frames with animated multi-agent cursors.

Gosseye Design is the designer-focused product in the Gosseye software family, previously branded Orthese; Design was earlier known as Frontwork. The existing Electron install ID, `window.frontwork` preload bridge, `.frontwork-*` file formats, custom URI schemes, and stored-data paths retain their identifiers for compatibility. Design imports explicit `.orthese-project.json` packages containing Design canvases and tokens, Research captures, or Library resource references; it also accepts legacy `.orthese-handoff.json` and `.frontwork.json` files and can continue exporting legacy `.frontwork.json` canvases. These are portable copies, not a live connection or shared storage. The [Workbench collection](https://github.com/LukaG712/workbench) remains the wider project coordinator; Gosseye Hub is an optional doorway, not a requirement to build or use Gosseye Design. The app remains independently useful.

## Why Gosseye Design

- **Dark-Only Obsidian Pro-Tool Canvas.** Multi-page frames, drag-box marquee selection, layer grouping (`Ctrl+G` / `Ctrl+Shift+G`), inline double-click text editing, smart snap guides, borders, CSS gradients, right-click context menus, and 23 commercial-free display fonts inside an obsidian dark-only shell.
- **Live UI Kit Registry - Zero App Rebuilds.** Browse and visually preview community & official `.frontwork-kit.json` libraries in Gosseye Design (or on the [Showcase Website](https://frontwork-page.vercel.app/)) and install them in 1 click without downloading a new installer.
- **Bring Your Own AI Provider.** Connect **OpenRouter**, **OpenAI**, or **Anthropic Claude** using OS-encrypted `safeStorage` keychain storage - no account or cloud proxy required.
- **Real Codebase Live Editing.** Point Gosseye Design at any local React + Vite + Tailwind repo, run your dev server inside a sandboxed loopback preview, click any live DOM element, and apply clean Babel/Tailwind source diffs with 1-click Undo/Revert.
- **Traceable Handoff.** Link a canvas layer to a project-relative source file, symbol, and line; capture a small local source baseline and review later drift without automatic code changes. Export or import a portable `.orthese-project.json` package for manual exchange with Gosseye Research and Library.
- **Built-In Meta Astryx Design System.** Switch across all 7 selectable `@astryxdesign/core` component themes (`Neutral`, `Matcha`, `Butter`, `Chocolate`, `Stone`, `Gothic`, `Y2K`) live on the canvas and export clean React 19 code.
- **Hardened Local-First Security.** Context isolation, strict production CSP, Electron permission/device denials, trusted GitHub CDN manual redirect validation (with 500 MB download cap, SHA-256 + binary magic checks, and `userData/updates` staging), tokenized POSIX `shell: false` dev/install spawning, `realpath` symlink containment, `0600` OS-encrypted secrets, `frontwork-asset://` `nosniff` + `sandbox` headers, and MCP extension + workspace confinement.

## Gosseye Design Direction

Gosseye Design's strategic opportunity is to become a focused, design-first alternative in the AI app-building space, with Lovable as the closest reference point-not a feature-for-feature clone. Build on the visual canvas, AI agents, UI kits, and live React editing to take an idea or canvas into a polished app made of real, editable code in the user's own repository.

Differentiate through design control, local ownership, and a clean handoff to code. Let users bring their preferred backend and deployment instead of recreating an all-in-one cloud platform. This keeps Gosseye Design focused: Base44 emphasizes an integrated platform, Replit a hosted development environment, and Cursor an AI coding environment, while Gosseye Design can connect visual product design directly to a local codebase.

See the [Gosseye Design Ecosystem Strategy](docs/plans/ecosystem-strategy.md) for how the app, design materials, MCP server, agent skill, and optional integrations support its designer workflows. See the [Gosseye family index](https://github.com/LukaG712/workbench/blob/master/software/orthese/README.md) for how Design relates to the independent Research, Hub, and Library apps.

## Marketing Approach

Market Gosseye Design with high-contrast visual hooks, specific user problems, and concise build demonstrations-without relying on gimmicks or implying that generated work is finished software.

1. **Lead with a visual, niche use case.** Show a before-and-after or a working interface appearing live. Choose an identifiable audience, such as solo founders or a specific kind of agency, and keep each demo to one workflow: input, transformation, and a testable result.
2. **Connect speed to an honest outcome.** Show how quickly someone can move from an idea or rough input to a testable prototype. Describe the practical result-such as a prototype ready to review-rather than model names or architecture, and be clear that generated work still needs review and iteration.
3. **Make short-form demos easy to follow.** Open in the first seconds with the result, a live generation, or a clear contrast with the old workflow. Use brisk cuts, side-by-side comparisons, or voice-to-prompt and live-edit sequences, then finish with one concrete next step: try a template, remix an example, or test a workflow.
4. **Avoid false magic and inflated claims.** Don't present a thin mockup as a complete product, promise production reliability for unverified output, or use condescending infomercial framing. Keep the energy high while showing what the tool actually does and where human review is still needed.

## What You Can Do With Gosseye Design

- [x] **Design on a Pro Visual Canvas**
  - [x] Multi-page frames with Desktop, Tablet, and Mobile presets + Flex Auto-Layout
  - [x] Drag-box marquee selection, `Ctrl+G` / `Ctrl+Shift+G` layer grouping, and synchronized multi-layer drag/nudge/delete
  - [x] Double-click inline text editing, border controls, CSS gradient fills, shadows, and opacity
  - [x] Right-click context menu, searchable Layers panel, Undo/Redo history, and `Ctrl+K` Command Palette inside a dark-only workspace
- [x] **Install Live UI Kits & Commercial-Free Display Fonts**
  - [x] **Gosseye Design Studio Kit** (93 BoardUI dashboard, agentic & chart components + 16 semantic tokens)
  - [x] **Gosseye Design Display Type Pack** (23 commercial-free MIT, SIL OFL / Apache 2.0 display fonts + 6 poster tokens)
  - [x] Live interactive **Kit Preview Modal** before installing + offline `.frontwork-kit.json` import/export
  - [x] W3C `.tokens.json` design token import + live color, spacing, and radius tokens
- [x] **Design With AI Agents & MCP**
  - [x] Interactive **Studio Prompt Composer** on Home + `Ctrl+J` AI Canvas Generator
  - [x] **Web Interface Guidelines** AI Design Critique with 1-click Auto-Polish patches
  - [x] Animated multi-agent cursors during canvas choreography
  - [x] Built-in stdio **MCP Server** (`npm run mcp`) + official Agent Skill (`npx skills add LukaG712/OrtheseDesign`)
- [x] **Export & Ship**
  - [x] Export to **React + Tailwind**, **React 19 + Meta Astryx**, **HTML/CSS**, **SVG**, and **2x PNG**
  - [x] Import legacy `.frontwork.json` projects and Research handoffs; export/import versioned `.orthese-project.json` files and duplicate projects
  - [x] **1-Click Background Update & Restart** in Settings

## Getting Started

### Download Gosseye Design

Grab the latest installer from **[GitHub Releases](https://github.com/LukaG712/OrtheseDesign/releases/latest)**:

- **Windows (`x64`)** - `Gosseye Design-*-x64-setup.exe` (NSIS installer with background silent auto-updates)
- **macOS (`arm64` · `x64`)** - `Gosseye Design-*-arm64.dmg` / `Gosseye Design-*-x64.dmg`
- **Linux (`x64`)** - `Gosseye Design-*-x64.AppImage` & `.deb`

### Add the Gosseye Design Agent Skill

```bash
npx skills add LukaG712/OrtheseDesign
```

### Build From Source

Install the project's dependencies with `npm ci`; no external icon-package license key is required. Production dependencies and high-severity dev advisories are clean (`tar@^8.1.8` and scoped `minimatch@^11.0.13` overrides applied; `0 high`/`0 critical`), with `11` moderate advisories remaining in transitive `glob@7` dev packaging chains inside `electron-builder`.

```bash
git clone https://github.com/LukaG712/OrtheseDesign.git
cd OrtheseDesign
git submodule update --init vendor/boardui vendor/beautiful-ui
npm ci
npm run dev
```

### Run the browser edition

```bash
npm run web:dev
```

Open the local address printed by Vite (port `5180`). Visit `/workspace.html` for the focused Paper-inspired canvas workspace preview. `npm run web:build` creates both browser pages in `web-dist/`. The main browser edition keeps projects and workspace data in this browser profile and supports project-package import/export and image uploads; local codebase access, live dev servers, AI providers, MCP, UI-kit installation, and OS-backed secret storage remain desktop features. Browser data is not synced between devices, so export project packages to keep backups.

Run verification:

```bash
npm run typecheck && npm test && npm run build
npm run test:e2e
```

Multi-OS CI (`.github/workflows/ci.yml`) runs `typecheck`, `npm test`, `npm run build`, CommonJS preload verification, and the Playwright Electron visual audit on both `ubuntu-latest` (under `xvfb-run --auto-servernum env ORTHESE_E2E_NO_SANDBOX=1 npm run test:e2e`) and `windows-latest`, uploading visual audit screenshots as artifacts. See the [visual quality and audit guide](docs/plans/design-quality-and-visual-audit.md) for its scope and review limits.

## Live UI Kit Registry

Every kit below (`12` kits, `199` components and fonts) can be previewed on **[frontwork-page.vercel.app](https://frontwork-page.vercel.app/)** or installed in 1 click inside **Gosseye Design → Libraries → Kit Registry**:

| Kit | Category | Contents |
|---|---|---|
| **Gosseye Design Studio Kit** (`BoardUI`) | Dashboard & Agentic | 93 components (Foundations, 50 Base, 19 Agentic Blocks, 19 Charts) · 16 tokens |
| **Beautiful UI** | AI-Native Interfaces | 19 upstream AI-native React primitives (traces, streaming, approvals, diffs) · 6 tokens |
| **shadcn/ui** | Design Systems | 11 upstream shadcn/ui primitives (Radix UI + Tailwind CSS v4) · 6 tokens |
| **Astryx Design System** | Design Systems | 8 Meta Astryx (`@astryxdesign/core`) components across 7 themes · 6 tokens |
| **Radix UI Primitives** | Headless Primitives | 9 WAI-ARIA Radix primitives · 5 tokens |
| **Base UI** | Headless Primitives | 8 accessible `@base-ui/react` primitives · 5 tokens |
| **Magic UI** | Animated & Motion | 7 animated React + Motion components · 5 tokens |
| **Sonner · Vaul · cmdk · NumberFlow** | Micro-Interactions | 5 high-craft interaction primitives · 5 tokens |
| **Gosseye Design Display Type Pack** | Display Typography | 23 commercial-free MIT, SIL OFL / Apache 2.0 display fonts · 6 poster tokens |
| **Obsidian SaaS Pro** | SaaS | 6 high-contrast dark SaaS primitives · 5 tokens |
| **Glass & Commerce** | E-Commerce | 5 storefront & checkout components · 4 tokens |
| **Minimal Editorial** | Editorial | 5 warm paper-and-ink publishing components · 4 tokens |

## Tech Stack

| Layer | Stack |
|---|---|
| **Desktop Shell** | [Electron](https://www.electronjs.org/) · `electron-vite` · `electron-builder` · OS `safeStorage` |
| **Renderer & UI** | [React 19](https://react.dev/) · [TypeScript](https://www.typescriptlang.org/) · [Meta Astryx (`@astryxdesign/core`)](https://astryx.atmeta.com/) |
| **Showcase Website** | [`@ui-sdk/react`](https://ui-sdk.dev/) · React 19 · Vite ([`LukaG712/OrthesePage`](https://github.com/LukaG712/OrthesePage) private submodule at `website/`) |
| **Live Code & AI** | `@babel/parser` · `magic-string` · `tailwind-merge` · `diff` · OpenRouter / OpenAI / Anthropic · stdio MCP |
| **Testing & CI** | [Vitest](https://vitest.dev/) · Testing Library · [Playwright](https://playwright.dev/) Electron audit · GitHub Actions (Windows, Linux & macOS) |

## Repository Layout

| Path | Purpose |
|---|---|
| `src/main/` | Electron main process, security guards, storage, AI client, and code generation. |
| `src/preload/` | Sandboxed CommonJS preload bridges. |
| `src/renderer/` | Studio UI, canvas editor, libraries, settings, and live inspector. |
| `src/mcp/` | Stdio Model Context Protocol server. |
| `kits/` | UI kit registry and `.frontwork-kit.json` packs. |
| `skills/orthese-design/` | Official agent skill. |
| `docs/plans/` | Product and technical plans; start with the [plans index](docs/plans/README.md). |
| `website/` | Showcase website private submodule ([`LukaG712/OrthesePage`](https://github.com/LukaG712/OrthesePage)). |
| `vendor/boardui/`, `vendor/beautiful-ui/` | Vendored UI-source submodules with separate upstream ownership. |
| `.github/workflows/` | Continuous integration and release workflows. |

## Project terms and family context

This repository has no project-level `LICENSE` file, so confirm permission with the project owner before reusing or redistributing its code or content; third-party dependencies and assets retain their own terms. The [Gosseye family index](https://github.com/LukaG712/workbench/blob/master/software/orthese/README.md) describes the independent apps and their boundaries, while the [Workbench software backlog](https://github.com/LukaG712/workbench/blob/master/docs/software-backlog.md) tracks cross-project work.

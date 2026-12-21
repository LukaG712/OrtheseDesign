# Session Log

An append-only handoff for work on this repository. Add the newest entry at the top after each project change; note what changed, how it was checked, and what remains. This log records work history; project plans and options remain the sources of truth for current decisions.

## 2026-12-21 — Five-Repo Audit Merges, CI Fixes, Component Extraction & Website Submodule Sync
- **Cross-Repo Audit Merges**: Reconciled and merged `fix/audit-fixes` across `OrtheseHub` (PR #4, `876af2f`), `OrtheseLibrary` (PR #6, `ff85d46`), `OrtheseResearch` (PR #4, `f24d6e5`), and `OrtheseDesign` (PR #39), preserving all dark-mode-only UI, orbital branding, Linear Craft polish, and security hardening (including `timingSafeEqual` Basic proxy auth, `assertAuthorizedSender`, SSRF checks, trusted redirects, PE/ELF verification, and canonical realpath containment).
- **`OrtheseDesign` CI Fixes**: Moved both `@media (max-width: 850px)` blocks in `src/renderer/src/styles.css` after the Linear Craft UI Polish Layer (before the final `@media (prefers-reduced-motion: reduce)`) to fix the compact-width Playwright visual audit (`.bui-sidebar` sizing and `.ai-starter-chips` hiding), and fixed `FileStorageService.resolveAssetPath` to always canonicalize project directory casing on case-insensitive filesystems (Windows NTFS).
- **Frontwork Showcase Sync (`Frontwork-page` PR #12, `e5c24e5`)**: Synced `frontwork-studio.frontwork-kit.json` (`BoardUI (Orthese Design Studio)` `2.0.0`), `ExternalLibraryRenderer.tsx` (`SonnerDemo` `interactive` gating), `magic-card.tsx`, `tailwind-upstream.css` (`--accent` / `--color-accent`), and case-insensitive `viteVendorPlugin.ts`; added `"typecheck": "tsc --noEmit"` and CI step; updated `website/` submodule pointer to `e5c24e5`.
- **Component Extraction (`refactor/frontwork-restructure`)**: Extracted the current orbital-emblem, manual-first `HomeView` (`src/renderer/src/components/HomeView.tsx`) from `App.tsx` and `CanvasEditorToolbar` (`src/renderer/src/canvas/CanvasEditorToolbar.tsx`) from `CanvasEditor.tsx`.
- **Showcase Repo Rename & Privatization (`OrthesePage`)**: Renamed `LukaG712/Frontwork-page` to `LukaG712/OrthesePage`, made it private, updated `.gitmodules`, `readme.md`, and the `website/` submodule pointer (`415ed3e`), and scoped `.github/workflows/ci.yml` and `.github/workflows/release.yml` to initialize only the public `vendor/boardui` and `vendor/beautiful-ui` submodules.
- **Verification**: Verified typecheck, unit/interaction tests, Electron builds, bundle checks, and Playwright visual audit on both `ubuntu-latest` and `windows-latest` CI.

## 2026-12-14 — Five-Repo Documentation Alignment, Windows Path Containment Fix & Library Agent Skills
- **`OrtheseDesign` PR #37 (`36d30e1`) Verification & Merge**: Fixed Windows 8.3 short-path / symlink relative path divergence in `ChangeSetManager` (`src/main/codegen/changeSetManager.ts`) and MCP workspace containment (`src/mcp/ortheseDesignMcp.ts`), expanded unit tests (`24` files, `93` passed), and merged after Multi-OS CI run `49326080313` passed on both `ubuntu-latest` and `windows-latest`.
- **`OrtheseLibrary` Agent Skills (`a5f44df`, PR #4)**: Reworked, expanded, and bundled all 20 curated `SKILL.md` playbooks (`src/shared/skills.ts`) with topic filtering, safe pure-React Markdown reader modal (`SkillMarkdownView.tsx`), main-process copy/export IPC handlers, and Multi-OS CI verification (`49328943836`).
- **Documentation Sync Across All 5 Repos**: Added `Frontwork-page` [README](https://github.com/LukaG712/Frontwork-page/blob/main/README.md) (`12` kits, `199` components/fonts, dark-only, Pages deploy), updated `OrtheseHub`, `OrtheseResearch`, and `OrtheseLibrary` READMEs with dark-only UI, security boundaries, dependency status, and fixed workbench links, and updated `OrtheseDesign` `readme.md`, `skills/orthese-design/SKILL.md`, `docs/plans/design-quality-and-visual-audit.md`, and `docs/plans/ecosystem-strategy.md`.
- **Verification**: Ran `git diff --check` across all 5 repositories and confirmed Multi-OS CI / Pages builds before merging each PR.

## 2026-12-14 — Security Hardening & Packaging Dependency Remediation Across Orthese Suite
- **Updater & Redirect Hardening (`src/main/updater.ts`, `src/main/index.ts`)**: Enforced trusted GitHub CDN manual redirect checks (max 5 hops), 500 MB download cap, optional SHA-256 verification (including stale cache invalidation), PE/ELF/non-empty binary checks, platform extension verification, and storage under `userData/updates`.
- **Command & Shell Safety (`src/main/security.ts`, `src/shared/ecosystemLibraries.ts`, `src/main/index.ts`)**: Blocked Windows/shell metacharacters (`%^&!()'`), tokenized and spawned dev and install commands with `shell: false` on POSIX, and restricted library/skill installs strictly to curated commands, `transitions-dev` slugs, or plain npm package names.
- **AI & Secrets (`src/main/ai/aiClient.ts`, `src/main/ai/secretStore.ts`)**: Validated custom AI provider `baseUrl` (`https:` or loopback `http:`), blocked credential-bearing URLs and HTTP redirects (`redirect: 'error'`), capped Junie CLI output buffers at 4 MB, and persisted encrypted secrets with `0600` permissions.
- **Path, Asset, Permission & MCP Boundaries (`changeSetManager.ts`, `storage.ts`, `index.ts`, `ortheseDesignMcp.ts`, `server.ts`)**: Added `realpath` symlink containment to `ChangeSetManager`, fixed trailing separator prefix checks in `resolveAssetPath`, denied `setPermissionCheckHandler` / `setDevicePermissionHandler`, added `X-Content-Type-Options: nosniff` + `sandbox` CSP headers on `frontwork-asset://` responses, and restricted MCP `patch_jsx_element` to `.tsx`/`.jsx`/`.ts`/`.js` files (plus `ORTHESE_DESIGN_WORKSPACE_DIR` confinement when configured).
- **Dependencies (`package.json`, `package-lock.json`)**: Applied `tar@^8.1.8` and scoped `minimatch@^11.0.13` overrides to eliminate high-severity advisories (keeping `electron-builder` packaging working).
- **Verification**: Verified via `npm audit` (`0 high`/`0 critical`), `npm run typecheck`, `npm test`, `npm run build`, `npx electron-builder --linux dir --publish never`, and `test:e2e`.

## 2026-12-14 — Dark-Mode-Only Lock Across OrtheseDesign & Showcase Website
- **Enforced Obsidian Dark Only**: Locked Electron `nativeTheme.themeSource = 'dark'`, HTML/CSS root defaults (`data-theme="dark"`, `.dark`, `color-scheme: dark`, `#09090b`), and renderer runtime root attributes to obsidian dark mode.
- **Removed Light/Dark Switchers**: Removed the Command Palette theme toggle (`ws-theme-toggle`), topbar light/dark button, and `Color theme` selector in `SettingsView`, while preserving legacy saved settings compatibility by normalizing any persisted `'light'` or `'system'` theme to `'dark'` and keeping all 7 selectable Meta Astryx themes.
- **Synced Showcase Website**: Updated `website/` submodule to `Frontwork-page` `main` (`9714fcd`) after removing the `/components` catalog theme toggle.
- **Verification**: Verified via `npm run typecheck`, `npm test`, `npm run build`, and Playwright Electron `test:e2e` visual audit.

## 2026-12-14 — Remove tiger mascot, align Orthese orbital branding, polish dark UI, wire E2E CI & prepare v0.2.0

### Changes

- **Orthese Orbital Brand Identity & Mascot Removal:**
  - Deleted all four pink tiger mascot assets (`src/renderer/src/assets/mascot-*.png`) and replaced them with the Orthese geometric orbital mark (`src/renderer/src/components/OrtheseBrandMark.tsx`: `OrtheseBrandMark`, `OrtheseHeroEmblem`, `OrtheseEmptyEmblem`) in Orthese Design's obsidian and electric-blue palette.
  - Regenerated supersampled desktop icons (`build/icon.png`, `build/icon.ico`, `build/icon.icns`) with the obsidian squircle and orbital mark, and replaced the remaining pink/crimson sidebar active highlights and `readme.md` tiger references/badge color.
- **Dark-Mode Visual Polish & Compact Responsiveness (`src/renderer/src/styles.css`):**
  - Defined missing `--ink`, `--surface`, and `--surface-subtle` root/dark tokens and added dark-mode contrast overrides for Home cards, Studio Composer controls/chips, Canvas selected layers, `<select>` fields, zoom controls, and the Preview button.
  - Tightened compact (`<= 850px`) sidebar tab-row spacing and topbar layout so neither clips or overflows horizontally.
- **Visual Audit, Handoff Verification & CI (`e2e/smoke.spec.ts`, `.github/workflows/ci.yml`):**
  - Expanded the Playwright Electron visual audit to capture Home wide/compact screenshots, check compact overflow and sidebar collapse bounds, and verify importing a `.orthese-handoff.json` Research capture end-to-end inside Electron alongside the Canvas audit and MCP check.
  - Wired `npm run test:e2e` (with `xvfb-run` on `ubuntu-latest` and screenshot artifact upload) into `.github/workflows/ci.yml`.
- **Showcase Submodule Sync & v0.2.0 Bump:**
  - Updated the `website/` submodule (`LukaG712/Frontwork-page`) to `7f99e6b` (rebranded to Orthese Design with vector orbital mark and synced `public/kits/`).
  - Bumped `package.json` and `package-lock.json` to `0.2.0` for the first rebranded `Orthese Design` release.

### Verification

- `npm run typecheck`, `npm test` (24 files, 88 tests), `npm run build`, and `xvfb-run -a env ORTHESE_E2E_NO_SANDBOX=1 npm run test:e2e` passed; all four screenshots (`home-wide.png`, `home-compact.png`, `wide.png`, `compact.png`) and `build/icon.png` were visually inspected.
- Cross-repo `OrtheseResearch` `createResearchHandoff` → `OrtheseDesign` `createCanvasFromResearchHandoff` round-trip check passed via `tsx`.
- `npm audit --omit=dev` reported 0 production vulnerabilities (the dev/packaging tree continues to report 12 advisories via `electron-builder` dependencies).

### Handoff

- Merge PR into `main`, push tag `v0.2.0` to publish multi-OS `Orthese Design-0.2.0-*` installers via `.github/workflows/release.yml`, and test the packaged Windows `.exe` installer via `OrtheseHub` and the packaged Research→Design handoff on a Windows host.

## 2026-12-13 — Remove unused licensed icon dependency

### Changes

- Removed `@central-icons-react/round-outlined-radius-2-stroke-2` from the manifest and lockfile; no source imports referenced it.
- Updated the source-build instructions to remove the obsolete `CENTRAL_LICENSE_KEY` prerequisite.

### Verification

- `npm ci` completed without a license key; `npm run typecheck`, all 88 tests across 24 files, `npm run build`, and `git diff --check` passed.
- The Electron screenshot audit was not run because this headless host has no `DISPLAY` and no `xvfb-run`.
- npm reported 12 dependency advisories and four install scripts not covered by the existing `allowScripts` policy; these are separate follow-ups.

### Handoff

- Run `npm run test:e2e` on a display-capable host, then review the screenshots and validate the designer workflow. Dependency installation no longer requires `CENTRAL_LICENSE_KEY`.

## 2026-12-13 — Clarify source reuse and family documentation

### Changes

- Updated the project README to state that this repository has no project-level `LICENSE` file and that reuse permission must be confirmed with the project owner.
- Linked the Orthese family index and Workbench software backlog from the product README.

### Verification

- Checked the README's local family-index link and ran `git diff --check` in Design and Workbench.
- Automated tests were not applicable because this was documentation-only work.

### Handoff

- Keep third-party asset and dependency terms separate from project-level reuse permission; add a project license only after an owner decision.

## 2026-12-13 — Add a local visual-quality audit foundation

### Changes

- Documented visual guardrails for workspace themes, canvas layout, tokens, accessibility, and third-party materials.
- Expanded the Playwright Electron E2E flow to capture wide and compact screenshots, check layout and browser errors, block remote page requests, isolate app data, and exercise the stdio MCP `list_projects` tool.
- Declared Playwright as a direct dev dependency and added visual-audit guidance to the Orthese Design agent skill.

### Verification

- Updated `package.json` and `package-lock.json` with `npm install --package-lock-only`; no dependencies or lifecycle scripts were run.
- `node --check` passed for the audit and main-process files; the URL allowlist cases, package/lock consistency, documentation targets, and `git diff --check` passed.
- npm reported 12 dependency advisories (11 moderate, 1 high) during lockfile generation; no dependency remediation was attempted.
- Automated tests and the visual audit were not run because this checkout has no `node_modules`; the previous dependency installation stopped at the licensed icon package's authorized `CENTRAL_LICENSE_KEY` check.

### Handoff

- Run `npm run test:e2e` after dependencies are installed with the authorized key, then inspect both screenshots and validate the designer workflow with real designers. This audit is only a regression baseline, not a completed readiness gate.

## 2026-12-13 — Keep canvas controls within compact workspaces

### Changes

- Made the floating canvas dock wrap within the available stage width and removed the optional AI prompt's fixed minimum width so neither control covers the Layers or Inspector panels on compact windows.
- Extended the Electron smoke test to check both controls remain inside the canvas stage at a compact viewport.

### Verification

- `git diff --check` passed.
- The Electron smoke test was not run because `npm ci` stopped at an icon-package install script requiring an authorized `CENTRAL_LICENSE_KEY`.

### Handoff

- Run `npm run test:e2e` once the authorized key is available. This targeted layout correction does not complete the broader product-quality baseline or substitute for designer validation.

## 2026-12-12 — Rebrand Frontwork as Orthese Design

### Changes

- Rebranded local product documentation, package metadata, MCP identity, UI copy, installer names, and app-specific planning as Orthese Design; the MCP implementation and bundled skill now use Orthese Design filenames and names.
- Updated release and kit-registry references to `LukaG712/OrtheseDesign`, while keeping the legacy GitHub release URL accepted as a safe redirect.
- Preserved compatibility-sensitive identifiers for existing installs and projects: the Electron app ID and `window.frontwork` bridge, `.frontwork-*` file formats, custom URI scheme, storage paths, kit IDs, and copied Vite source marker.

### Verification

- `npm run typecheck` passed; `npm test` passed all 83 tests across 23 files; `npm run build` passed.
- `git diff --check` passed. Tests emitted non-fatal jsdom canvas, chart-size, and focusability warnings; the build emitted removable dependency-comment warnings from Zod.

### Handoff

- Confirmed `LukaG712/OrtheseDesign` is the canonical upstream repository and aligned its local remote and Workbench submodule metadata. The separate Frontwork Showcase site remains at its existing address.
- Changes are uncommitted; review and commit the app repository and Workbench submodule/path updates independently.

## 2026-12-09 — Document Frontwork marketing approach

### Changes

- Added a four-part marketing approach to the Frontwork overview, covering visual niche demos, honest outcome-led speed messaging, short-form content, and safeguards against gimmicky or misleading claims.

### Verification

- `git diff --check` passed.
- Automated tests were not run because this was a documentation-only change.

## 2026-12-09 — Document Frontwork product direction

### Changes

- Added a product-direction section to the Frontwork overview, identifying a design-first, local-first app-building focus and its differentiation from Lovable, Base44, Replit, and Cursor.

### Verification

- `git diff --check` passed.
- Automated tests were not run because this was a documentation-only change.

## 2026-12-07 — Upstream UI Library Reuse (BoardUI Submodule + All 18 React UI & Motion Libraries)

### Changes

- **Zero-Remake Upstream BoardUI Integration (`vendor/boardui` + `StudioElementRenderer.tsx`):**
  - Mounted [`BoardUI/boardui`](https://github.com/BoardUI/boardui) (MIT) and [`slev12397/beautiful-ui`](https://github.com/slev12397/beautiful-ui) (MIT) as git submodules under `vendor/` in both `Frontwork` and `Frontwork-page` (with `submodules: true` in CI/release/Pages workflows).
  - Replaced ~1,700 lines of hand-remade base primitives in `StudioElementRenderer.tsx` with direct rendering of genuine upstream `BoardUI/boardui` components (`FREE_COMPONENT_PREVIEWS`, `Button`, `NumberField`) + Tailwind v4 (`@tailwindcss/vite`) and Next.js Vite shims (`src/renderer/src/shims/`).
- **Direct npm & Official shadcn CLI Reuse (`ExternalLibraryRenderer.tsx` + `kits/`):**
  - Installed and wired `@base-ui/react`, `@radix-ui/react-*` / `radix-ui`, `cmdk`, `@number-flow/react`, `sonner`, `vaul`, `@astryxdesign/core`, plus official `npx shadcn add` components for **shadcn/ui** and **Magic UI**.
  - Added installable `.frontwork-kit.json` packs (`astryx-design-system`, `shadcn-ui`, `beautiful-ui`, `magic-ui`, `radix-ui`, `base-ui`, `emil-and-primitives`) to `kits/registry.json` and synced them to `Frontwork-page/public/kits/`.
- **All 18 Libraries Directory & 1-Click Project Installer (`src/shared/ecosystemLibraries.ts` + `WorkspaceViews.tsx` + `src/main/index.ts`):**
  - Added the **Upstream Libraries (18)** tab covering all 18 requested libraries (including remote shadcn registries **21st.dev**, **Aceternity UI**, **Rare UI**, **Transitions.dev**, **Bencho**, **Superdesign**, and **Emil Kowalski** skills) with allowlisted `kits:install-in-project` CLI execution, 1-click command copy, kit preview, and docs links.

### Verification

- `Frontwork`: `npm run typecheck`, `npm test`, and `npm run build`.
- `Frontwork-page`: `npx tsc --noEmit` and `npm run build`.

### Handoff

- Changes are verified locally across `Frontwork` and `Frontwork-page`; commit and push when ready.

## 2026-12-07 — Frontwork v0.1.6: `@ui-sdk/react` Showcase Website, Web Interface Guidelines AI Critique & Agent Skill

### Changes

- **Interactive Showcase Website (`website/` + `.github/workflows/pages.yml`):**
  - Built a standalone obsidian showcase site on **`@ui-sdk/react`** (`Tabs`, `TabsList`, `TabsTab`, `TabsIndicator`, `SegmentedControl`, `SegmentedControlItem`, `SegmentedControlIndicator`) + React 19 + Vite.
  - Dynamically loads `kits/registry.json` and every `.frontwork-kit.json` pack (Frontwork Studio Kit's 93 components, Frontwork Display Type Pack's 12 commercial-free display fonts, Obsidian SaaS, Glass & Commerce, Minimal Editorial) with live visual component previews, color token swatches, search, category filters, and 1-click `.frontwork-kit.json` download.
  - Added `.github/workflows/pages.yml` for automatic GitHub Pages deployment on push to `main`.
- **Vercel Labs Ecosystem Integrations:**
  - Upgraded `critiqueFrameWithAi` in `src/main/ai/aiClient.ts` with **Web Interface Guidelines** accessibility, contrast (4.5:1), 8px rhythm, and target-size rules.
  - Added official `vercel-labs/skills`-compatible **Frontwork Agent Skill** at `skills/frontwork/SKILL.md` (`npx skills add LukaG712/Frontwork`).
- **Version:** Bumped `package.json` to `0.1.6`.

### Verification

- `website/`: `npx tsc --noEmit && npm run build` (built in 2.81s).
- Root app: `npm run typecheck && npm test`.

### Handoff

- Open PR #22 for `v0.1.6-website-and-vercel-labs` into `main`. Enable GitHub Pages (Source: GitHub Actions) in repo Settings to publish the live site.

## 2026-12-07 — Frontwork v0.1.5: 2x Faster macOS Builds & Interactive Kit Preview Modal

### Changes

- **2x Faster macOS Release Packaging (`electron-builder.yml`):** Removed duplicate macOS `.zip` targets (`arm64` + `x64`), keeping `.dmg` (`arm64` + `x64`) so macOS packaging runs roughly twice as fast.
- **Interactive Kit Preview Modal (`KitPreviewModal.tsx` + `WorkspaceViews.tsx` + `styles.css`):** Added a **Preview** button on every card in **Libraries → Live UI Kit Registry** that fetches and visually renders every component and color token swatch (with search, category pills, and auto-loaded display fonts) before installing.
- **Version:** Bumped `package.json` to `0.1.5`.

### Verification

- `npm run typecheck`, `npm test`, and `npm run build`.

### Handoff

- Open PR #21 for `v0.1.5-fast-mac-and-kit-preview` into `main`. Once `LukaG712/Frontwork-page` is public/attached, add it as a submodule and build the `@ui-sdk/react` showcase website there.

## 2026-12-07 — Frontwork v0.1.4: Desktop Security Hardening, Self-Made Studio Composer & 1-Click Background Update & Restart

### Changes

- **Desktop Security Hardening (`src/main/security.ts` + `src/main/index.ts`):**
  - Enforced strict production Content-Security-Policy (`PRODUCTION_CSP`), denied all unnecessary OS permissions via `setPermissionRequestHandler`, and added `setWindowOpenHandler(() => ({ action: 'deny' }))` + `will-navigate` origin guards.
  - Hardened all `storage:*` IPC handlers with `isSafeProjectId` path-traversal rejection, `development-server:start` with `isSafeDevCommand` shell-metacharacter blocking, and `updates:*` / `kits:*` fetches with strict hostname/path URL validation, 10s timeouts, and 5 MB payload limits (+ unit tests in `src/main/security.test.ts`).
  - Added a **Security & Sandbox** verification status card in `SettingsView.tsx`.
- **Self-Made Frontwork Studio Composer (`src/renderer/src/components/StudioComposer.tsx`):**
  - Replaced the static Home Launchpad prompt stub with a real multiline obsidian Studio Composer featuring quick-start prompt chips, AI provider/model selector pill, live Astryx UI toggle, Strict Sandbox indicator, and `Enter ↵` launch that pre-fills `AiPromptBar` on the Canvas.
- **1-Click Background Update & Restart (`updates:download-and-restart`):**
  - Extended `updates:check` to match the user's OS/arch installer asset from GitHub Releases and added `updates:download-and-restart` + live `updates:progress` streaming so clicking **Update & Restart** downloads the installer in the background, launches a silent upgrade (`/S` on Windows NSIS, executable launch on Linux, `.dmg` open on macOS), and quits cleanly.
- **Version:** Bumped `package.json` to `0.1.4`.

### Verification

- `npm run typecheck`, `npm test`, and `npm run build`.

### Handoff

- Open PR #20 for `v0.1.4-security-and-studio-composer` into `main`; once merged, tag `v0.1.4`.

## 2026-12-07 — Frontwork v0.1.3: Pro Libraries Studio Redesign & Auto-Loaded Kit Registry

### Changes

- **Upgraded Libraries View (`WorkspaceViews.tsx` + `styles.css`):**
  - Added a crisp **Libraries section tab bar** (`All Libraries`, `Kit Registry`, `My Library`, `Meta Astryx`, `Frontwork UI Kit`, `Tokens & AI`) with live item counts so users can jump straight to any library without endless scrolling.
  - Redesigned **Live UI Kit Registry** into a responsive 2-column obsidian card grid (`.kit-registry-grid` / `.kit-registry-card`) with a highlighted `Flagship` card style for **BoardKit Pro**, top accent hairlines, version badges, metadata pills, and right-aligned install buttons — and auto-loads GitHub Kits on open.
  - Added a **Search bar** and **dynamic category filter pills** to **Saved & Installed Components** (essential for navigating 93+ BoardKit Pro components), plus rich text/surface previews for rectangle components.
  - Unified header action buttons (`Import kit`, `Export kit`, `Import W3C .tokens.json`) to a crisp `32px` studio height.
- **Version:** Bumped `package.json` to `0.1.3`.

### Verification

- `npm run typecheck`, `npm test`, and `npm run build`.

### Handoff

- Open PR #16 for `v0.1.3-libraries-ui-upgrade` into `main`.

## 2026-12-07 — Frontwork v0.1.2: 2x Faster Windows Packaging & Multi-Layer Canvas Polish

### Changes

- **Much Faster Release Builds (Especially Windows):** Installed `electron-builder@^26.18.0` directly in `devDependencies` (removing the ~70s `npx --yes` fresh download on every CI run), set `compression: store` and `nsis.differentialPackage: false` in `electron-builder.yml` to skip slow single-threaded LZMA compression & `.blockmap` hashing.
- **Multi-Layer & Group UX Polish:**
  - Arrow keys (`Arrow` / `Shift+Arrow`) now nudge all unlocked multi-selected or grouped layers together.
  - `Delete` / `Backspace` now deletes all selected layers when multi-selecting or selecting a group.
  - Right-click `CanvasContextMenu` now preserves multi-selection and includes **Group layers (`Ctrl+G`)** and **Ungroup layers (`Ctrl+Shift+G`)**.
  - Added a subtle `⊞` group badge next to grouped layers in `LayersPanel.tsx`.
  - Added a crisp obsidian floating **Canvas Toast** (`.canvas-toast`) for immediate shortcut/action feedback (`Grouped N layers`, `Ungrouped layers`, `Copied`, `Duplicated`, `Deleted`).
- **Dynamic UI Kit Packs (`.frontwork-kit.json`) & Live GitHub Kit Registry:**
  - Created portable pack schema & normalizer in `src/shared/kitPack.ts` (+ unit tests `src/shared/kitPack.test.ts`).
  - Added `kits:fetch-registry` and `kits:fetch-pack` IPC handlers in `src/main/index.ts`, exposed `window.frontwork.kits` in preload, and added **Import `.frontwork-kit.json`**, **Export my kit**, and **Browse GitHub Kits** (1-click install) in `LibrariesView` (`WorkspaceViews.tsx` + `App.tsx`).
  - Published live `kits/registry.json` and 3 starter packs (`obsidian-saas`, `glass-commerce`, `minimal-editorial`) in `kits/` — future UI libraries can be added to `kits/` on GitHub and installed immediately without releasing a new app version.
- **Tests & Version:** Added unit test coverage for the in-app Software Updates checker in `SettingsView.test.tsx` and kit packs in `src/shared/kitPack.test.ts`; bumped `package.json` to `0.1.2`.

### Verification

- `npm run typecheck`, `npm test`, and `npm run build`.

### Handoff

- Open PR for `v0.1.2-fast-builds-and-polish` into `main`; once merged, tag `v0.1.2` to verify the faster Windows build time.

## 2026-12-07 — Frontwork v0.1.1: Custom App Icon, Marquee Selection & Grouping, Update Checker, Code Splitting & Headless CI

### Changes

- **Custom Frontwork Obsidian App Icons:** Generated supersampled matte obsidian squircle icons (`build/icon.png` 512×512, `build/icon.ico` multi-size 16–256, `build/icon.icns` 256/512) and wired `BrowserWindow` icon in `src/main/index.ts` so desktop builds and taskbars show the custom Frontwork brand icon.
- **Drag-Box Marquee Multi-Selection & Layer Grouping (`Ctrl+G` / `Ctrl+Shift+G`):** Added `groupId` to `CanvasElement` in `src/shared/schema.ts`, drag-box marquee selection (`.canvas-marquee-box`) on empty canvas frame space, group-aware selection & synchronized multi-layer dragging, and `Group` / `Ungroup` buttons in `.align-toolbar`.
- **In-App GitHub Releases Update Checker:** Added `updates:check` and `updates:open-release` IPC handlers in `src/main/index.ts`, exposed `window.frontwork.updates` in `src/preload/index.ts` and `vite-env.d.ts`, and added the **Software Updates** card in `SettingsView.tsx`.
- **Dead Code Cleanup & Renderer Code-Splitting:** Removed the unused legacy `SettingsView` from `WorkspaceViews.tsx` (and cleaned unused imports) and lazy-loaded `ExportModal` and `DiffReviewModal` via `React.lazy` + `<Suspense>` in `CanvasEditor.tsx`.
- **Headless Electron Smoke & Preload CI Verification:** Added CommonJS preload verification (`out/preload/index.cjs` & `previewPreload.cjs`) and headless `xvfb-run` Electron startup smoke check to `.github/workflows/ci.yml`.
- **Version:** Bumped `package.json` to `0.1.1`.

### Verification

- `npm run typecheck`, `npm test`, and `npm run build`.

### Handoff

- Open PR for `v0.1.1-polish-and-icons` into `main`; once merged, tag `v0.1.1` to publish installers.

## 2026-12-07 — Frontwork v0.1.0 (Fresh Release): Inline Editing, Context Menu, SVG/PNG Export, Project Clone/Import & Fast CI

### Changes

- **2–3x Faster Releases:** Streamlined `electron-builder.yml` Windows target to `nsis` (`x64`, `compression: normal`) and added `actions/cache@v4` for Electron + `electron-builder` caches plus Windows Defender workspace exclusions on `windows-latest` in `.github/workflows/release.yml`.
- **Inline Canvas Editing & Richer Styling:** Added double-click inline text editing for `text` and `button` layers on the canvas, plus **Border width/color** and **CSS Gradient fill** controls in `InspectorPanel.tsx` and live Canvas/Preview rendering.
- **Right-Click Context Menu & Layer Search:** Created `CanvasContextMenu.tsx` (Duplicate, Copy, Layer Order, Lock, Hide, Ask AI, Save to Library, Delete) and added a layer filter input to `LayersPanel.tsx`.
- **SVG/PNG Export & Project Clone/Import:** Added `exportFrameToSvg` + SVG / 2x PNG download in `ExportModal.tsx`, and **Duplicate project** + **Import `.frontwork.json`** in `ProjectsView` & `App.tsx`.
- **Documentation & Version Reset:** Refreshed `readme.md` for Frontwork `0.1.0` and reset `package.json` version to `0.1.0` per user request to restart release numbering.

### Verification

- `npm run typecheck`, `npm test`, and `npm run build`.

### Handoff

- Open PR for `v1.0-release-milestone`, merge to `main`, clean up old GitHub Releases/tags if requested, and tag `v0.1.0`.

## 2026-12-07 — Frontwork v0.9.0: Categorized Pro Settings Suite & Antigravity Obsidian UI

### Changes

- **Antigravity-Inspired Obsidian Studio UI:** Redesigned dark mode into a true-black stage (`#09090b`) with matte obsidian panels (`#111114`), elevated cards (`#16161a`), crisp `1px` hairlines, and electric-blue (`#3b82f6`) primary accents (now the default theme, with a 1-click Light/Dark toggle in the topbar). Added a `+ New Canvas Project` pill and live **Projects** quick-jump list with relative timestamps (`now`, `5m`, `2d`) in the sidebar, plus an Antigravity-style Home Launchpad composer.
- Extended `WorkspaceSettings` in `src/shared/schema.ts` with `uiDensity` (`comfortable` / `compact`), `defaultSidebarCollapsed`, `canvas` (`showGrid`, `snapToGrid`, `gridSize`, `defaultZoom`, `autosaveDelayMs`, `defaultFramePreset`), `exportDefaults` (`defaultFormat`, `defaultDevCommand`), and `assistant.defaultUseAstryx`.
- Created dedicated `src/renderer/src/components/SettingsView.tsx` (+ unit tests `SettingsView.test.tsx`) organized into 5 pro studio tabs: **General**, **Canvas & Editor**, **AI & Agents**, **Export & Dev**, and **Shortcuts & Data** (including searchable keyboard shortcuts table, Export/Import settings JSON excluding keychain secrets, and Reset to defaults).
- Wired every setting directly into live behavior across `App.tsx`, `CanvasEditor.tsx`, `ExportModal.tsx`, `AiPromptBar.tsx`, and `styles.css` (`data-density="compact"`).
- Bumped `package.json` to `0.9.0`.

### Verification

- `npm run typecheck`, `npm test`, and `npm run build`.

### Handoff

- Open PR for `v0.9-pro-settings`, merge to `main`, and tag `v0.9.0` for multi-OS release installers.

## 2026-12-07 — Frontwork v0.8.0: Live Astryx Rendering, Page Templates, Pro Canvas Ergonomics & Smarter AI Studio

### Changes

- **Live Astryx Rendering & Inspector Controls:** Added `AstryxElementRenderer.tsx` to render real `@astryxdesign/core` components (`Button`, `Badge`, `Banner`, `Card`, `TextInput`, `Switch`, `Avatar`, `Text`) directly inside Canvas edit mode and Design Preview so switching any of the 7 Astryx themes updates canvas components live. Added **Astryx component** and **Astryx variant** controls to `InspectorPanel.tsx`.
- **Astryx Page Templates:** Added 4 full-section Astryx templates (`SaaS Dashboard`, `Settings & Preferences`, `3-Tier Pricing`, `Auth Sign-In`) to `astryxCatalog.ts`, **Libraries**, and **Command Palette (`Ctrl+K`)**, inserting onto the canvas as a single undo step with multiplayer AI agent cursor choreography.
- **Pro Canvas Ergonomics:** Added `Ctrl+C`/`Ctrl+V` copy-paste, `Shift+1` Zoom-to-Fit + toolbar Fit button, toggleable dot grid (`Grid`), 8px snap-to-grid (`8px`), and `[`/`]` keyboard layer reordering in `CanvasEditor.tsx`.
- **Smarter AI Studio:** Upgraded `generateCanvasWithAi` and `AiPromptBar.tsx` with **New frame** vs **Refine current frame** in-place mode, **Astryx UI** generation toggle, and recent prompt history chips.
- Bumped `package.json` to `0.8.0`.

### Verification

- `npm run typecheck`, `npm test`, and `npm run build`.

### Handoff

- Open PR #10 for `v0.8-studio-expansion`, review, merge to `main`, and tag `v0.8.0` for multi-OS release installers.

## 2026-12-07 — Frontwork v0.7.0: Meta Astryx Design System Integration

### Changes

- Installed `@astryxdesign/core`, all 7 official Astryx themes (`neutral`, `matcha`, `butter`, `chocolate`, `stone`, `gothic`, `y2k`), and `@stylexjs/stylex`.
- Wrapped Frontwork in `@astryxdesign/core/theme`'s `<Theme>` provider (`src/renderer/src/App.tsx`, `src/renderer/src/astryxThemes.ts`), imported Astryx core + theme stylesheets in `src/renderer/src/main.tsx`, and added live `@astryxdesign/core` `<Badge>` and `<Button>` components across the studio topbar, Settings, and Libraries.
- Created `src/shared/astryxCatalog.ts` with all 7 official Astryx themes and 16 categorized `@astryxdesign/core` component primitives.
- Added the **Astryx Design System (Meta · MIT)** section in **Libraries** (7-theme live switcher, one-click Astryx theme token import, categorized Astryx component kit) and **Settings → Appearance** (Astryx theme selector + live component preview), plus **Command Palette (`Ctrl+K`)** commands for switching Astryx themes and inserting Astryx components.
- Added **Astryx React (`@astryxdesign/core`)** export target (`exportFrameToAstryxReact` + `ExportModal` tab) generating clean React 19 code with `<Theme>` and `@astryxdesign/core/*` imports.
- Bumped `package.json` to `0.7.0`.

### Verification

- `npm run typecheck`, `npm test`, and `npm run build`.

### Handoff

- Open PR for `v0.7-astryx-integration`, merge to `main`, and tag `v0.7.0` for multi-OS release installers.

## 2026-12-07 — Frontwork v0.6.0: Pro-Tool Studio UI/UX, Multi-Provider AI & Multiplayer Agent Cursors

### Changes

- **Pro-Tool Studio UI/UX:** Added collapsible icon-rail sidebar (`Ctrl+\`), compact 48px studio topbar with global `Ctrl+K` Command Palette (`CommandPalette.tsx`), floating glassmorphic bottom canvas tool dock, and a 4-tab Inspector (`Design`, `Layout`, `Interact`, `AI ✦`).
- **Multi-Provider AI Engine & OS-Encrypted Vault:** Added `src/main/ai/secretStore.ts` (Electron `safeStorage` keychain vault) and `src/main/ai/aiClient.ts` supporting **OpenRouter**, **OpenAI**, and **Anthropic Claude** with IPC handlers (`ai:*`) and Settings UI (`WorkspaceViews.tsx`).
- **4 AI Workflows:**
  - **AI Canvas Generator** (`AiPromptBar.tsx`, `Ctrl+J`) generating frames and elements directly onto the canvas in a single undo step.
  - **AI Design Critique & Auto-Polish** in the Inspector `AI ✦` tab with design score, actionable suggestions, and one-click Auto-Polish.
  - **AI Theme & Token Generator** in `LibrariesView` producing Color & Radius tokens.
  - **AI Live Code Assistant** in `LiveElementInspector.tsx` proposing AST-validated JSX/Tailwind diffs staged directly into `DiffReviewModal`.
- **Multiplayer AI Agent Cursors:** Added `agentChoreography.ts` and `AgentCursorLayer.tsx` rendering 4 animated Figma-style AI agent personas (`Layout`, `Typography`, `Interaction`, `Polish`) gliding across the canvas while constructing or polishing elements, respecting `prefers-reduced-motion` and the Settings toggle.
- Bumped `package.json` to `0.6.0`.

### Verification

- `npm run typecheck`, `npm test` (16 test files, 55 tests passing), and `npm run build` (verifying `out/preload/index.cjs` and `out/preload/previewPreload.cjs`).

### Handoff

- Open PR for `v0.6-studio-ai-cursors`, review, merge to `main`, and tag `v0.6.0` to trigger the multi-OS release workflow.

## 2026-12-07 — Fix packaged Electron white screen (CommonJS sandboxed preload + ErrorBoundary)

### Changes

- Configured `electron.vite.config.ts` to emit preload bundles as CommonJS (`out/preload/index.cjs` and `out/preload/previewPreload.cjs`) because Electron's `sandbox: true` preload loader requires CommonJS even when `package.json` sets `"type": "module"`.
- Updated `src/main/index.ts` preload paths to `.cjs` and added `preload-error` / `did-fail-load` logging.
- Guarded `window.frontwork?.platform` in `App.tsx`, wrapped root `<App />` in an `ErrorBoundary` in `src/renderer/src/main.tsx`, and bumped `package.json` to `0.5.1`.

### Verification

- Verified `out/preload/index.cjs` and `out/preload/previewPreload.cjs` emit `require("electron")` CommonJS, and `npm run typecheck`, `npm run build`, and `npm test` all pass.

### Handoff

- Merge PR #7 and tag `v0.5.1` to publish the fixed Windows/macOS/Linux installers.

## 2026-12-06 — Update README documentation to match Frontwork v0.5.0

### Changes

- Rewrote `readme.md` to accurately document all implemented v0.5.0 capabilities (atomic filesystem storage, Figma-style multi-select/align/comments, Framer-style auto-layout/hover effects/multi-stack export, UI Kit & typography/color/scale/W3C tokens, Onlook-style live `<webview>` inspection & AST diff patching, `t3code` MCP server setup, and multi-OS packaging/CI).
- Bumped `package.json` version to `0.5.0`.

### Verification

- Reviewed `readme.md` against all implemented modules, scripts, and workflows.

### Handoff

- Open PR #6 for `docs-update-v0.5`.

## 2026-12-06 — Four-pillar completeness (Figma, Framer, Design Systems, Onlook)

### Changes

- **Figma pillar:** Added Shift+click multi-select with an Align & Distribute toolbar (`src/renderer/src/canvas/alignment.ts` + tests) and pinnable canvas review comments (`CanvasComment` pins with resolve/reopen/delete popovers persisted in `document.json`).
- **Framer pillar:** Added interactive hover effects (`lift`, `glow`, `fade`) in `InspectorPanel`, live CSS transitions in Design Preview, and real Tailwind `transition`/`hover:*` classes in `exportReactTailwind.ts`.
- **Design Systems pillar:** Added reusable Typography tokens (`Display`, `Heading`, `Body`, `Caption`) in `schema.ts` and `InspectorPanel`.
- **Onlook pillar:** Added safe project-scoped `readSourceSnippet` IPC (`ChangeSetManager`, `main/index.ts`, `preload/index.ts`) displaying surrounding JSX source lines directly inside `LiveElementInspector`.

### Verification

- `npm run typecheck`, `npm test`, and `npm run build` executed and verified green.

### Handoff

- Open PR #5 for `pillar-completeness-v0.5`.

## 2026-12-06 — Frontwork UI Kit, MCP Server for t3code, and v0.4.0 release prep

### Changes

- Added curated, categorized built-in UI Kit (`src/shared/uiLibraryCatalog.ts`) with 16 ready-to-use primitives across Buttons, Inputs, Cards, Navigation, Feedback, and Typography, plus category filter tabs and one-click insertion in `LibrariesView`.
- Implemented local stdio MCP server (`src/mcp/frontworkMcp.ts`, `src/mcp/server.ts`, `src/mcp/frontworkMcp.test.ts`, built to `out/main/mcp.js`) exposing `list_projects`, `get_project_canvas`, `list_libraries`, `add_canvas_element`, `export_frame_code`, and `patch_jsx_element` plus MCP resources (`frontwork://workspace`, `frontwork://libraries`).
- Added a copyable **MCP Server (t3code & coding agents)** setup card in `SettingsView`, `bin.frontwork-mcp`, `npm run mcp`, and bumped `package.json` version to `0.4.0`.

### Verification

- `npm run typecheck`, `npm test`, `npm run build`, and live stdio JSON-RPC smoke test against `node out/main/mcp.js` verified green.

### Handoff

- Push `ui-library-and-mcp`, open & merge PR #3, and push `v0.4.0` tag to publish the packaged multi-OS GitHub Release.

## 2026-12-06 — Interactive Live Element Inspector, GitHub Release workflow, and E2E smoke test

### Changes

- Added `LiveWebsiteViewport.tsx` (bridging Electron `<webview>` `ipc-message` element selection with sandboxed `<iframe>` fallback in tests) and `LiveElementInspector.tsx` (editing live Tailwind classes and text and staging diffs directly into `DiffReviewModal`), plus unit test coverage in `LiveElementInspector.test.tsx`.
- Added tag-triggered GitHub Release workflow (`.github/workflows/release.yml`) to build and attach Windows `.exe`, macOS `.dmg`/`.zip`, and Linux `.AppImage`/`.deb` packages on `v*` tags.
- Added Playwright Electron E2E smoke test (`e2e/smoke.spec.ts` + `npm run test:e2e`).

### Verification

- `npm run typecheck`, `npm test`, and `npm run build` verified green.

### Handoff

- Push `live-inspector-and-release`, open PR #2, and tag `v0.4.0` once merged to publish the first packaged GitHub Release.

## 2026-12-06 — Milestone 4: Multi-OS packaging, W3C tokens, multi-stack export, and opt-in assistant

### Changes

- Expanded `electron-builder.yml`, `package.json` (`package:mac`, `package:linux`), and `.github/workflows/ci.yml` to a multi-OS matrix (`windows-latest`, `macos-latest`, `ubuntu-latest`).
- Added W3C Design Tokens (DTCG `.tokens.json`) export and recursive import codec (`src/shared/designTokensCodec.ts` + tests) and wired `.tokens.json` file import directly into `LibrariesView`.
- Added Next.js App Router (`exportFrameToNextJs`) and standalone HTML + CSS (`exportFrameToHtmlCss`) exporters to `src/shared/exportReactTailwind.ts` and exposed them alongside W3C Tokens in `ExportModal.tsx`.
- Added strictly opt-in Assisted Design settings (`SettingsView`, off by default) and a strict proposal validator (`src/shared/assistantProposals.ts` + tests) so any future assistant edits must pass through `DiffReviewModal`.

### Verification

- `npm run typecheck`, `npm test`, and `npm run build` executed and verified green.

### Handoff

- All four milestones of the build plan are implemented on `milestone-1-foundation` and ready for push/PR review.

## 2026-12-06 — Milestone 3: Live React + Vite + Tailwind projects and safe AST code editing

### Changes

- Added live editing shared contracts (`src/shared/liveEditing.ts`) and optional React 19 Vite source-tagging plugin helper (`src/shared/viteSourcePlugin.ts`).
- Implemented surgical Babel AST + `magic-string` + `tailwind-merge` JSX patching (`src/main/codegen/tailwindPatcher.ts` + tests) that merges Tailwind utility classes, edits static text, preserves formatting/comments, and safely refuses dynamic JSX expressions.
- Implemented `ChangeSetManager` (`src/main/codegen/changeSetManager.ts` + tests) with unified diff staging, SHA-256 external-edit conflict protection, atomic apply + revert-last-apply, path-traversal protection, and `src/` file watching.
- Added loopback-only `<webview>` preload inspector (`src/preload/previewPreload.ts`), `will-attach-webview` security guard, dev server log streaming (500-line ring buffer), side-by-side Desktop + Mobile live website viewports, route bar, collapsible Server Console drawer, and `DiffReviewModal` (`src/renderer/src/live/DiffReviewModal.tsx`).

### Verification

- `npm run typecheck`, `npm test`, and `npm run build` executed and verified green.

### Handoff

- First Windows release target (v0.4 scope) is code-complete and verified in CI/unit tests. Ready to push & open PR on `LukaG712/Frontwork`, run `npm run package:win` on Windows, or proceed to Milestone 4.

## 2026-12-06 — Milestone 2: Design system, auto-layout, prototyping, and React + Tailwind export

### Changes

- Extended `src/shared/schema.ts` with responsive frame presets, Flexbox auto-layout (`flex-row`, `flex-col`, `gap`, `padding`, `alignItems`, `justifyContent`), typography (`fontSize`, `fontWeight`, `textAlign`), border radius, shadows, scale tokens (`spacingTokens`, `radiusTokens`), linked token IDs, component instance links, and prototype click links (`linkFrameId`).
- Added deterministic React + Tailwind JSX and Tailwind v4 `@theme` CSS token exporter (`src/shared/exportReactTailwind.ts` + tests) and the interactive `ExportModal` (`src/renderer/src/canvas/ExportModal.tsx`).
- Upgraded `InspectorPanel.tsx`, `CanvasEditor.tsx`, `WorkspaceViews.tsx`, `workspace.ts`, and `App.tsx` with live token propagation (editable color swatches), linked component detach, auto-layout preview reflow, and clickable prototype navigation in Design Preview.

### Verification

- `npm run typecheck`, `npm test`, and `npm run build` executed and verified green.

### Handoff

- Next up per the build plan: Milestone 3 (side-by-side live React + Vite + Tailwind frames, `<webview>` element selection, Babel + Tailwind AST code patcher, diff review modal, and external file watcher).

## 2026-12-06 — Milestone 1: File-backed storage, canvas engine upgrades, and Windows packaging

### Changes

- Added shared v2 schemas with v1→v2 canvas migration (`src/shared/schema.ts`) and atomic filesystem storage (`src/main/storage.ts`) with crash recovery snapshots, scoped image asset imports, and `frontwork-asset://` protocol handling.
- Modularized the canvas editor (`src/renderer/src/canvas/history.ts`, `geometry.ts`, `LayersPanel.tsx`, `InspectorPanel.tsx`) and upgraded `CanvasEditor.tsx` with undo/redo, multi-page support, 8-point resize handles, alignment snap guides, space/middle-mouse pan, `Ctrl+Wheel` zoom, keyboard shortcuts, layer visibility/lock/z-order, and image layers.
- Added Windows packaging configuration (`electron-builder.yml`, `package:win` script) and a Windows GitHub Actions CI workflow (`.github/workflows/ci.yml`).

### Verification

- `npm run typecheck`: passed with 0 errors.
- `npm test`: 5 test files, 24/24 tests passed (including new `storage.test.ts`, `history.test.ts`, and Milestone 1 `CanvasEditor.test.tsx` tests).
- `npm run build`: main, preload, and renderer Electron bundles built cleanly.

### Handoff

- Ready for manual verification on Windows (`npm run package:win`) and pushing/PRing `milestone-1-foundation`.
- Next up per the build plan: Milestone 2 (Flex layout, typography/border/shadow properties, linked tokens & components, prototype links, and React + Tailwind export).

## 2026-12-06 — Start repository session log

### Changes

- Added an append-only handoff for project changes.

### Verification

- Reviewed the entry structure; automated tests were not applicable to this documentation-only change.

### Handoff

- Add new entries at the top after project changes, noting what changed, how it was checked, and what remains.
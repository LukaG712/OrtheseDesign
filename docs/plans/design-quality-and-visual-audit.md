# Design Quality Guardrails and Visual Audit

This guide supports the Orthese Design product-quality priority. The audit makes important layout and runtime regressions easier to catch; it does not decide whether the product feels polished or whether designers would switch to it.

## Guardrails

- Keep manual canvas work first-class; AI assistance stays optional and must not obscure the canvas or take visual decisions away from the user.
- Preserve the distinction between the dark-only workspace shell and the selectable Meta Astryx themes. When working on reusable kit components, prefer the existing token and kit workflows instead of adding one-off styling that bypasses them.
- Keep floating canvas controls inside the canvas stage, not over the Layers or Inspector panels. The compact audit viewport is `800 × 700`; the wide viewport is `1440 × 960`.
- Prevent horizontal overflow at both audited sizes. Keep controls semantically labelled and keyboard focus visible, and follow the neighboring components' interaction patterns.
- Integrate third-party UI only to solve a clear workflow need. Preserve provenance, licensing, compatibility, and the user's ability to inspect and edit generated code.

## Run the visual audit

After installing the project dependencies with `npm ci`, run:

```bash
npm run test:e2e
```

The command builds the desktop app and runs the Electron workflow through Playwright. On headless Linux, run `xvfb-run -a env ORTHESE_E2E_NO_SANDBOX=1 npm run test:e2e`. Multi-OS CI (`.github/workflows/ci.yml`) executes this audit on both `ubuntu-latest` and `windows-latest` and uploads the captured screenshots as workflow artifacts.

The audit:

- Uses an isolated temporary Orthese Design profile and MCP storage, so its project does not enter a normal user's app data.
- Captures four full-page screenshots—`home-wide.png`, `home-compact.png`, `wide.png`, and `compact.png`—under `e2e/artifacts/visual-audit-*/`; these generated artifacts are ignored by Git.
- Verifies dark-mode-only root defaults (`data-theme="dark"`), compact sidebar collapse bounds, the canvas stage, floating dock, optional AI prompt, horizontal overflow, page errors, browser console errors, and failed requests.
- Exercises importing a `.orthese-handoff.json` Research capture end-to-end inside Electron.
- Applies its request allowlist in Electron before the window loads and blocks non-loopback HTTP(S)/WebSocket requests. Packaged local app resources and `localhost`, `127.0.0.1`, and `::1` remain available; an attempted remote request fails the audit.
- Starts the stdio MCP server against isolated storage, initializes it, confirms the project/canvas tools are advertised, and calls the read-only `list_projects` tool.

Use the [Orthese Design agent skill](../../skills/orthese-design/SKILL.md) to connect through MCP. MCP inspection complements the screenshots; it is not a substitute for visually reviewing them.

## Review limits

The audit is a regression baseline, not a visual gold-standard comparison. A passing run does not establish product readiness, replace designer feedback, validate the initial audience hypothesis, or complete the switch-worthy quality bar. Review the captured screenshots after meaningful UI changes and record concrete designer observations separately from founder assessments.
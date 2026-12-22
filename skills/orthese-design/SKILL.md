---
name: orthese-design
description: Drive Orthese Design's local-first visual design studio via MCP, author portable .frontwork-kit.json UI libraries, and export React 19 + Tailwind + Meta Astryx code.
---

# Orthese Design Agent Skill

Use this skill when working with **Orthese Design** (`LukaG712/OrtheseDesign`), a local-first desktop visual design studio and live React + Tailwind + Meta Astryx editor.

## 1. Connecting via MCP
Orthese Design ships a stdio MCP server at `out/main/mcp.js` (`npm run mcp`):
```json
{
  "mcpServers": {
    "orthese-design": {
      "command": "node",
      "args": ["<path-to-orthese-design>/out/main/mcp.js"]
    }
  }
}
```
Available MCP tools:
- `list_projects` - List saved Orthese Design projects and metadata
- `get_project_canvas` - Read a project's pages, frames, layout settings, and elements
- `list_libraries` - Inspect saved/built-in UI kit components and design tokens
- `add_canvas_element` - Insert a component preset or custom element onto a frame and save atomically
- `export_frame_code` - Export a frame to React + Tailwind, Next.js, HTML + CSS, CSS `@theme` tokens, or W3C Design Tokens JSON
- `patch_jsx_element` - AST-patch Tailwind utility classes or static JSX text at a `(filePath, line, column)` (defaults to preview-only `apply: false`; restricted to `.tsx`/`.jsx`/`.ts`/`.js`)

Environment & confinement:
- Set `ORTHESE_DESIGN_STORAGE_DIR` to point the MCP server at a specific workspace profile directory.
- Set `ORTHESE_DESIGN_WORKSPACE_DIR` to confine `patch_jsx_element` strictly via `realpath` containment within a target project directory.

- **JetBrains Junie CLI / Junie Lite**: add the same `mcpServers` block to `~/.junie/mcp/mcp.json` (user scope) or `<project>/.junie/mcp/mcp.json` (project scope), then verify with `/mcp`.

## 2. Authoring `.frontwork-kit.json` UI Libraries (Zero App Rebuild)
New UI libraries live in `kits/*.frontwork-kit.json` and are indexed in `kits/registry.json`.
```json
{
  "format": "frontwork-kit-v1",
  "id": "my-custom-kit",
  "name": "My Custom Kit",
  "description": "Concise description of the kit.",
  "author": "Orthese Design",
  "version": "1.0.0",
  "category": "SaaS",
  "accent": "#3b82f6",
  "tokens": [
    { "name": "Surface Obsidian", "value": "#09090b" }
  ],
  "components": [
    {
      "name": "Primary CTA",
      "type": "button",
      "text": "Get Started →",
      "width": 168,
      "height": 42,
      "color": "#ffffff",
      "background": "#3b82f6",
      "fontSize": 14,
      "fontWeight": "600",
      "fontFamily": "\"Space Grotesk\", sans-serif",
      "borderRadius": 10,
      "category": "My Kit · Base"
    }
  ]
}
```
- Valid `type`: `"text" | "rectangle" | "button" | "image"`.
- Valid `fontWeight`: `"400" | "500" | "600" | "700"`.
- Validate every pack with `npx vitest run src/shared/kitPack.test.ts`.

## 3. Reviewing visual quality

Follow [`docs/plans/design-quality-and-visual-audit.md`](../../docs/plans/design-quality-and-visual-audit.md) for the dark-only workspace/canvas guardrails and local Playwright audit. After installing dependencies with `npm ci`, run `npm run test:e2e` (or `xvfb-run -a env ORTHESE_E2E_NO_SANDBOX=1 npm run test:e2e` on headless Linux), inspect all four captured viewport screenshots (`home-wide.png`, `home-compact.png`, `wide.png`, `compact.png`), verify end-to-end `.orthese-handoff.json` Research import behavior, and use MCP to inspect the relevant canvas or tokens when needed. The MCP check confirms the local stdio tools are available; it does not make a visual judgment or replace designer feedback.

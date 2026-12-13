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
Available MCP tools let you list projects, read canvas documents, add/update frames and layers, and inspect design tokens.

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

Follow [`docs/plans/design-quality-and-visual-audit.md`](../../docs/plans/design-quality-and-visual-audit.md) for the workspace/canvas guardrails and local Playwright audit. After dependencies are installed through the authorized setup path, run `npm run test:e2e`, inspect both generated viewport screenshots, and use MCP to inspect the relevant canvas or tokens when needed. The MCP check confirms the local stdio tools are available; it does not make a visual judgment or replace designer feedback.

# Integrations and Ecosystem

- [ ] Support importing libraries and provide a curated set of high-quality built-in libraries.
- [ ] Explore integrating CLIProxyAPI with Orthese Design.
- [ ] Support MCP servers, plugins, and skills through both bring-your-own integrations and built-in options.
  - [ ] Add Higgsfield's official hosted MCP connector as an optional image and video generation integration; document account authorization, subscription requirements, and credit usage.
  - [ ] Integrate [openai/plugins](https://github.com/openai/plugins) across Orthese Design and Orthese Library:
    - [ ] Package Orthese Design as a Codex plugin bundle (`.codex-plugin/plugin.json`, `.mcp.json`, and `.agents/plugins/marketplace.json`) and add read-only discovery for `~/.codex/skills/`, project `.codex/skills/`, and `.codex-plugin` manifests (no third-party script or hook execution).
    - [ ] Add curated hosted MCP connector presets from `openai/plugins` (e.g., Figma, Vercel, Supabase, Cloudflare, Linear, Notion, PostHog, Sentry, GitHub, Stripe, Canva, Higgsfield) with copyable config snippets, explicit license/account requirements, and zero embedded OAuth secrets.
    - [ ] Bundle curated MIT and Apache-2.0 Agent Skills (~67 skills across `build-web-apps`, `build-web-data-visualization`, `superpowers`, Vercel web/AI subset, HyperFrames/GSAP, Remotion, Supabase, Cloudflare, Notion, PostHog, and Sentry) into Orthese Library's local `SKILL.md` catalog—plus opt-in install presets in Orthese Design that preserve the active skill prompt budget—with full upstream attribution (`THIRD_PARTY_NOTICES.md`, noting `Apache-2.0` `LICENSE.txt` overrides for `cloudflare` and `sentry`).
    - [ ] Keep non-permissive or unlicensed upstream plugins (e.g., `Proprietary` `product-design`/`creative-production`, `LicenseRef-Figma-Developer-Terms` `figma`, `UNLICENSED` `magicpath`, and unlicensed `higgsfield`/`canva`/`stripe`) strictly as external discovery links and MCP endpoint references without copying their `SKILL.md` content.
  - [ ] Integrate [google-labs-code/stitch-skills](https://github.com/google-labs-code/stitch-skills) (Apache-2.0, 16 Agent Skills across `stitch-build`, `stitch-design`, and `stitch-utilities`) across Orthese Design and Orthese Library:
    - [ ] Evaluate and bundle relevant Apache-2.0 `SKILL.md` playbooks (e.g., `react-vite-dashboard`, `react-components`, `shadcn-ui`, `remotion`, `design-md`, `extract-design-md`, `manage-design-system`, `enhance-prompt`, `taste-design`, `site-md`, `stitch-loop`) into Orthese Library and as opt-in skill presets in Orthese Design with Apache-2.0 attribution (`THIRD_PARTY_NOTICES.md`).
    - [ ] Document optional Stitch MCP server compatibility for Stitch-specific skills (`code-to-design`, `generate-design`, `upload-to-stitch`, `extract-static-html`) while keeping local/offline Orthese workflows self-contained.
- [ ] Add an optional ComfyUI connector for users' own instances.
  - [ ] Define connection and compatibility handling for ComfyUI's HTTP and WebSocket API.
  - [ ] Choose supported workflow templates and make submission and any required input uploads explicit to the user.
  - [ ] Show generation progress and let users bring completed assets into Orthese Design without installing arbitrary custom nodes.

## Assistant-suggested ideas (added at the user's request; evaluate, not commitments)

I proposed these workflow ideas, and they were added to the to-do at the user's request. They are inspired by other products, not plans to copy or integrate those products. Evaluate them against Orthese Design's app-building loop and current priorities before committing to implementation.

- [ ] **Brand-aware visual assets (Limora-inspired):** Explore reusable brand context—such as logos, colors, fonts, and visual references—for creating or importing consistent assets. Prefer connecting this to optional image-generation providers already under consideration; keep asset creation user-controlled and make any external data sharing clear.
- [ ] **Mobile app flows (Stage-inspired):** Explore mobile-focused starter patterns and a clear way to preview and test connected screen flows on a phone. Build on Orthese Design's existing mobile frames, canvas, and kits rather than creating a separate no-code app builder; verify the current Stage product and workflow before treating it as a reference.
- [ ] **Optional voice input (T3 Code-inspired):** Explore dictation into Design's prompt fields, with the transcript shown for review before it is sent. First ensure compatibility with text supplied by system-wide dictation apps such as Superwhisper, without adding a direct dependency on them; consider an optional built-in local speech-to-text engine such as Parakeet only if that adds clear value. Any built-in option must make audio processing and data routing explicit and be assessed for supported platforms, hardware and model licensing.
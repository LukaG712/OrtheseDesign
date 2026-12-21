# Integrations and Ecosystem

- [ ] Support importing libraries and provide a curated set of high-quality built-in libraries.
- [ ] Explore integrating CLIProxyAPI with Orthese Design.
- [ ] Support MCP servers, plugins, and skills through both bring-your-own integrations and built-in options.
  - [ ] Add Higgsfield's official hosted MCP connector as an optional image and video generation integration; document account authorization, subscription requirements, and credit usage.
- [ ] Add an optional ComfyUI connector for users' own instances.
  - [ ] Define connection and compatibility handling for ComfyUI's HTTP and WebSocket API.
  - [ ] Choose supported workflow templates and make submission and any required input uploads explicit to the user.
  - [ ] Show generation progress and let users bring completed assets into Orthese Design without installing arbitrary custom nodes.

## Assistant-suggested ideas (added at the user's request; evaluate, not commitments)

I proposed these workflow ideas, and they were added to the to-do at the user's request. They are inspired by other products, not plans to copy or integrate those products. Evaluate them against Orthese Design's app-building loop and current priorities before committing to implementation.

- [ ] **Brand-aware visual assets (Limora-inspired):** Explore reusable brand context—such as logos, colors, fonts, and visual references—for creating or importing consistent assets. Prefer connecting this to optional image-generation providers already under consideration; keep asset creation user-controlled and make any external data sharing clear.
- [ ] **Mobile app flows (Stage-inspired):** Explore mobile-focused starter patterns and a clear way to preview and test connected screen flows on a phone. Build on Orthese Design's existing mobile frames, canvas, and kits rather than creating a separate no-code app builder; verify the current Stage product and workflow before treating it as a reference.
- [ ] **Optional voice input (T3 Code-inspired):** Explore dictation into Design's prompt fields, with the transcript shown for review before it is sent. First ensure compatibility with text supplied by system-wide dictation apps such as Superwhisper, without adding a direct dependency on them; consider an optional built-in local speech-to-text engine such as Parakeet only if that adds clear value. Any built-in option must make audio processing and data routing explicit and be assessed for supported platforms, hardware and model licensing.
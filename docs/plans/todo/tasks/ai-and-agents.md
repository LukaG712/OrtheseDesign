# AI and Agents

- [ ] Prototype an optional Jev/System One decision provider for typed task routing, with confidence-based fallback to Orthese Design's existing router.
- [ ] Explore an Orchestrator v2 based on the t3 implementation.
- [ ] Add a built-in chatbot to Orthese Design's AI features.
- [ ] Explore building a v0.app-inspired app builder inside Orthese Design for generating apps from prompts, then refining them with live visual editing, templates, design systems, and project/repository integration.
- [ ] Keep the long-term ambition of an Orthese Design-owned, designer-focused AI model as an unvalidated hypothesis; real-designer feedback will not be pursued, so defer any build/train decision. If reconsidered, assess model approaches, data rights and consent, privacy, evaluation, and sustainable development and serving costs first.
- [ ] Explore an architecture for Orthese Design inspired by Eduardo.
- [ ] Add an AI-powered sketcher to Orthese Design.
- [ ] Explore a visual agent swarm for Orthese Design.
- [x] Support bring-your-own-key (BYOK) AI providers with API keys stored in the OS keychain.
- [x] Track provider-reported AI token usage and manage its local history, inspired by Factory; providers without usage metadata are excluded rather than estimated.
- [ ] Explore building an in-house agent harness with a usable Junie Lite experience inside Orthese Design.
- [ ] Build an AI router that chooses the best model for each job, rephrases prompts, and reprompts as needed (more details to come).

## Vercel OSS

- [ ] Evaluate adopting the existing Vercel AI SDK for structured outputs and provider adapters while preserving Orthese Design's API-key handling and Junie CLI path.
- [ ] Prototype Vercel's `json-render` with a curated Orthese Design component catalog and adapt its output to the canvas/editor.
- [ ] Explore importing or generating `shadcn/ui` components for user projects and Orthese Design kits.
- [ ] Evaluate `agent-browser` as an opt-in tool for preview visual QA and interaction checks.
- [ ] Assess what is needed to extend Orthese Design's limited Next.js export support into live-project support.
- [ ] Assess the scope and value of adding Svelte, Nuxt, or Nitro project support.
- [ ] Review whether Turbo or SWR integrations would add value to Orthese Design's project workflow.
- [ ] Revisit Vercel Workflow SDK, Eve, `just-bash`, and `deepsec` if Orthese Design develops a larger agent runtime, safe execution environment, or repository-scanning feature.
- [ ] Track AI Elements' transition to `shadcn/ui` and prefer the current `shadcn/ui` path over a standalone integration.

## External MCP Agents

- [ ] Prototype connecting OpenCode as an optional external companion through Orthese Design's MCP server.
- [ ] Prototype connecting Pi as an optional external companion through Orthese Design's MCP server.
- [ ] Evaluate MCP client setup and Orthese Design workflow compatibility for Amp.
- [ ] Evaluate MCP client setup and Orthese Design workflow compatibility for fx.
- [ ] Evaluate MCP client setup and Orthese Design workflow compatibility for Hermes Agent.
- [ ] Evaluate MCP client setup and Orthese Design workflow compatibility for omp (Oh My Pi).
- [ ] Evaluate OpenClaw as an external agent-platform integration through Orthese Design's MCP server.
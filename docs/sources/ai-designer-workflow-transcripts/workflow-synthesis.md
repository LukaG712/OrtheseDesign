# AI Designer Workflows: Cross-Transcript Synthesis (2026)

A synthesis of **19 YouTube transcripts (~91,000 words)** across solo UI/UX designers, founding designers, staff/principal product designers, design systems specialists, brand/graphic designers, UX researchers, and 3D/motion web builders.

> Full list of source transcripts: [README.md](./README.md)

---

## 1. Tool Stack by Workflow Stage

| Stage | Most Cited Tools | How Designers Actually Use Them |
| --- | --- | --- |
| **Meetings & Alignment** | **Granola**, ChatGPT, Super Whisper | Bot-free client/user call notes + reusable Q&A recipes (Aliena, Rachel, Will); voice dictation for faster, lower-RSI prompting & docs (Rachel, Aliena); stakeholder outreach & brief decoding. |
| **Discovery & UX Research** | **NotebookLM**, Gemini, ChatGPT, **UX studio 3-tier rubric**, **NNgroup** | Source-grounded desk research & competitor audits (yobi321); recruiting emails, interview guides, and verbal summaries (UX studio, Aliena). **Consensus:** never replace primary interviews or quantitative analysis with AI. |
| **Visual References & Inspiration** | **Mobbin (+ Mobbin MCP)**, Pinterest, `design.md` | Curating 3–4 specific real-world shipped screens and feeding them directly into Claude/Cursor (femke, Andres, UI Collective, Griffin); building a portable `design.md` + HTML "recipe + dish" library (Meng To). |
| **Early Exploration & Ideation** | **Google Stitch**, FigJam AI, **FLORA** (node canvas), **Figma Make**, Paper, TLDraw | Free/fast mid-fi exploration for internal alignment (UI Collective on Stitch); collaborative workshop scaffolding (yobi321); node-based batch/matrix art direction & typography exploration (FLORA); 5-min divergent UX prototypes (Aliena, Rachel). |
| **Design Systems & Craft** | **Figma (+ Official Figma Skills & MCP)**, Affinity + Claude MCP, Adobe Illustrator, shadcn/ui | Source of truth for tokens, components, and manual polish. Modular `SKILL.md` packs for Variables, Type Scale, and Components shared across Claude & Codex (UI Collective); shadcn/ui + matching Figma variables for design-code parity (Andres); 1-click vector presentation scripts via Affinity + Claude MCP (Will Paterson). |
| **Prototyping & Design-to-Code** | **Claude Code** (CLI/Desktop/Web), **Cursor** (+ Cloud Agents), **Codex**, Conductor, **Wonder**, Bolt, Base 44 | **Claude Code** for initial high-fi builds, dev-ready code, and autonomous worktree loops (Anthropic, UI Collective, Griffin, Andres); **Codex** for 3–4× cheaper bulk multi-screen iteration (UI Collective); **Cursor** for fast inline CSS hand-editing (Brian Lovin) and async Cloud Agent QA (Andres); **Wonder** as a visual staging layer before committing to live code (femke); **Bolt** for bespoke micro-interactions (Rachel). |
| **Brand, Graphic & 3D/Motion** | **FLORA** (GPT Image 2.5, Ideogram 4.5, Flux 3, Arrow AI SVG, C Dream 5 layerizer), Illustrator, Framer + MCP, **Base 44** | Sketch-to-graphic + clean SVG vectorization + agentic 50-SVG Illustrator studies (FLORA/AIGA); Framer + MCP for marketing site chores & CMS (Will, Andres); sequential 6-prompt Intersection Observer + CSS 3D scroll builds (Mikey Website). |
| **QA, PRs & Handoff** | **Cursor Cloud Agents**, **Claude in Chrome**, **Measure** (Chrome ext), Chrome Inspector, **CodeRabbit / Cubic** | Virtualized browser smoke tests that attach screen-recorded GIFs/videos to PRs (Andres, Anthropic); annotated live-DOM screenshots sent back to Claude/Cursor (Andres); automated PR bug reviews (Andres, Anthropic). |
| **Decks & Case Studies** | **Gamma 5**, Figma + MCP, Replit Slides / Remotion | Plan-first editable outlines with brand style-guide import (Griffin, yobi321); remixing a validated `design.md` into slides and promo videos (Meng To); agent-assembled client brand decks in Figma (Luke Carter). |

---

## 2. Shared Patterns (What Almost Every Designer Agrees On)

### 1. References Beat Prompting
- **femke.design** states the core thesis plainly: *"The fix for AI output that feels generic is references, not more reasoning or prompting."*
- **Andres The Designer** avoids connecting all of Mobbin blindly; he manually curates **3–4 specific references** and tells Claude *how* to use them.
- **Greg Isenberg & Meng To** pair **`design.md`** (the recipe/tokens) with **HTML** (the finished dish, capturing WebGL/shader nuances) plus reusable **`skill.md`** ingredients to stop "design drift" and avoid purple-gradient slop.
- **FLORA / AIGA** highlights a concrete rule for visual models: when turning a hand sketch into typography, **connect both the expanded text prompt AND the original sketch** into the image node, or the model ignores the geometry.

### 2. Never One-Shot Complex Work: Plan, Diverge, Then Iterate
- **Aliena Cai** pastes the same PRD into **3–5 separate Figma Make projects** (even switching models) to force divergence and prevent attachment to the first output, then iterates in order: *structure → content → visual polish*.
- **Andres The Designer** splits work into the **"Flash" workflow** (simple components: Figma MCP → markdown spec → build) and the **"Batman" workflow** (complex/nested logic: codebase research → markdown game plan → build → Chrome Inspector fine-tuning → PR).
- **Brian Lovin (Notion)** runs co-founder Simon's simplification prompt ~20×/day: *"Let's step back and think really hard. How can we make this simpler and dumber while still achieving our goals?"*
- **Griffin Wooldridge** explicitly asks ChatGPT to **rank features by frequency of use, cut bloat, and argue against his own plan** before designing.
- **Meng To** frames shipping real products as **1,000+ iterations** ("judgment per minute"), not one-shot generation.

### 3. Design-Code & Token Parity Is the Real Unlock
- **Figma MCP alone isn't enough** if Figma layers and codebases don't speak the same language (Andres, UI Collective, Brian Lovin).
- **Andres** migrated to **shadcn/ui** with a 1:1 matching Figma variable/component file.
- **UI Collective** trains **3 modular, portable skills** (`Variables`, `Type Scale`, `Components` grouped by category) and exports them between Claude Code and Codex, paired with Figma's official `audit-design-system` skill and a Cursor `@check variables` pre-handoff audit.
- **Brian Lovin** emphasizes *"sweating the primitives once"* so AI can reliably extrapolate from high-craft base components.

### 4. LLMs Are Still Weak at Taste and Last-Mile Craft
- Even **Claude Code's lead designer at Anthropic** warns: *"Claude, tragically, and most LLMs are not good at design yet"*; he had to disable auto-DMing engineers from an automated adversarial-design routine because Claude's unsolicited design PRs weren't good enough.
- **Brian Lovin** hand-wrote more CSS in 2 weeks than the prior 4 months, noting it's faster and cleaner to edit a CSS class directly than burn tokens prompting *"nudge 4px left."*
- **Andres**, **Griffin**, **Rachel**, **FLORA**, and **UI Collective** all keep a direct manipulation canvas (Figma, Paper, Illustrator, Cursor) in the loop for fine visual and vector polish.

### 5. Ground Everything in Real Users and Real Data
- **NNgroup**'s benchmark showed **synthetic users suffer from sycophancy and idealized behavior** (claiming they finish every online course, unlike real humans). Valid for early desk research only, not for discovering new user insights.
- **UX studio** found AI **hallucinates numbers even when explicitly told not to**, produces unreliable charts, fails at interview facilitation, and had **negative time ROI** on survey analysis compared to doing it manually.
- **Griffin Wooldridge** populates live Claude Code builds with a full month of real-length names/prices and tests at mobile widths to catch overflows mockups hide; **Aliena** uses Figma AI `Replace Content` and `Translate To` (e.g., German) to stress-test layouts before human localization.

---

## 3. Points of Disagreement & Key Tradeoffs

| Debate | Camp A | Camp B |
| --- | --- | --- |
| **Should AI generate core UI / brand concepts?** | **Hard "No":** Rachel How refuses to let AI design for her because it produces boring layouts and lacks soul; Will Paterson says, "Not one logo, not ever," and argues AI should do the dishes, not the cooking. | **Yes, as raw material + heavy art direction:** Luke Carter ("99% art direction, 1% technical"), Meng To (`design.md` + 1,000 iterations), UI Collective, Anthropic's Claude Code lead designer (`/prototype` 5 options). |
| **Figma Make & Google Stitch** | **Great for rapid UX alignment:** Aliena Cai, yobi321, and Rachel How use Figma Make for 5-minute clickable UX direction; UI Collective uses free Google Stitch for early internal widget alignment. | **Avoid for production / design systems:** UI Collective and Andres note Figma Make drops variables/text styles, uses hardcoded padding, and only supports one-way GitHub sync for new repos. |
| **Claude Code vs. Codex vs. Cursor** | **Claude Code** wins initial design fidelity, dev-ready code, and Figma Auto Layout push (UI Collective, Andres, Anthropic). | **Codex** is **3–4× cheaper/faster** for bulk multi-screen iteration once a draft exists (UI Collective: 4 min / 17k tokens vs. 12 min / 38k tokens), though weaker out-of-the-box. **Cursor** wins for direct CSS editing (Brian Lovin) and async Cloud Agent QA videos (Andres). |
| **Marketing sites: No-code vs. AI-coded** | **Keep Framer:** Andres regretted migrating off Framer (requiring monorepo + CI + PRs just to change a headline); Will Paterson uses Framer Agents for CMS/responsive chores only. | **Exportable AI code:** Mikey Website (Base 44) and Meng To (Aura/Newform + WebGL) favor AI-generated, exportable code with zero platform lock-in. |
| **Autonomous shipping & speed** | **High autonomy:** Anthropic's lead designer runs parallel `--worktree` loops, reviews PR GIFs instead of terminal logs, and automates CI/merging. | **Watch for bloat & burnout:** Both Anthropic's lead designer (*"just because everyone can ship doesn't mean everything should ship"*) and Brian Lovin (warning of the productivity illusion, "slop cannoning," and 24/7 context-switch burnout) urge deliberate human restraint. |

---

## 4. Discipline-Specific Takeaways

- **Solo UI/UX & Product Designers** (*Aliena, Griffin, Rachel, yobi321, femke*): Use AI to **expand problem framing** (PRDs, devil's-advocate critiques, Mobbin benchmarks, NotebookLM synthesis), stage visual redesigns on a canvas before touching code, and stress-test with realistic copy/locales.
- **Founding & Team Designers** (*Andres, Brian Lovin, Anthropic*): Invest upfront in **design-code parity** (shared primitives/tokens), **prototype real agent harnesses in code** rather than static chat mocks, and use **browser-verified PR recordings** (Cursor Cloud Agents / Claude in Chrome) as the new handoff artifact.
- **Design Systems Teams** (*UI Collective*): Don't use AI to generate your base variables or simple buttons. Build or buy solid foundations, then use **Cursor + Figma MCP + modular Skills** for **token auditing (`@check variables`)**, **documentation generation**, and **complex widget layouts**.
- **Brand, Logo & Graphic Designers** (*Will Paterson, FLORA / AIGA*): Keep final logo craft in vector tools; use **node-based canvases (FLORA)** for batch art-direction matrices and expressive typography studies, **Arrow AI SVG** or **agentic Claude-in-Illustrator SVG studies** for clean curves, and **Affinity + Claude MCP** to automate repetitive presentation grids/constructions. Respect **font foundry licensing**.
- **UX Researchers** (*NNgroup, UX studio*): Adopt UX studio's **3-tier rule**: delegate logistics/translations/desk research; supervise plans/scripts/verbal summaries (still rewatch recordings); **never delegate** quantitative analysis, survey math, or live session facilitation.
- **3D & Motion Web Designers** (*Mikey Website, Meng To*): Build sequentially (shared Intersection Observer / scroll engine first, then hero, parallax, scroll-scrubbed states, and **375px/768px** mobile checks), verifying in-browser after every prompt.

---

## 5. Source Corpus (19 Transcripts)

- **Solo UI/UX & Product (7):** [Aliena Cai](./aliena-cai--how-i-use-and-don-t-use-ai-to-design-better-in-2026.md) · [Griffin Wooldridge](./griffin-wooldridge--my-complete-ai-design-workflow-in-2026.md) · [Rachel How](./rachel-how--how-i-use-ai-to-design-faster-my-complete-workflow.md) · [yobi321](./yobi321--here-s-how-ai-completely-changed-my-workflow-as-a-ux-designer-real-workflow-brea.md) · [Luke Carter](./luke-carter--the-ai-design-workflow-that-changes-everything.md) · [Greg Isenberg / Meng To](./greg-isenberg--my-ai-design-workflow-that-doesn-t-ship-slop.md) · [femke.design](./femke-design--the-ai-workflow-every-product-designer-should-know.md)
- **Founding, Team & Design Systems (6):** [Andres The Designer (Tools)](./andres-the-designer--ai-tools-i-actually-use-founding-designer.md) · [Andres The Designer (Vibe Coding)](./andres-the-designer--vibe-coding-guide-for-designers.md) · [Dive Club: Claude Code's Lead Designer](./dive-club--how-claude-code-s-lead-designer-builds-with-ai.md) · [Dive Club: Brian Lovin](./dive-club--brian-lovin-how-to-level-up-with-ai-as-a-designer.md) · [UI Collective (Design Systems)](./ui-collective--ai-design-systems-in-2026-the-workflow-i-actually-use.md) · [UI Collective (Claude/Codex/Figma)](./ui-collective--designing-with-ai-claude-codex-figma-full-guide.md)
- **Brand, Graphic, Research & 3D/Motion (6):** [Will Paterson](./will-paterson--the-ai-tools-i-actually-use-as-a-brand-designer-in-2026.md) · [FLORA (Graphic Design)](./flora--generative-workflows-for-graphic-design.md) · [AIGA × FLORA (Logo & Type)](./flora--aiga-x-flora-canvas-workflows-for-logo-design-and-typography.md) · [NNgroup](./nngroup--synthetic-users-ai-participants.md) · [UX studio](./ux-studio--using-ai-in-ux-research.md) · [Mikey Website](./mikey-website--how-to-make-a-3d-scroll-animation-website-in-minutes-ai-no-code.md)

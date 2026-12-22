# Design and Visual Quality

- [ ] Make polish and feel the immediate product-quality priority: define and internally evaluate a quality baseline for one workflow, then address its most important visual, interaction, and finish gaps before expanding breadth. The current gap is the founder's assessment, not completed user research; real-designer feedback will not be pursued, so this cannot establish that users will switch or pay.
- [ ] Keep the initial audience hypothesis and the value of optional AI explicitly unvalidated. No real-designer interviews or usability sessions are planned; use desk research and technical checks only, and do not treat them as user evidence.
- [ ] Upgrade the UI using t3-code nightly and OpenCode for inspiration and layout, with Onlook, Figma, and Framer as design tools/references.
- [ ] Add design guardrails and automated visual verification for Orthese Design. Define standards that fit the existing workspace/canvas themes and token/kit workflow, then add a Playwright-based loopback-only browser audit with wide and compact screenshots, DOM/error checks, MCP access, and agent-skill guidance.
  - [x] Define workspace-aware quality guardrails and document the audit workflow.
  - [x] Add wide/compact screenshots, DOM and browser-error checks, non-loopback request blocking, isolated app data, and MCP stdio verification.
  - [x] Run the audit on a display-capable host and review its screenshots after installing dependencies with `npm ci`.
- [ ] Implement and integrate these UI/component libraries in Orthese Design (currently in progress): [21st.dev](https://21st.dev/), [Aceternity UI](https://ui.aceternity.com/), [Base UI](https://base-ui.com/), [Beautiful UI](https://www.beautifului.dev/), [Bencho](https://bencho.dev/), [BoardUI components](https://www.boardui.com/components) ([GitHub](https://github.com/BoardUI/boardui)), [cmdk](https://github.com/dip/cmdk), [Magic UI](https://magicui.design/), [Number Flow](https://number-flow.barvian.me/), [Radix UI](https://www.radix-ui.com/), [RareUI](https://www.rareui.com/), [shadcn/ui](https://ui.shadcn.com/), [Sonner](https://sonner.emilkowal.ski/), [Superdesign](https://superdesign.dev/), [Transitions](https://transitions.dev/), [Vaul](https://vaul.emilkowal.ski/), [Emil Kowalski](https://emilkowal.ski/), and [Meta Astryx](https://astryx.atmeta.com/).

## Assistant-suggested ideas (added at the user's request)

I proposed these ideas, and they were added to the to-do at the user's request. They are exploratory suggestions, not implementation commitments.

- [x] **Accessibility checks:** Implement focused checks for color contrast and preview semantics such as missing labels and keyboard access. Report actionable findings against the relevant element; do not present the feature as complete WCAG certification.
  - [x] Add focused canvas checks for basic text contrast and missing native button labels, with actions to select the affected layer.
  - [x] Add a scoped missing-name finding and keyboard-operable semantics for basic canvas prototype links; component internals and website-preview semantics remain out of scope.
- [x] **Developer handoff / inspect mode:** Inspect selected frames and elements for dimensions, layout, typography, and design tokens; expose source snippets where available and persist concise handoff notes on frames and layers.
  - [x] Attach a project-relative source file, symbol, and line to a layer; capture and compare a bounded source snippet through the existing project-confined reader without automatically changing code.
- [ ] **Token collections and modes:** Explore named token collections and controlled variants such as light/dark or compact/spacious, building on existing token import and ensuring changes can flow predictably into the canvas and code export.
- [ ] **Preview recording (Playwright-inspired):** Explore an optional, short local recording of preview interactions with screenshots and relevant console errors to help diagnose issues. Keep sensitive content in mind and make network data collection explicit and optional.
# Orthese Design Ecosystem Strategy

## Product first

Orthese Design is the designer-focused product in the Orthese software family, rebranded from Frontwork. Its central job is to help someone move from an idea to a polished, testable interface and into real, editable code-while keeping visual decisions in the user's hands and the project under their control. Legacy installation, bridge, and project-format identifiers remain where needed for compatibility; the product folder, repository, package, and active app identity use Orthese Design.

That product journey, not a kit catalog or list of integrations, defines the product ecosystem. It is the models, agents, projects, materials, formats, and tools that make building with Orthese Design more capable without distracting from the studio itself.

## Relationship to Orthese and Workbench

Orthese Design is one independently useful product in the Orthese family. [Orthese Hub](https://github.com/LukaG712/OrtheseHub) is an independent early desktop app manager for discovering and updating family apps without owning Design's features, data, providers, integrations, or implementation. [Orthese Research](https://github.com/LukaG712/OrtheseResearch) is a separate local-first web-capture sketch that can export portable `.orthese-handoff.json` files for manual import into Design. [Orthese Library](https://github.com/LukaG712/OrtheseLibrary) is a separate local-first desktop app housing external resource references and 20 bundled `SKILL.md` playbooks; its resource shelf and export workflows do not make the Design app's existing kit features shared infrastructure or require their removal. Workbench remains the broader project coordinator, and the Orthese Encyclopedia is unrelated to this software family.

## The product loop

1. Start with an app idea and describe the experience to build.
2. Use AI and the visual canvas to create, inspect, and refine the interface.
3. Preview the result, then work with a real local React project when the design is ready to become an app.
4. Review and apply code changes deliberately, keeping the implementation editable and reversible.
5. Continue in the user's own repository and workflow, with Orthese Design available for further visual iteration.

The loop should feel like one product, not a handoff between a prompt toy, a design tool, and a code generator. Orthese Design's distinction is the combination of AI-assisted creation, visual control, and a path to usable code-not AI generation alone.

## Initial audience and current readiness

The initial audience hypothesis is designers who already use AI. The founder's early observations point to possible friction from tool costs, having to combine apps with different strengths and weaknesses, and AI-first workflows that do not leave manual design work first-class. Figma, Framer, Paper, and Onlook are examples of tools raised for discovery, not proof that designers as a whole share the same problems. Validate the audience, tool mix, and workflow through conversations and observed work.

The founder's current assessment is that Orthese Design still falls materially short of the polish and overall feel needed to credibly ask designers to switch from established tools or pay. Treat this as an honest assessment of the current product, not validated user research. Improving the core experience is a priority ahead of conversion, paid launches, or expanding breadth for its own sake. Discovery, usability observation, and non-binding pricing research can continue in parallel; interest alone is not evidence that the product is ready to switch to or pay for.

## Product inspiration

These products are references to study for craft, workflow, and ecosystem design-not endorsements, feature commitments, or a checklist to copy. Orthese Design should take useful lessons while building the best-feeling design experience for its own audience.

| Reference | What Orthese Design can learn | Keep distinct |
|---|---|---|
| [Paper](https://paper.design) | A web-native canvas that connects design, agents, and code, aiming to keep the visual work and implementation in one editable loop. | Learn from the continuity; choose Orthese Design's own workflow and technical approach. |
| [Dessn](https://www.dessn.com) | Designing with a real product's components and design system in context, with pages and flows visible to a team and its agents. | Keep user-owned projects and Orthese Design's local-first path central; do not assume every user wants a hosted, team-connected workflow. |
| [Framer](https://www.framer.com) | High visual polish and an editable canvas that carries a website toward a finished, published experience. | Study the quality and feel of the creation experience; Orthese Design does not need to own hosting, CMS, or publishing. |
| [Mobbin](https://mobbin.com) | Making real app and site screens, flows, and interactions easy to search and study as design references. | Learn from research and discovery UX; do not treat catalog size or copying patterns as the goal. |
| [PostHog](https://posthog.com) | A coherent product suite connecting analytics, replay, experiments, flags, feedback, and developer workflows. | Learn from how product feedback can inform iteration; this does not commit Orthese Design to building an analytics platform. |
| [Vercel's ecosystem](https://vercel.com)-including [Next.js](https://nextjs.org), [v0](https://v0.dev), the [AI SDK](https://ai-sdk.dev), [templates](https://vercel.com/templates), and its [marketplace](https://vercel.com/marketplace) | How distinct tools, open-source projects, AI building blocks, integrations, learning resources, and deployment services can form a recognizable developer ecosystem with clear paths between them. | Learn from the cohesion and quality of the whole ecosystem; Orthese Design should stay independently useful, local-project-first, and deployment-agnostic rather than recreate Vercel's platform. |

## What belongs in the ecosystem

| Part | How it strengthens the product loop | Boundary |
|---|---|---|
| Orthese Design studio | The place to create and shape an app visually, preview it, and connect design decisions to code. | Product quality and the end-to-end app-building experience come first. |
| AI models and agents | Help users create, revise, or critique an interface using the providers and clients that suit them. | Keep providers replaceable and AI optional; users should understand and approve meaningful changes. |
| User projects | Turn designs into working interfaces in real local React projects, or improve projects users already have. | The user's files and repository remain the source of truth; Orthese Design does not need to own their backend or deployment. |
| Design libraries, kits, fonts, tokens, assets, and community materials | Give designers useful starting points and help them reach a stronger result faster. | Treat upstream libraries and community work as independently owned; prioritize quality, compatibility, provenance, and clear reuse terms over catalog size. |
| MCP and agent skills | Let compatible agents contribute to a specific step in an Orthese Design workflow. | Keep connections optional and understandable; make access and state-changing actions clear and reviewable. |
| Creative services | Bring user-selected image or video outputs into a design or project when that improves the workflow. | Keep services such as ComfyUI or Higgsfield optional; generated media is user-controlled material, not a commitment to operate a generation platform. |
| Other external tools | Help with a concrete design-to-code task that Orthese Design can support. | Add a connection only for a clear workflow and a supportable security boundary. |
| Project and sharing formats | Let users move projects and reusable materials into or out of Orthese Design. | Keep supported formats portable and documented so work does not depend on one service. |

## Principles

- **The app-building loop is the measure:** Ecosystem work should improve how users create, refine, test, or continue an app-not exist to make the ecosystem look larger.
- **Visual direction stays with the user:** AI can accelerate making and revising interfaces, but the user should be able to inspect, adjust, and approve the result.
- **The user's project stays theirs:** Keep core work local-first, avoid making an account or Orthese Design-hosted service a prerequisite, and keep credentials out of project and kit files.
- **Integrate for a reason:** Support a model, agent, library, or service when it removes a meaningful obstacle in the product loop; do not pursue breadth for its own sake.
- **Reuse transparently:** Make source, license, compatibility, and relevant dependencies clear when users bring in third-party materials.
- **Keep actions reviewable:** Make imports, generated changes, and writes to local projects visible and user-directed; do not execute arbitrary code just because it came from an ecosystem source.

## Strategic priorities

### 1. Make the core app-building experience coherent

- Connect prompting, canvas editing, AI assistance, preview, and code handoff into a comprehensible workflow.
- Focus on the quality of the interface users can create and how naturally they can keep refining it.

**Ready when:** a user can get from an idea to a testable interface and understand how to continue working on it as an app.

### 2. Make the result useful in a real project

- Keep the connection between the visual work and local React code clear, predictable, and reversible.
- Support inspecting and adapting existing projects as well as creating new work, without obscuring what Orthese Design changes.

**Ready when:** users can run and continue the resulting interface in their own project without losing control of its source.

### 3. Use AI and agents to strengthen the loop

- Improve the quality and controllability of generation, critique, and visual iteration.
- Maintain provider choice and useful agent connections, including MCP and the Orthese Design skill, where they directly help users work with the app.
- Treat services such as CLIProxyAPI as workflow-specific options to evaluate, not as ecosystem goals in themselves.
- Keep a long-term ambition to develop an Orthese Design-owned model purpose-built for designer workflows. The belief that general-purpose models leave a meaningful gap for many designers is a hypothesis to test with target users, not a proven market-wide fact.
- Before committing to build or train a model, identify specific repeated design tasks where current options fall short; compare custom-model approaches with improving prompts, context, tools, or evaluations; and establish data rights/consent, privacy, evaluation, and sustainable development and serving-cost requirements.

**Ready when:** AI measurably helps users create or refine an app, with actions and requirements clear to the user. A decision to develop an Orthese Design model additionally requires evidence that it can deliver a distinctive improvement on selected designer workflows and can be built, evaluated, and operated responsibly at sustainable cost.

### 4. Add materials and services that improve outcomes

- Curate useful kits, libraries, fonts, tokens, and assets that users can preview and apply to their work.
- Consider external image or video tools when users can bring the resulting assets into an Orthese Design project through a clear, user-controlled workflow.
- Invest in catalog and contribution infrastructure in proportion to actual use.

**Ready when:** a material or service helps users make a better app or get there faster, and its compatibility, terms, and support boundaries are clear.

### 5. Preserve continuity and portability

- Keep project and reusable-material formats documented and make import, export, and handoff reliable.
- Ensure users can continue with their own code, tools, providers, and deployment choices.

**Ready when:** work created or refined in Orthese Design remains understandable and useful outside the app.

## Not the near-term goal

- Making the kit registry or showcase the primary reason to use Orthese Design.
- Maximizing the number of integrations, supported agents, or catalog entries.
- Building a general-purpose plugin runtime or an unrestricted third-party code execution system.
- Replacing the user's development environment, backend, hosting, or deployment with an Orthese Design-owned platform.
- Integrating every model, media generator, library, or developer service regardless of its effect on the app-building workflow.

These are boundaries for focus, not claims that users will never need adjacent capabilities. Revisit them only when clear user evidence justifies the additional product, security, and maintenance costs.

## How to assess a proposal

Before adding an ecosystem capability, answer:

1. Which step in the app-building loop does it improve?
2. What can an Orthese Design user do better or more easily because it exists?
3. Can the user understand, control, and review what it does with their project or data?
4. What compatibility, security, and ongoing support will Orthese Design take responsibility for?

If the benefit is mainly a larger catalog or a broader integration checklist, it is not a priority. Prefer a small, dependable workflow that strengthens Orthese Design's central promise.

## Signals of progress

- Users can move from an idea to a visually refined, testable interface through a cohesive Orthese Design workflow.
- Visual iteration leads to real, editable code that users can inspect and continue developing.
- Users can choose their AI providers and tools without making any one provider or service mandatory.
- Reusable materials and integrations make the app-building experience better, rather than becoming ends in themselves.
- Users retain control of their projects, credentials, and next steps after leaving Orthese Design.

## Questions to validate

- Which users and app-building workflows should Orthese Design serve first?
- Where do users most need help: starting from an idea, refining a visual design, or bringing an existing project into the workflow?
- Which AI, agent, or external-tool integrations measurably improve those workflows?
- Which recurring designer tasks do current AI tools fail to support well, and would a product-owned model outperform available alternatives enough to justify its data, evaluation, development, and operating costs?
- What kinds of reusable materials make a meaningful difference to the quality or speed of app creation?
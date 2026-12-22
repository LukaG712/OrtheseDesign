import { CURATED_UPSTREAM_SKILLS } from './skillsCatalog'

export type EcosystemReuseMode =
  | 'npm-direct'
  | 'git-submodule'
  | 'shadcn-direct'
  | 'shadcn-registry'
  | 'cli-skill'
  | 'agent-skill'
  | 'catalog-mcp'

export type EcosystemLibraryEntry = {
  id: string
  name: string
  tagline: string
  category:
    | 'Design Systems'
    | 'Headless Primitives'
    | 'Animated & Micro-Interactions'
    | 'AI-Native Interfaces'
    | 'Registries & Marketplaces'
    | 'Design Agents & Skills'
  reuseMode: EcosystemReuseMode
  reuseBadge: string
  liveInCanvas: boolean
  kitId?: string
  url: string
  repoUrl?: string
  docsUrl?: string
  license: string
  attributionNote?: string
  installCommand: string
  sampleInstallCommands?: { label: string; command: string }[]
  registryNamespace?: { alias: string; urlTemplate: string }
  mcpCommand?: string
  accent: string
}

export const ECOSYSTEM_LIBRARIES: EcosystemLibraryEntry[] = [
  {
    id: 'boardui',
    name: 'BoardUI',
    tagline: 'React design system for agentic interfaces & dashboards (React Aria + Tailwind v4). Mounted directly from upstream BoardUI/boardui.',
    category: 'AI-Native Interfaces',
    reuseMode: 'git-submodule',
    reuseBadge: 'Upstream Submodule + CLI/MCP',
    liveInCanvas: true,
    kitId: 'frontwork-studio',
    url: 'https://www.boardui.com/components',
    repoUrl: 'https://github.com/BoardUI/boardui',
    docsUrl: 'https://www.boardui.com/components',
    license: 'MIT (Free Tier Source)',
    installCommand: 'npx -y boardui@latest init',
    sampleInstallCommands: [
      { label: 'Init BoardUI', command: 'npx -y boardui@latest init' },
      { label: 'Add Button & Table', command: 'npx -y boardui@latest add button table' },
      { label: 'Install Agent Skill', command: 'npx -y skills add BoardUI/boardui' }
    ],
    mcpCommand: 'npx -y boardui@latest mcp',
    accent: '#3b82f6'
  },
  {
    id: 'astryx',
    name: 'Astryx Design System',
    tagline: "Meta's official React 19 & StyleX component library with 7 switchable studio themes.",
    category: 'Design Systems',
    reuseMode: 'npm-direct',
    reuseBadge: 'Direct npm Package',
    liveInCanvas: true,
    kitId: 'astryx-design-system',
    url: 'https://astryx.atmeta.com/',
    docsUrl: 'https://astryx.atmeta.com/',
    license: 'MIT',
    installCommand: 'npm install @astryxdesign/core @astryxdesign/theme-neutral @stylexjs/stylex',
    accent: '#10b981'
  },
  {
    id: 'shadcn-ui',
    name: 'shadcn/ui',
    tagline: 'Open-source accessible component foundation installed as real TSX source via the official shadcn CLI.',
    category: 'Design Systems',
    reuseMode: 'shadcn-direct',
    reuseBadge: 'Official shadcn CLI',
    liveInCanvas: true,
    kitId: 'shadcn-ui',
    url: 'https://ui.shadcn.com/',
    repoUrl: 'https://github.com/shadcn-ui/ui',
    docsUrl: 'https://ui.shadcn.com/docs',
    license: 'MIT',
    installCommand: 'npx -y shadcn@latest init',
    sampleInstallCommands: [
      { label: 'Add Core Primitives', command: 'npx -y shadcn@latest add button card input badge tabs switch' },
      { label: 'Add Dialog & Drawer', command: 'npx -y shadcn@latest add dialog drawer sonner command' }
    ],
    mcpCommand: 'npx -y shadcn@latest mcp',
    accent: '#e4e4e7'
  },
  {
    id: 'radix-ui',
    name: 'Radix UI',
    tagline: 'Unstyled, accessible React UI primitives for high-craft design systems.',
    category: 'Headless Primitives',
    reuseMode: 'npm-direct',
    reuseBadge: 'Direct npm Package',
    liveInCanvas: true,
    kitId: 'radix-ui',
    url: 'https://www.radix-ui.com/',
    repoUrl: 'https://github.com/radix-ui/primitives',
    docsUrl: 'https://www.radix-ui.com/primitives/docs/overview/introduction',
    license: 'MIT',
    installCommand: 'npm install @radix-ui/react-dialog @radix-ui/react-tabs @radix-ui/react-switch @radix-ui/react-slider',
    accent: '#38bdf8'
  },
  {
    id: 'base-ui',
    name: 'Base UI',
    tagline: 'Unstyled React components and hooks for accessible design systems, from creators of Radix & Material UI.',
    category: 'Headless Primitives',
    reuseMode: 'npm-direct',
    reuseBadge: 'Direct npm Package',
    liveInCanvas: true,
    kitId: 'base-ui',
    url: 'https://base-ui.com/',
    repoUrl: 'https://github.com/mui/base-ui',
    docsUrl: 'https://base-ui.com/react/overview/quick-start',
    license: 'MIT',
    installCommand: 'npm install @base-ui/react',
    accent: '#f59e0b'
  },
  {
    id: 'beautiful-ui',
    name: 'Beautiful UI',
    tagline: '21 crafted React primitives for AI-native interfaces - thinking traces, streaming answers, approvals, tool chips & diff tables.',
    category: 'AI-Native Interfaces',
    reuseMode: 'git-submodule',
    reuseBadge: 'Upstream Submodule + Registry',
    liveInCanvas: true,
    kitId: 'beautiful-ui',
    url: 'https://www.beautifului.dev/',
    repoUrl: 'https://github.com/slev12397/beautiful-ui',
    docsUrl: 'https://www.beautifului.dev/',
    license: 'MIT',
    installCommand: 'npx -y shadcn@latest add "https://www.beautifului.dev/r/thinking-state.json"',
    sampleInstallCommands: [
      { label: 'Thinking State', command: 'npx -y shadcn@latest add "https://www.beautifului.dev/r/thinking-state.json"' },
      { label: 'Approval Card', command: 'npx -y shadcn@latest add "https://www.beautifului.dev/r/approval-card.json"' },
      { label: 'Prompt Bar', command: 'npx -y shadcn@latest add "https://www.beautifului.dev/r/prompt-bar.json"' }
    ],
    registryNamespace: { alias: '@beautiful-ui', urlTemplate: 'https://www.beautifului.dev/r/{name}.json' },
    accent: '#60a5fa'
  },
  {
    id: 'magic-ui',
    name: 'Magic UI',
    tagline: '150+ free and open-source animated React + Tailwind + Motion components installed via official shadcn registry.',
    category: 'Animated & Micro-Interactions',
    reuseMode: 'shadcn-direct',
    reuseBadge: 'Official shadcn Registry',
    liveInCanvas: true,
    kitId: 'magic-ui',
    url: 'https://magicui.design/',
    repoUrl: 'https://github.com/magicuidesign/magicui',
    docsUrl: 'https://magicui.design/docs',
    license: 'MIT',
    installCommand: 'npx -y shadcn@latest add "https://magicui.design/r/shimmer-button"',
    sampleInstallCommands: [
      { label: 'Shimmer Button', command: 'npx -y shadcn@latest add "https://magicui.design/r/shimmer-button"' },
      { label: 'Marquee', command: 'npx -y shadcn@latest add "https://magicui.design/r/marquee"' },
      { label: 'Border Beam', command: 'npx -y shadcn@latest add "https://magicui.design/r/border-beam"' }
    ],
    registryNamespace: { alias: '@magicui', urlTemplate: 'https://magicui.design/r/{name}' },
    accent: '#f43f5e'
  },
  {
    id: 'cmdk',
    name: 'cmdk',
    tagline: 'Fast, composable, unstyled command menu React component (⌘K) with automatic filtering and sorting.',
    category: 'Headless Primitives',
    reuseMode: 'npm-direct',
    reuseBadge: 'Direct npm Package',
    liveInCanvas: true,
    kitId: 'emil-and-primitives',
    url: 'https://github.com/dip/cmdk',
    repoUrl: 'https://github.com/dip/cmdk',
    license: 'MIT',
    installCommand: 'npm install cmdk',
    accent: '#a1a1aa'
  },
  {
    id: 'number-flow',
    name: 'NumberFlow',
    tagline: 'Animated number React component for smooth rolling counters, KPIs, currencies, and telemetry.',
    category: 'Animated & Micro-Interactions',
    reuseMode: 'npm-direct',
    reuseBadge: 'Direct npm Package',
    liveInCanvas: true,
    kitId: 'emil-and-primitives',
    url: 'https://number-flow.barvian.me/',
    repoUrl: 'https://github.com/barvian/number-flow',
    docsUrl: 'https://number-flow.barvian.me/',
    license: 'MIT',
    installCommand: 'npm install @number-flow/react',
    accent: '#22c55e'
  },
  {
    id: 'sonner',
    name: 'Sonner',
    tagline: 'An opinionated, spring-stacked toast component for React by Emil Kowalski.',
    category: 'Animated & Micro-Interactions',
    reuseMode: 'npm-direct',
    reuseBadge: 'Direct npm Package',
    liveInCanvas: true,
    kitId: 'emil-and-primitives',
    url: 'https://sonner.emilkowal.ski/',
    repoUrl: 'https://github.com/emilkowalski/sonner',
    docsUrl: 'https://sonner.emilkowal.ski/',
    license: 'MIT',
    installCommand: 'npm install sonner',
    accent: '#eab308'
  },
  {
    id: 'vaul',
    name: 'Vaul',
    tagline: 'Unstyled, gesture-driven drawer component for React with native sheet physics by Emil Kowalski.',
    category: 'Headless Primitives',
    reuseMode: 'npm-direct',
    reuseBadge: 'Direct npm Package',
    liveInCanvas: true,
    kitId: 'emil-and-primitives',
    url: 'https://vaul.emilkowal.ski/',
    repoUrl: 'https://github.com/emilkowalski/vaul',
    docsUrl: 'https://vaul.emilkowal.ski/',
    license: 'MIT',
    installCommand: 'npm install vaul',
    accent: '#14b8a6'
  },
  {
    id: 'aceternity-ui',
    name: 'Aceternity UI',
    tagline: 'Animated Tailwind CSS & Motion hero sections, 3D cards, spotlights, and beams served via shadcn registry.',
    category: 'Animated & Micro-Interactions',
    reuseMode: 'shadcn-registry',
    reuseBadge: 'Remote shadcn Registry',
    liveInCanvas: false,
    url: 'https://ui.aceternity.com/',
    docsUrl: 'https://ui.aceternity.com/components',
    license: 'Free Registry + Commercial Pro',
    installCommand: 'npx -y shadcn@latest add "https://ui.aceternity.com/registry/bento-grid.json"',
    sampleInstallCommands: [
      { label: 'Bento Grid', command: 'npx -y shadcn@latest add "https://ui.aceternity.com/registry/bento-grid.json"' },
      { label: 'Spotlight', command: 'npx -y shadcn@latest add "https://ui.aceternity.com/registry/spotlight.json"' },
      { label: '3D Card', command: 'npx -y shadcn@latest add "https://ui.aceternity.com/registry/3d-card.json"' }
    ],
    registryNamespace: { alias: '@aceternity', urlTemplate: 'https://ui.aceternity.com/registry/{name}.json' },
    accent: '#06b6d4'
  },
  {
    id: '21st-dev',
    name: '21st.dev',
    tagline: '12,000+ community-crafted React & Tailwind components, templates, and shadcn themes + Magic MCP.',
    category: 'Registries & Marketplaces',
    reuseMode: 'shadcn-registry',
    reuseBadge: 'shadcn Registry + MCP',
    liveInCanvas: false,
    url: 'https://21st.dev/',
    docsUrl: 'https://21st.dev/mcp',
    license: 'Per-Component / Marketplace',
    installCommand: 'npx -y @21st-dev/cli@latest install',
    mcpCommand: 'npx -y @21st-dev/magic@latest',
    accent: '#f97316'
  },
  {
    id: 'rare-ui',
    name: 'Rare UI',
    tagline: 'Uncommon animated React components built with Tailwind CSS and Motion, installed via shadcn CLI.',
    category: 'Animated & Micro-Interactions',
    reuseMode: 'shadcn-registry',
    reuseBadge: 'Remote shadcn Registry',
    liveInCanvas: false,
    url: 'https://www.rareui.com/',
    repoUrl: 'https://github.com/swamimalode07/rare-ui',
    docsUrl: 'https://www.rareui.com/components',
    license: 'MIT + Commons Clause',
    attributionNote: 'Requires visible attribution link to rareui.com in projects shipping Rare UI components.',
    installCommand: 'npx -y shadcn@latest add "https://www.rareui.com/r/fluid-orb.json"',
    registryNamespace: { alias: '@rareui', urlTemplate: 'https://www.rareui.com/r/{name}.json' },
    accent: '#ec4899'
  },
  {
    id: 'transitions-dev',
    name: 'Transitions.dev',
    tagline: '46 crafted UI transitions & motion recipes pulled on demand into your project via the official transitions-dev CLI or agent skill.',
    category: 'Animated & Micro-Interactions',
    reuseMode: 'cli-skill',
    reuseBadge: 'Official CLI + Agent Skill',
    liveInCanvas: false,
    url: 'https://transitions.dev/',
    repoUrl: 'https://github.com/Jakubantalik/transitions.dev',
    docsUrl: 'https://transitions.dev/library.html',
    license: 'Transitions.dev License (Free for Projects)',
    installCommand: 'npx -y transitions-dev@latest add --free',
    sampleInstallCommands: [
      { label: 'Add All Free', command: 'npx -y transitions-dev@latest add --free' },
      { label: 'Install Agent Skill', command: 'npx -y skills add Jakubantalik/transitions-dev' },
      { label: 'List Transitions', command: 'npx -y transitions-dev@latest list' }
    ],
    accent: '#84cc16'
  },
  {
    id: 'bencho',
    name: 'Bencho',
    tagline: '190+ interactive React micro-interaction blocks and 180+ WAV UI sound effects with MCP integration.',
    category: 'Animated & Micro-Interactions',
    reuseMode: 'catalog-mcp',
    reuseBadge: 'Web Blocks + MCP',
    liveInCanvas: false,
    url: 'https://bencho.dev/',
    docsUrl: 'https://bencho.dev/blocks',
    license: 'Free Blocks + Bencho Pro',
    installCommand: 'https://bencho.dev/blocks',
    accent: '#eab308'
  },
  {
    id: 'superdesign',
    name: 'Superdesign',
    tagline: 'Open-source AI product design agent and coding-agent design skill for high-craft UI generation.',
    category: 'Design Agents & Skills',
    reuseMode: 'agent-skill',
    reuseBadge: 'Official Agent Skill',
    liveInCanvas: false,
    url: 'https://superdesign.dev/',
    repoUrl: 'https://github.com/superdesigndev/superdesign-skill',
    docsUrl: 'https://superdesign.dev/',
    license: 'Open Source Skill',
    installCommand: 'npx -y skills add superdesigndev/superdesign-skill',
    accent: '#3b82f6'
  },
  {
    id: 'emil-kowalski',
    name: 'Emil Kowalski - Design Engineering',
    tagline: 'Design engineering principles, spring physics & UI motion agent skills by the creator of Sonner and Vaul.',
    category: 'Design Agents & Skills',
    reuseMode: 'agent-skill',
    reuseBadge: 'Official Agent Skill',
    liveInCanvas: false,
    url: 'https://emilkowal.ski/',
    repoUrl: 'https://github.com/emilkowalski/skills',
    docsUrl: 'https://emilkowal.ski/',
    license: 'Open Source Skill',
    installCommand: 'npx -y skills add emilkowalski/skills',
    accent: '#d4d4d8'
  }
]

export const ECOSYSTEM_CATEGORIES = [
  'All',
  'Design Systems',
  'Headless Primitives',
  'AI-Native Interfaces',
  'Animated & Micro-Interactions',
  'Registries & Marketplaces',
  'Design Agents & Skills'
] as const

export type ParsedLibraryInstallCommand = {
  bin: 'npm' | 'npx'
  args: string[]
}

const ALLOWED_SHADCN_REGISTRY_HOSTS = new Set([
  'www.beautifului.dev',
  'beautifului.dev',
  'magicui.design',
  'ui.aceternity.com',
  'www.rareui.com',
  'rareui.com',
  'ui.shadcn.com'
])

const CURATED_SKILL_REPOS = new Set<string>(
  [
    ...ECOSYSTEM_LIBRARIES.flatMap((entry) => [
      entry.installCommand,
      ...(entry.sampleInstallCommands?.map((sample) => sample.command) ?? [])
    ]),
    ...CURATED_UPSTREAM_SKILLS.map((skill) => skill.installCommand)
  ]
    .map((cmd) => cmd.trim())
    .map((cmd) => /^npx (?:-y )?skills add ([a-zA-Z0-9_-]+\/[a-zA-Z0-9_.-]+)$/.exec(cmd)?.[1] ?? null)
    .filter((repo): repo is string => Boolean(repo))
)

const SAFE_SLUG_RE = /^[a-z0-9][a-z0-9-]{0,79}$/
const SAFE_NPM_PKG_RE =
  /^(?:@[a-z0-9][a-z0-9._~-]*\/)?[a-z0-9][a-z0-9._~-]*(?:@(?:latest|next|[a-z0-9][a-z0-9._-]*))?$/
const SAFE_GITHUB_REPO_RE = /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,38}\/[a-zA-Z0-9][a-zA-Z0-9_.-]{0,99}$/
const SHELL_METACHAR_RE = /[;&|`$<>\\^%!'\r\n\t\0(){}[\]*?~]/

function tokenizeSafeCommand(command: string): string[] | null {
  const trimmed = command.trim()
  if (!trimmed || trimmed.length > 300) return null
  if (SHELL_METACHAR_RE.test(trimmed)) return null

  const tokens: string[] = []
  let i = 0
  while (i < trimmed.length) {
    while (i < trimmed.length && trimmed[i] === ' ') i += 1
    if (i >= trimmed.length) break

    if (trimmed[i] === '"') {
      const closeIdx = trimmed.indexOf('"', i + 1)
      if (closeIdx === -1) return null
      const quoted = trimmed.slice(i + 1, closeIdx)
      if (!quoted || /\s/.test(quoted) || !quoted.startsWith('https://')) return null
      const after = closeIdx + 1
      if (after < trimmed.length && trimmed[after] !== ' ') return null
      tokens.push(quoted)
      i = after
    } else {
      let end = i
      while (end < trimmed.length && trimmed[end] !== ' ') {
        if (trimmed[end] === '"') return null
        end += 1
      }
      tokens.push(trimmed.slice(i, end))
      i = end
    }
  }
  return tokens.length > 0 ? tokens : null
}

function isAllowedRegistryUrl(value: string): boolean {
  if (!value.startsWith('https://')) return false
  try {
    const parsed = new URL(value)
    if (parsed.protocol !== 'https:') return false
    if (parsed.username || parsed.password || parsed.port) return false
    if (parsed.search || parsed.hash) return false
    if (!ALLOWED_SHADCN_REGISTRY_HOSTS.has(parsed.hostname.toLowerCase())) return false
    if (parsed.pathname.includes('..') || parsed.pathname === '/') return false
    return /^\/[a-zA-Z0-9/_.-]+$/.test(parsed.pathname)
  } catch {
    return false
  }
}

export const TRANSITIONS_DEV_SLUGS = [
  '3d-tilt',
  'accordion',
  'avatar-group-hover',
  'banner-stacking',
  'card-resize',
  'card-stack-hover',
  'checkbox-check',
  'confetti-burst',
  'delete-with-smoky-dissolve',
  'drag-drop-with-physics',
  'dropdown-menu-morph',
  'error-state-shake',
  'get-pro-button',
  'gooey-plus-menu',
  'icon-swap',
  'image-generation-placeholder',
  'image-open-tilt',
  'input-clear-with-dissolve',
  'learn-more-hover',
  'like-button',
  'magnetic-slider',
  'matrix-dot-loader',
  'menu-dropdown',
  'modal-open-close',
  'notification-badge',
  'number-pop-in',
  'number-subtle-change',
  'organic-shimmer',
  'page-side-by-side',
  'panel-reveal',
  'pro-gradient-text',
  'reasoning-stream',
  'shimmer-text',
  'skeleton-loader-and-reveal',
  'spinner-to-check-morph',
  'spinning-counter',
  'streaming-text',
  'success-check',
  'tabs-sliding',
  'text-states-swap',
  'texts-reveal',
  'thinking-states',
  'to-do-reorder',
  'toast-open-close',
  'toggle',
  'tooltip-open-close'
] as const

const TRANSITIONS_DEV_SET: Set<string> = new Set(TRANSITIONS_DEV_SLUGS)

/**
 * Parses and validates that a command requested for execution in a user's connected project
 * is strictly one of the official, safe package/registry/skill install commands
 * (blocks shell metacharacters, flags injection, untrusted hosts, and arbitrary binaries).
 */
export function parseAllowedLibraryInstallCommand(command: unknown): ParsedLibraryInstallCommand | null {
  if (typeof command !== 'string') return null
  const tokens = tokenizeSafeCommand(command)
  if (!tokens) return null

  if (tokens[0] === 'npm') {
    if (tokens[1] !== 'install' && tokens[1] !== 'i') return null
    const pkgs = tokens.slice(2)
    if (pkgs.length === 0 || pkgs.length > 20) return null
    for (const pkg of pkgs) {
      if (pkg.includes('..') || !SAFE_NPM_PKG_RE.test(pkg)) return null
    }
    return { bin: 'npm', args: ['install', ...pkgs] }
  }

  if (tokens[0] !== 'npx') return null
  const rest = tokens[1] === '-y' ? tokens.slice(2) : tokens.slice(1)
  if (rest.length < 2) return null

  const tool = rest[0]
  if (tool === 'boardui@latest') {
    if (rest.length === 2 && rest[1] === 'init') {
      return { bin: 'npx', args: ['-y', 'boardui@latest', 'init'] }
    }
    if (rest[1] === 'add' && rest.length >= 3 && rest.length <= 20 && rest.slice(2).every((slug) => SAFE_SLUG_RE.test(slug))) {
      return { bin: 'npx', args: ['-y', 'boardui@latest', 'add', ...rest.slice(2)] }
    }
    return null
  }

  if (tool === 'shadcn@latest') {
    if (rest.length === 2 && rest[1] === 'init') {
      return { bin: 'npx', args: ['-y', 'shadcn@latest', 'init'] }
    }
    if (
      rest[1] === 'add' &&
      rest.length >= 3 &&
      rest.length <= 20 &&
      rest.slice(2).every((target) => SAFE_SLUG_RE.test(target) || isAllowedRegistryUrl(target))
    ) {
      return { bin: 'npx', args: ['-y', 'shadcn@latest', 'add', ...rest.slice(2)] }
    }
    return null
  }

  if (tool === '@21st-dev/cli@latest') {
    if (rest.length === 2 && rest[1] === 'install') {
      return { bin: 'npx', args: ['-y', '@21st-dev/cli@latest', 'install'] }
    }
    return null
  }

  if (tool === 'transitions-dev@latest') {
    if (rest.length === 2 && rest[1] === 'list') {
      return { bin: 'npx', args: ['-y', 'transitions-dev@latest', 'list'] }
    }
    if (rest.length === 3 && rest[1] === 'add' && (rest[2] === '--free' || TRANSITIONS_DEV_SET.has(rest[2]))) {
      return { bin: 'npx', args: ['-y', 'transitions-dev@latest', 'add', rest[2]] }
    }
    return null
  }

  if (tool === 'skills') {
    if (
      rest.length === 3 &&
      rest[1] === 'add' &&
      !rest[2].includes('..') &&
      SAFE_GITHUB_REPO_RE.test(rest[2]) &&
      (CURATED_SKILL_REPOS.has(rest[2]) || rest[2].startsWith('LukaG712/'))
    ) {
      return { bin: 'npx', args: ['-y', 'skills', 'add', rest[2]] }
    }
    return null
  }

  return null
}

export function isAllowedLibraryInstallCommand(command: unknown): command is string {
  return Boolean(parseAllowedLibraryInstallCommand(command))
}

export function buildTransitionsDevAddCommand(slug: string): string | null {
  const clean = slug.trim().toLowerCase()
  if (!TRANSITIONS_DEV_SET.has(clean)) return null
  return `npx -y transitions-dev@latest add ${clean}`
}

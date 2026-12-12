import type { AstryxThemeId, LibraryComponent } from './schema'

export type AstryxThemeMeta = {
  id: AstryxThemeId
  name: string
  packageName: string
  exportName: string
  description: string
  defaultMode: 'light' | 'dark'
  tokens: {
    accent: string
    surface: string
    canvas: string
    text: string
    muted: string
    border: string
  }
}

export const ASTRYX_THEMES: AstryxThemeMeta[] = [
  {
    id: 'neutral',
    name: 'Neutral',
    packageName: '@astryxdesign/theme-neutral',
    exportName: 'neutralTheme',
    description: 'Clean, muted studio defaults with crisp ink contrast.',
    defaultMode: 'light',
    tokens: { accent: '#18181b', surface: '#ffffff', canvas: '#f4f4f5', text: '#18181b', muted: '#71717a', border: '#e4e4e7' }
  },
  {
    id: 'matcha',
    name: 'Matcha',
    packageName: '@astryxdesign/theme-matcha',
    exportName: 'matchaTheme',
    description: 'Calm botanical greens on warm porcelain surfaces.',
    defaultMode: 'light',
    tokens: { accent: '#4a7c59', surface: '#fcfdf9', canvas: '#f1f5ec', text: '#1e2b22', muted: '#607265', border: '#d9e4d3' }
  },
  {
    id: 'butter',
    name: 'Butter',
    packageName: '@astryxdesign/theme-butter',
    exportName: 'butterTheme',
    description: 'Warm sunlit cream surfaces with amber-gold accents.',
    defaultMode: 'light',
    tokens: { accent: '#c98a14', surface: '#fffdf7', canvas: '#fbf5e4', text: '#2c2416', muted: '#7a6d56', border: '#eadec2' }
  },
  {
    id: 'chocolate',
    name: 'Chocolate',
    packageName: '@astryxdesign/theme-chocolate',
    exportName: 'chocolateTheme',
    description: 'Rich espresso surfaces and warm caramel highlights.',
    defaultMode: 'dark',
    tokens: { accent: '#c07a4b', surface: '#261d19', canvas: '#1b1411', text: '#f6ede6', muted: '#b29b8e', border: '#3d2f28' }
  },
  {
    id: 'stone',
    name: 'Stone',
    packageName: '@astryxdesign/theme-stone',
    exportName: 'stoneTheme',
    description: 'Architectural warm grays with understated contrast.',
    defaultMode: 'light',
    tokens: { accent: '#57534e', surface: '#fafaf9', canvas: '#f5f5f4', text: '#1c1917', muted: '#78716c', border: '#e7e5e4' }
  },
  {
    id: 'gothic',
    name: 'Gothic',
    packageName: '@astryxdesign/theme-gothic',
    exportName: 'gothicTheme',
    description: 'High-contrast obsidian dark mode with crimson-violet edge.',
    defaultMode: 'dark',
    tokens: { accent: '#9f4cf0', surface: '#18161f', canvas: '#0f0e14', text: '#f3f1fa', muted: '#9994ad', border: '#2f2b3d' }
  },
  {
    id: 'y2k',
    name: 'Y2K',
    packageName: '@astryxdesign/theme-y2k',
    exportName: 'y2kTheme',
    description: 'Playful cyber-chrome silver with electric cobalt accents.',
    defaultMode: 'light',
    tokens: { accent: '#2563eb', surface: '#f8fbff', canvas: '#e8f0fe', text: '#0f172a', muted: '#526480', border: '#bfd4f8' }
  }
]

export type AstryxCategory = 'Actions' | 'Inputs' | 'Data Display' | 'Feedback' | 'Navigation' | 'Layout'

export type AstryxCatalogItem = LibraryComponent & {
  category: AstryxCategory
  astryxComponent: string
  astryxVariant?: string
  description: string
}

export const ASTRYX_CATEGORIES: AstryxCategory[] = [
  'Actions',
  'Inputs',
  'Data Display',
  'Feedback',
  'Navigation',
  'Layout'
]

export const ASTRYX_COMPONENT_KIT: AstryxCatalogItem[] = [
  {
    id: 'astryx-button-primary',
    name: 'Astryx Primary Button',
    category: 'Actions',
    astryxComponent: 'Button',
    astryxVariant: 'primary',
    description: '@astryxdesign/core/Button (primary)',
    type: 'button',
    text: 'Continue',
    width: 148,
    height: 36,
    color: '#ffffff',
    background: '#18181b',
    fontSize: 13,
    fontWeight: '600',
    borderRadius: 8
  },
  {
    id: 'astryx-button-secondary',
    name: 'Astryx Secondary Button',
    category: 'Actions',
    astryxComponent: 'Button',
    astryxVariant: 'secondary',
    description: '@astryxdesign/core/Button (secondary)',
    type: 'button',
    text: 'Cancel',
    width: 120,
    height: 36,
    color: '#18181b',
    background: '#f4f4f5',
    fontSize: 13,
    fontWeight: '600',
    borderRadius: 8
  },
  {
    id: 'astryx-button-group',
    name: 'Astryx Action Bar',
    category: 'Actions',
    astryxComponent: 'ButtonGroup',
    description: '@astryxdesign/core/ButtonGroup',
    type: 'button',
    text: 'Save · Publish',
    width: 184,
    height: 36,
    color: '#18181b',
    background: '#ececf0',
    fontSize: 12,
    fontWeight: '600',
    borderRadius: 8
  },
  {
    id: 'astryx-text-input',
    name: 'Astryx TextInput',
    category: 'Inputs',
    astryxComponent: 'TextInput',
    description: '@astryxdesign/core/TextInput',
    type: 'button',
    text: 'name@company.com',
    width: 280,
    height: 38,
    color: '#71717a',
    background: '#ffffff',
    fontSize: 13,
    fontWeight: '400',
    borderRadius: 8
  },
  {
    id: 'astryx-search-input',
    name: 'Astryx SearchInput',
    category: 'Inputs',
    astryxComponent: 'SearchInput',
    description: '@astryxdesign/core/SearchInput',
    type: 'button',
    text: '⌕ Search workspace…',
    width: 260,
    height: 36,
    color: '#71717a',
    background: '#f4f4f5',
    fontSize: 12,
    fontWeight: '400',
    borderRadius: 999
  },
  {
    id: 'astryx-switch',
    name: 'Astryx Switch',
    category: 'Inputs',
    astryxComponent: 'Switch',
    description: '@astryxdesign/core/Switch',
    type: 'button',
    text: '● Notifications On',
    width: 180,
    height: 32,
    color: '#18181b',
    background: '#e4e4e7',
    fontSize: 12,
    fontWeight: '500',
    borderRadius: 999
  },
  {
    id: 'astryx-badge',
    name: 'Astryx Badge',
    category: 'Data Display',
    astryxComponent: 'Badge',
    astryxVariant: 'neutral',
    description: '@astryxdesign/core/Badge',
    type: 'button',
    text: 'Active · v0.7',
    width: 108,
    height: 26,
    color: '#3f3f46',
    background: '#f4f4f5',
    fontSize: 11,
    fontWeight: '600',
    borderRadius: 999
  },
  {
    id: 'astryx-avatar',
    name: 'Astryx Avatar',
    category: 'Data Display',
    astryxComponent: 'Avatar',
    description: '@astryxdesign/core/Avatar',
    type: 'button',
    text: 'LG',
    width: 44,
    height: 44,
    color: '#ffffff',
    background: '#6f5be8',
    fontSize: 14,
    fontWeight: '700',
    borderRadius: 999
  },
  {
    id: 'astryx-card',
    name: 'Astryx Card',
    category: 'Layout',
    astryxComponent: 'Card',
    description: '@astryxdesign/core/Card',
    type: 'rectangle',
    text: '',
    width: 320,
    height: 200,
    color: '#18181b',
    background: '#ffffff',
    borderRadius: 12
  },
  {
    id: 'astryx-clickable-card',
    name: 'Astryx ClickableCard',
    category: 'Layout',
    astryxComponent: 'ClickableCard',
    description: '@astryxdesign/core/ClickableCard',
    type: 'button',
    text: 'Interactive Feature Card →',
    width: 300,
    height: 112,
    color: '#18181b',
    background: '#fafafa',
    fontSize: 14,
    fontWeight: '600',
    borderRadius: 12
  },
  {
    id: 'astryx-banner',
    name: 'Astryx Banner',
    category: 'Feedback',
    astryxComponent: 'Banner',
    description: '@astryxdesign/core/Banner',
    type: 'button',
    text: 'ℹ System update available — review release notes',
    width: 460,
    height: 44,
    color: '#1e3a8a',
    background: '#eff6ff',
    fontSize: 12,
    fontWeight: '500',
    borderRadius: 10
  },
  {
    id: 'astryx-alert-dialog',
    name: 'Astryx AlertDialog',
    category: 'Feedback',
    astryxComponent: 'AlertDialog',
    description: '@astryxdesign/core/AlertDialog',
    type: 'rectangle',
    text: '',
    width: 380,
    height: 210,
    color: '#18181b',
    background: '#ffffff',
    borderRadius: 14
  },
  {
    id: 'astryx-tabs',
    name: 'Astryx Tabs',
    category: 'Navigation',
    astryxComponent: 'Tabs',
    description: '@astryxdesign/core/Tabs',
    type: 'button',
    text: 'Overview   ·   Activity   ·   Settings',
    width: 320,
    height: 36,
    color: '#27272a',
    background: '#f4f4f5',
    fontSize: 12,
    fontWeight: '600',
    borderRadius: 8
  },
  {
    id: 'astryx-breadcrumbs',
    name: 'Astryx Breadcrumbs',
    category: 'Navigation',
    astryxComponent: 'Breadcrumbs',
    description: '@astryxdesign/core/Breadcrumbs',
    type: 'text',
    text: 'Workspace / Projects / Design System',
    width: 280,
    height: 28,
    color: '#71717a',
    background: 'transparent',
    fontSize: 12,
    fontWeight: '500'
  },
  {
    id: 'astryx-top-nav',
    name: 'Astryx TopNav',
    category: 'Navigation',
    astryxComponent: 'TopNav',
    description: '@astryxdesign/core/TopNav',
    type: 'rectangle',
    text: '',
    width: 680,
    height: 56,
    color: '#18181b',
    background: '#ffffff',
    borderRadius: 10
  },
  {
    id: 'astryx-heading',
    name: 'Astryx Heading',
    category: 'Data Display',
    astryxComponent: 'Text',
    description: '@astryxdesign/core/Text (heading)',
    type: 'text',
    text: 'Built with Astryx Design System',
    width: 420,
    height: 44,
    color: '#18181b',
    background: 'transparent',
    fontSize: 28,
    fontWeight: '700'
  }
]

export type AstryxPageTemplateElement = {
  type: 'text' | 'rectangle' | 'button'
  name: string
  x: number
  y: number
  width: number
  height: number
  text: string
  color: string
  background: string
  fontSize?: number
  fontWeight?: '400' | '500' | '600' | '700'
  borderRadius?: number
  astryxComponent?: string
  astryxVariant?: string
}

export type AstryxPageTemplate = {
  id: string
  name: string
  category: string
  description: string
  width: number
  height: number
  background: string
  elements: AstryxPageTemplateElement[]
}

export const ASTRYX_PAGE_TEMPLATES: AstryxPageTemplate[] = [
  {
    id: 'astryx-tpl-dashboard',
    name: 'SaaS Dashboard',
    category: 'App Page',
    description: 'Top header, status badge, 3 KPI metric cards, and primary action CTA powered by Astryx.',
    width: 820,
    height: 540,
    background: '#ffffff',
    elements: [
      { type: 'text', name: 'Page Heading', x: 36, y: 32, width: 320, height: 38, text: 'Workspace Overview', color: '#18181b', background: 'transparent', fontSize: 24, fontWeight: '700', astryxComponent: 'Text' },
      { type: 'button', name: 'Status Badge', x: 36, y: 74, width: 120, height: 28, text: 'Live · Synced', color: '#3f3f46', background: '#f4f4f5', fontSize: 11, fontWeight: '600', borderRadius: 999, astryxComponent: 'Badge', astryxVariant: 'neutral' },
      { type: 'button', name: 'New Report CTA', x: 628, y: 36, width: 156, height: 38, text: 'New Report', color: '#ffffff', background: '#18181b', fontSize: 13, fontWeight: '600', borderRadius: 8, astryxComponent: 'Button', astryxVariant: 'primary' },
      { type: 'rectangle', name: 'KPI Card 1', x: 36, y: 128, width: 236, height: 132, text: 'Active Users — 14,820 (+18%)', color: '#18181b', background: '#fafafa', borderRadius: 12, astryxComponent: 'Card' },
      { type: 'rectangle', name: 'KPI Card 2', x: 292, y: 128, width: 236, height: 132, text: 'Conversion — 4.9% (+0.6%)', color: '#18181b', background: '#fafafa', borderRadius: 12, astryxComponent: 'Card' },
      { type: 'rectangle', name: 'KPI Card 3', x: 548, y: 128, width: 236, height: 132, text: 'MRR — $42,900 (+12%)', color: '#18181b', background: '#fafafa', borderRadius: 12, astryxComponent: 'Card' },
      { type: 'button', name: 'Insight Banner', x: 36, y: 284, width: 748, height: 56, text: 'All design tokens synced with @astryxdesign/core', color: '#1e3a8a', background: '#eff6ff', fontSize: 12, fontWeight: '500', borderRadius: 10, astryxComponent: 'Banner' },
      { type: 'rectangle', name: 'Activity Surface', x: 36, y: 360, width: 748, height: 144, text: 'Recent deployments & team reviews', color: '#18181b', background: '#fafafa', borderRadius: 12, astryxComponent: 'Card' }
    ]
  },
  {
    id: 'astryx-tpl-settings',
    name: 'Settings & Preferences',
    category: 'Form Page',
    description: 'Structured account settings with Astryx TextInput, Switch, Banner, and Save/Cancel actions.',
    width: 720,
    height: 520,
    background: '#ffffff',
    elements: [
      { type: 'text', name: 'Settings Title', x: 40, y: 36, width: 300, height: 38, text: 'Workspace Settings', color: '#18181b', background: 'transparent', fontSize: 24, fontWeight: '700', astryxComponent: 'Text' },
      { type: 'button', name: 'Profile Avatar', x: 620, y: 34, width: 48, height: 48, text: 'LG', color: '#ffffff', background: '#6f5be8', borderRadius: 999, astryxComponent: 'Avatar' },
      { type: 'button', name: 'Email Input', x: 40, y: 104, width: 340, height: 44, text: 'team@orthese.design', color: '#71717a', background: '#ffffff', borderRadius: 8, astryxComponent: 'TextInput' },
      { type: 'button', name: 'Workspace Input', x: 40, y: 168, width: 340, height: 44, text: 'Orthese Design Studio', color: '#71717a', background: '#ffffff', borderRadius: 8, astryxComponent: 'TextInput' },
      { type: 'button', name: 'Auto-Save Switch', x: 40, y: 236, width: 240, height: 36, text: 'Enable local autosave', color: '#18181b', background: 'transparent', astryxComponent: 'Switch' },
      { type: 'button', name: 'Security Banner', x: 40, y: 298, width: 632, height: 56, text: 'API keys stay encrypted in your OS keychain', color: '#1e3a8a', background: '#eff6ff', borderRadius: 10, astryxComponent: 'Banner' },
      { type: 'button', name: 'Save Changes', x: 40, y: 384, width: 148, height: 38, text: 'Save changes', color: '#ffffff', background: '#18181b', borderRadius: 8, astryxComponent: 'Button', astryxVariant: 'primary' },
      { type: 'button', name: 'Cancel Action', x: 204, y: 384, width: 112, height: 38, text: 'Cancel', color: '#18181b', background: '#f4f4f5', borderRadius: 8, astryxComponent: 'Button', astryxVariant: 'secondary' }
    ]
  },
  {
    id: 'astryx-tpl-pricing',
    name: '3-Tier Pricing',
    category: 'Marketing',
    description: 'Centered pricing header with 3 Astryx Cards, Popular Badge, and plan CTA buttons.',
    width: 840,
    height: 540,
    background: '#ffffff',
    elements: [
      { type: 'text', name: 'Pricing Title', x: 240, y: 32, width: 360, height: 40, text: 'Simple, transparent pricing', color: '#18181b', background: 'transparent', fontSize: 26, fontWeight: '700', astryxComponent: 'Text' },
      { type: 'button', name: 'Popular Badge', x: 360, y: 84, width: 120, height: 28, text: 'Most Popular', color: '#3f3f46', background: '#f4f4f5', borderRadius: 999, astryxComponent: 'Badge' },
      { type: 'rectangle', name: 'Starter Card', x: 36, y: 132, width: 244, height: 280, text: 'Starter — $0/mo · Local-first canvas & UI kit', color: '#18181b', background: '#fafafa', borderRadius: 12, astryxComponent: 'Card' },
      { type: 'rectangle', name: 'Pro Card', x: 298, y: 132, width: 244, height: 280, text: 'Studio Pro — $19/mo · Multi-agent AI & Astryx', color: '#18181b', background: '#fafafa', borderRadius: 12, astryxComponent: 'Card' },
      { type: 'rectangle', name: 'Team Card', x: 560, y: 132, width: 244, height: 280, text: 'Enterprise — Custom · SSO & shared libraries', color: '#18181b', background: '#fafafa', borderRadius: 12, astryxComponent: 'Card' },
      { type: 'button', name: 'Starter CTA', x: 84, y: 432, width: 148, height: 38, text: 'Get Starter', color: '#18181b', background: '#f4f4f5', borderRadius: 8, astryxComponent: 'Button', astryxVariant: 'secondary' },
      { type: 'button', name: 'Pro CTA', x: 346, y: 432, width: 148, height: 38, text: 'Upgrade to Pro', color: '#ffffff', background: '#18181b', borderRadius: 8, astryxComponent: 'Button', astryxVariant: 'primary' },
      { type: 'button', name: 'Team CTA', x: 608, y: 432, width: 148, height: 38, text: 'Contact Sales', color: '#18181b', background: '#f4f4f5', borderRadius: 8, astryxComponent: 'Button', astryxVariant: 'secondary' }
    ]
  },
  {
    id: 'astryx-tpl-auth',
    name: 'Auth Sign-In',
    category: 'Authentication',
    description: 'Clean centered sign-in card with Avatar mark, email/password TextInputs, and primary CTA.',
    width: 520,
    height: 480,
    background: '#f4f4f5',
    elements: [
      { type: 'rectangle', name: 'Auth Card', x: 60, y: 40, width: 400, height: 396, text: '', color: '#18181b', background: '#ffffff', borderRadius: 14, astryxComponent: 'Card' },
      { type: 'button', name: 'Brand Avatar', x: 236, y: 68, width: 48, height: 48, text: 'OD', color: '#ffffff', background: '#6f5be8', borderRadius: 999, astryxComponent: 'Avatar' },
      { type: 'text', name: 'Sign In Heading', x: 140, y: 132, width: 240, height: 36, text: 'Sign in to Orthese Design', color: '#18181b', background: 'transparent', fontSize: 22, fontWeight: '700', astryxComponent: 'Text' },
      { type: 'button', name: 'Email Field', x: 100, y: 188, width: 320, height: 44, text: 'you@company.com', color: '#71717a', background: '#ffffff', borderRadius: 8, astryxComponent: 'TextInput' },
      { type: 'button', name: 'Password Field', x: 100, y: 248, width: 320, height: 44, text: '••••••••••••', color: '#71717a', background: '#ffffff', borderRadius: 8, astryxComponent: 'TextInput' },
      { type: 'button', name: 'Sign In Button', x: 100, y: 316, width: 320, height: 40, text: 'Continue with Email', color: '#ffffff', background: '#18181b', borderRadius: 8, astryxComponent: 'Button', astryxVariant: 'primary' },
      { type: 'button', name: 'SSO Button', x: 100, y: 368, width: 320, height: 38, text: 'Continue with GitHub', color: '#18181b', background: '#f4f4f5', borderRadius: 8, astryxComponent: 'Button', astryxVariant: 'secondary' }
    ]
  }
]

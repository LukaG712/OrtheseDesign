export type ComponentType = 'text' | 'rectangle' | 'button' | 'image'

export type ImageFit = 'cover' | 'contain'

export type LayoutMode = 'free' | 'flex-row' | 'flex-col'
export type AlignItems = 'flex-start' | 'center' | 'flex-end' | 'stretch'
export type JustifyContent = 'flex-start' | 'center' | 'flex-end' | 'space-between'
export type FontWeight = '400' | '500' | '600' | '700' | '800' | '900'
export type TextAlign = 'left' | 'center' | 'right'
export type ShadowSize = 'none' | 'sm' | 'md' | 'lg'
export type HoverEffect = 'none' | 'lift' | 'glow' | 'fade'

export type FramePreset = {
  id: string
  name: string
  width: number
  height: number
}

export const FRAME_PRESETS: FramePreset[] = [
  { id: 'desktop', name: 'Desktop', width: 1440, height: 900 },
  { id: 'laptop', name: 'Laptop', width: 1280, height: 800 },
  { id: 'tablet', name: 'Tablet', width: 768, height: 1024 },
  { id: 'mobile', name: 'Mobile', width: 390, height: 844 }
]

export type Project = {
  id: string
  name: string
  createdAt: number
  updatedAt: number
}

export type LibraryComponent = {
  id: string
  name: string
  category?: string
  description?: string
  type: ComponentType
  text: string
  width: number
  height: number
  color: string
  background: string
  imageUrl?: string
  imageFit?: ImageFit
  fontSize?: number
  fontWeight?: FontWeight
  fontFamily?: string
  borderRadius?: number
  astryxComponent?: string
  astryxVariant?: string
  studioComponent?: string
  studioVariant?: string
  externalLibrary?: string
  externalComponent?: string
  externalVariant?: string
}

export type ColorToken = {
  id: string
  name: string
  value: string
}

export type ScaleToken = {
  id: string
  name: string
  value: number
}

export type TypographyToken = {
  id: string
  name: string
  fontSize: number
  fontWeight: FontWeight
}

export type AstryxThemeId = 'neutral' | 'matcha' | 'butter' | 'chocolate' | 'stone' | 'gothic' | 'y2k'

export type AssistantSettings = {
  enabled: boolean
  provider?: 'openai' | 'anthropic' | 'openrouter' | 'junie'
  endpointUrl: string
  model: string
  animateCursors?: boolean
  defaultUseAstryx?: boolean
  disabledSkillIds?: string[]
}

export type CanvasPreferences = {
  showGrid: boolean
  snapToGrid: boolean
  gridSize: 4 | 8 | 16
  defaultZoom: number
  autosaveDelayMs: number
  defaultFramePreset: 'desktop' | 'tablet' | 'mobile'
}

export type ExportPreferences = {
  defaultFormat: 'react-tailwind' | 'astryx-react' | 'nextjs' | 'html-css'
  defaultDevCommand: string
}

export type WorkspaceSettings = {
  workspaceName: string
  theme: 'dark'
  astryxTheme?: AstryxThemeId
  uiDensity?: 'comfortable' | 'compact'
  defaultSidebarCollapsed?: boolean
  confirmDelete: boolean
  canvas?: CanvasPreferences
  exportDefaults?: ExportPreferences
  assistant?: AssistantSettings
}

export type WorkspaceData = {
  version: 2
  projects: Project[]
  settings: WorkspaceSettings
}

export type LibraryData = {
  version: 2
  components: LibraryComponent[]
  tokens: ColorToken[]
  spacingTokens?: ScaleToken[]
  radiusTokens?: ScaleToken[]
  typographyTokens?: TypographyToken[]
}

export type CanvasFrame = {
  id: string
  name: string
  x: number
  y: number
  width: number
  height: number
  background: string
  backgroundTokenId?: string
  layoutMode?: LayoutMode
  gap?: number
  padding?: number
  alignItems?: AlignItems
  justifyContent?: JustifyContent
  handoffNote?: string
}

export type CanvasCodeReference = {
  path: string
  symbol?: string
  line?: number
  sourceSnapshot?: string
}

export function isSafeCanvasCodeReferencePath(path: string): boolean {
  if (!path || path.length > 300) return false
  const normalizedPath = path.replace(/\\/g, '/')
  return !normalizedPath.startsWith('/') &&
    !/^[a-zA-Z]:/.test(normalizedPath) &&
    !/[:\0\r\n]/.test(normalizedPath) &&
    !normalizedPath.split('/').some(segment => segment === '..')
}

export type CanvasElement = {
  id: string
  frameId: string
  type: ComponentType
  name: string
  x: number
  y: number
  width: number
  height: number
  text: string
  color: string
  background: string
  colorTokenId?: string
  fillTokenId?: string
  radiusTokenId?: string
  typographyTokenId?: string
  componentId?: string
  linkFrameId?: string
  hoverEffect?: HoverEffect
  opacity?: number
  visible?: boolean
  locked?: boolean
  imageUrl?: string
  imageFit?: ImageFit
  fontSize?: number
  fontWeight?: FontWeight
  fontFamily?: string
  textAlign?: TextAlign
  borderRadius?: number
  borderWidth?: number
  borderColor?: string
  shadow?: ShadowSize
  gradient?: string
  groupId?: string
  astryxComponent?: string
  astryxVariant?: string
  studioComponent?: string
  studioVariant?: string
  externalLibrary?: string
  externalComponent?: string
  externalVariant?: string
  handoffNote?: string
  codeReference?: CanvasCodeReference
}

export type CanvasComment = {
  id: string
  frameId: string
  x: number
  y: number
  author: string
  body: string
  createdAt: number
  resolved?: boolean
}

export type CanvasPage = {
  id: string
  name: string
  frames: CanvasFrame[]
  elements: CanvasElement[]
  comments?: CanvasComment[]
}

export type CanvasDocument = {
  version: 2
  title: string
  activePageId: string
  pages: CanvasPage[]
}

export type RecoverySnapshot = {
  projectId: string
  savedAt: number
  document: CanvasDocument
}

export const SAFE_ID_PATTERN = /^[a-zA-Z0-9_-]{1,120}$/
export const SAFE_ASSET_FILENAME_PATTERN = /^[a-zA-Z0-9._-]{1,160}$/

export const defaultCanvasPreferences: CanvasPreferences = {
  showGrid: true,
  snapToGrid: false,
  gridSize: 8,
  defaultZoom: 0.8,
  autosaveDelayMs: 350,
  defaultFramePreset: 'desktop'
}

export const defaultExportPreferences: ExportPreferences = {
  defaultFormat: 'react-tailwind',
  defaultDevCommand: 'npm run dev'
}

export const defaultSettings: WorkspaceSettings = {
  workspaceName: 'Personal workspace',
  theme: 'dark',
  astryxTheme: 'neutral',
  uiDensity: 'comfortable',
  defaultSidebarCollapsed: false,
  confirmDelete: true,
  canvas: defaultCanvasPreferences,
  exportDefaults: defaultExportPreferences
}

export const defaultComponents: LibraryComponent[] = [
  { id: 'component-primary-button', name: 'Primary button', type: 'button', text: 'Get started', width: 150, height: 44, color: '#ffffff', background: '#6f5be8', borderRadius: 8, fontSize: 13, fontWeight: '600' },
  { id: 'component-heading', name: 'Heading', type: 'text', text: 'Your next big idea', width: 260, height: 52, color: '#292735', background: 'transparent', fontSize: 24, fontWeight: '700' },
  { id: 'component-soft-card', name: 'Soft card', type: 'rectangle', text: '', width: 220, height: 140, color: '#292735', background: '#eeeaff', borderRadius: 12 }
]

export const defaultTokens: ColorToken[] = [
  { id: 'token-brand', name: 'Brand violet', value: '#6f5be8' },
  { id: 'token-ink', name: 'Ink', value: '#292735' },
  { id: 'token-surface', name: 'Soft surface', value: '#eeeaff' }
]

export const defaultSpacingTokens: ScaleToken[] = [
  { id: 'space-sm', name: 'Space SM', value: 8 },
  { id: 'space-md', name: 'Space MD', value: 16 },
  { id: 'space-lg', name: 'Space LG', value: 24 }
]

export const defaultRadiusTokens: ScaleToken[] = [
  { id: 'radius-sm', name: 'Radius SM', value: 4 },
  { id: 'radius-md', name: 'Radius MD', value: 8 },
  { id: 'radius-lg', name: 'Radius LG', value: 16 }
]

export const defaultTypographyTokens: TypographyToken[] = [
  { id: 'type-display', name: 'Display', fontSize: 32, fontWeight: '700' },
  { id: 'type-heading', name: 'Heading', fontSize: 22, fontWeight: '700' },
  { id: 'type-body', name: 'Body', fontSize: 14, fontWeight: '400' },
  { id: 'type-caption', name: 'Caption', fontSize: 11, fontWeight: '500' }
]

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

export function isComponentType(value: unknown): value is ComponentType {
  return value === 'text' || value === 'rectangle' || value === 'button' || value === 'image'
}

export function isProject(value: unknown): value is Project {
  return isRecord(value) && typeof value.id === 'string' && typeof value.name === 'string' &&
    typeof value.createdAt === 'number' && Number.isFinite(value.createdAt) &&
    typeof value.updatedAt === 'number' && Number.isFinite(value.updatedAt)
}

export function isLibraryComponent(value: unknown): value is LibraryComponent {
  return isRecord(value) && typeof value.id === 'string' && typeof value.name === 'string' &&
    isComponentType(value.type) &&
    typeof value.text === 'string' &&
    typeof value.width === 'number' && Number.isFinite(value.width) && value.width > 0 &&
    typeof value.height === 'number' && Number.isFinite(value.height) && value.height > 0 &&
    typeof value.color === 'string' && typeof value.background === 'string' &&
    (value.imageUrl === undefined || typeof value.imageUrl === 'string') &&
    (value.imageFit === undefined || value.imageFit === 'cover' || value.imageFit === 'contain')
}

export function isColorToken(value: unknown): value is ColorToken {
  return isRecord(value) && typeof value.id === 'string' && typeof value.name === 'string' &&
    typeof value.value === 'string' && /^#[\da-f]{6}$/i.test(value.value)
}

export function isScaleToken(value: unknown): value is ScaleToken {
  return isRecord(value) && typeof value.id === 'string' && typeof value.name === 'string' &&
    typeof value.value === 'number' && Number.isFinite(value.value) && value.value >= 0
}

export function isFrame(value: unknown): value is CanvasFrame {
  return isRecord(value) && typeof value.id === 'string' && typeof value.name === 'string' &&
    typeof value.x === 'number' && Number.isFinite(value.x) &&
    typeof value.y === 'number' && Number.isFinite(value.y) &&
    typeof value.width === 'number' && Number.isFinite(value.width) && value.width > 0 &&
    typeof value.height === 'number' && Number.isFinite(value.height) && value.height > 0 &&
    typeof value.background === 'string'
}

export function isCanvasElement(value: unknown): value is CanvasElement {
  return isRecord(value) && typeof value.id === 'string' && typeof value.frameId === 'string' &&
    isComponentType(value.type) &&
    typeof value.name === 'string' &&
    typeof value.x === 'number' && Number.isFinite(value.x) &&
    typeof value.y === 'number' && Number.isFinite(value.y) &&
    typeof value.width === 'number' && Number.isFinite(value.width) && value.width > 0 &&
    typeof value.height === 'number' && Number.isFinite(value.height) && value.height > 0 &&
    typeof value.text === 'string' &&
    typeof value.color === 'string' && typeof value.background === 'string' &&
    (value.opacity === undefined || (typeof value.opacity === 'number' && Number.isFinite(value.opacity) && value.opacity >= 0 && value.opacity <= 1)) &&
    (value.visible === undefined || typeof value.visible === 'boolean') &&
    (value.locked === undefined || typeof value.locked === 'boolean') &&
    (value.imageUrl === undefined || typeof value.imageUrl === 'string') &&
    (value.imageFit === undefined || value.imageFit === 'cover' || value.imageFit === 'contain') &&
    (value.codeReference === undefined || isCanvasCodeReference(value.codeReference))
}

function isCanvasCodeReference(value: unknown): value is CanvasCodeReference {
  if (!isRecord(value) || typeof value.path !== 'string' || !isSafeCanvasCodeReferencePath(value.path)) return false
  return (value.symbol === undefined || (typeof value.symbol === 'string' && value.symbol.length <= 160)) &&
    (value.line === undefined || (typeof value.line === 'number' && Number.isInteger(value.line) && value.line >= 1 && value.line <= 1_000_000)) &&
    (value.sourceSnapshot === undefined || (typeof value.sourceSnapshot === 'string' && value.sourceSnapshot.length <= 10_000))
}

export function createDefaultPage(id = 'page-1', name = 'Page 1'): CanvasPage {
  return {
    id,
    name,
    frames: [{ id: 'frame-start', name: 'Desktop', x: 180, y: 120, width: 760, height: 540, background: '#ffffff', layoutMode: 'free', gap: 16, padding: 24 }],
    elements: []
  }
}

export function createDefaultDocument(title = 'Untitled design'): CanvasDocument {
  const page = createDefaultPage()
  return {
    version: 2,
    title,
    activePageId: page.id,
    pages: [page]
  }
}

const VALID_FONT_WEIGHTS = new Set(['400', '500', '600', '700', '800', '900'])

function isSafeEndpointSetting(provider: AssistantSettings['provider'], endpointUrl: string): boolean {
  const trimmed = endpointUrl.trim()
  if (!trimmed) return true
  if (provider === 'junie') {
    if (trimmed.length > 260 || /[;&|`$<>^%!()\r\n\0]/.test(trimmed)) return false
    const lower = trimmed.toLowerCase()
    if (lower === 'junie' || lower === 'junie.exe' || lower === 'junie.cmd') return true
    if (trimmed.startsWith('/') || /^[a-zA-Z]:[\\/]/.test(trimmed)) {
      const base = trimmed.split(/[\\/]/).pop()?.toLowerCase() ?? ''
      return base === 'junie' || base === 'junie.exe' || base === 'junie.cmd'
    }
    return false
  }
  try {
    const parsed = new URL(trimmed)
    if (parsed.username || parsed.password) return false
    if (['localhost', '127.0.0.1', '::1', '[::1]'].includes(parsed.hostname)) {
      return parsed.protocol === 'http:' || parsed.protocol === 'https:'
    }
    return parsed.protocol === 'https:'
  } catch {
    return false
  }
}

export function isTypographyToken(value: unknown): value is TypographyToken {
  return isRecord(value) && typeof value.id === 'string' && typeof value.name === 'string' &&
    typeof value.fontSize === 'number' && Number.isFinite(value.fontSize) && value.fontSize > 0 &&
    typeof value.fontWeight === 'string' && VALID_FONT_WEIGHTS.has(value.fontWeight)
}

export function isCanvasComment(value: unknown): value is CanvasComment {
  return isRecord(value) && typeof value.id === 'string' && typeof value.frameId === 'string' &&
    typeof value.x === 'number' && Number.isFinite(value.x) &&
    typeof value.y === 'number' && Number.isFinite(value.y) &&
    typeof value.author === 'string' && typeof value.body === 'string' &&
    typeof value.createdAt === 'number' && Number.isFinite(value.createdAt)
}

function sanitizePage(value: unknown): CanvasPage | null {
  if (!isRecord(value) || typeof value.id !== 'string' || typeof value.name !== 'string') return null
  if (!Array.isArray(value.frames) || !Array.isArray(value.elements)) return null
  const frames = value.frames.filter(isFrame)
  if (frames.length === 0) return null
  const frameIds = new Set(frames.map((frame) => frame.id))
  const elements = value.elements.filter(isCanvasElement).filter((element) => frameIds.has(element.frameId))
  const comments = Array.isArray(value.comments)
    ? value.comments.filter(isCanvasComment).filter((comment) => frameIds.has(comment.frameId))
    : []
  return { id: value.id, name: value.name || 'Page', frames, elements, comments }
}

export function normalizeCanvasDocument(saved: unknown, fallbackTitle?: string): CanvasDocument {
  if (!isRecord(saved) || typeof saved.title !== 'string') {
    return createDefaultDocument(fallbackTitle ?? 'Untitled design')
  }

  const title = saved.title.trim() || fallbackTitle || 'Untitled design'

  if (Array.isArray(saved.pages)) {
    const pages = saved.pages.map(sanitizePage).filter((page): page is CanvasPage => page !== null)
    if (pages.length === 0) return createDefaultDocument(title)
    const activePageId = typeof saved.activePageId === 'string' && pages.some((p) => p.id === saved.activePageId)
      ? saved.activePageId
      : pages[0].id
    return { version: 2, title, activePageId, pages }
  }

  if (Array.isArray(saved.frames) && Array.isArray(saved.elements)) {
    const frames = saved.frames.filter(isFrame)
    if (frames.length === 0) return createDefaultDocument(title)
    const frameIds = new Set(frames.map((frame) => frame.id))
    const elements = saved.elements.filter(isCanvasElement).filter((element) => frameIds.has(element.frameId))
    return {
      version: 2,
      title,
      activePageId: 'page-1',
      pages: [{ id: 'page-1', name: 'Page 1', frames, elements, comments: [] }]
    }
  }

  return createDefaultDocument(title)
}

export function normalizeSettings(saved: unknown): WorkspaceSettings {
  if (!isRecord(saved)) return defaultSettings
  const rawAssistant = isRecord(saved.assistant) ? saved.assistant : null
  const provider =
    rawAssistant?.provider === 'openai' ||
    rawAssistant?.provider === 'anthropic' ||
    rawAssistant?.provider === 'openrouter' ||
    rawAssistant?.provider === 'junie'
      ? rawAssistant.provider
      : 'openrouter'
  const rawEndpoint = typeof rawAssistant?.endpointUrl === 'string' ? rawAssistant.endpointUrl.trim() : ''
  const assistant: AssistantSettings | undefined = rawAssistant
    ? {
        enabled: typeof rawAssistant.enabled === 'boolean' ? rawAssistant.enabled : false,
        provider,
        endpointUrl: isSafeEndpointSetting(provider, rawEndpoint) ? rawEndpoint : '',
        model: typeof rawAssistant.model === 'string' ? rawAssistant.model.trim() : '',
        animateCursors: typeof rawAssistant.animateCursors === 'boolean' ? rawAssistant.animateCursors : true,
        defaultUseAstryx: typeof rawAssistant.defaultUseAstryx === 'boolean' ? rawAssistant.defaultUseAstryx : true,
        disabledSkillIds: Array.isArray(rawAssistant.disabledSkillIds)
          ? rawAssistant.disabledSkillIds.filter((id): id is string => typeof id === 'string')
          : []
      }
    : undefined

  const rawCanvas = isRecord(saved.canvas) ? saved.canvas : null
  const gridSize = rawCanvas?.gridSize === 4 || rawCanvas?.gridSize === 8 || rawCanvas?.gridSize === 16 ? rawCanvas.gridSize : 8
  const defaultZoom = typeof rawCanvas?.defaultZoom === 'number' && rawCanvas.defaultZoom >= 0.3 && rawCanvas.defaultZoom <= 2
    ? rawCanvas.defaultZoom
    : defaultCanvasPreferences.defaultZoom
  const autosaveDelayMs = typeof rawCanvas?.autosaveDelayMs === 'number' && rawCanvas.autosaveDelayMs >= 200 && rawCanvas.autosaveDelayMs <= 5000
    ? rawCanvas.autosaveDelayMs
    : defaultCanvasPreferences.autosaveDelayMs
  const defaultFramePreset = rawCanvas?.defaultFramePreset === 'tablet' || rawCanvas?.defaultFramePreset === 'mobile'
    ? rawCanvas.defaultFramePreset
    : 'desktop'
  const canvas: CanvasPreferences = {
    showGrid: typeof rawCanvas?.showGrid === 'boolean' ? rawCanvas.showGrid : defaultCanvasPreferences.showGrid,
    snapToGrid: typeof rawCanvas?.snapToGrid === 'boolean' ? rawCanvas.snapToGrid : defaultCanvasPreferences.snapToGrid,
    gridSize,
    defaultZoom,
    autosaveDelayMs,
    defaultFramePreset
  }

  const rawExport = isRecord(saved.exportDefaults) ? saved.exportDefaults : null
  const validFormats = ['react-tailwind', 'astryx-react', 'nextjs', 'html-css'] as const
  const defaultFormat = typeof rawExport?.defaultFormat === 'string' && (validFormats as readonly string[]).includes(rawExport.defaultFormat)
    ? (rawExport.defaultFormat as ExportPreferences['defaultFormat'])
    : defaultExportPreferences.defaultFormat
  const exportDefaults: ExportPreferences = {
    defaultFormat,
    defaultDevCommand: typeof rawExport?.defaultDevCommand === 'string' && rawExport.defaultDevCommand.trim()
      ? rawExport.defaultDevCommand.trim()
      : defaultExportPreferences.defaultDevCommand
  }

  const validAstryxThemes: AstryxThemeId[] = ['neutral', 'matcha', 'butter', 'chocolate', 'stone', 'gothic', 'y2k']
  const astryxTheme: AstryxThemeId = typeof saved.astryxTheme === 'string' && validAstryxThemes.includes(saved.astryxTheme as AstryxThemeId)
    ? (saved.astryxTheme as AstryxThemeId)
    : 'neutral'
  return {
    workspaceName: typeof saved.workspaceName === 'string' && saved.workspaceName.trim() ? saved.workspaceName : defaultSettings.workspaceName,
    theme: 'dark',
    astryxTheme,
    uiDensity: saved.uiDensity === 'compact' ? 'compact' : 'comfortable',
    defaultSidebarCollapsed: typeof saved.defaultSidebarCollapsed === 'boolean' ? saved.defaultSidebarCollapsed : false,
    confirmDelete: typeof saved.confirmDelete === 'boolean' ? saved.confirmDelete : defaultSettings.confirmDelete,
    canvas,
    exportDefaults,
    ...(assistant ? { assistant } : {})
  }
}

export function normalizeWorkspaceData(saved: unknown): WorkspaceData {
  if (!isRecord(saved)) {
    return { version: 2, projects: [], settings: defaultSettings }
  }
  const projects = Array.isArray(saved.projects)
    ? saved.projects.filter(isProject).sort((left, right) => right.updatedAt - left.updatedAt)
    : []
  return {
    version: 2,
    projects,
    settings: normalizeSettings(saved.settings)
  }
}

export function normalizeLibraryData(saved: unknown): LibraryData {
  if (!isRecord(saved)) {
    return {
      version: 2,
      components: defaultComponents,
      tokens: defaultTokens,
      spacingTokens: defaultSpacingTokens,
      radiusTokens: defaultRadiusTokens,
      typographyTokens: defaultTypographyTokens
    }
  }
  const components = Array.isArray(saved.components) ? saved.components.filter(isLibraryComponent) : defaultComponents
  const tokens = Array.isArray(saved.tokens) ? saved.tokens.filter(isColorToken) : defaultTokens
  const spacingTokens = Array.isArray(saved.spacingTokens) ? saved.spacingTokens.filter(isScaleToken) : defaultSpacingTokens
  const radiusTokens = Array.isArray(saved.radiusTokens) ? saved.radiusTokens.filter(isScaleToken) : defaultRadiusTokens
  const typographyTokens = Array.isArray(saved.typographyTokens) ? saved.typographyTokens.filter(isTypographyToken) : defaultTypographyTokens
  return { version: 2, components, tokens, spacingTokens, radiusTokens, typographyTokens }
}

/**
 * Resolves a color value from an optional bound token ID, falling back to the literal color.
 */
export function resolveColorToken(tokenId: string | undefined, fallback: string, tokens?: ColorToken[]): string {
  if (!tokenId || !tokens) return fallback
  return tokens.find((token) => token.id === tokenId)?.value ?? fallback
}

/**
 * Resolves a numeric radius value from an optional bound radius token ID.
 */
export function resolveScaleToken(tokenId: string | undefined, fallback: number | undefined, tokens?: ScaleToken[]): number | undefined {
  if (!tokenId || !tokens) return fallback
  return tokens.find((token) => token.id === tokenId)?.value ?? fallback
}

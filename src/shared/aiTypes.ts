import type { CanvasElement, CanvasFrame, FontWeight, LayoutMode } from './schema'

export type AiProviderId = 'openai' | 'anthropic' | 'openrouter' | 'junie'

export type AiProviderPreset = {
  id: AiProviderId
  label: string
  defaultBaseUrl: string
  defaultModel: string
  placeholderKey: string
  isCli?: boolean
}

export const AI_PROVIDER_PRESETS: Record<AiProviderId, AiProviderPreset> = {
  openrouter: {
    id: 'openrouter',
    label: 'OpenRouter',
    defaultBaseUrl: 'https://openrouter.ai/api/v1',
    defaultModel: 'anthropic/claude-3.5-sonnet',
    placeholderKey: 'sk-or-v1-...'
  },
  openai: {
    id: 'openai',
    label: 'OpenAI',
    defaultBaseUrl: 'https://api.openai.com/v1',
    defaultModel: 'gpt-4o-mini',
    placeholderKey: 'sk-...'
  },
  anthropic: {
    id: 'anthropic',
    label: 'Anthropic Claude',
    defaultBaseUrl: 'https://api.anthropic.com/v1',
    defaultModel: 'claude-3-5-sonnet-latest',
    placeholderKey: 'sk-ant-...'
  },
  junie: {
    id: 'junie',
    label: 'Junie CLI (Junie Lite)',
    defaultBaseUrl: 'junie',
    defaultModel: 'auto',
    placeholderKey: 'Optional - leave blank for Junie Lite, or perm-...',
    isCli: true
  }
}

export type AiRequestConfig = {
  provider: AiProviderId
  baseUrl?: string
  model: string
  skillInstructions?: string
  skillLocations?: string[]
}

export type AiKeyStatus = Record<AiProviderId, boolean>

export type AiUsageEvent = {
  provider: AiProviderId
  model: string
  inputTokens: number
  outputTokens: number
}

export type AiUsageRecord = AiUsageEvent & {
  date: string
  requests: number
}

export type AiGeneratedElement = {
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
  fontWeight?: FontWeight
  borderRadius?: number
  astryxComponent?: string
  astryxVariant?: string
}

export type AiCanvasGenerateOptions = {
  useAstryx?: boolean
  existingFrame?: AiFrameSnapshot
}

export type AiCanvasPlan = {
  frameName: string
  width: number
  height: number
  background: string
  layoutMode?: LayoutMode
  gap?: number
  padding?: number
  elements: AiGeneratedElement[]
}

export type AiCritiqueSuggestion = {
  title: string
  detail: string
  targetElementId?: string
  patch?: Partial<Pick<CanvasElement, 'color' | 'background' | 'fontSize' | 'fontWeight' | 'borderRadius' | 'text' | 'x' | 'y' | 'width' | 'height'>>
}

export type AiCritiqueResult = {
  score: number
  summary: string
  suggestions: AiCritiqueSuggestion[]
}

export type AiThemeResult = {
  name: string
  colorTokens: { name: string; value: string }[]
  radiusTokens: { name: string; value: number }[]
}

export type AiCodePatchContext = {
  filePath: string
  line: number
  column: number
  tagName: string
  className: string
  textContent: string
  snippet?: string
  instruction: string
}

export type AiFrameSnapshot = {
  frame: CanvasFrame
  elements: CanvasElement[]
}

export type AiResult<T> = { ok: true; data: T } | { ok: false; error: string }

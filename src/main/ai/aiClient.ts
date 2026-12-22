import { spawn } from 'node:child_process'
import { isAbsolute, win32 } from 'node:path'
import {
  AI_PROVIDER_PRESETS,
  type AiCanvasPlan,
  type AiCodePatchContext,
  type AiCritiqueResult,
  type AiFrameSnapshot,
  type AiGeneratedElement,
  type AiRequestConfig,
  type AiResult,
  type AiUsageEvent,
  type AiThemeResult
} from '../../shared/aiTypes'
import { parseAssistantProposal, type AssistantProposal } from '../../shared/assistantProposals'
import { isSafeAiBaseUrl, readJsonWithSizeLimit } from '../security'

export type FetchLike = typeof fetch
export type AiUsageRecorder = (usage: AiUsageEvent) => void | Promise<void>

export type JunieCliRunner = (
  binary: string,
  args: string[],
  env: NodeJS.ProcessEnv,
  timeoutMs: number
) => Promise<{ stdout: string; stderr: string; exitCode: number | null }>

let customJunieRunner: JunieCliRunner | null = null

const MAX_JUNIE_OUTPUT_BYTES = 4 * 1024 * 1024 // 4 MB
const MAX_AI_RESPONSE_BYTES = 4 * 1024 * 1024 // 4 MB
const ALLOWED_JUNIE_BASENAMES = new Set(['junie', 'junie.exe', 'junie.cmd'])
const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '::1', '[::1]'])

export function setJunieCliRunnerForTests(runner: JunieCliRunner | null): void {
  customJunieRunner = runner
}

export function validateAiBaseUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim()
  let parsed: URL
  try {
    parsed = new URL(trimmed)
  } catch {
    throw new Error('Invalid AI provider base URL.')
  }
  if (parsed.username || parsed.password) {
    throw new Error('AI provider base URL cannot contain embedded credentials.')
  }
  const isHttps = parsed.protocol === 'https:'
  const isLocalHttp = parsed.protocol === 'http:' && LOOPBACK_HOSTS.has(parsed.hostname.toLowerCase())
  if (!isHttps && !isLocalHttp) {
    throw new Error('AI provider base URL must use https:// (or http:// only for localhost/loopback).')
  }
  if (!isSafeAiBaseUrl(trimmed)) {
    throw new Error('AI provider base URL cannot target private or link-local addresses.')
  }
  return trimmed.replace(/\/+$/, '')
}

export function isSafeJunieBinary(binary: string): boolean {
  if (typeof binary !== 'string') return false
  const trimmed = binary.trim()
  if (!trimmed || trimmed.length > 260) return false
  if (/[;&|`$<>^%!()\r\n\0]/.test(trimmed)) return false
  const lower = trimmed.toLowerCase()
  if (ALLOWED_JUNIE_BASENAMES.has(lower)) return true
  if (isAbsolute(trimmed) || /^[a-zA-Z]:[\\/]/.test(trimmed)) {
    return ALLOWED_JUNIE_BASENAMES.has(win32.basename(trimmed).toLowerCase())
  }
  return false
}

export function buildJunieCliArgs(
  config: AiRequestConfig,
  systemPrompt: string,
  userPrompt: string
): string[] {
  const args = [
    '--skip-update-check',
    '--output-format',
    'text',
    '--agent-mode',
    'chat'
  ]
  const model = config.model.trim()
  if (model && model.toLowerCase() !== 'auto') {
    args.push('--model', model)
  }
  if (Array.isArray(config.skillLocations)) {
    for (const loc of config.skillLocations) {
      if (loc.trim()) {
        args.push('--skill-location', loc.trim())
      }
    }
  }
  args.push('--system-prompt', systemPrompt, '--task', userPrompt)
  return args
}

function runJunieProcess(
  binary: string,
  args: string[],
  env: NodeJS.ProcessEnv,
  timeoutMs: number
): Promise<{ stdout: string; stderr: string; exitCode: number | null }> {
  return new Promise((resolvePromise, rejectPromise) => {
    const cleanEnv = { ...env }
    delete cleanEnv.ELECTRON_RUN_AS_NODE
    delete cleanEnv.ELECTRON_RENDERER_URL

    const isWindowsCmd =
      process.platform === 'win32' &&
      (binary.toLowerCase().endsWith('.cmd') || binary.toLowerCase() === 'junie')

    const child = isWindowsCmd
      ? spawn(process.env.ComSpec || 'cmd.exe', ['/d', '/s', '/c', binary, ...args], {
          env: cleanEnv,
          shell: false,
          windowsHide: true,
          stdio: ['ignore', 'pipe', 'pipe']
        })
      : spawn(binary, args, {
          env: cleanEnv,
          shell: false,
          windowsHide: true,
          stdio: ['ignore', 'pipe', 'pipe']
        })

    let stdout = ''
    let stderr = ''
    let stdoutBytes = 0
    let stderrBytes = 0
    let settled = false

    const timer = setTimeout(() => {
      if (settled) return
      settled = true
      child.kill()
      rejectPromise(new Error('Junie CLI timed out after 90 seconds.'))
    }, timeoutMs)

    child.stdout?.on('data', (chunk: Buffer | string) => {
      const buf = typeof chunk === 'string' ? Buffer.from(chunk, 'utf8') : chunk
      stdoutBytes += buf.byteLength
      if (stdoutBytes > MAX_JUNIE_OUTPUT_BYTES) {
        if (!settled) {
          settled = true
          clearTimeout(timer)
          child.kill()
          rejectPromise(new Error('Junie CLI output exceeded the 4 MB safety limit.'))
        }
        return
      }
      stdout += buf.toString('utf8')
    })
    child.stderr?.on('data', (chunk: Buffer | string) => {
      const buf = typeof chunk === 'string' ? Buffer.from(chunk, 'utf8') : chunk
      stderrBytes += buf.byteLength
      if (stderrBytes > MAX_JUNIE_OUTPUT_BYTES) {
        if (!settled) {
          settled = true
          clearTimeout(timer)
          child.kill()
          rejectPromise(new Error('Junie CLI error output exceeded the 4 MB safety limit.'))
        }
        return
      }
      stderr += buf.toString('utf8')
    })
    child.once('error', (err: NodeJS.ErrnoException) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      if (err.code === 'ENOENT') {
        rejectPromise(
          new Error(
            `Junie CLI binary "${binary}" was not found on PATH. Install Junie CLI (curl -fsSL https://junie.jetbrains.com/install.sh | bash or npm install -g @jetbrains/junie-cli) and sign in with your JetBrains Account for Junie Lite.`
          )
        )
        return
      }
      rejectPromise(err)
    })
    child.once('close', (exitCode) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      resolvePromise({ stdout, stderr, exitCode })
    })
  })
}

async function callJunieCli(
  config: AiRequestConfig,
  apiKey: string,
  systemPrompt: string,
  userPrompt: string
): Promise<string> {
  const binary = (config.baseUrl?.trim() || AI_PROVIDER_PRESETS.junie.defaultBaseUrl).trim()
  if (!isSafeJunieBinary(binary)) {
    throw new Error('Invalid Junie CLI binary path. Must be "junie" or a direct path to the junie executable.')
  }
  const args = buildJunieCliArgs(config, systemPrompt, userPrompt)
  const env: NodeJS.ProcessEnv = { ...process.env }
  if (apiKey.trim()) {
    env.JUNIE_API_KEY = apiKey.trim()
  }
  const runner = customJunieRunner ?? runJunieProcess
  const { stdout, stderr, exitCode } = await runner(binary, args, env, 90_000)
  if (exitCode !== 0) {
    const detail = (stderr || stdout).trim().slice(0, 300)
    throw new Error(
      `Junie CLI exited with code ${exitCode ?? 'unknown'}${detail ? `: ${detail}` : '. Run `junie` once in your terminal to sign in (Junie Lite uses your JetBrains Account).'}`
    )
  }
  const output = stdout.trim()
  if (!output) {
    throw new Error('Empty response from Junie CLI.')
  }
  return output
}

function findBalancedJsonObject(text: string): unknown | undefined {
  for (let start = text.indexOf('{'); start !== -1; start = text.indexOf('{', start + 1)) {
    let depth = 0
    let inString = false
    let escaped = false
    for (let i = start; i < text.length; i++) {
      const ch = text[i]
      if (inString) {
        if (escaped) escaped = false
        else if (ch === '\\') escaped = true
        else if (ch === '"') inString = false
        continue
      }
      if (ch === '"') {
        inString = true
      } else if (ch === '{') {
        depth += 1
      } else if (ch === '}') {
        depth -= 1
        if (depth === 0) {
          try {
            return JSON.parse(text.slice(start, i + 1)) as unknown
          } catch {
            break
          }
        }
      }
    }
  }
  return undefined
}

/**
 * Extracts a JSON object from an LLM text response (handling optional ```json fences).
 */
export function extractJsonObject(rawText: string): unknown {
  const trimmed = rawText.trim()
  const fenceRegex = /```(?:json)?\s*([\s\S]*?)```/gi
  let match: RegExpExecArray | null
  while ((match = fenceRegex.exec(trimmed)) !== null) {
    const parsedFence = findBalancedJsonObject(match[1])
    if (parsedFence !== undefined) return parsedFence
  }
  const parsedBalanced = findBalancedJsonObject(trimmed)
  if (parsedBalanced !== undefined) return parsedBalanced
  throw new Error('Model response did not contain a valid JSON object.')
}

async function callProvider(
  config: AiRequestConfig,
  apiKey: string,
  systemPrompt: string,
  userPrompt: string,
  fetchImpl: FetchLike = fetch,
  recordUsage?: AiUsageRecorder
): Promise<string> {
  const effectiveSystemPrompt = config.skillInstructions?.trim()
    ? `${systemPrompt}\n\n${config.skillInstructions.trim()}`
    : systemPrompt

  if (config.provider === 'junie') {
    return callJunieCli(config, apiKey, effectiveSystemPrompt, userPrompt)
  }

  const preset = AI_PROVIDER_PRESETS[config.provider]
  const baseUrl = validateAiBaseUrl(config.baseUrl?.trim() || preset.defaultBaseUrl)
  const model = config.model.trim() || preset.defaultModel

  if (!apiKey.trim()) {
    throw new Error(`No API key saved for ${preset.label}. Add your key in Settings → AI Providers.`)
  }

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 45_000)

  try {
    if (config.provider === 'anthropic') {
      const response = await fetchImpl(`${baseUrl}/messages`, {
        method: 'POST',
        redirect: 'error',
        signal: controller.signal,
        headers: {
          'content-type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01'
        },
        body: JSON.stringify({
          model,
          max_tokens: 4096,
          system: effectiveSystemPrompt,
          messages: [{ role: 'user', content: userPrompt }]
        })
      })

      if (!response.ok) {
        const body = await response.text().catch(() => '')
        throw new Error(`Anthropic API error (${response.status}): ${body.slice(0, 200)}`)
      }
      const json = await readJsonWithSizeLimit(response, MAX_AI_RESPONSE_BYTES) as { content?: { type?: string; text?: string }[]; usage?: unknown }
      await reportProviderUsage(recordUsage, config.provider, model, json.usage)
      const text = json.content?.find((block) => block.type === 'text')?.text
      if (!text) throw new Error('Empty response from Anthropic.')
      return text
    }

    // OpenAI & OpenRouter share the OpenAI Chat Completions format
    const headers: Record<string, string> = {
      'content-type': 'application/json',
      authorization: `Bearer ${apiKey}`
    }
    if (config.provider === 'openrouter') {
      headers['HTTP-Referer'] = 'https://github.com/LukaG712/OrtheseDesign'
      headers['X-Title'] = 'Orthese Design'
    }

    const response = await fetchImpl(`${baseUrl}/chat/completions`, {
      method: 'POST',
      redirect: 'error',
      signal: controller.signal,
      headers,
      body: JSON.stringify({
        model,
        temperature: 0.4,
        messages: [
          { role: 'system', content: effectiveSystemPrompt },
          { role: 'user', content: userPrompt }
        ]
      })
    })

    if (!response.ok) {
      const body = await response.text().catch(() => '')
      throw new Error(`${preset.label} API error (${response.status}): ${body.slice(0, 200)}`)
    }
    const json = await readJsonWithSizeLimit(response, MAX_AI_RESPONSE_BYTES) as { choices?: { message?: { content?: string } }[]; usage?: unknown }
    await reportProviderUsage(recordUsage, config.provider, model, json.usage)
    const text = json.choices?.[0]?.message?.content
    if (!text) throw new Error(`Empty response from ${preset.label}.`)
    return text
  } finally {
    clearTimeout(timeout)
  }
}

function parseTokenCount(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : undefined
}

function extractTokenUsage(value: unknown): Pick<AiUsageEvent, 'inputTokens' | 'outputTokens'> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const usage = value as Record<string, unknown>
  const inputTokens = parseTokenCount(usage.prompt_tokens) ?? parseTokenCount(usage.input_tokens)
  const outputTokens = parseTokenCount(usage.completion_tokens) ?? parseTokenCount(usage.output_tokens)
  if (inputTokens === undefined && outputTokens === undefined) return null
  return { inputTokens: inputTokens ?? 0, outputTokens: outputTokens ?? 0 }
}

async function reportProviderUsage(
  recordUsage: AiUsageRecorder | undefined,
  provider: AiUsageEvent['provider'],
  model: string,
  rawUsage: unknown
): Promise<void> {
  const usage = extractTokenUsage(rawUsage)
  if (!recordUsage || !usage) return
  try {
    await recordUsage({ provider, model, ...usage })
  } catch {
    // Usage persistence must not turn a successful provider response into a failed AI operation.
  }
}

function sanitizeHex(value: unknown, fallback: string): string {
  return typeof value === 'string' && /^#[\da-f]{6}$/i.test(value.trim()) ? value.trim() : fallback
}

function clampNum(value: unknown, fallback: number, min: number, max: number): number {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.round(Math.min(max, Math.max(min, value)))
    : fallback
}

function sanitizeColorOrTransparent(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined
  const trimmed = value.trim()
  if (trimmed === 'transparent') return 'transparent'
  if (/^#[\da-f]{6}$/i.test(trimmed)) return trimmed
  return undefined
}

const VALID_CRITIQUE_WEIGHTS = new Set(['400', '500', '600', '700', '800', '900'])
const VALID_CRITIQUE_ALIGNS = new Set(['left', 'center', 'right'])
const VALID_CRITIQUE_SHADOWS = new Set(['none', 'sm', 'md', 'lg'])
const VALID_ASTRYX_VARIANTS = new Set(['primary', 'secondary', 'neutral'])

export function sanitizeCritiquePatch(raw: unknown): Record<string, unknown> | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined
  const input = raw as Record<string, unknown>
  const out: Record<string, unknown> = {}

  if (typeof input.x === 'number' && Number.isFinite(input.x)) out.x = Math.round(Math.min(5000, Math.max(0, input.x)))
  if (typeof input.y === 'number' && Number.isFinite(input.y)) out.y = Math.round(Math.min(5000, Math.max(0, input.y)))
  if (typeof input.width === 'number' && Number.isFinite(input.width)) out.width = Math.round(Math.min(3000, Math.max(20, input.width)))
  if (typeof input.height === 'number' && Number.isFinite(input.height)) out.height = Math.round(Math.min(3000, Math.max(20, input.height)))
  if (typeof input.fontSize === 'number' && Number.isFinite(input.fontSize)) out.fontSize = Math.round(Math.min(120, Math.max(8, input.fontSize)))
  if (typeof input.borderRadius === 'number' && Number.isFinite(input.borderRadius)) out.borderRadius = Math.round(Math.min(9999, Math.max(0, input.borderRadius)))
  if (typeof input.borderWidth === 'number' && Number.isFinite(input.borderWidth)) out.borderWidth = Math.round(Math.min(20, Math.max(0, input.borderWidth)))
  if (typeof input.opacity === 'number' && Number.isFinite(input.opacity)) out.opacity = Math.min(1, Math.max(0, input.opacity))

  if (typeof input.text === 'string') out.text = input.text.slice(0, 1000)

  const color = sanitizeColorOrTransparent(input.color)
  if (color) out.color = color

  const background = sanitizeColorOrTransparent(input.background)
  if (background) out.background = background

  const borderColor = sanitizeColorOrTransparent(input.borderColor)
  if (borderColor && borderColor !== 'transparent') out.borderColor = borderColor

  if (typeof input.fontWeight === 'string' && VALID_CRITIQUE_WEIGHTS.has(input.fontWeight)) out.fontWeight = input.fontWeight
  if (typeof input.textAlign === 'string' && VALID_CRITIQUE_ALIGNS.has(input.textAlign)) out.textAlign = input.textAlign
  if (typeof input.shadow === 'string' && VALID_CRITIQUE_SHADOWS.has(input.shadow)) out.shadow = input.shadow
  if (typeof input.astryxVariant === 'string' && VALID_ASTRYX_VARIANTS.has(input.astryxVariant)) out.astryxVariant = input.astryxVariant

  if (
    typeof input.gradient === 'string' &&
    /^(?:linear|radial)-gradient\([^;{}<>]+\)$/i.test(input.gradient.trim()) &&
    input.gradient.length <= 300
  ) {
    out.gradient = input.gradient.trim()
  }

  return Object.keys(out).length > 0 ? out : undefined
}

export async function testAiConnection(
  config: AiRequestConfig,
  apiKey: string,
  fetchImpl: FetchLike = fetch,
  recordUsage?: AiUsageRecorder
): Promise<AiResult<{ message: string }>> {
  try {
    const reply = await callProvider(
      config,
      apiKey,
      'Reply with valid JSON: {"status":"ok"}',
      'Ping',
      fetchImpl,
      recordUsage
    )
    extractJsonObject(reply)
    return { ok: true, data: { message: `Connected to ${AI_PROVIDER_PRESETS[config.provider].label} (${config.model || AI_PROVIDER_PRESETS[config.provider].defaultModel}).` } }
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : 'Connection failed.' }
  }
}

const VALID_ASTRYX_COMPONENTS = new Set(['Button', 'Badge', 'Banner', 'Card', 'TextInput', 'Switch', 'Avatar', 'Text', 'ButtonGroup', 'AlertDialog', 'Tabs', 'Breadcrumbs', 'TopNav'])

export async function generateCanvasWithAi(
  config: AiRequestConfig,
  apiKey: string,
  prompt: string,
  fetchImpl: FetchLike = fetch,
  options?: { useAstryx?: boolean; existingFrame?: AiFrameSnapshot },
  recordUsage?: AiUsageRecorder
): Promise<AiResult<AiCanvasPlan>> {
  const astryxInstruction = options?.useAstryx
    ? `\nWhen appropriate, tag elements with "astryxComponent": "Button" | "Badge" | "Banner" | "Card" | "TextInput" | "Switch" | "Avatar" | "Text" and optional "astryxVariant": "primary" | "secondary" | "neutral" so they render as real Meta Astryx components.`
    : ''

  const refineInstruction = options?.existingFrame
    ? `\nYou are REFINING an existing frame. Preserve its overall intent and return the complete updated list of elements for this frame (improving layout, copy, spacing, or adding requested elements).`
    : ''

  const systemPrompt = `You are a senior UI/UX designer inside Orthese Design.
Return ONLY valid JSON matching this schema:
{
  "frameName": "Short Frame Title",
  "width": 760,
  "height": 560,
  "background": "#ffffff",
  "elements": [
    {
      "type": "rectangle" | "text" | "button",
      "name": "Layer Name",
      "x": 40,
      "y": 40,
      "width": 240,
      "height": 48,
      "text": "Visible text (empty for rectangle)",
      "color": "#24232b",
      "background": "#6f5be8" or "transparent",
      "fontSize": 24,
      "fontWeight": "400" | "500" | "600" | "700",
      "borderRadius": 8,
      "astryxComponent": "Button" (optional),
      "astryxVariant": "primary" (optional)
    }
  ]
}
Place rectangles (cards/panels) BEFORE the text and buttons on top of them so z-order layers cleanly. Create 5 to 12 well-spaced, visually polished elements that fit inside the frame bounds without overlapping text.${astryxInstruction}${refineInstruction}`

  const userPrompt = options?.existingFrame
    ? `Existing frame JSON:\n${JSON.stringify(options.existingFrame)}\n\nRefinement request: ${prompt}`
    : `Design request: ${prompt}`

  try {
    const raw = await callProvider(config, apiKey, systemPrompt, userPrompt, fetchImpl, recordUsage)
    const parsed = extractJsonObject(raw) as Record<string, unknown>
    const rawElements = Array.isArray(parsed.elements) ? parsed.elements : []
    const elements: AiGeneratedElement[] = rawElements
      .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object')
      .slice(0, 20)
      .map((item, idx) => {
        const type = item.type === 'text' || item.type === 'button' || item.type === 'rectangle' ? item.type : 'rectangle'
        const weight = typeof item.fontWeight === 'string' && VALID_CRITIQUE_WEIGHTS.has(item.fontWeight)
          ? item.fontWeight as AiGeneratedElement['fontWeight']
          : (type === 'button' ? '600' : '400')
        const astryxComponent = typeof item.astryxComponent === 'string' && VALID_ASTRYX_COMPONENTS.has(item.astryxComponent)
          ? item.astryxComponent
          : undefined
        const astryxVariant = typeof item.astryxVariant === 'string' && item.astryxVariant.trim()
          ? item.astryxVariant.trim()
          : undefined
        return {
          type,
          name: typeof item.name === 'string' && item.name.trim() ? item.name.trim() : `${type} ${idx + 1}`,
          x: clampNum(item.x, 40, 0, 1400),
          y: clampNum(item.y, 40 + idx * 48, 0, 1400),
          width: clampNum(item.width, type === 'button' ? 160 : 260, 24, 1400),
          height: clampNum(item.height, type === 'button' ? 44 : type === 'text' ? 44 : 140, 20, 900),
          text: typeof item.text === 'string' ? item.text : (type === 'rectangle' ? '' : 'Label'),
          color: sanitizeHex(item.color, type === 'button' ? '#ffffff' : '#24232b'),
          background: type === 'text' ? 'transparent' : sanitizeHex(item.background, type === 'button' ? '#6f5be8' : '#f3f1fa'),
          fontSize: clampNum(item.fontSize, type === 'button' ? 13 : 16, 10, 72),
          fontWeight: weight,
          borderRadius: clampNum(item.borderRadius, type === 'button' ? 8 : 10, 0, 9999),
          ...(astryxComponent ? { astryxComponent } : {}),
          ...(astryxVariant ? { astryxVariant } : {})
        }
      })

    if (elements.length === 0) {
      return { ok: false, error: 'AI returned no canvas elements. Try a more specific prompt.' }
    }

    return {
      ok: true,
      data: {
        frameName: typeof parsed.frameName === 'string' && parsed.frameName.trim()
          ? parsed.frameName.trim()
          : (options?.existingFrame?.frame.name ?? 'AI Design'),
        width: clampNum(parsed.width, options?.existingFrame?.frame.width ?? 760, 320, 1440),
        height: clampNum(parsed.height, options?.existingFrame?.frame.height ?? 560, 320, 1200),
        background: sanitizeHex(parsed.background, options?.existingFrame?.frame.background ?? '#ffffff'),
        elements
      }
    }
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : 'Canvas generation failed.' }
  }
}

export async function critiqueFrameWithAi(
  config: AiRequestConfig,
  apiKey: string,
  snapshot: AiFrameSnapshot,
  fetchImpl: FetchLike = fetch,
  recordUsage?: AiUsageRecorder
): Promise<AiResult<AiCritiqueResult>> {
  const systemPrompt = `You are a principal product design & accessibility critic inside Orthese Design, auditing against Web Interface Guidelines:
- Contrast & legibility: body text >= 4.5:1 contrast, headings/buttons >= 3:1; avoid low-contrast muted text on dark surfaces.
- Interactive targets: primary buttons and inputs should be at least 36-44px tall with generous horizontal padding and clear action verbs.
- Visual hierarchy & spacing: enforce an 8px spacing rhythm, clear typographic scale contrast between display/heading/body, and avoid cramped overlapping layers.
- Restraint & clarity: prefer clean obsidian/neutral surfaces with a single primary accent color and concise, scannable copy.
Return ONLY valid JSON:
{
  "score": 82,
  "summary": "Brief 1-sentence assessment covering hierarchy, spacing, and accessibility",
  "suggestions": [
    {
      "title": "Short improvement title",
      "detail": "Concrete reason citing hierarchy, spacing, contrast, or target size",
      "targetElementId": "existing element id from input",
      "patch": { "color": "#f4f4f5", "background": "#3b82f6", "fontSize": 28, "borderRadius": 10 }
    }
  ]
}`

  try {
    const raw = await callProvider(config, apiKey, systemPrompt, JSON.stringify(snapshot), fetchImpl, recordUsage)
    const parsed = extractJsonObject(raw) as Record<string, unknown>
    const validIds = new Set(snapshot.elements.map((el) => el.id))
    const rawSuggestions = Array.isArray(parsed.suggestions) ? parsed.suggestions : []
    const suggestions = rawSuggestions
      .filter((s): s is Record<string, unknown> => Boolean(s) && typeof s === 'object')
      .slice(0, 6)
      .map((s) => {
        const sanitizedPatch = sanitizeCritiquePatch(s.patch)
        return {
          title: typeof s.title === 'string' ? s.title : 'Visual polish',
          detail: typeof s.detail === 'string' ? s.detail : '',
          targetElementId: typeof s.targetElementId === 'string' && validIds.has(s.targetElementId) ? s.targetElementId : undefined,
          patch: sanitizedPatch
        }
      })

    return {
      ok: true,
      data: {
        score: clampNum(parsed.score, 80, 1, 100),
        summary: typeof parsed.summary === 'string' ? parsed.summary : 'Design reviewed.',
        suggestions
      }
    }
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : 'Design critique failed.' }
  }
}

export async function generateThemeWithAi(
  config: AiRequestConfig,
  apiKey: string,
  prompt: string,
  fetchImpl: FetchLike = fetch,
  recordUsage?: AiUsageRecorder
): Promise<AiResult<AiThemeResult>> {
  const systemPrompt = `You are a design-systems specialist.
Return ONLY valid JSON for a cohesive color and radius palette:
{
  "name": "Theme Name",
  "colorTokens": [
    { "name": "Brand Primary", "value": "#6f5be8" },
    { "name": "Ink", "value": "#1c1b24" },
    { "name": "Surface", "value": "#f6f5fb" },
    { "name": "Accent", "value": "#10b981" }
  ],
  "radiusTokens": [
    { "name": "Radius SM", "value": 6 },
    { "name": "Radius MD", "value": 10 },
    { "name": "Radius LG", "value": 16 }
  ]
}
Use 6-digit hex colors only.`

  try {
    const raw = await callProvider(config, apiKey, systemPrompt, `Theme direction: ${prompt}`, fetchImpl, recordUsage)
    const parsed = extractJsonObject(raw) as Record<string, unknown>
    const colorTokens = (Array.isArray(parsed.colorTokens) ? parsed.colorTokens : [])
      .filter((t): t is Record<string, unknown> => Boolean(t) && typeof t === 'object' && typeof t.name === 'string')
      .map((t) => ({ name: String(t.name).trim(), value: sanitizeHex(t.value, '#6f5be8') }))
      .slice(0, 8)
    const radiusTokens = (Array.isArray(parsed.radiusTokens) ? parsed.radiusTokens : [])
      .filter((t): t is Record<string, unknown> => Boolean(t) && typeof t === 'object' && typeof t.name === 'string')
      .map((t) => ({ name: String(t.name).trim(), value: clampNum(t.value, 8, 0, 32) }))
      .slice(0, 5)

    if (colorTokens.length === 0) {
      return { ok: false, error: 'AI returned no valid color tokens.' }
    }
    return {
      ok: true,
      data: {
        name: typeof parsed.name === 'string' && parsed.name.trim() ? parsed.name.trim() : 'Generated Theme',
        colorTokens,
        radiusTokens
      }
    }
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : 'Theme generation failed.' }
  }
}

export async function proposeCodePatchWithAi(
  config: AiRequestConfig,
  apiKey: string,
  context: AiCodePatchContext,
  fetchImpl: FetchLike = fetch,
  recordUsage?: AiUsageRecorder
): Promise<AiResult<AssistantProposal>> {
  const systemPrompt = `You are a frontend Tailwind CSS + React assistant.
Propose a minimal, surgical visual edit for the selected JSX element.
Return ONLY valid JSON:
{
  "rationale": "Short explanation",
  "patches": [
    {
      "filePath": "${context.filePath}",
      "line": ${context.line},
      "column": ${context.column},
      "classChanges": ["rounded-full", "bg-[#6f5be8]"],
      "textContent": "Optional new static text (omit if unchanged)"
    }
  ]
}`

  const userPrompt = [
    `Element: <${context.tagName}> at ${context.filePath}:${context.line}:${context.column}`,
    `Current className: "${context.className}"`,
    `Current text: "${context.textContent}"`,
    context.snippet ? `Source snippet:\n${context.snippet}` : '',
    `Instruction: ${context.instruction}`
  ].filter(Boolean).join('\n')

  try {
    const raw = await callProvider(config, apiKey, systemPrompt, userPrompt, fetchImpl, recordUsage)
    const parsed = extractJsonObject(raw)
    const validated = parseAssistantProposal(parsed)
    if (!validated.ok) return { ok: false, error: validated.error }
    return { ok: true, data: validated.proposal }
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : 'Code patch proposal failed.' }
  }
}

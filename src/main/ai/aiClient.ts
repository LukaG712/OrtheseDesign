import { spawn } from 'node:child_process'
import {
  AI_PROVIDER_PRESETS,
  type AiCanvasPlan,
  type AiCodePatchContext,
  type AiCritiqueResult,
  type AiFrameSnapshot,
  type AiGeneratedElement,
  type AiRequestConfig,
  type AiResult,
  type AiThemeResult
} from '../../shared/aiTypes'
import { parseAssistantProposal, type AssistantProposal } from '../../shared/assistantProposals'

export type FetchLike = typeof fetch

export type JunieCliRunner = (
  binary: string,
  args: string[],
  env: NodeJS.ProcessEnv,
  timeoutMs: number
) => Promise<{ stdout: string; stderr: string; exitCode: number | null }>

let customJunieRunner: JunieCliRunner | null = null

export function setJunieCliRunnerForTests(runner: JunieCliRunner | null): void {
  customJunieRunner = runner
}

const MAX_JUNIE_OUTPUT_BYTES = 4 * 1024 * 1024
const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '::1', '[::1]'])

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
  return trimmed.replace(/\/+$/, '')
}

export function isSafeJunieBinary(binary: string): boolean {
  const trimmed = binary.trim()
  if (!trimmed || trimmed.length > 260) return false
  if (/[;&|`$<>^%!()\r\n\0]/.test(trimmed)) return false
  return true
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
    const child = spawn(binary, args, {
      env,
      shell: false,
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'pipe']
    })
    let stdout = ''
    let stderr = ''
    let overflowed = false
    const timer = setTimeout(() => {
      child.kill()
      rejectPromise(new Error('Junie CLI timed out after 90 seconds.'))
    }, timeoutMs)

    const appendChunk = (current: string, chunk: Buffer | string): string => {
      const next = current + chunk.toString()
      if (Buffer.byteLength(next, 'utf8') > MAX_JUNIE_OUTPUT_BYTES) {
        overflowed = true
        clearTimeout(timer)
        child.kill()
        rejectPromise(new Error('Junie CLI output exceeded the 4 MB safety limit.'))
        return current
      }
      return next
    }

    child.stdout?.on('data', (chunk: Buffer | string) => {
      if (!overflowed) stdout = appendChunk(stdout, chunk)
    })
    child.stderr?.on('data', (chunk: Buffer | string) => {
      if (!overflowed) stderr = appendChunk(stderr, chunk)
    })
    child.once('error', (err: NodeJS.ErrnoException) => {
      clearTimeout(timer)
      if (overflowed) return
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
      clearTimeout(timer)
      if (!overflowed) resolvePromise({ stdout, stderr, exitCode })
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
    throw new Error('Invalid Junie CLI binary path. Remove shell operators or control characters.')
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

/**
 * Extracts a JSON object from an LLM text response (handling optional ```json fences).
 */
export function extractJsonObject(rawText: string): unknown {
  const trimmed = rawText.trim()
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i)
  const candidate = fenced ? fenced[1].trim() : trimmed
  const firstBrace = candidate.indexOf('{')
  const lastBrace = candidate.lastIndexOf('}')
  if (firstBrace === -1 || lastBrace === -1 || lastBrace < firstBrace) {
    throw new Error('Model response did not contain a JSON object.')
  }
  return JSON.parse(candidate.slice(firstBrace, lastBrace + 1)) as unknown
}

async function callProvider(
  config: AiRequestConfig,
  apiKey: string,
  systemPrompt: string,
  userPrompt: string,
  fetchImpl: FetchLike = fetch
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
          max_tokens: 2048,
          system: effectiveSystemPrompt,
          messages: [{ role: 'user', content: userPrompt }]
        })
      })

      if (!response.ok) {
        const body = await response.text().catch(() => '')
        throw new Error(`Anthropic API error (${response.status}): ${body.slice(0, 200)}`)
      }
      const json = await response.json() as { content?: { type?: string; text?: string }[] }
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
    const json = await response.json() as { choices?: { message?: { content?: string } }[] }
    const text = json.choices?.[0]?.message?.content
    if (!text) throw new Error(`Empty response from ${preset.label}.`)
    return text
  } finally {
    clearTimeout(timeout)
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

export async function testAiConnection(
  config: AiRequestConfig,
  apiKey: string,
  fetchImpl: FetchLike = fetch
): Promise<AiResult<{ message: string }>> {
  try {
    const reply = await callProvider(
      config,
      apiKey,
      'Reply with valid JSON: {"status":"ok"}',
      'Ping',
      fetchImpl
    )
    extractJsonObject(reply)
    return { ok: true, data: { message: `Connected to ${AI_PROVIDER_PRESETS[config.provider].label} (${config.model || AI_PROVIDER_PRESETS[config.provider].defaultModel}).` } }
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : 'Connection failed.' }
  }
}

const VALID_ASTRYX_COMPONENTS = new Set(['Button', 'Badge', 'Banner', 'Card', 'TextInput', 'Switch', 'Avatar', 'Text'])

export async function generateCanvasWithAi(
  config: AiRequestConfig,
  apiKey: string,
  prompt: string,
  fetchImpl: FetchLike = fetch,
  options?: { useAstryx?: boolean; existingFrame?: AiFrameSnapshot }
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
    const raw = await callProvider(config, apiKey, systemPrompt, userPrompt, fetchImpl)
    const parsed = extractJsonObject(raw) as Record<string, unknown>
    const rawElements = Array.isArray(parsed.elements) ? parsed.elements : []
    const elements: AiGeneratedElement[] = rawElements
      .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object')
      .slice(0, 20)
      .map((item, idx) => {
        const type = item.type === 'text' || item.type === 'button' || item.type === 'rectangle' ? item.type : 'rectangle'
        const weight = item.fontWeight === '400' || item.fontWeight === '500' || item.fontWeight === '600' || item.fontWeight === '700'
          ? item.fontWeight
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
  fetchImpl: FetchLike = fetch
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
    const raw = await callProvider(config, apiKey, systemPrompt, JSON.stringify(snapshot), fetchImpl)
    const parsed = extractJsonObject(raw) as Record<string, unknown>
    const validIds = new Set(snapshot.elements.map((el) => el.id))
    const rawSuggestions = Array.isArray(parsed.suggestions) ? parsed.suggestions : []
    const suggestions = rawSuggestions
      .filter((s): s is Record<string, unknown> => Boolean(s) && typeof s === 'object')
      .slice(0, 6)
      .map((s) => ({
        title: typeof s.title === 'string' ? s.title : 'Visual polish',
        detail: typeof s.detail === 'string' ? s.detail : '',
        targetElementId: typeof s.targetElementId === 'string' && validIds.has(s.targetElementId) ? s.targetElementId : undefined,
        patch: s.patch && typeof s.patch === 'object' ? (s.patch as Record<string, unknown>) : undefined
      }))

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
  fetchImpl: FetchLike = fetch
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
    const raw = await callProvider(config, apiKey, systemPrompt, `Theme direction: ${prompt}`, fetchImpl)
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
  fetchImpl: FetchLike = fetch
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
    const raw = await callProvider(config, apiKey, systemPrompt, userPrompt, fetchImpl)
    const parsed = extractJsonObject(raw)
    const validated = parseAssistantProposal(parsed)
    if (!validated.ok) return { ok: false, error: validated.error }
    return { ok: true, data: validated.proposal }
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : 'Code patch proposal failed.' }
  }
}

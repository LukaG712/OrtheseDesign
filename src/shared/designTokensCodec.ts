import type { ColorToken, ScaleToken } from './schema'

export type ImportedTokenSet = {
  colorTokens: ColorToken[]
  spacingTokens: ScaleToken[]
  radiusTokens: ScaleToken[]
}

function toKebab(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'token'
}

function parsePxDimension(raw: unknown): number | null {
  if (typeof raw === 'number' && Number.isFinite(raw) && raw >= 0) return Math.round(raw)
  if (typeof raw === 'string') {
    const match = raw.trim().match(/^(\d+(?:\.\d+)?)\s*(px|rem)?$/i)
    if (!match) return null
    const numeric = Number(match[1])
    if (!Number.isFinite(numeric) || numeric < 0) return null
    return match[2]?.toLowerCase() === 'rem' ? Math.round(numeric * 16) : Math.round(numeric)
  }
  return null
}

function normalizeHex(raw: unknown): string | null {
  if (typeof raw !== 'string') return null
  const trimmed = raw.trim()
  if (/^#[\da-f]{6}$/i.test(trimmed)) return trimmed.toLowerCase()
  const short = trimmed.match(/^#([\da-f])([\da-f])([\da-f])$/i)
  if (short) return `#${short[1]}${short[1]}${short[2]}${short[2]}${short[3]}${short[3]}`.toLowerCase()
  return null
}

function assignUniqueKey<T>(target: Record<string, T>, baseKey: string, value: T): void {
  let key = baseKey
  let suffix = 2
  while (Object.prototype.hasOwnProperty.call(target, key)) {
    key = `${baseKey}-${suffix++}`
  }
  target[key] = value
}

/**
 * Exports Orthese Design tokens in W3C Design Tokens Community Group (DTCG) `.tokens.json` format.
 */
export function exportW3cDesignTokens(
  colorTokens: ColorToken[],
  spacingTokens: ScaleToken[] = [],
  radiusTokens: ScaleToken[] = []
): string {
  const output: Record<string, Record<string, { $value: string; $type: string }>> = {}

  if (colorTokens.length > 0) {
    output.color = {}
    for (const token of colorTokens) {
      assignUniqueKey(output.color, toKebab(token.name), { $value: token.value, $type: 'color' })
    }
  }
  if (spacingTokens.length > 0) {
    output.spacing = {}
    for (const token of spacingTokens) {
      assignUniqueKey(output.spacing, toKebab(token.name), { $value: `${token.value}px`, $type: 'dimension' })
    }
  }
  if (radiusTokens.length > 0) {
    output.radius = {}
    for (const token of radiusTokens) {
      assignUniqueKey(output.radius, toKebab(token.name), { $value: `${token.value}px`, $type: 'dimension' })
    }
  }

  return JSON.stringify(output, null, 2) + '\n'
}

/**
 * Parses a W3C DTCG `.tokens.json` file (including nested groups) into Orthese Design tokens.
 */
export function parseW3cDesignTokens(jsonText: string): { ok: true; tokens: ImportedTokenSet } | { ok: false; error: string } {
  let parsed: unknown
  try {
    parsed = JSON.parse(jsonText) as unknown
  } catch (error) {
    return { ok: false, error: `Invalid JSON: ${error instanceof Error ? error.message : 'parse error'}` }
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, error: 'Design tokens file must be a JSON object.' }
  }

  const colorTokens: ColorToken[] = []
  const spacingTokens: ScaleToken[] = []
  const radiusTokens: ScaleToken[] = []
  const batchId = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
  let seq = 0

  function walk(node: Record<string, unknown>, path: string[], inheritedType?: string) {
    const groupType = typeof node.$type === 'string' ? node.$type : inheritedType

    if ('$value' in node) {
      const tokenType = typeof node.$type === 'string' ? node.$type : inheritedType
      const label = path.join(' / ') || 'Token'
      const slug = toKebab(path.join('-'))

      if (tokenType === 'color' || (!tokenType && normalizeHex(node.$value))) {
        const hex = normalizeHex(node.$value)
        if (hex) {
          colorTokens.push({ id: `w3c-color-${slug}-${batchId}-${seq++}`, name: label, value: hex })
        }
        return
      }

      if (tokenType === 'dimension') {
        const px = parsePxDimension(node.$value)
        if (px !== null) {
          const lowerPath = path.join(' ').toLowerCase()
          if (/(?:radius|radii|corner|round)/i.test(lowerPath)) {
            radiusTokens.push({ id: `w3c-radius-${slug}-${batchId}-${seq++}`, name: label, value: px })
          } else if (/(?:space|spacing|gap|padding|margin|gutter|inset)/i.test(lowerPath)) {
            spacingTokens.push({ id: `w3c-spacing-${slug}-${batchId}-${seq++}`, name: label, value: px })
          }
        }
      }
      return
    }

    for (const [key, child] of Object.entries(node)) {
      if (key.startsWith('$')) continue
      if (child && typeof child === 'object' && !Array.isArray(child)) {
        walk(child as Record<string, unknown>, [...path, key], groupType)
      }
    }
  }

  walk(parsed as Record<string, unknown>, [])

  if (colorTokens.length === 0 && spacingTokens.length === 0 && radiusTokens.length === 0) {
    return { ok: false, error: 'No supported color or dimension tokens were found.' }
  }

  return { ok: true, tokens: { colorTokens, spacingTokens, radiusTokens } }
}

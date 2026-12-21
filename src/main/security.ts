export const MAX_REMOTE_JSON_BYTES = 5 * 1024 * 1024
export const REMOTE_FETCH_TIMEOUT_MS = 10_000

export const PRODUCTION_CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  "img-src 'self' data: blob: frontwork-asset:",
  "connect-src 'self'",
  "frame-src http://localhost:* https://localhost:* http://127.0.0.1:* https://127.0.0.1:* http://[::1]:* https://[::1]:*",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'"
].join('; ')

export function isAllowedVisualAuditUrl(value: string): boolean {
  try {
    const parsed = new URL(value)
    if (['file:', 'data:', 'blob:', 'frontwork-asset:'].includes(parsed.protocol)) return true
    return (
      ['http:', 'https:', 'ws:', 'wss:'].includes(parsed.protocol) &&
      !parsed.username &&
      !parsed.password &&
      ['localhost', '127.0.0.1', '::1', '[::1]'].includes(parsed.hostname)
    )
  } catch {
    return false
  }
}

export function isSafeProjectId(value: unknown): value is string {
  if (typeof value !== 'string') return false
  if (value.trim() !== value) return false
  return /^[a-zA-Z0-9_-]{1,120}$/.test(value)
}

export function isAllowedGitHubReleaseUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false
  try {
    const parsed = new URL(value)
    return (
      parsed.protocol === 'https:' &&
      parsed.hostname === 'github.com' &&
      !parsed.username &&
      !parsed.password &&
      (parsed.pathname.startsWith('/LukaG712/OrtheseDesign/') ||
        parsed.pathname.startsWith('/LukaG712/Frontwork/'))
    )
  } catch {
    return false
  }
}

const RELEASE_INSTALLER_EXT_RE = /\.(?:exe|msi|dmg|pkg|appimage|deb|rpm|zip)$/i

export function isAllowedGitHubReleaseDownloadUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false
  try {
    const parsed = new URL(value)
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password) return false
    if (parsed.hostname === 'objects.githubusercontent.com' || parsed.hostname === 'release-assets.githubusercontent.com') {
      return parsed.pathname.length > 1 && !parsed.pathname.includes('..')
    }
    if (parsed.hostname !== 'github.com') return false
    const allowedPrefix =
      parsed.pathname.startsWith('/LukaG712/OrtheseDesign/releases/download/') ||
      parsed.pathname.startsWith('/LukaG712/Frontwork/releases/download/')
    return allowedPrefix && !parsed.pathname.includes('..') && RELEASE_INSTALLER_EXT_RE.test(parsed.pathname)
  } catch {
    return false
  }
}

export function isAllowedGitHubDownloadUrl(value: unknown): value is string {
  if (!isAllowedGitHubReleaseUrl(value)) return false
  try {
    const parsed = new URL(value)
    return (
      parsed.pathname.startsWith('/LukaG712/OrtheseDesign/releases/download/') ||
      parsed.pathname.startsWith('/LukaG712/Frontwork/releases/download/')
    )
  } catch {
    return false
  }
}

export function isTrustedLoopbackUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false
  try {
    const parsed = new URL(value)
    return (
      (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
      !parsed.username &&
      !parsed.password &&
      ['localhost', '127.0.0.1', '::1', '[::1]'].includes(parsed.hostname)
    )
  } catch {
    return false
  }
}

function isDisallowedPrivateHost(hostname: string): boolean {
  const bare = hostname.replace(/^\[|\]$/g, '').toLowerCase()
  if (bare === '0.0.0.0' || bare === '::') return true
  if (bare.startsWith('fe80:') || bare.startsWith('fc') || bare.startsWith('fd')) return true
  const ipv4Match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(bare)
  if (!ipv4Match) return false
  const [a, b] = [Number(ipv4Match[1]), Number(ipv4Match[2])]
  if (a === 10 || a === 127 || a === 0) return true
  if (a === 169 && b === 254) return true
  if (a === 192 && b === 168) return true
  if (a === 172 && b >= 16 && b <= 31) return true
  return false
}

export function isSafeAiBaseUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false
  try {
    const parsed = new URL(value)
    if (parsed.username || parsed.password) return false
    if (['localhost', '127.0.0.1', '::1', '[::1]'].includes(parsed.hostname)) {
      return parsed.protocol === 'http:' || parsed.protocol === 'https:'
    }
    if (parsed.protocol !== 'https:') return false
    return !isDisallowedPrivateHost(parsed.hostname)
  } catch {
    return false
  }
}

export function isAllowedKitPackUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false
  try {
    const parsed = new URL(value)
    return (
      parsed.protocol === 'https:' &&
      parsed.hostname === 'raw.githubusercontent.com' &&
      !parsed.username &&
      !parsed.password &&
      parsed.pathname.startsWith('/LukaG712/') &&
      parsed.pathname.endsWith('.json')
    )
  } catch {
    return false
  }
}

export function isSafeDevCommand(command: string): boolean {
  if (typeof command !== 'string') return false
  const trimmed = command.trim()
  if (!trimmed || trimmed.length > 1000) return false
  // Block shell command chaining, subshells, env expansion, quotes, redirections, and control characters
  if (/[;&|`$<>\\^%!()'"\t\r\n\0]/.test(trimmed)) return false
  return true
}

export function tokenizeCommand(command: string): { executable: string; args: string[] } | null {
  const trimmed = command.trim()
  if (!trimmed || /[\r\n\0]/.test(trimmed)) return null

  const tokens: string[] = []
  let current = ''
  let inQuotes = false
  let tokenStarted = false

  for (let i = 0; i < trimmed.length; i += 1) {
    const ch = trimmed[i]
    if (ch === '\\') return null
    if (ch === '"') {
      if (inQuotes) {
        inQuotes = false
        if (!current) return null
      } else {
        if (current) return null
        inQuotes = true
        tokenStarted = true
      }
      continue
    }
    if (!inQuotes && /\s/.test(ch)) {
      if (tokenStarted) {
        tokens.push(current)
        current = ''
        tokenStarted = false
      }
      continue
    }
    current += ch
    tokenStarted = true
  }

  if (inQuotes) return null
  if (tokenStarted) {
    if (!current) return null
    tokens.push(current)
  }
  if (tokens.length === 0) return null
  return { executable: tokens[0], args: tokens.slice(1) }
}

export async function readJsonWithSizeLimit(res: Response, maxBytes = MAX_REMOTE_JSON_BYTES): Promise<unknown> {
  const limitMb = Math.max(1, Math.round(maxBytes / (1024 * 1024)))
  const contentLength = res.headers.get('content-length')
  if (contentLength && Number.isFinite(Number(contentLength)) && Number(contentLength) > maxBytes) {
    throw new Error(`Remote payload exceeds ${limitMb} MB safety limit.`)
  }
  if (res.body && typeof res.body.getReader === 'function') {
    const reader = res.body.getReader()
    const chunks: Uint8Array[] = []
    let received = 0
    try {
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        if (!value || value.byteLength === 0) continue
        received += value.byteLength
        if (received > maxBytes) {
          await reader.cancel().catch(() => undefined)
          throw new Error(`Remote payload exceeds ${limitMb} MB safety limit.`)
        }
        chunks.push(value)
      }
    } finally {
      reader.releaseLock?.()
    }
    const text = Buffer.concat(chunks, received).toString('utf8')
    return JSON.parse(text)
  }
  const buf = Buffer.from(await res.arrayBuffer())
  if (buf.byteLength > maxBytes) {
    throw new Error(`Remote payload exceeds ${limitMb} MB safety limit.`)
  }
  return JSON.parse(buf.toString('utf8'))
}


export const MAX_REMOTE_JSON_BYTES = 5 * 1024 * 1024
export const REMOTE_FETCH_TIMEOUT_MS = 10_000

export const PRODUCTION_CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  "img-src 'self' data: blob: frontwork-asset:",
  "connect-src 'self'",
  "frame-src http://localhost:* http://127.0.0.1:*",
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
  const trimmed = value.trim()
  if (!trimmed || trimmed.length > 120) return false
  if (trimmed === '.' || trimmed === '..' || trimmed.includes('..')) return false
  return /^[a-zA-Z0-9._-]+$/.test(trimmed)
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
  const trimmed = command.trim()
  if (!trimmed || trimmed.length > 240) return false
  // Block shell command chaining, subshells, redirections, and control characters
  if (/[;&|`$<>\\]/.test(trimmed)) return false
  if (/[\r\n\0]/.test(trimmed)) return false
  return true
}

export async function readJsonWithSizeLimit(res: Response, maxBytes = MAX_REMOTE_JSON_BYTES): Promise<unknown> {
  const contentLength = res.headers.get('content-length')
  if (contentLength && Number(contentLength) > maxBytes) {
    throw new Error(`Remote payload exceeds ${Math.round(maxBytes / (1024 * 1024))} MB safety limit.`)
  }
  const text = await res.text()
  if (Buffer.byteLength(text, 'utf8') > maxBytes) {
    throw new Error(`Remote payload exceeds ${Math.round(maxBytes / (1024 * 1024))} MB safety limit.`)
  }
  return JSON.parse(text)
}

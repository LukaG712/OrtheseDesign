export type DevelopmentProject = {
  name: string
  hasDevScript: boolean
  error?: string
}

export type DevelopmentServerStatus = {
  state: 'idle' | 'starting' | 'running' | 'stopped' | 'error'
  message: string
  url?: string
}

export function hasDevelopmentScript(manifest: unknown): boolean {
  if (typeof manifest !== 'object' || manifest === null || !('scripts' in manifest)) return false
  const scripts = manifest.scripts
  return typeof scripts === 'object' && scripts !== null && 'dev' in scripts &&
    typeof scripts.dev === 'string' && scripts.dev.trim().length > 0
}

export function normalizeDevelopmentCommand(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined
  const command = value.trim()
  if (!command || command.length > 1000 || /[\u0000\r\n]/.test(command)) return undefined
  return command
}

export function findLoopbackServerUrl(output: string): string | undefined {
  const plainText = output
    .replace(/\u001b\][^\u0007\u001b]*(?:\u0007|\u001b\\)/g, '')
    .replace(/\u001b\[[0-?]*[ -/]*[@-~]/g, '')
  const match = plainText.match(/https?:\/\/(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?(?=$|[/?#\s),;'"]|\.(?=\s|$))(?:[/?#][^\s]*)?/i)
  return match?.[0].replace(/[),.;'"]+$/, '')
}
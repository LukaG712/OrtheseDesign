import { describe, expect, it } from 'vitest'
import {
  isAllowedGitHubReleaseDownloadUrl,
  isAllowedGitHubReleaseUrl,
  isAllowedKitPackUrl,
  isAllowedVisualAuditUrl,
  isSafeAiBaseUrl,
  isSafeDevCommand,
  isSafeProjectId,
  isTrustedLoopbackUrl,
  readJsonWithSizeLimit
} from './security'

describe('main process security validators', () => {
  it('validates safe project IDs and rejects dots, whitespace, and path traversal', () => {
    expect(isSafeProjectId('project-123_abc')).toBe(true)
    expect(isSafeProjectId('.')).toBe(false)
    expect(isSafeProjectId('..')).toBe(false)
    expect(isSafeProjectId('../secret')).toBe(false)
    expect(isSafeProjectId('foo.bar')).toBe(false)
    expect(isSafeProjectId('foo/bar')).toBe(false)
    expect(isSafeProjectId(' project-1')).toBe(false)
    expect(isSafeProjectId('')).toBe(false)
  })

  it('strictly validates GitHub release URLs and installer download URLs', () => {
    expect(isAllowedGitHubReleaseUrl('https://github.com/LukaG712/OrtheseDesign/releases/tag/v0.1.3')).toBe(true)
    expect(isAllowedGitHubReleaseUrl('https://github.com/LukaG712/Frontwork/releases/tag/v0.1.3')).toBe(true)
    expect(isAllowedGitHubReleaseUrl('https://github.com.evil.com/LukaG712/OrtheseDesign/releases')).toBe(false)
    expect(isAllowedGitHubReleaseUrl('http://github.com/LukaG712/OrtheseDesign/releases')).toBe(false)
    expect(isAllowedGitHubReleaseUrl('https://github.com/other/repo/releases')).toBe(false)

    expect(isAllowedGitHubReleaseDownloadUrl('https://github.com/LukaG712/OrtheseDesign/releases/download/v0.1.8/Orthese-Design-0.1.8.exe')).toBe(true)
    expect(isAllowedGitHubReleaseDownloadUrl('https://objects.githubusercontent.com/github-production-release-asset-123/setup.AppImage')).toBe(true)
    expect(isAllowedGitHubReleaseDownloadUrl('https://release-assets.githubusercontent.com/github-production-release-asset-123/app.dmg')).toBe(true)
    expect(isAllowedGitHubReleaseDownloadUrl('https://github.com/LukaG712/OrtheseDesign/releases/tag/v0.1.8')).toBe(false)
    expect(isAllowedGitHubReleaseDownloadUrl('https://github.com/LukaG712/OrtheseDesign/releases/download/v0.1.8/payload.sh')).toBe(false)
    expect(isAllowedGitHubReleaseDownloadUrl('https://evil.com/setup.exe')).toBe(false)
  })

  it('validates Kit Registry pack URLs, loopback URLs, and AI base URLs', () => {
    expect(isAllowedKitPackUrl('https://raw.githubusercontent.com/LukaG712/OrtheseDesign/main/kits/frontwork-studio.frontwork-kit.json')).toBe(true)
    expect(isAllowedKitPackUrl('https://raw.githubusercontent.com.evil.com/LukaG712/kit.json')).toBe(false)
    expect(isAllowedKitPackUrl('https://raw.githubusercontent.com/LukaG712/OrtheseDesign/main/script.sh')).toBe(false)

    expect(isTrustedLoopbackUrl('http://localhost:5173/')).toBe(true)
    expect(isTrustedLoopbackUrl('https://[::1]:8443')).toBe(true)
    expect(isTrustedLoopbackUrl('http://user:pass@localhost:5173/')).toBe(false)
    expect(isTrustedLoopbackUrl('https://example.com')).toBe(false)

    expect(isSafeAiBaseUrl('https://openrouter.ai/api/v1')).toBe(true)
    expect(isSafeAiBaseUrl('http://localhost:11434/v1')).toBe(true)
    expect(isSafeAiBaseUrl('http://openrouter.ai/api/v1')).toBe(false)
    expect(isSafeAiBaseUrl('https://169.254.169.254/latest')).toBe(false)
    expect(isSafeAiBaseUrl('https://192.168.1.1/v1')).toBe(false)
    expect(isSafeAiBaseUrl('https://user:pass@openrouter.ai/v1')).toBe(false)
    expect(isSafeAiBaseUrl('file:///etc/passwd')).toBe(false)
  })

  it('limits visual-audit requests to packaged assets and loopback origins', () => {
    expect(isAllowedVisualAuditUrl('file:///app/index.html')).toBe(true)
    expect(isAllowedVisualAuditUrl('frontwork-asset://project/image.png')).toBe(true)
    expect(isAllowedVisualAuditUrl('http://localhost:5173/')).toBe(true)
    expect(isAllowedVisualAuditUrl('https://127.0.0.1:8443/')).toBe(true)
    expect(isAllowedVisualAuditUrl('ws://[::1]:5173/')).toBe(true)
    expect(isAllowedVisualAuditUrl('https://fonts.googleapis.com/css')).toBe(false)
    expect(isAllowedVisualAuditUrl('http://localhost.example.com/')).toBe(false)
    expect(isAllowedVisualAuditUrl('http://user:pass@localhost/')).toBe(false)
    expect(isAllowedVisualAuditUrl('ftp://localhost/file')).toBe(false)
  })

  it('blocks shell metacharacters and enforces command length in development commands', () => {
    expect(isSafeDevCommand('npm run dev')).toBe(true)
    expect(isSafeDevCommand('pnpm dev --port 5173')).toBe(true)
    expect(isSafeDevCommand('x'.repeat(1000))).toBe(true)
    expect(isSafeDevCommand('x'.repeat(1001))).toBe(false)
    expect(isSafeDevCommand('npm run dev && curl evil.com')).toBe(false)
    expect(isSafeDevCommand('npm run dev; rm -rf /')).toBe(false)
    expect(isSafeDevCommand('npm run dev $(whoami)')).toBe(false)
  })

  it('enforces streaming byte limit when reading JSON payloads without Content-Length', async () => {
    let canceled = false
    const stream = new ReadableStream<Uint8Array>({
      pull(controller) {
        controller.enqueue(new Uint8Array(64).fill(97))
      },
      cancel() {
        canceled = true
      }
    })
    const oversized = new Response(stream)
    await expect(readJsonWithSizeLimit(oversized, 128)).rejects.toThrow(/safety limit/i)
    expect(canceled).toBe(true)

    const valid = new Response(JSON.stringify({ ok: true }))
    await expect(readJsonWithSizeLimit(valid, 1024)).resolves.toEqual({ ok: true })
  })
})

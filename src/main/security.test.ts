import { describe, expect, it } from 'vitest'
import {
  isAllowedGitHubReleaseUrl,
  isAllowedKitPackUrl,
  isAllowedVisualAuditUrl,
  isSafeDevCommand,
  isSafeProjectId
} from './security'

describe('main process security validators', () => {
  it('validates safe project IDs and rejects path traversal', () => {
    expect(isSafeProjectId('project-123_abc')).toBe(true)
    expect(isSafeProjectId('..')).toBe(false)
    expect(isSafeProjectId('../secret')).toBe(false)
    expect(isSafeProjectId('foo/bar')).toBe(false)
    expect(isSafeProjectId('')).toBe(false)
  })

  it('strictly validates GitHub release URLs against hostname spoofing', () => {
    expect(isAllowedGitHubReleaseUrl('https://github.com/LukaG712/OrtheseDesign/releases/tag/v0.1.3')).toBe(true)
    expect(isAllowedGitHubReleaseUrl('https://github.com/LukaG712/Frontwork/releases/tag/v0.1.3')).toBe(true)
    expect(isAllowedGitHubReleaseUrl('https://github.com.evil.com/LukaG712/OrtheseDesign/releases')).toBe(false)
    expect(isAllowedGitHubReleaseUrl('http://github.com/LukaG712/OrtheseDesign/releases')).toBe(false)
    expect(isAllowedGitHubReleaseUrl('https://github.com/other/repo/releases')).toBe(false)
  })

  it('strictly validates Kit Registry pack URLs', () => {
    expect(isAllowedKitPackUrl('https://raw.githubusercontent.com/LukaG712/OrtheseDesign/main/kits/frontwork-studio.frontwork-kit.json')).toBe(true)
    expect(isAllowedKitPackUrl('https://raw.githubusercontent.com.evil.com/LukaG712/kit.json')).toBe(false)
    expect(isAllowedKitPackUrl('https://raw.githubusercontent.com/LukaG712/OrtheseDesign/main/script.sh')).toBe(false)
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

  it('blocks shell metacharacters in development commands', () => {
    expect(isSafeDevCommand('npm run dev')).toBe(true)
    expect(isSafeDevCommand('pnpm dev --port 5173')).toBe(true)
    expect(isSafeDevCommand('npm run dev && curl evil.com')).toBe(false)
    expect(isSafeDevCommand('npm run dev; rm -rf /')).toBe(false)
    expect(isSafeDevCommand('npm run dev $(whoami)')).toBe(false)
  })
})

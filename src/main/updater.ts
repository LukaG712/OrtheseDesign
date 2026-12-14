import { createHash } from 'node:crypto'
import { createReadStream } from 'node:fs'
import { mkdir, open, rename, stat, unlink } from 'node:fs/promises'
import { dirname } from 'node:path'

export interface DownloadProgress {
  percent: number
  received: number
  total: number
  bytesPerSec: number
}

export interface FastDownloadOptions {
  concurrency?: number
  minRangeBytes?: number
  timeoutMs?: number
  fetchImpl?: typeof fetch
  expectedSha256?: string
  verifyBinaryKind?: 'exe' | 'appimage' | 'dmg'
}

export interface FastDownloadResult {
  cached: boolean
  bytes: number
  parallelChunks: number
}

export const MAX_INSTALLER_BYTES = 500 * 1024 * 1024
const DEFAULT_CONCURRENCY = 4
const DEFAULT_MIN_RANGE_BYTES = 4 * 1024 * 1024 // 4 MB
const DEFAULT_TIMEOUT_MS = 180_000
const MAX_REDIRECT_HOPS = 5
const TRUSTED_INSTALLER_HOSTS = new Set([
  'github.com',
  'objects.githubusercontent.com',
  'release-assets.githubusercontent.com'
])

export function isTrustedInstallerHostUrl(value: string): boolean {
  try {
    const parsed = new URL(value)
    return parsed.protocol === 'https:' &&
      !parsed.port &&
      !parsed.username &&
      !parsed.password &&
      TRUSTED_INSTALLER_HOSTS.has(parsed.hostname)
  } catch {
    return false
  }
}

async function fetchWithTrustedRedirects(
  url: string,
  fetchImpl: typeof fetch,
  init: RequestInit
): Promise<Response> {
  if (!isTrustedInstallerHostUrl(url)) {
    throw new Error('Blocked untrusted installer host URL.')
  }
  let currentUrl = url
  for (let hop = 0; hop <= MAX_REDIRECT_HOPS; hop += 1) {
    const response = await fetchImpl(currentUrl, { ...init, redirect: 'manual' })
    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get('location')
      await response.body?.cancel().catch(() => undefined)
      if (!location) throw new Error(`Installer request returned redirect ${response.status} without Location.`)
      const nextUrl = new URL(location, currentUrl).toString()
      if (!isTrustedInstallerHostUrl(nextUrl)) {
        throw new Error('Installer download redirected outside the trusted GitHub release hosts.')
      }
      currentUrl = nextUrl
      continue
    }
    if (response.url && !isTrustedInstallerHostUrl(response.url)) {
      await response.body?.cancel().catch(() => undefined)
      throw new Error('Installer download redirected outside the trusted GitHub release hosts.')
    }
    return response
  }
  throw new Error('Installer download exceeded the maximum number of redirects.')
}

async function hashFileSha256(filePath: string): Promise<string> {
  const hash = createHash('sha256')
  await new Promise<void>((resolve, reject) => {
    const stream = createReadStream(filePath)
    stream.on('data', (chunk) => hash.update(chunk))
    stream.once('error', reject)
    stream.once('end', () => resolve())
  })
  return hash.digest('hex')
}

async function verifyBinarySignature(filePath: string, kind: 'exe' | 'appimage' | 'dmg'): Promise<void> {
  const fileStat = await stat(filePath)
  if (!fileStat.isFile() || fileStat.size <= 0 || fileStat.size > MAX_INSTALLER_BYTES) {
    throw new Error('Downloaded installer is empty or exceeds size limit.')
  }
  if (kind === 'dmg') return

  const handle = await open(filePath, 'r')
  try {
    if (kind === 'exe') {
      const dosHeader = Buffer.alloc(64)
      const { bytesRead } = await handle.read(dosHeader, 0, dosHeader.length, 0)
      if (bytesRead < 64 || dosHeader.toString('ascii', 0, 2) !== 'MZ') {
        throw new Error('Downloaded installer is not a valid Windows executable.')
      }
      const peOffset = dosHeader.readUInt32LE(0x3c)
      if (peOffset < 64 || peOffset + 4 > fileStat.size) {
        throw new Error('Downloaded installer PE header offset is invalid.')
      }
      const peSig = Buffer.alloc(4)
      const peRead = await handle.read(peSig, 0, peSig.length, peOffset)
      if (peRead.bytesRead < 4 || !peSig.equals(Buffer.from([0x50, 0x45, 0x00, 0x00]))) {
        throw new Error('Downloaded installer is missing a valid PE signature.')
      }
      return
    }

    if (kind === 'appimage') {
      const elfMagic = Buffer.alloc(4)
      const { bytesRead } = await handle.read(elfMagic, 0, elfMagic.length, 0)
      if (bytesRead < 4 || !elfMagic.equals(Buffer.from([0x7f, 0x45, 0x4c, 0x46]))) {
        throw new Error('Downloaded installer is not a valid Linux ELF AppImage.')
      }
    }
  } finally {
    await handle.close()
  }
}

export function formatSpeed(bytesPerSec: number): string {
  if (!Number.isFinite(bytesPerSec) || bytesPerSec <= 0) return ''
  if (bytesPerSec >= 1024 * 1024) {
    return `${(bytesPerSec / (1024 * 1024)).toFixed(1)} MB/s`
  }
  return `${Math.max(1, Math.round(bytesPerSec / 1024))} KB/s`
}

async function probeRemoteFile(
  url: string,
  fetchImpl: typeof fetch,
  timeoutMs: number
): Promise<{ finalUrl: string; total: number; supportsRanges: boolean }> {
  try {
    const head = await fetchWithTrustedRedirects(url, fetchImpl, {
      method: 'HEAD',
      headers: { 'User-Agent': 'Orthese-Design-Desktop' },
      signal: AbortSignal.timeout(Math.min(15_000, timeoutMs))
    })
    await head.body?.cancel().catch(() => undefined)
    if (head.ok) {
      const total = Number(head.headers.get('content-length') ?? '0')
      if (total > MAX_INSTALLER_BYTES) {
        throw new Error('The installer exceeds the 500 MB safety limit.')
      }
      const acceptRanges = (head.headers.get('accept-ranges') ?? '').toLowerCase()
      return {
        finalUrl: head.url || url,
        total: Number.isFinite(total) ? total : 0,
        supportsRanges: acceptRanges.includes('bytes')
      }
    }
  } catch (error) {
    if (error instanceof Error && (error.message.includes('trusted GitHub') || error.message.includes('500 MB') || error.message.includes('untrusted'))) {
      throw error
    }
    // Fall back to single-stream download if HEAD fails or is blocked.
  }
  return { finalUrl: url, total: 0, supportsRanges: false }
}

/**
 * High-speed installer downloader:
 * 1. Instant cache hit if targetPath already exists with matching Content-Length (and SHA-256 / magic bytes if requested).
 * 2. 4-way parallel HTTP Range download streaming directly to exact file offsets (zero RAM buffering).
 * 3. Direct-to-disk single-stream fallback when Range requests aren't supported.
 */
export async function downloadInstallerFast(
  downloadUrl: string,
  targetPath: string,
  onProgress?: (progress: DownloadProgress) => void,
  options: FastDownloadOptions = {}
): Promise<FastDownloadResult> {
  const fetchImpl = options.fetchImpl ?? fetch
  const concurrency = Math.max(1, Math.min(8, options.concurrency ?? DEFAULT_CONCURRENCY))
  const minRangeBytes = options.minRangeBytes ?? DEFAULT_MIN_RANGE_BYTES
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS
  const expectedSha256 = options.expectedSha256?.toLowerCase()

  await mkdir(dirname(targetPath), { recursive: true })

  const probe = await probeRemoteFile(downloadUrl, fetchImpl, timeoutMs)

  // Instant cache hit: skip re-downloading only if size, optional digest, and optional binary signature all verify
  if (probe.total > 0 && probe.total <= MAX_INSTALLER_BYTES) {
    try {
      const existing = await stat(targetPath)
      if (existing.isFile() && existing.size === probe.total) {
        let validCache = true
        if (expectedSha256) {
          validCache = (await hashFileSha256(targetPath)) === expectedSha256
        }
        if (validCache && options.verifyBinaryKind) {
          try {
            await verifyBinarySignature(targetPath, options.verifyBinaryKind)
          } catch {
            validCache = false
          }
        }
        if (validCache) {
          onProgress?.({ percent: 100, received: probe.total, total: probe.total, bytesPerSec: 0 })
          return { cached: true, bytes: probe.total, parallelChunks: 0 }
        }
      }
    } catch {
      // Not cached yet
    }
  }

  const partPath = `${targetPath}.part`
  const startedAt = Date.now()
  let received = 0
  let lastEmitAt = 0
  let lastPercent = -1

  const emitProgress = (total: number, force = false) => {
    if (!onProgress) return
    const now = Date.now()
    const percent = total > 0 ? Math.min(99, Math.round((received / total) * 100)) : 0
    if (!force && percent === lastPercent && now - lastEmitAt < 120) return
    lastPercent = percent
    lastEmitAt = now
    const elapsedSec = Math.max(0.05, (now - startedAt) / 1000)
    onProgress({
      percent,
      received,
      total,
      bytesPerSec: Math.round(received / elapsedSec)
    })
  }

  const useParallelRanges =
    probe.supportsRanges && probe.total >= minRangeBytes && concurrency > 1

  const fh = await open(partPath, 'w')
  try {
    let expectedTotal = probe.total
    let parallelChunks = 1

    if (useParallelRanges) {
      const total = probe.total
      expectedTotal = total
      const chunkSize = Math.ceil(total / concurrency)
      const ranges: { start: number; end: number }[] = []
      for (let i = 0; i < concurrency; i++) {
        const start = i * chunkSize
        if (start >= total) break
        const end = Math.min(total - 1, start + chunkSize - 1)
        ranges.push({ start, end })
      }
      parallelChunks = ranges.length

      await Promise.all(
        ranges.map(async ({ start, end }) => {
          const res = await fetchWithTrustedRedirects(probe.finalUrl, fetchImpl, {
            headers: {
              'User-Agent': 'Orthese-Design-Desktop',
              Range: `bytes=${start}-${end}`
            },
            signal: AbortSignal.timeout(timeoutMs)
          })
          if (res.status !== 206 && !res.ok) {
            await res.body?.cancel().catch(() => undefined)
            throw new Error(`Chunk download failed (HTTP ${res.status}).`)
          }
          if (!res.body) {
            throw new Error('Chunk download returned empty body.')
          }
          const reader = res.body.getReader()
          let offset = start
          while (true) {
            const { done, value } = await reader.read()
            if (done) break
            if (value && value.byteLength > 0) {
              received += value.byteLength
              if (received > MAX_INSTALLER_BYTES) {
                throw new Error('The installer exceeds the 500 MB safety limit.')
              }
              await fh.write(value, 0, value.byteLength, offset)
              offset += value.byteLength
              emitProgress(total)
            }
          }
        })
      )
    } else {
      // Single-stream direct-to-disk fallback (still zero RAM buffering)
      const res = await fetchWithTrustedRedirects(probe.finalUrl, fetchImpl, {
        headers: { 'User-Agent': 'Orthese-Design-Desktop' },
        signal: AbortSignal.timeout(timeoutMs)
      })
      if (!res.ok || !res.body) {
        await res.body?.cancel().catch(() => undefined)
        throw new Error(`Installer download failed (HTTP ${res.status}).`)
      }
      const total = Number(res.headers.get('content-length') ?? String(probe.total || 0))
      if (total > MAX_INSTALLER_BYTES) {
        await res.body?.cancel().catch(() => undefined)
        throw new Error('The installer exceeds the 500 MB safety limit.')
      }
      expectedTotal = Number.isFinite(total) ? total : 0
      const reader = res.body.getReader()
      let offset = 0
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        if (value && value.byteLength > 0) {
          received += value.byteLength
          if (received > MAX_INSTALLER_BYTES) {
            throw new Error('The installer exceeds the 500 MB safety limit.')
          }
          await fh.write(value, 0, value.byteLength, offset)
          offset += value.byteLength
          emitProgress(expectedTotal)
        }
      }
    }

    await fh.close()

    if (received <= 0 || received > MAX_INSTALLER_BYTES) {
      throw new Error('The downloaded installer is empty or exceeds the 500 MB safety limit.')
    }
    if (expectedTotal > 0 && received !== expectedTotal) {
      throw new Error('The downloaded installer size does not match Content-Length.')
    }
    if (expectedSha256) {
      const actualDigest = await hashFileSha256(partPath)
      if (actualDigest !== expectedSha256) {
        throw new Error('The downloaded installer SHA-256 digest does not match the GitHub release checksum.')
      }
    }
    if (options.verifyBinaryKind) {
      await verifyBinarySignature(partPath, options.verifyBinaryKind)
    }

    await rename(partPath, targetPath)
    return { cached: false, bytes: received, parallelChunks }
  } catch (error) {
    await fh.close().catch(() => undefined)
    await unlink(partPath).catch(() => undefined)
    throw error
  }
}

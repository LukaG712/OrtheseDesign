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
}

export interface FastDownloadResult {
  cached: boolean
  bytes: number
  parallelChunks: number
}

const DEFAULT_CONCURRENCY = 4
const DEFAULT_MIN_RANGE_BYTES = 4 * 1024 * 1024 // 4 MB
const DEFAULT_TIMEOUT_MS = 180_000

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
    const head = await fetchImpl(url, {
      method: 'HEAD',
      headers: { 'User-Agent': 'Orthese-Design-Desktop' },
      redirect: 'follow',
      signal: AbortSignal.timeout(Math.min(15_000, timeoutMs))
    })
    if (head.ok) {
      const total = Number(head.headers.get('content-length') ?? '0')
      const acceptRanges = (head.headers.get('accept-ranges') ?? '').toLowerCase()
      return {
        finalUrl: head.url || url,
        total: Number.isFinite(total) ? total : 0,
        supportsRanges: acceptRanges.includes('bytes')
      }
    }
  } catch {
    // Fall back to single-stream download if HEAD fails or is blocked.
  }
  return { finalUrl: url, total: 0, supportsRanges: false }
}

/**
 * High-speed installer downloader:
 * 1. Instant cache hit if targetPath already exists with matching Content-Length.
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

  await mkdir(dirname(targetPath), { recursive: true })

  const probe = await probeRemoteFile(downloadUrl, fetchImpl, timeoutMs)

  // Instant cache hit: skip re-downloading if already present with exact size
  if (probe.total > 0) {
    try {
      const existing = await stat(targetPath)
      if (existing.isFile() && existing.size === probe.total) {
        onProgress?.({ percent: 100, received: probe.total, total: probe.total, bytesPerSec: 0 })
        return { cached: true, bytes: probe.total, parallelChunks: 0 }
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
    if (useParallelRanges) {
      const total = probe.total
      const chunkSize = Math.ceil(total / concurrency)
      const ranges: { start: number; end: number }[] = []
      for (let i = 0; i < concurrency; i++) {
        const start = i * chunkSize
        if (start >= total) break
        const end = Math.min(total - 1, start + chunkSize - 1)
        ranges.push({ start, end })
      }

      await Promise.all(
        ranges.map(async ({ start, end }) => {
          const res = await fetchImpl(probe.finalUrl, {
            headers: {
              'User-Agent': 'Orthese-Design-Desktop',
              Range: `bytes=${start}-${end}`
            },
            signal: AbortSignal.timeout(timeoutMs)
          })
          if (res.status !== 206 && !res.ok) {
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
              await fh.write(value, 0, value.byteLength, offset)
              offset += value.byteLength
              received += value.byteLength
              emitProgress(total)
            }
          }
        })
      )

      await fh.close()
      await rename(partPath, targetPath)
      return { cached: false, bytes: received, parallelChunks: ranges.length }
    }

    // Single-stream direct-to-disk fallback (still zero RAM buffering)
    const res = await fetchImpl(probe.finalUrl, {
      headers: { 'User-Agent': 'Orthese-Design-Desktop' },
      redirect: 'follow',
      signal: AbortSignal.timeout(timeoutMs)
    })
    if (!res.ok || !res.body) {
      throw new Error(`Installer download failed (HTTP ${res.status}).`)
    }
    const total = Number(res.headers.get('content-length') ?? String(probe.total || 0))
    const reader = res.body.getReader()
    let offset = 0
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      if (value && value.byteLength > 0) {
        await fh.write(value, 0, value.byteLength, offset)
        offset += value.byteLength
        received += value.byteLength
        emitProgress(total)
      }
    }

    await fh.close()
    await rename(partPath, targetPath)
    return { cached: false, bytes: received, parallelChunks: 1 }
  } catch (error) {
    await fh.close().catch(() => undefined)
    await unlink(partPath).catch(() => undefined)
    throw error
  }
}

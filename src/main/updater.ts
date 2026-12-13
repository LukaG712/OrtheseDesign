import { createHash, randomUUID } from 'node:crypto'
import { createReadStream } from 'node:fs'
import { mkdir, open, rename, stat, unlink, type FileHandle } from 'node:fs/promises'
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
  validateUrl?: (url: string) => boolean
}

export interface FastDownloadResult {
  cached: boolean
  bytes: number
  parallelChunks: number
}

const DEFAULT_CONCURRENCY = 4
const DEFAULT_MIN_RANGE_BYTES = 4 * 1024 * 1024 // 4 MB
const DEFAULT_TIMEOUT_MS = 180_000

class RangeUnsupportedError extends Error {
  constructor(message = 'Server ignored Range header') {
    super(message)
    this.name = 'RangeUnsupportedError'
  }
}

export function formatSpeed(bytesPerSec: number): string {
  if (!Number.isFinite(bytesPerSec) || bytesPerSec <= 0) return ''
  if (bytesPerSec >= 1024 * 1024) {
    return `${(bytesPerSec / (1024 * 1024)).toFixed(1)} MB/s`
  }
  return `${Math.max(1, Math.round(bytesPerSec / 1024))} KB/s`
}

function defaultValidateUrl(url: string): boolean {
  try {
    const parsed = new URL(url)
    return parsed.protocol === 'https:' && !parsed.username && !parsed.password
  } catch {
    return false
  }
}

async function sha256File(filePath: string): Promise<string> {
  return new Promise((resolveHash, rejectHash) => {
    const hash = createHash('sha256')
    const stream = createReadStream(filePath)
    stream.on('data', (chunk) => hash.update(chunk))
    stream.on('error', rejectHash)
    stream.on('end', () => resolveHash(hash.digest('hex')))
  })
}

async function writeAll(fh: FileHandle, data: Uint8Array, position: number): Promise<void> {
  let offset = 0
  let filePos = position
  while (offset < data.byteLength) {
    const { bytesWritten } = await fh.write(data, offset, data.byteLength - offset, filePos)
    if (bytesWritten <= 0) {
      throw new Error('Failed to write installer chunk to disk.')
    }
    offset += bytesWritten
    filePos += bytesWritten
  }
}

async function probeRemoteFile(
  url: string,
  fetchImpl: typeof fetch,
  timeoutMs: number,
  validateUrl: (url: string) => boolean
): Promise<{ finalUrl: string; total: number; supportsRanges: boolean }> {
  try {
    const head = await fetchImpl(url, {
      method: 'HEAD',
      headers: { 'User-Agent': 'Orthese-Design-Desktop' },
      redirect: 'follow',
      signal: AbortSignal.timeout(Math.min(15_000, timeoutMs))
    })
    const finalUrl = head.url || url
    if (!validateUrl(finalUrl)) {
      throw new Error(`Disallowed installer redirect target: ${finalUrl}`)
    }
    if (head.ok) {
      const total = Number(head.headers.get('content-length') ?? '0')
      const acceptRanges = (head.headers.get('accept-ranges') ?? '').toLowerCase()
      return {
        finalUrl,
        total: Number.isFinite(total) ? total : 0,
        supportsRanges: acceptRanges.includes('bytes')
      }
    }
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('Disallowed installer redirect target:')) {
      throw error
    }
    // Fall back to single-stream download if HEAD fails or is blocked.
  }
  return { finalUrl: url, total: 0, supportsRanges: false }
}

/**
 * High-speed installer downloader:
 * 1. Instant cache hit only when targetPath exists, matches Content-Length, and verifies expectedSha256.
 * 2. Parallel HTTP Range download (requiring HTTP 206 & exact byte counts) with clean single-stream fallback.
 * 3. Direct-to-disk single-stream download verifying byte count & optional SHA-256 before atomic rename.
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
  const validateUrl = options.validateUrl ?? defaultValidateUrl
  const expectedSha256 = options.expectedSha256?.trim().toLowerCase()

  if (expectedSha256 && !/^[0-9a-f]{64}$/.test(expectedSha256)) {
    throw new Error('Invalid expected SHA-256 digest.')
  }
  if (!validateUrl(downloadUrl)) {
    throw new Error(`Disallowed installer download URL: ${downloadUrl}`)
  }

  await mkdir(dirname(targetPath), { recursive: true })

  const probe = await probeRemoteFile(downloadUrl, fetchImpl, timeoutMs, validateUrl)

  // Instant cache hit ONLY when SHA-256 integrity is provided and verified
  if (probe.total > 0 && expectedSha256) {
    try {
      const existing = await stat(targetPath)
      if (existing.isFile() && existing.size === probe.total) {
        const actualSha = await sha256File(targetPath)
        if (actualSha === expectedSha256) {
          onProgress?.({ percent: 100, received: probe.total, total: probe.total, bytesPerSec: 0 })
          return { cached: true, bytes: probe.total, parallelChunks: 0 }
        }
      }
    } catch {
      // Not cached yet
    }
  }

  const startedAt = Date.now()
  let lastEmitAt = 0
  let lastPercent = -1

  const emitProgress = (receivedBytes: number, total: number, force = false) => {
    if (!onProgress) return
    const now = Date.now()
    const percent = total > 0 ? Math.min(99, Math.round((receivedBytes / total) * 100)) : 0
    if (!force && percent === lastPercent && now - lastEmitAt < 120) return
    lastPercent = percent
    lastEmitAt = now
    const elapsedSec = Math.max(0.05, (now - startedAt) / 1000)
    onProgress({
      percent,
      received: receivedBytes,
      total,
      bytesPerSec: Math.round(receivedBytes / elapsedSec)
    })
  }

  const useParallelRanges =
    probe.supportsRanges && probe.total >= minRangeBytes && concurrency > 1

  if (useParallelRanges) {
    const partPath = `${targetPath}.${randomUUID()}.part`
    const total = probe.total
    const chunkSize = Math.ceil(total / concurrency)
    const ranges: { start: number; end: number }[] = []
    for (let i = 0; i < concurrency; i++) {
      const start = i * chunkSize
      if (start >= total) break
      const end = Math.min(total - 1, start + chunkSize - 1)
      ranges.push({ start, end })
    }

    let parallelReceived = 0
    const controller = new AbortController()
    const combinedSignal = AbortSignal.any([controller.signal, AbortSignal.timeout(timeoutMs)])
    const fh = await open(partPath, 'wx')
    let fallbackToSingle = false

    try {
      const workerPromises = ranges.map(async ({ start, end }) => {
        const expectedChunkBytes = end - start + 1
        const res = await fetchImpl(probe.finalUrl, {
          headers: {
            'User-Agent': 'Orthese-Design-Desktop',
            Range: `bytes=${start}-${end}`
          },
          redirect: 'follow',
          signal: combinedSignal
        })
        if (res.url && !validateUrl(res.url)) {
          throw new Error(`Disallowed installer redirect target: ${res.url}`)
        }
        if (res.status === 200) {
          throw new RangeUnsupportedError(`Chunk returned HTTP 200 instead of 206`)
        }
        if (res.status !== 206) {
          throw new Error(`Chunk download failed (HTTP ${res.status}).`)
        }
        if (!res.body) {
          throw new Error('Chunk download returned empty body.')
        }
        const reader = res.body.getReader()
        let offset = start
        let chunkReceived = 0
        try {
          while (true) {
            const { done, value } = await reader.read()
            if (done) break
            if (!value || value.byteLength === 0) continue
            if (chunkReceived + value.byteLength > expectedChunkBytes) {
              throw new Error(`Chunk exceeded requested byte range (${chunkReceived + value.byteLength} > ${expectedChunkBytes}).`)
            }
            await writeAll(fh, value, offset)
            offset += value.byteLength
            chunkReceived += value.byteLength
            parallelReceived += value.byteLength
            emitProgress(parallelReceived, total)
          }
        } finally {
          reader.releaseLock?.()
        }
        if (chunkReceived !== expectedChunkBytes) {
          throw new Error(`Incomplete chunk received (${chunkReceived} of ${expectedChunkBytes} bytes).`)
        }
      })

      const settled = await Promise.allSettled(
        workerPromises.map((p) =>
          p.catch((err) => {
            controller.abort(err)
            throw err
          })
        )
      )

      const rejected = settled
        .filter((r): r is PromiseRejectedResult => r.status === 'rejected')
        .map((r) => r.reason)

      if (rejected.length > 0) {
        const rangeRejected = rejected.find((reason) => reason instanceof RangeUnsupportedError)
        const nonAbortNonRange = rejected.find(
          (reason) =>
            !(reason instanceof RangeUnsupportedError) &&
            !(reason instanceof Error && reason.name === 'AbortError')
        )
        if (rangeRejected && !nonAbortNonRange) {
          fallbackToSingle = true
        } else {
          throw nonAbortNonRange ?? rejected[0]
        }
      } else {
        if (parallelReceived !== total) {
          throw new Error(`Downloaded size mismatch (${parallelReceived} of ${total} bytes).`)
        }
        await fh.close()
        if (expectedSha256) {
          const actualSha = await sha256File(partPath)
          if (actualSha !== expectedSha256) {
            throw new Error('Downloaded installer failed SHA-256 verification.')
          }
        }
        await rename(partPath, targetPath)
        return { cached: false, bytes: parallelReceived, parallelChunks: ranges.length }
      }
    } catch (error) {
      await fh.close().catch(() => undefined)
      await unlink(partPath).catch(() => undefined)
      throw error
    }

    if (fallbackToSingle) {
      await fh.close().catch(() => undefined)
      await unlink(partPath).catch(() => undefined)
    }
  }

  // Single-stream direct-to-disk download
  const singlePartPath = `${targetPath}.${randomUUID()}.part`
  const fh = await open(singlePartPath, 'wx')
  let received = 0
  try {
    const res = await fetchImpl(probe.finalUrl, {
      headers: { 'User-Agent': 'Orthese-Design-Desktop' },
      redirect: 'follow',
      signal: AbortSignal.timeout(timeoutMs)
    })
    if (res.url && !validateUrl(res.url)) {
      throw new Error(`Disallowed installer redirect target: ${res.url}`)
    }
    if (!res.ok || !res.body) {
      throw new Error(`Installer download failed (HTTP ${res.status}).`)
    }
    const headerLen = Number(res.headers.get('content-length') ?? '0')
    const expectedTotal = Number.isFinite(headerLen) && headerLen > 0 ? headerLen : (probe.total || 0)
    const reader = res.body.getReader()
    let offset = 0
    try {
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        if (!value || value.byteLength === 0) continue
        await writeAll(fh, value, offset)
        offset += value.byteLength
        received += value.byteLength
        emitProgress(received, expectedTotal)
      }
    } finally {
      reader.releaseLock?.()
    }

    if (expectedTotal > 0 ? received !== expectedTotal : received <= 0) {
      throw new Error(`Downloaded installer was incomplete (${received} bytes).`)
    }

    await fh.close()
    if (expectedSha256) {
      const actualSha = await sha256File(singlePartPath)
      if (actualSha !== expectedSha256) {
        throw new Error('Downloaded installer failed SHA-256 verification.')
      }
    }
    await rename(singlePartPath, targetPath)
    return { cached: false, bytes: received, parallelChunks: 1 }
  } catch (error) {
    await fh.close().catch(() => undefined)
    await unlink(singlePartPath).catch(() => undefined)
    throw error
  }
}


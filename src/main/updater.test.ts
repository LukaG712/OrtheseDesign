import { createHash } from 'node:crypto'
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { downloadInstallerFast, formatSpeed } from './updater'

const tempDirs: string[] = []

afterEach(async () => {
  await Promise.all(tempDirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })))
})

function makeStream(data: Uint8Array): ReadableStream<Uint8Array> {
  return new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(data)
      controller.close()
    }
  })
}

function sha256(data: Uint8Array | Buffer): string {
  return createHash('sha256').update(data).digest('hex')
}

describe('downloadInstallerFast', () => {
  it('downloads in parallel HTTP Range chunks and writes exact bytes to disk', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'fw-updater-'))
    tempDirs.push(dir)
    const target = join(dir, 'Orthese Design-0.1.8-x64-setup.exe')

    // 16 KB synthetic binary payload with unique byte pattern
    const payload = new Uint8Array(16 * 1024)
    for (let i = 0; i < payload.length; i++) payload[i] = (i * 31) & 0xff

    const rangeCalls: string[] = []
    const mockFetch: typeof fetch = async (_input, init) => {
      const method = init?.method ?? 'GET'
      if (method === 'HEAD') {
        return new Response(null, {
          status: 200,
          headers: {
            'content-length': String(payload.byteLength),
            'accept-ranges': 'bytes'
          }
        })
      }
      const headers = new Headers(init?.headers)
      const range = headers.get('Range') ?? ''
      rangeCalls.push(range)
      const match = /^bytes=(\d+)-(\d+)$/.exec(range)
      if (!match) throw new Error(`Unexpected range: ${range}`)
      const start = Number(match[1])
      const end = Number(match[2])
      const slice = payload.subarray(start, end + 1)
      return new Response(makeStream(slice), {
        status: 206,
        headers: { 'content-length': String(slice.byteLength) }
      })
    }

    const result = await downloadInstallerFast('https://github.com/LukaG712/OrtheseDesign/releases/download/v0.1.8/setup.exe', target, undefined, {
      concurrency: 4,
      minRangeBytes: 4096,
      expectedSha256: sha256(payload),
      fetchImpl: mockFetch
    })

    expect(result.cached).toBe(false)
    expect(result.parallelChunks).toBe(4)
    expect(result.bytes).toBe(payload.byteLength)
    expect(rangeCalls).toHaveLength(4)

    const written = await readFile(target)
    expect(Buffer.compare(written, Buffer.from(payload))).toBe(0)
  })

  it('skips downloading on verified SHA-256 cache hit and rejects unverified or tampered cache files', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'fw-updater-'))
    tempDirs.push(dir)
    const target = join(dir, 'cached-setup.exe')
    const validPayload = Buffer.from('already-downloaded-installer-bytes')
    const tamperedPayload = Buffer.from('tampered-downloaded-installer-byte')
    expect(validPayload.byteLength).toBe(tamperedPayload.byteLength)

    await writeFile(target, validPayload)

    let getCalls = 0
    const mockFetch: typeof fetch = async (_input, init) => {
      if (init?.method === 'HEAD') {
        return new Response(null, {
          status: 200,
          headers: { 'content-length': String(validPayload.byteLength), 'accept-ranges': 'bytes' }
        })
      }
      getCalls += 1
      return new Response(makeStream(validPayload), {
        status: 200,
        headers: { 'content-length': String(validPayload.byteLength) }
      })
    }

    const hit = await downloadInstallerFast('https://github.com/LukaG712/OrtheseDesign/releases/download/v0.1.8/setup.exe', target, undefined, {
      expectedSha256: sha256(validPayload),
      fetchImpl: mockFetch
    })

    expect(hit.cached).toBe(true)
    expect(hit.bytes).toBe(validPayload.byteLength)
    expect(getCalls).toBe(0)

    // Without expectedSha256, it must NOT trust same-size file blindly
    const unverified = await downloadInstallerFast('https://github.com/LukaG712/OrtheseDesign/releases/download/v0.1.8/setup.exe', target, undefined, {
      fetchImpl: mockFetch
    })
    expect(unverified.cached).toBe(false)
    expect(getCalls).toBe(1)

    // Tampered file with expectedSha256 mismatch re-downloads and verifies
    await writeFile(target, tamperedPayload)
    const reDownloaded = await downloadInstallerFast('https://github.com/LukaG712/OrtheseDesign/releases/download/v0.1.8/setup.exe', target, undefined, {
      expectedSha256: sha256(validPayload),
      fetchImpl: mockFetch
    })
    expect(reDownloaded.cached).toBe(false)
    expect(getCalls).toBe(2)
  })

  it('falls back to single-stream download when Range requests return HTTP 200', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'fw-updater-'))
    tempDirs.push(dir)
    const target = join(dir, 'range-ignored-setup.exe')
    const payload = new Uint8Array(8 * 1024).fill(7)

    const mockFetch: typeof fetch = async (_input, init) => {
      if (init?.method === 'HEAD') {
        return new Response(null, {
          status: 200,
          headers: { 'content-length': String(payload.byteLength), 'accept-ranges': 'bytes' }
        })
      }
      return new Response(makeStream(payload), {
        status: 200,
        headers: { 'content-length': String(payload.byteLength) }
      })
    }

    const result = await downloadInstallerFast('https://github.com/LukaG712/OrtheseDesign/releases/download/v0.1.8/setup.exe', target, undefined, {
      concurrency: 4,
      minRangeBytes: 4096,
      fetchImpl: mockFetch
    })

    expect(result.cached).toBe(false)
    expect(result.parallelChunks).toBe(1)
    expect(Buffer.compare(await readFile(target), Buffer.from(payload))).toBe(0)
  })

  it('falls back to single-stream direct-to-disk download when Range is unsupported', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'fw-updater-'))
    tempDirs.push(dir)
    const target = join(dir, 'fallback-setup.exe')
    const payload = Buffer.from('single-stream-installer-content')

    const mockFetch: typeof fetch = async (_input, init) => {
      if (init?.method === 'HEAD') {
        return new Response(null, { status: 405 })
      }
      return new Response(makeStream(payload), {
        status: 200,
        headers: { 'content-length': String(payload.byteLength) }
      })
    }

    const result = await downloadInstallerFast('https://github.com/LukaG712/OrtheseDesign/releases/download/v0.1.8/setup.exe', target, undefined, {
      fetchImpl: mockFetch
    })

    expect(result.cached).toBe(false)
    expect(result.parallelChunks).toBe(1)
    expect((await readFile(target)).equals(payload)).toBe(true)
  })

  it('rejects truncated single-stream responses and cleans up partial files', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'fw-updater-'))
    tempDirs.push(dir)
    const target = join(dir, 'truncated-setup.exe')
    const partialPayload = Buffer.from('short')

    const mockFetch: typeof fetch = async (_input, init) => {
      if (init?.method === 'HEAD') return new Response(null, { status: 405 })
      return new Response(makeStream(partialPayload), {
        status: 200,
        headers: { 'content-length': '100' }
      })
    }

    await expect(
      downloadInstallerFast('https://github.com/LukaG712/OrtheseDesign/releases/download/v0.1.8/setup.exe', target, undefined, {
        fetchImpl: mockFetch
      })
    ).rejects.toThrow(/incomplete/i)

    expect(await readdir(dir)).toEqual([])
  })

  it('formats download speeds cleanly', () => {
    expect(formatSpeed(0)).toBe('')
    expect(formatSpeed(512 * 1024)).toBe('512 KB/s')
    expect(formatSpeed(14.5 * 1024 * 1024)).toBe('14.5 MB/s')
  })
})

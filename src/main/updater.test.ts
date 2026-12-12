import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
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
      fetchImpl: mockFetch
    })

    expect(result.cached).toBe(false)
    expect(result.parallelChunks).toBe(4)
    expect(result.bytes).toBe(payload.byteLength)
    expect(rangeCalls).toHaveLength(4)

    const written = await readFile(target)
    expect(Buffer.compare(written, Buffer.from(payload))).toBe(0)
  })

  it('skips downloading and returns immediately on an exact-size cache hit', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'fw-updater-'))
    tempDirs.push(dir)
    const target = join(dir, 'cached-setup.exe')
    const payload = Buffer.from('already-downloaded-installer-bytes')
    await writeFile(target, payload)

    let getCalls = 0
    const mockFetch: typeof fetch = async (_input, init) => {
      if (init?.method === 'HEAD') {
        return new Response(null, {
          status: 200,
          headers: { 'content-length': String(payload.byteLength), 'accept-ranges': 'bytes' }
        })
      }
      getCalls += 1
      return new Response(makeStream(payload), { status: 200 })
    }

    const result = await downloadInstallerFast('https://github.com/LukaG712/OrtheseDesign/releases/download/v0.1.8/setup.exe', target, undefined, {
      fetchImpl: mockFetch
    })

    expect(result.cached).toBe(true)
    expect(result.bytes).toBe(payload.byteLength)
    expect(getCalls).toBe(0)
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

  it('formats download speeds cleanly', () => {
    expect(formatSpeed(0)).toBe('')
    expect(formatSpeed(512 * 1024)).toBe('512 KB/s')
    expect(formatSpeed(14.5 * 1024 * 1024)).toBe('14.5 MB/s')
  })
})

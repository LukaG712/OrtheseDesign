// @vitest-environment node
import { afterEach, describe, expect, it } from 'vitest'
import type { AiRequestConfig } from '../../shared/aiTypes'
import {
  critiqueFrameWithAi,
  extractJsonObject,
  isSafeJunieBinary,
  sanitizeCritiquePatch,
  setJunieCliRunnerForTests,
  testAiConnection
} from './aiClient'

afterEach(() => {
  setJunieCliRunnerForTests(null)
})

describe('aiClient security and parsing', () => {
  it('restricts Junie CLI binaries strictly to junie executables', () => {
    expect(isSafeJunieBinary('junie')).toBe(true)
    expect(isSafeJunieBinary('junie.exe')).toBe(true)
    expect(isSafeJunieBinary('junie.cmd')).toBe(true)
    expect(isSafeJunieBinary('/usr/local/bin/junie')).toBe(true)
    expect(isSafeJunieBinary('C:\\Users\\dev\\AppData\\Roaming\\npm\\junie.cmd')).toBe(true)

    expect(isSafeJunieBinary('bash')).toBe(false)
    expect(isSafeJunieBinary('/bin/sh')).toBe(false)
    expect(isSafeJunieBinary('./junie')).toBe(false)
    expect(isSafeJunieBinary('junie && rm -rf /')).toBe(false)
    expect(isSafeJunieBinary('')).toBe(false)
  })

  it('extracts JSON objects safely from prose, code fences, and braces inside strings', () => {
    expect(extractJsonObject('Here is your result:\n```json\n{"frameName":"Hero {v2}","ok":true}\n```\nDone {trailing}!')).toEqual({
      frameName: 'Hero {v2}',
      ok: true
    })
    expect(extractJsonObject('Prefix {invalid not json} then {"status":"ok"} suffix')).toEqual({ status: 'ok' })
    expect(() => extractJsonObject('No JSON object here')).toThrow(/valid JSON object/i)
  })

  it('blocks insecure non-loopback HTTP AI base URLs', async () => {
    let called = false
    const mockFetch: typeof fetch = async () => {
      called = true
      return new Response(JSON.stringify({ choices: [{ message: { content: '{"status":"ok"}' } }] }))
    }
    const config: AiRequestConfig = {
      provider: 'openai',
      baseUrl: 'http://api.example.com/v1',
      model: 'gpt-4o-mini'
    }
    const res = await testAiConnection(config, 'sk-test', mockFetch)
    expect(res.ok).toBe(false)
    if (!res.ok) expect(res.error).toMatch(/HTTPS/i)
    expect(called).toBe(false)
  })

  it('sanitizes critique patches to allow only safe styling and layout properties', async () => {
    expect(sanitizeCritiquePatch({
      id: 'override-id',
      frameId: 'other-frame',
      imageUrl: 'https://evil.test/x.png',
      color: '#112233',
      background: 'javascript:alert(1)',
      fontSize: 999,
      opacity: 0.75,
      gradient: 'linear-gradient(90deg, #111 0%, #222 100%); body{display:none}'
    })).toEqual({
      color: '#112233',
      fontSize: 120,
      opacity: 0.75
    })

    const mockFetch: typeof fetch = async () => new Response(JSON.stringify({
      choices: [{
        message: {
          content: JSON.stringify({
            score: 88,
            summary: 'Good hierarchy',
            suggestions: [{
              title: 'Contrast bump',
              detail: 'Darken text',
              targetElementId: 'el-1',
              patch: { id: 'hijack', frameId: 'hijack', color: '#0f172a', fontWeight: '800' }
            }]
          })
        }
      }]
    }), { status: 200 })

    const res = await critiqueFrameWithAi(
      { provider: 'openai', baseUrl: 'https://api.openai.com/v1', model: 'gpt-4o' },
      'sk-test',
      {
        frame: { id: 'frame-1', name: 'Hero', x: 0, y: 0, width: 800, height: 600, background: '#ffffff' },
        elements: [{ id: 'el-1', frameId: 'frame-1', type: 'text', name: 'Heading', x: 20, y: 20, width: 200, height: 40, text: 'Hi', color: '#999999', background: 'transparent' }]
      },
      mockFetch
    )
    expect(res.ok).toBe(true)
    if (res.ok) {
      expect(res.data.suggestions[0].patch).toEqual({ color: '#0f172a', fontWeight: '800' })
    }
  })

  it('rejects unsafe Junie binaries before invoking CLI runner', async () => {
    let ran = false
    setJunieCliRunnerForTests(async () => {
      ran = true
      return { stdout: '{"status":"ok"}', stderr: '', exitCode: 0 }
    })
    const res = await testAiConnection(
      { provider: 'junie', baseUrl: '/bin/bash', model: 'auto' },
      ''
    )
    expect(res.ok).toBe(false)
    expect(ran).toBe(false)
  })
})

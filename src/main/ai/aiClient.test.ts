// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { AiRequestConfig } from '../../shared/aiTypes'
import {
  buildJunieCliArgs,
  critiqueFrameWithAi,
  extractJsonObject,
  generateCanvasWithAi,
  isSafeJunieBinary,
  sanitizeCritiquePatch,
  setJunieCliRunnerForTests,
  testAiConnection,
  validateAiBaseUrl
} from './aiClient'

function mockFetchJson(payload: unknown, status = 200): typeof fetch {
  return vi.fn(async () => new Response(JSON.stringify(payload), {
    status,
    headers: { 'content-type': 'application/json' }
  })) as unknown as typeof fetch
}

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
    expect(isSafeJunieBinary('%COMSPEC%')).toBe(false)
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

  it('reports provider-reported token usage from successful OpenAI responses', async () => {
    const usageEvents: unknown[] = []
    const fetchMock = mockFetchJson({
      choices: [{ message: { content: '{"status":"ok"}' } }],
      usage: { prompt_tokens: 120, completion_tokens: 30 }
    })

    const result = await testAiConnection(
      { provider: 'openai', model: 'gpt-4o-mini' },
      'sk-test',
      fetchMock,
      (usage) => { usageEvents.push(usage) }
    )

    expect(result.ok).toBe(true)
    expect(usageEvents).toEqual([{
      provider: 'openai',
      model: 'gpt-4o-mini',
      inputTokens: 120,
      outputTokens: 30
    }])
  })

  it('reports Anthropic input and output token usage', async () => {
    const usageEvents: unknown[] = []
    const fetchMock = mockFetchJson({
      content: [{ type: 'text', text: '{"status":"ok"}' }],
      usage: { input_tokens: 80, output_tokens: 20 }
    })

    const result = await testAiConnection(
      { provider: 'anthropic', model: 'claude-3-5-sonnet-latest' },
      'sk-ant-test',
      fetchMock,
      (usage) => { usageEvents.push(usage) }
    )

    expect(result.ok).toBe(true)
    expect(usageEvents).toEqual([{
      provider: 'anthropic',
      model: 'claude-3-5-sonnet-latest',
      inputTokens: 80,
      outputTokens: 20
    }])
  })

  it('generates validated canvas plans via OpenRouter with redirect blocking', async () => {
    const fetchMock = mockFetchJson({
      choices: [{
        message: {
          content: JSON.stringify({
            frameName: 'Pricing Hero',
            width: 800,
            height: 600,
            background: '#09090b',
            elements: [
              { type: 'rectangle', name: 'Card', x: 40, y: 40, width: 320, height: 220, background: '#141418', color: '#ececf0' },
              { type: 'button', name: 'CTA', x: 64, y: 180, width: 160, height: 44, text: 'Start free', background: '#3b82f6', color: '#ffffff' }
            ]
          })
        }
      }]
    })

    const res = await generateCanvasWithAi(
      { provider: 'openrouter', model: 'anthropic/claude-3.5-sonnet' },
      'sk-or-test',
      'Pricing hero',
      fetchMock
    )

    expect(res.ok).toBe(true)
    if (!res.ok) return
    expect(res.data.frameName).toBe('Pricing Hero')
    expect(res.data.elements).toHaveLength(2)
    expect(fetchMock).toHaveBeenCalledWith(
      'https://openrouter.ai/api/v1/chat/completions',
      expect.objectContaining({ method: 'POST', redirect: 'error' })
    )
  })

  it('validates custom AI provider base URLs and blocks insecure or credential-bearing URLs', async () => {
    expect(validateAiBaseUrl('https://openrouter.ai/api/v1/')).toBe('https://openrouter.ai/api/v1')
    expect(validateAiBaseUrl('http://127.0.0.1:11434/v1')).toBe('http://127.0.0.1:11434/v1')
    expect(validateAiBaseUrl('http://localhost:11434/v1')).toBe('http://localhost:11434/v1')
    expect(() => validateAiBaseUrl('http://api.openai.com/v1')).toThrow(/https/i)
    expect(() => validateAiBaseUrl('file:///etc/passwd')).toThrow(/https/i)
    expect(() => validateAiBaseUrl('https://user:pass@api.openai.com/v1')).toThrow(/credentials/i)

    const fetchMock = mockFetchJson({})
    const blocked = await testAiConnection({ provider: 'openai', baseUrl: 'http://api.openai.com/v1', model: 'gpt-4o-mini' }, 'sk-test', fetchMock)
    expect(blocked.ok).toBe(false)
    expect(fetchMock).not.toHaveBeenCalled()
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

    const mockFetch = mockFetchJson({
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
    })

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

  it('calls Anthropic /v1/messages for design critique and filters invalid target IDs', async () => {
    const fetchMock = mockFetchJson({
      content: [{
        type: 'text',
        text: JSON.stringify({
          score: 88,
          summary: 'Clean hierarchy with one contrast tweak.',
          suggestions: [
            { title: 'Boost button contrast', detail: 'Darker violet improves legibility', targetElementId: 'el-1', patch: { background: '#5b47d6' } },
            { title: 'Ghost suggestion', detail: 'Unknown id', targetElementId: 'does-not-exist' }
          ]
        })
      }]
    })

    const res = await critiqueFrameWithAi(
      { provider: 'anthropic', model: 'claude-3-5-sonnet-latest' },
      'sk-ant-test',
      {
        frame: { id: 'frame-1', name: 'Hero', x: 0, y: 0, width: 800, height: 600, background: '#ffffff' },
        elements: [{ id: 'el-1', frameId: 'frame-1', type: 'button', name: 'CTA', x: 20, y: 20, width: 160, height: 44, text: 'Go', color: '#ffffff', background: '#6f5be8' }]
      },
      fetchMock
    )
    expect(res.ok).toBe(true)
    if (res.ok) {
      expect(res.data.suggestions[0].targetElementId).toBe('el-1')
      expect(res.data.suggestions[1].targetElementId).toBeUndefined()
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

  it('supports JetBrains Junie CLI / Junie Lite headlessly without requiring an API key', async () => {
    const liteArgs = buildJunieCliArgs({ provider: 'junie', model: 'auto' }, 'SYS', 'TASK')
    expect(liteArgs).toContain('--skip-update-check')
    expect(liteArgs).toContain('--output-format')
    expect(liteArgs).not.toContain('--model')

    const customArgs = buildJunieCliArgs({ provider: 'junie', model: 'sonnet' }, 'SYS', 'TASK')
    expect(customArgs).toContain('--model')
    expect(customArgs).toContain('sonnet')

    const runner = vi.fn(async (_bin, _args, _env) => ({
      stdout: '{"status":"ok"}',
      stderr: '',
      exitCode: 0
    }))
    setJunieCliRunnerForTests(runner)

    const ping = await testAiConnection({ provider: 'junie', model: 'auto' }, '')
    expect(ping.ok).toBe(true)
    expect(runner).toHaveBeenCalledWith(
      'junie',
      expect.arrayContaining(['--skip-update-check', '--output-format', 'text', '--agent-mode', 'chat']),
      expect.not.objectContaining({ JUNIE_API_KEY: expect.any(String) }),
      90_000
    )

    const pingWithKey = await testAiConnection({ provider: 'junie', baseUrl: '/opt/bin/junie', model: 'sonnet' }, 'perm-secret')
    expect(pingWithKey.ok).toBe(true)
    expect(runner).toHaveBeenLastCalledWith(
      '/opt/bin/junie',
      expect.arrayContaining(['--model', 'sonnet']),
      expect.objectContaining({ JUNIE_API_KEY: 'perm-secret' }),
      90_000
    )
  })
})

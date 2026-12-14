// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  buildJunieCliArgs,
  critiqueFrameWithAi,
  extractJsonObject,
  generateCanvasWithAi,
  generateThemeWithAi,
  isSafeJunieBinary,
  proposeCodePatchWithAi,
  setJunieCliRunnerForTests,
  testAiConnection,
  validateAiBaseUrl
} from './aiClient'

afterEach(() => {
  setJunieCliRunnerForTests(null)
})

function mockFetchJson(payload: unknown, ok = true, status = 200) {
  return vi.fn(async () => ({
    ok,
    status,
    json: async () => payload,
    text: async () => JSON.stringify(payload)
  })) as unknown as typeof fetch
}

describe('multi-provider AI client', () => {
  it('extracts JSON from markdown code fences cleanly', () => {
    expect(extractJsonObject('Here you go:\n```json\n{"hello":"world"}\n```')).toEqual({ hello: 'world' })
  })

  it('generates validated canvas plans via OpenRouter with redirect blocking', async () => {
    const fetchMock = mockFetchJson({
      choices: [{
        message: {
          content: JSON.stringify({
            frameName: 'Pricing Hero',
            width: 800,
            height: 540,
            background: '#ffffff',
            elements: [
              { type: 'text', name: 'Title', x: 40, y: 40, width: 320, height: 48, text: 'Simple Pricing', color: '#1a1924', background: 'transparent', fontSize: 32, fontWeight: '700' },
              { type: 'button', name: 'CTA', x: 40, y: 110, width: 160, height: 44, text: 'Start Free', color: '#ffffff', background: '#6f5be8', borderRadius: 10 }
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
        frame: { id: 'f1', name: 'Hero', x: 0, y: 0, width: 760, height: 540, background: '#ffffff' },
        elements: [{ id: 'el-1', frameId: 'f1', type: 'button', name: 'CTA', x: 40, y: 40, width: 150, height: 44, text: 'Go', color: '#ffffff', background: '#6f5be8' }]
      },
      fetchMock
    )

    expect(res.ok).toBe(true)
    if (!res.ok) return
    expect(res.data.score).toBe(88)
    expect(res.data.suggestions[0].targetElementId).toBe('el-1')
    expect(res.data.suggestions[1].targetElementId).toBeUndefined()
  })

  it('generates theme tokens and validates live code patch proposals', async () => {
    const themeFetch = mockFetchJson({
      choices: [{
        message: {
          content: JSON.stringify({
            name: 'Editorial Emerald',
            colorTokens: [{ name: 'Forest', value: '#14532d' }, { name: 'Cream', value: '#faf7f2' }],
            radiusTokens: [{ name: 'Soft', value: 12 }]
          })
        }
      }]
    })
    const theme = await generateThemeWithAi({ provider: 'openai', model: 'gpt-4o-mini' }, 'sk-test', 'Editorial emerald', themeFetch)
    expect(theme.ok).toBe(true)
    if (theme.ok) expect(theme.data.colorTokens).toHaveLength(2)

    const patchFetch = mockFetchJson({
      choices: [{
        message: {
          content: JSON.stringify({
            rationale: 'Make pill button with stronger contrast',
            patches: [{ filePath: 'src/App.tsx', line: 10, column: 4, classChanges: ['rounded-full', 'bg-[#6f5be8]'] }]
          })
        }
      }]
    })
    const patch = await proposeCodePatchWithAi(
      { provider: 'openai', model: 'gpt-4o-mini' },
      'sk-test',
      { filePath: 'src/App.tsx', line: 10, column: 4, tagName: 'button', className: 'px-4 py-2', textContent: 'Buy', instruction: 'Make pill' },
      patchFetch
    )
    expect(patch.ok).toBe(true)
  })

  it('supports JetBrains Junie CLI / Junie Lite headlessly without requiring an API key', async () => {
    expect(isSafeJunieBinary('junie')).toBe(true)
    expect(isSafeJunieBinary('/usr/local/bin/junie')).toBe(true)
    expect(isSafeJunieBinary('junie && rm -rf /')).toBe(false)
    expect(isSafeJunieBinary('%COMSPEC%')).toBe(false)

    const liteArgs = buildJunieCliArgs({ provider: 'junie', model: 'auto' }, 'SYS', 'TASK')
    expect(liteArgs).toContain('--skip-update-check')
    expect(liteArgs).toContain('--output-format')
    expect(liteArgs).not.toContain('--model')

    const customArgs = buildJunieCliArgs({ provider: 'junie', model: 'sonnet' }, 'SYS', 'TASK')
    expect(customArgs).toContain('--model')
    expect(customArgs).toContain('sonnet')

    const runner = vi.fn(async (_bin, _args, env) => ({
      stdout: '{"status":"ok"}',
      stderr: '',
      exitCode: 0,
      env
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

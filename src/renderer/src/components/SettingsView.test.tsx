import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defaultSettings } from '../../../shared/schema'
import { SettingsView } from './SettingsView'

afterEach(() => {
  cleanup()
})

describe('SettingsView', () => {
  it('switches across all settings categories and updates canvas and export preferences', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<SettingsView settings={defaultSettings} onChange={onChange} />)

    // General tab is active by default
    expect(screen.getByLabelText('Workspace name')).toBeTruthy()
    expect(screen.getByLabelText('Interface density')).toBeTruthy()

    // Switch to Canvas & Editor
    await user.click(screen.getByRole('tab', { name: /Canvas & Editor/ }))
    await user.selectOptions(screen.getByLabelText('Grid snap step'), '16')
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({
      canvas: expect.objectContaining({ gridSize: 16 })
    }))

    // Switch to Export & Dev
    await user.click(screen.getByRole('tab', { name: /Export & Dev/ }))
    await user.selectOptions(screen.getByLabelText('Default export format'), 'astryx-react')
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({
      exportDefaults: expect.objectContaining({ defaultFormat: 'astryx-react' })
    }))

    // Switch to Shortcuts & Data and filter shortcuts
    await user.click(screen.getByRole('tab', { name: /Shortcuts & Data/ }))
    await user.type(screen.getByLabelText('Filter keyboard shortcuts'), 'Command Palette')
    expect(screen.getByText('Open global Command Palette')).toBeTruthy()
    expect(screen.queryByText('Pan around the canvas viewport')).toBeNull()
  })

  it('checks GitHub Releases for updates and surfaces download button when newer version exists', async () => {
    const user = userEvent.setup()
    const openRelease = vi.fn().mockResolvedValue(true)
    const check = vi.fn().mockResolvedValue({
      ok: true,
      currentVersion: '0.1.1',
      latestVersion: '0.1.2',
      hasUpdate: true,
      releaseUrl: 'https://github.com/LukaG712/OrtheseDesign/releases/tag/v0.1.2'
    })
    const previousBridge = window.frontwork
    window.frontwork = { ...(previousBridge ?? ({} as Window['frontwork'])), updates: { check, openRelease } }

    try {
      render(<SettingsView settings={defaultSettings} onChange={vi.fn()} />)
      await user.click(screen.getByRole('button', { name: 'Check for updates' }))
      expect(await screen.findByText(/Update available: v0\.1\.2/)).toBeTruthy()
      await user.click(screen.getByRole('button', { name: /Download v0\.1\.2/ }))
      expect(openRelease).toHaveBeenCalledWith('https://github.com/LukaG712/OrtheseDesign/releases/tag/v0.1.2')
    } finally {
      window.frontwork = previousBridge
    }
  })

  it('shows locally stored AI usage and clears its history', async () => {
    const user = userEvent.setup()
    const previousBridge = window.frontwork
    const clearUsage = vi.fn().mockResolvedValue(undefined)
    window.frontwork = {
      ...(previousBridge ?? ({} as Window['frontwork'])),
      ai: {
        getKeyStatus: vi.fn().mockResolvedValue({ openrouter: false, openai: true, anthropic: false, junie: false }),
        getUsage: vi.fn().mockResolvedValue([{
          date: '2026-12-22',
          provider: 'openai',
          model: 'gpt-4o-mini',
          requests: 2,
          inputTokens: 120,
          outputTokens: 30
        }]),
        clearUsage,
        setKey: vi.fn(),
        testConnection: vi.fn(),
        generateCanvas: vi.fn(),
        critiqueFrame: vi.fn(),
        generateTheme: vi.fn(),
        proposeCodePatch: vi.fn()
      }
    }

    try {
      render(<SettingsView settings={defaultSettings} onChange={vi.fn()} />)
      await user.click(screen.getByRole('tab', { name: /AI & Agents/ }))

      expect(await screen.findByText('OpenAI · gpt-4o-mini')).toBeTruthy()
      expect(screen.getByText(/2 requests · 120 input \+ 30 output tokens/)).toBeTruthy()
      await user.click(screen.getByRole('button', { name: 'Clear history' }))
      expect(clearUsage).toHaveBeenCalledOnce()
      expect(await screen.findByText('No provider-reported token usage recorded yet.')).toBeTruthy()
    } finally {
      window.frontwork = previousBridge
    }
  })

  it('handles rejected async IPC calls cleanly without unhandled rejections', async () => {
    const user = userEvent.setup()
    const unhandled: unknown[] = []
    const onUnhandled = (reason: unknown) => { unhandled.push(reason) }
    process.on('unhandledRejection', onUnhandled)

    const previousBridge = window.frontwork
    const listSkills = vi
      .fn()
      .mockResolvedValueOnce({ ok: true, skills: [] })
      .mockRejectedValueOnce(new Error('Scan failed'))
    window.frontwork = {
      ...(previousBridge ?? ({} as Window['frontwork'])),
      ai: {
        getKeyStatus: vi.fn().mockRejectedValue(new Error('Keychain offline')),
        getUsage: vi.fn().mockResolvedValue([]),
        clearUsage: vi.fn().mockResolvedValue(undefined),
        setKey: vi.fn().mockRejectedValue(new Error('Keychain write failed')),
        testConnection: vi.fn().mockRejectedValue(new Error('Network unreachable')),
        generateCanvas: vi.fn(),
        critiqueFrame: vi.fn(),
        generateTheme: vi.fn(),
        proposeCodePatch: vi.fn()
      },
      skills: {
        list: listSkills,
        save: vi.fn().mockRejectedValue(new Error('Save failed')),
        delete: vi.fn().mockRejectedValue(new Error('Delete failed'))
      },
      updates: {
        check: vi.fn().mockRejectedValue(new Error('Offline')),
        openRelease: vi.fn().mockResolvedValue(true)
      }
    }

    try {
      render(<SettingsView settings={defaultSettings} onChange={vi.fn()} />)

      await user.click(screen.getByRole('button', { name: 'Check for updates' }))
      expect(await screen.findByText(/Network error while checking for updates/)).toBeTruthy()

      await user.click(screen.getByRole('tab', { name: /AI & Agents/ }))
      await user.type(screen.getByLabelText('AI API key'), 'sk-test-secret')
      await user.click(screen.getByRole('button', { name: 'Save key' }))
      expect(await screen.findByText(/Keychain write failed/)).toBeTruthy()

      await user.click(screen.getByRole('button', { name: 'Test connection' }))
      expect(await screen.findByText(/Network unreachable/)).toBeTruthy()

      await user.click(screen.getByRole('button', { name: /Scan Skills/ }))
      expect(await screen.findByText(/Scan failed/)).toBeTruthy()

      expect(unhandled).toEqual([])
    } finally {
      process.off('unhandledRejection', onUnhandled)
      window.frontwork = previousBridge
    }
  })
})

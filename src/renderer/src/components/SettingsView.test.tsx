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
})

import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { DashboardSidebar } from './DashboardSidebar'

afterEach(() => {
  cleanup()
})

const sampleProjects = [
  { id: 'p1', name: 'Marketing Site', createdAt: Date.now() - 120000, updatedAt: Date.now() - 60000 },
  { id: 'p2', name: 'AI Dashboard', createdAt: Date.now() - 3600000, updatedAt: Date.now() - 1800000 }
]

describe('DashboardSidebar', () => {
  it('renders BoardUI tab row, quick search, primary nav, and switches tabs', async () => {
    const user = userEvent.setup()
    const onNavigate = vi.fn()
    const onOpenPalette = vi.fn()
    const onOpenAiAssistant = vi.fn()
    const onOpenProject = vi.fn()

    render(
      <DashboardSidebar
        activeView="Home"
        onNavigate={onNavigate}
        projects={sampleProjects}
        activeProjectId="p1"
        componentsCount={93}
        workspaceName="Orthese Design Studio"
        activeThemeName="Neutral"
        collapsed={false}
        onToggleCollapse={vi.fn()}
        onOpenPalette={onOpenPalette}
        onCreateProject={vi.fn()}
        onOpenProject={onOpenProject}
        onOpenAiAssistant={onOpenAiAssistant}
      />
    )

    // Home tab shows quick search + primary nav + bottom workspace card
    await user.click(screen.getByRole('button', { name: 'Quick Search' }))
    expect(onOpenPalette).toHaveBeenCalledTimes(1)

    await user.click(screen.getByRole('button', { name: 'Libraries' }))
    expect(onNavigate).toHaveBeenCalledWith('Libraries')

    // Switch to Studio tab (BoardUI Chat-style tab with quick actions + projects tree)
    await user.click(screen.getByRole('tab', { name: 'Studio' }))
    await user.click(screen.getByRole('button', { name: 'AI Assistant' }))
    expect(onOpenAiAssistant).toHaveBeenCalledTimes(1)

    await user.click(screen.getByRole('button', { name: /Marketing Site/i }))
    expect(onOpenProject).toHaveBeenCalledWith(sampleProjects[0])

    // Switch to Team tab (omits duplicate bottom card, shows live site link)
    await user.click(screen.getByRole('tab', { name: 'Team' }))
    expect(screen.getByRole('button', { name: 'Live UI Kits site' })).toBeTruthy()
  })

  it('supports collapsed floating icon rail mode', async () => {
    const user = userEvent.setup()
    const onToggleCollapse = vi.fn()

    render(
      <DashboardSidebar
        activeView="Canvas"
        onNavigate={vi.fn()}
        projects={[]}
        activeProjectId={null}
        componentsCount={0}
        workspaceName="Studio"
        activeThemeName="Neutral"
        collapsed
        onToggleCollapse={onToggleCollapse}
        onOpenPalette={vi.fn()}
        onCreateProject={vi.fn()}
        onOpenProject={vi.fn()}
        onOpenAiAssistant={vi.fn()}
      />
    )

    await user.click(screen.getByRole('button', { name: 'Expand sidebar' }))
    expect(onToggleCollapse).toHaveBeenCalledTimes(1)
  })
})

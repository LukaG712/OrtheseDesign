import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createDefaultDocument } from '../../shared/schema'
import App from './App'

beforeEach(() => {
  window.localStorage.clear()
  window.frontwork = {
    platform: 'test',
    selectDevelopmentProject: async () => null,
    startDevelopmentServer: async () => ({ ok: false, message: '' }),
    stopDevelopmentServer: async () => ({ ok: false, message: '' }),
    getDevelopmentServerStatus: async () => ({ state: 'idle', message: '' }),
    onDevelopmentServerStatus: () => () => undefined
  }
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('Gosseye Design workspace', () => {
  it('shows the recents dashboard and starts a new canvas from New file', async () => {
    const user = userEvent.setup()
    render(<App />)

    expect(screen.getByRole('heading', { name: 'Recents' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Scratchpad' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'New file' })).toBeTruthy()

    await user.click(screen.getByRole('button', { name: 'New file' }))
    expect(screen.getByLabelText('Design name')).toBeTruthy()
  })

  it('keeps canvas editing available while hiding desktop-only browser edition actions', async () => {
    const user = userEvent.setup()
    window.frontwork.platform = 'web'
    render(<App />)

    expect(screen.getByRole('heading', { name: 'Recents' })).toBeTruthy()
    expect(screen.queryByRole('region', { name: 'Optional AI assistance' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'AI Assistant' })).toBeNull()

    await user.click(screen.getByRole('button', { name: 'Scratchpad' }))
    expect(screen.getByRole('note').textContent).toContain('Browser edition')
    expect(screen.getByRole('button', { name: 'Gosseye Design' }).closest('.app-titlebar')?.classList.contains('is-browser-edition')).toBe(true)
    expect(screen.getByRole('note').classList.contains('browser-edition-notice')).toBe(true)
    expect(screen.getByRole('toolbar', { name: 'Add to canvas' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: /Ask AI/ })).toBeNull()
    expect(screen.queryByRole('tab', { name: 'AI ✦' })).toBeNull()
    expect(screen.getByRole('tab', { name: /Dashboard/ })).toBeTruthy()
    expect(screen.getByRole('tab', { name: /Scratchpad/ }).getAttribute('aria-selected')).toBe('true')

    await user.click(screen.getByRole('tab', { name: /Dashboard/ }))
    expect(screen.getByRole('heading', { name: 'Recents' })).toBeTruthy()
  })

  it('imports a Research handoff as an editable project', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: 'Files' }))
    const handoff = {
      format: 'orthese-handoff',
      version: 1,
      kind: 'research-capture',
      exportedAt: '2026-01-01T10:10:00.000Z',
      data: {
        url: 'https://example.com/design',
        title: 'Example design page',
        description: 'A page worth studying.',
        capturedAt: '2026-01-01T10:00:00.000Z',
        savedAt: '2026-01-01T10:05:00.000Z',
        collection: 'Landing pages',
        sections: [{ id: 'hero', heading: 'Hero', text: 'A clear headline and call to action.' }],
        notes: 'Study the spacing.',
        tags: ['layout', 'typography'],
        snapshotDataUrl: 'data:image/png;base64,AA=='
      }
    }
    const file = new File([JSON.stringify(handoff)], 'example.orthese-handoff.json', { type: 'application/json' })
    await user.upload(screen.getByLabelText('Import project, Research, or Library file'), file)

    await waitFor(() => {
      expect(screen.queryByRole('alert')?.textContent ?? '').toBe('')
      expect((screen.getByLabelText('Design name') as HTMLInputElement).value).toBe('Research - Example design page')
    })
    expect(screen.getByAltText('Page snapshot - Example design page')).toBeTruthy()
    expect(JSON.parse(window.localStorage.getItem('frontwork.projects.v1') ?? '[]')).toEqual(
      expect.arrayContaining([expect.objectContaining({ name: 'Research - Example design page' })])
    )
  })

  it('imports Library references from a portable Gosseye project package', async () => {
    const user = userEvent.setup()
    window.localStorage.setItem('frontwork.library.tokens.v1', JSON.stringify([
      { id: 'brand-accent', name: 'Existing accent', value: '#112233' }
    ]))
    render(<App />)

    await user.click(screen.getByRole('button', { name: 'Files' }))
    const designDocument = createDefaultDocument('Brand system canvas')
    designDocument.pages[0].elements = [{
      id: 'heading',
      frameId: designDocument.pages[0].frames[0].id,
      type: 'text',
      name: 'Heading',
      x: 20,
      y: 20,
      width: 200,
      height: 40,
      text: 'Brand system',
      color: '#6655dd',
      background: 'transparent',
      colorTokenId: 'brand-accent'
    }]
    const bundle = {
      format: 'orthese-project',
      version: 1,
      name: 'Library - Brand system',
      exportedAt: '2026-01-01T10:10:00.000Z',
      artifacts: [{
        id: 'canvas-1',
        kind: 'design-canvas',
        name: 'Brand system canvas',
        source: { application: 'design' },
        data: designDocument
      }, {
        id: 'resource-123',
        kind: 'library-resource',
        name: 'Example component library',
        source: { application: 'library', id: 'resource-123', url: 'https://example.com/library' },
        provenance: { publisher: 'Example publisher', licenseLabel: 'MIT', checkedOn: '2026-01-01', upstreamVersion: null },
        data: { description: 'Reusable components for a brand system.', category: 'Component Systems', compatibility: ['React'], tags: ['brand'] }
      }, {
        id: 'design-tokens',
        kind: 'design-tokens',
        name: 'Brand system tokens',
        source: { application: 'design' },
        data: {
          colorTokens: [{ id: 'brand-accent', name: 'Brand accent', value: '#6655dd' }],
          spacingTokens: [{ id: 'brand-space', name: 'Brand spacing', value: 12 }],
          radiusTokens: [{ id: 'brand-radius', name: 'Brand radius', value: 8 }]
        }
      }]
    }
    const file = new File([JSON.stringify(bundle)], 'brand-system.orthese-project.json', { type: 'application/json' })
    await user.upload(screen.getByLabelText('Import project, Research, or Library file'), file)

    await waitFor(() => {
      expect((screen.getByLabelText('Design name') as HTMLInputElement).value).toBe('Library - Brand system')
      expect(JSON.parse(window.localStorage.getItem('frontwork.library.tokens.v1') ?? '[]')).toEqual(
        expect.arrayContaining([expect.objectContaining({ name: 'Brand accent', value: '#6655dd' })])
      )
      expect(JSON.parse(window.localStorage.getItem('frontwork.library.spacing-tokens.v1') ?? '[]')).toEqual(
        expect.arrayContaining([expect.objectContaining({ name: 'Brand spacing', value: 12 })])
      )
      expect(JSON.parse(window.localStorage.getItem('frontwork.library.radius-tokens.v1') ?? '[]')).toEqual(
        expect.arrayContaining([expect.objectContaining({ name: 'Brand radius', value: 8 })])
      )
    })
    const project = (JSON.parse(window.localStorage.getItem('frontwork.projects.v1') ?? '[]') as Array<{ id: string; name: string }>).find(item => item.name === 'Library - Brand system')
    expect(project).toBeTruthy()
    const importedDocument = JSON.parse(window.localStorage.getItem(`frontwork.project.${project!.id}.canvas.v1`) ?? '{}')
    const importedElement = importedDocument.pages[0].elements.find((element: { id: string }) => element.id.includes('element-1'))
    const importedColorTokens = JSON.parse(window.localStorage.getItem('frontwork.library.tokens.v1') ?? '[]') as Array<{ id: string; name: string; value: string }>
    expect(importedColorTokens.find(token => token.name === 'Existing accent')?.value).toBe('#112233')
    expect(importedDocument.pages.some((page: { elements: Array<{ text: string }> }) => page.elements.some(element => element.text.includes('Publisher: Example publisher')))).toBe(true)
    expect(importedElement.colorTokenId).not.toBe('brand-accent')
    expect(importedColorTokens.find(token => token.id === importedElement.colorTokenId)?.value).toBe('#6655dd')
  })

  it('creates, renames, opens, and deletes a saved project', async () => {
    const user = userEvent.setup()
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true)
    render(<App />)

    await user.click(screen.getByRole('button', { name: 'Files' }))
    await user.click(screen.getByRole('button', { name: 'New project' }))
    const designName = screen.getByLabelText('Design name') as HTMLInputElement
    expect(designName.value).toBe('Untitled project')
    await user.clear(designName)
    await user.type(designName, 'Portfolio')

    await user.click(screen.getByRole('button', { name: 'Projects' }))
    const projectName = screen.getByLabelText('Rename Portfolio') as HTMLInputElement
    expect(projectName.value).toBe('Portfolio')
    const savedProjects = JSON.parse(window.localStorage.getItem('frontwork.projects.v1') ?? '[]') as { id: string }[]
    const previewUrlKey = `frontwork.project.${savedProjects[0].id}.preview-url.v1`
    window.localStorage.setItem(previewUrlKey, 'http://localhost:4173/')
    await user.click(screen.getByRole('button', { name: 'Open Portfolio' }))
    expect((screen.getByLabelText('Design name') as HTMLInputElement).value).toBe('Portfolio')

    await user.click(screen.getByRole('button', { name: 'Projects' }))
    await user.click(screen.getByRole('button', { name: 'Delete Portfolio' }))
    expect(confirm).toHaveBeenCalled()
    expect(screen.queryByLabelText('Rename Portfolio')).toBeNull()
    expect(window.localStorage.getItem(previewUrlKey)).toBeNull()
  })

  it('inserts a reusable library component into a canvas and saves tokens', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: 'Learn' }))
    await user.click(screen.getByRole('button', { name: 'Add Primary button to canvas' }))
    expect(screen.getByRole('button', { name: 'Primary button, select and drag' })).toBeTruthy()

    await user.click(screen.getByRole('button', { name: 'Libraries' }))
    await user.type(screen.getByLabelText('Token name'), 'Accent')
    await user.click(screen.getByRole('button', { name: 'Add color token' }))
    expect(screen.getByText('Accent')).toBeTruthy()
    expect(JSON.parse(window.localStorage.getItem('frontwork.library.tokens.v1') ?? '[]')).toEqual(
      expect.arrayContaining([expect.objectContaining({ name: 'Accent', value: '#6f5be8' })])
    )

    await user.click(screen.getByRole('button', { name: 'Canvas' }))
    await user.click(screen.getByTitle('Add text'))
    const token = JSON.parse(window.localStorage.getItem('frontwork.library.tokens.v1') ?? '[]')[0] as { id: string }
    await user.selectOptions(screen.getByLabelText('Apply color token to text'), token.id)
    expect((screen.getByLabelText('Text color') as HTMLInputElement).value).toBe('#6f5be8')
  })

  it('locks workspace appearance to dark mode, migrates legacy light settings, and persists preferences', async () => {
    window.localStorage.setItem('frontwork.settings.v1', JSON.stringify({ theme: 'light' }))
    const user = userEvent.setup()
    render(<App />)

    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(document.documentElement.classList.contains('dark')).toBe(true)
    expect(screen.queryByRole('button', { name: /switch to (light|dark) mode/i })).toBeNull()

    await user.click(screen.getByRole('button', { name: 'Settings' }))
    expect(screen.queryByLabelText('Color theme')).toBeNull()
    await user.clear(screen.getByLabelText('Workspace name'))
    await user.type(screen.getByLabelText('Workspace name'), 'Studio North')
    await user.click(screen.getByLabelText('Confirm before deleting projects'))

    expect(document.documentElement.dataset.theme).toBe('dark')
    await waitFor(() => {
      expect(JSON.parse(window.localStorage.getItem('frontwork.settings.v1') ?? '{}')).toMatchObject({
        workspaceName: 'Studio North',
        theme: 'dark',
        confirmDelete: false
      })
    })
  })

  it('does not overwrite workspace on disk before loadWorkspace resolves', async () => {
    const user = userEvent.setup()
    const { createDefaultDocument, defaultSettings } = await import('../../shared/schema')
    let resolveWorkspace!: (value: { version: 2; projects: { id: string; name: string; createdAt: number; updatedAt: number }[]; settings: typeof defaultSettings }) => void
    const loadWorkspace = vi.fn(
      () =>
        new Promise<{ version: 2; projects: { id: string; name: string; createdAt: number; updatedAt: number }[]; settings: typeof defaultSettings }>((resolve) => {
          resolveWorkspace = resolve
        })
    )
    const saveWorkspace = vi.fn(async () => undefined)
    window.frontwork.storage = {
      hasWorkspace: vi.fn(async () => true),
      loadWorkspace,
      saveWorkspace,
      loadLibraries: vi.fn(async () => ({ version: 2 as const, components: [], tokens: [] })),
      saveLibraries: vi.fn(async () => undefined),
      loadDocument: vi.fn(async (_projectId: string, fallbackTitle?: string) => createDefaultDocument(fallbackTitle ?? 'Untitled')),
      saveDocument: vi.fn(async () => undefined),
      deleteProject: vi.fn(async () => undefined),
      saveRecovery: vi.fn(async () => undefined),
      loadRecovery: vi.fn(async () => null),
      clearRecovery: vi.fn(async () => undefined),
      importImage: vi.fn(async () => null)
    }

    render(<App />)

    // Mutate settings while disk hydration is still in flight; disk state must not be overwritten.
    await user.click(screen.getByRole('button', { name: 'Settings' }))
    await user.selectOptions(screen.getByLabelText('Interface density'), 'compact')
    expect(loadWorkspace).toHaveBeenCalledTimes(1)
    expect(saveWorkspace).not.toHaveBeenCalled()

    resolveWorkspace({
      version: 2,
      projects: [{ id: 'disk-proj-1', name: 'Hydrated Disk Project', createdAt: 1000, updatedAt: 2000 }],
      settings: defaultSettings
    })

    await user.click(screen.getByRole('button', { name: 'Projects' }))
    expect(await screen.findByRole('button', { name: 'Open Hydrated Disk Project' })).toBeTruthy()
    for (const call of saveWorkspace.mock.calls as unknown as Array<[{ projects?: unknown[] }]>) {
      expect(call[0].projects?.length).toBeGreaterThan(0)
    }
  })
})
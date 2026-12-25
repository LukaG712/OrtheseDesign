import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { DevelopmentServerStatus } from '../../shared/developmentServer'
import CanvasEditor from './CanvasEditor'

const storageKey = 'frontwork.canvas.v1'
const originalPointerEvent = window.PointerEvent
const originalPointerCapture = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'setPointerCapture')
let serverStatusListener: ((status: DevelopmentServerStatus) => void) | undefined

class TestPointerEvent extends MouseEvent {
  readonly pointerId: number

  constructor(type: string, init: PointerEventInit = {}) {
    super(type, init)
    this.pointerId = init.pointerId ?? 0
  }
}

type SavedDocument = {
  version: 2
  title: string
  activePageId: string
  pages: {
    id: string
    name: string
    frames: { id: string; name: string; x: number; y: number; width: number; height: number }[]
    elements: { id: string; name: string; type: string; frameId: string; x: number; y: number; width: number; height: number; text: string }[]
  }[]
}

beforeEach(() => {
  window.localStorage.clear()
  serverStatusListener = undefined
  Object.defineProperty(window, 'frontwork', {
    configurable: true,
    value: {
      platform: 'test',
      selectDevelopmentProject: vi.fn(async () => null),
      startDevelopmentServer: vi.fn(async () => ({ ok: true, message: 'Starting server.' })),
      stopDevelopmentServer: vi.fn(async () => ({ ok: true, message: 'Development server stopped.' })),
      getDevelopmentServerStatus: vi.fn(async () => ({ state: 'idle', message: '' })),
      onDevelopmentServerStatus: vi.fn((listener: (status: DevelopmentServerStatus) => void) => {
        serverStatusListener = listener
        return () => { serverStatusListener = undefined }
      })
    }
  })
  if (!window.PointerEvent) {
    Object.defineProperty(window, 'PointerEvent', { configurable: true, value: TestPointerEvent })
  }
  if (!HTMLElement.prototype.setPointerCapture) {
    Object.defineProperty(HTMLElement.prototype, 'setPointerCapture', { configurable: true, value: () => undefined })
  }
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  if (originalPointerEvent) {
    Object.defineProperty(window, 'PointerEvent', { configurable: true, value: originalPointerEvent })
  } else {
    Reflect.deleteProperty(window, 'PointerEvent')
  }
  if (originalPointerCapture) {
    Object.defineProperty(HTMLElement.prototype, 'setPointerCapture', originalPointerCapture)
  } else {
    Reflect.deleteProperty(HTMLElement.prototype, 'setPointerCapture')
  }
})

describe('CanvasEditor interactions', () => {
  it('creates and edits a text layer, then restores the saved document', async () => {
    const user = userEvent.setup()
    const { unmount } = render(<CanvasEditor />)

    await user.click(screen.getByTitle('Add text'))
    const textInput = screen.getByLabelText('Text') as HTMLTextAreaElement
    await user.clear(textInput)
    await user.type(textInput, 'A tested heading')

    const widthInput = screen.getByLabelText('Width') as HTMLInputElement
    await user.click(widthInput)
    await user.keyboard('{Control>}a{/Control}')
    await user.keyboard('320')

    const textLayer = screen.getByRole('button', { name: 'Text 1, select and drag' })
    expect(textLayer.textContent).toBe('A tested heading')

    await waitFor(() => {
      expect(window.localStorage.getItem(storageKey)).not.toBeNull()
    })

    const saved = JSON.parse(window.localStorage.getItem(storageKey) ?? '{}') as SavedDocument
    expect(saved.version).toBe(2)
    expect(saved.pages[0].elements).toHaveLength(1)
    expect(saved.pages[0].elements[0]).toMatchObject({ text: 'A tested heading', width: 320 })

    unmount()
    render(<CanvasEditor />)

    const restoredLayer = screen.getByRole('button', { name: 'Text 1, select and drag' })
    expect(restoredLayer.textContent).toBe('A tested heading')
    await user.click(restoredLayer)
    expect((screen.getByLabelText('Text') as HTMLTextAreaElement).value).toBe('A tested heading')
    expect((screen.getByLabelText('Design name') as HTMLInputElement).value).toBe('Untitled design')
  })

  it('adds and deletes frames while keeping the final frame protected', async () => {
    const user = userEvent.setup()
    render(<CanvasEditor />)

    await user.click(screen.getByTitle('Add frame'))
    expect(screen.getByRole('article', { name: 'Frame 2 frame' })).toBeTruthy()

    await user.click(screen.getByRole('button', { name: /Delete frame/ }))
    expect(screen.queryByRole('article', { name: 'Frame 2 frame' })).toBeNull()

    expect((screen.getByRole('button', { name: /Delete frame/ }) as HTMLButtonElement).disabled).toBe(true)
  })

  it('moves a frame by dragging, changes zoom, and deletes a selected layer with the keyboard', async () => {
    const user = userEvent.setup()
    render(<CanvasEditor />)

    const frame = screen.getByRole('article', { name: 'Desktop frame' })
    const frameHeader = frame.querySelector('header')!
    const canvasWorld = document.querySelector('.canvas-world')!
    fireEvent.pointerDown(frameHeader, { button: 0, pointerId: 1, clientX: 250, clientY: 180 })
    fireEvent.pointerMove(canvasWorld, { pointerId: 1, clientX: 330, clientY: 220 })
    expect(frame.style.left).toBe('280px')
    expect(frame.style.top).toBe('170px')

    await user.click(screen.getByRole('button', { name: 'Zoom out' }))
    expect(screen.getByText('70%')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Zoom in' }))
    expect(screen.getByText('80%')).toBeTruthy()

    await user.click(screen.getByTitle('Add text'))
    await user.keyboard('{Delete}')
    expect(screen.queryByRole('button', { name: 'Text 1, select and drag' })).toBeNull()
  })

  it('updates the live design preview as layers and viewport sizes change', async () => {
    const user = userEvent.setup()
    render(<CanvasEditor />)

    await user.click(screen.getByTitle('Add text'))
    const textInput = screen.getByLabelText('Text')
    await user.clear(textInput)
    await user.type(textInput, 'Preview heading')
    await user.click(screen.getByRole('button', { name: 'Preview design' }))

    const previewPage = screen.getByRole('article', { name: 'Live preview page: Desktop' })
    expect(previewPage.textContent).toContain('Preview heading')
    expect(previewPage.style.width).toBe('760px')

    await user.clear(screen.getByLabelText('Text'))
    await user.type(screen.getByLabelText('Text'), 'Updated live')
    expect(previewPage.textContent).toContain('Updated live')

    await user.click(screen.getByRole('button', { name: 'Mobile viewport' }))
    expect(screen.getByRole('article', { name: 'Live preview page: Desktop' }).style.width).toBe('390px')
  })

  it('embeds only loopback website previews in a sandboxed frame', async () => {
    const user = userEvent.setup()
    render(<CanvasEditor />)

    await user.click(screen.getByRole('button', { name: 'Preview design' }))
    await user.click(screen.getByRole('button', { name: 'Website preview' }))

    const urlInput = screen.getByLabelText('Local website URL')
    await user.type(urlInput, 'https://example.com')
    await user.click(screen.getByRole('button', { name: 'Load website' }))
    expect(screen.getByRole('alert').textContent).toContain('localhost')
    expect(screen.queryByTitle('Local website live preview')).toBeNull()

    await user.clear(urlInput)
    await user.type(urlInput, window.location.origin)
    await user.click(screen.getByRole('button', { name: 'Load website' }))
    expect(screen.getByRole('alert').textContent).toContain('different from Gosseye Design')
    expect(screen.queryByTitle('Local website live preview')).toBeNull()

    await user.clear(urlInput)
    await user.type(urlInput, 'http://localhost:4173')
    await user.click(screen.getByRole('button', { name: 'Load website' }))

    const websiteFrame = screen.getByTitle('Local website live preview')
    expect(websiteFrame.getAttribute('src')).toBe('http://localhost:4173/')
    expect(websiteFrame.getAttribute('sandbox')).toContain('allow-scripts')
    expect(websiteFrame.getAttribute('sandbox')).toContain('allow-same-origin')
  })

  it('starts a confirmed development command and loads its detected localhost URL', async () => {
    const user = userEvent.setup()
    const bridge = window.frontwork
    vi.mocked(bridge.selectDevelopmentProject).mockResolvedValue({ name: 'sample-site', hasDevScript: true })
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true)
    render(<CanvasEditor projectId="launch-test" />)

    await user.click(screen.getByRole('button', { name: 'Preview design' }))
    await user.click(screen.getByRole('button', { name: 'Website preview' }))
    await user.click(screen.getByRole('button', { name: 'Choose project folder' }))
    expect(await screen.findByText('sample-site')).toBeTruthy()

    expect((screen.getByLabelText('Development server command') as HTMLInputElement).value).toBe('npm run dev')
    await user.click(screen.getByRole('button', { name: 'Start server' }))
    expect(confirm).toHaveBeenCalledWith(expect.stringContaining('executed by your system shell'))
    expect(bridge.startDevelopmentServer).toHaveBeenCalledWith('npm run dev')

    act(() => serverStatusListener?.({ state: 'running', message: 'Development server ready.', url: 'http://localhost:5173/' }))
    expect(await screen.findByTitle('Local website live preview')).toBeTruthy()
    expect((screen.getByLabelText('Local website URL') as HTMLInputElement).value).toBe('http://localhost:5173/')
    expect(window.localStorage.getItem('frontwork.project.launch-test.preview-url.v1')).toBe('http://localhost:5173/')

    await user.click(screen.getByRole('button', { name: 'Stop server' }))
    expect(bridge.stopDevelopmentServer).toHaveBeenCalledOnce()
  })

  it('allows a custom command when the selected folder has no package dev script', async () => {
    const user = userEvent.setup()
    vi.mocked(window.frontwork.selectDevelopmentProject).mockResolvedValue({
      name: 'static-site',
      hasDevScript: false
    })
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true)
    render(<CanvasEditor />)

    await user.click(screen.getByRole('button', { name: 'Preview design' }))
    await user.click(screen.getByRole('button', { name: 'Website preview' }))
    await user.click(screen.getByRole('button', { name: 'Choose project folder' }))

    expect(await screen.findByText('static-site')).toBeTruthy()
    const commandInput = screen.getByLabelText('Development server command')
    expect((commandInput as HTMLInputElement).value).toBe('')
    await user.clear(commandInput)
    await user.type(commandInput, 'pnpm run preview -- --host 127.0.0.1')
    await user.click(screen.getByRole('button', { name: 'Start server' }))

    expect(confirm).toHaveBeenCalledWith(expect.stringContaining('pnpm run preview -- --host 127.0.0.1'))
    expect(confirm).toHaveBeenCalledWith(expect.stringContaining('Only run commands from projects you trust'))
    expect(window.frontwork.startDevelopmentServer).toHaveBeenCalledWith('pnpm run preview -- --host 127.0.0.1')
  })

  it('supports undo and redo for canvas edits', async () => {
    const user = userEvent.setup()
    render(<CanvasEditor />)

    await user.click(screen.getByTitle('Add text'))
    expect(screen.getByRole('button', { name: 'Text 1, select and drag' })).toBeTruthy()

    await user.click(screen.getByRole('button', { name: 'Undo' }))
    expect(screen.queryByRole('button', { name: 'Text 1, select and drag' })).toBeNull()

    await user.click(screen.getByRole('button', { name: 'Redo' }))
    expect(screen.getByRole('button', { name: 'Text 1, select and drag' })).toBeTruthy()
  })

  it('adds and switches between multiple pages with independent layers', async () => {
    const user = userEvent.setup()
    render(<CanvasEditor />)

    await user.click(screen.getByTitle('Add text'))
    expect(screen.getByRole('button', { name: 'Text 1, select and drag' })).toBeTruthy()

    await user.click(screen.getByRole('button', { name: 'Add page' }))
    expect(screen.getByRole('tab', { name: 'Page 2', selected: true })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Text 1, select and drag' })).toBeNull()

    await user.click(screen.getByRole('tab', { name: 'Page 1' }))
    expect(screen.getByRole('button', { name: 'Text 1, select and drag' })).toBeTruthy()
  })

  it('resizes a selected element via its southeast resize handle and adds image layers', async () => {
    const user = userEvent.setup()
    render(<CanvasEditor />)

    await user.click(screen.getByTitle('Add rectangle'))
    const rect = screen.getByRole('button', { name: 'Rectangle 1, select and drag' })
    const seHandle = rect.querySelector('.handle-se')!
    const canvasWorld = document.querySelector('.canvas-world')!

    fireEvent.pointerDown(seHandle, { button: 0, pointerId: 2, clientX: 200, clientY: 200 })
    fireEvent.pointerMove(canvasWorld, { pointerId: 2, clientX: 240, clientY: 232 })
    fireEvent.pointerUp(canvasWorld, { pointerId: 2 })

    // Default rectangle is 180x120; at 0.8 zoom, +40px clientX => +50px width, +32px clientY => +40px height.
    expect(rect.style.width).toBe('230px')
    expect(rect.style.height).toBe('160px')

    await user.click(screen.getByTitle('Add image'))
    expect(screen.getByRole('button', { name: 'Image 2, select and drag' })).toBeTruthy()
  })

  it('migrates legacy v1 flat canvas documents into v2 multi-page format', () => {
    window.localStorage.setItem(storageKey, JSON.stringify({
      title: 'Legacy Design',
      frames: [{ id: 'f1', name: 'Hero', x: 100, y: 100, width: 800, height: 600, background: '#ffffff' }],
      elements: [{ id: 'e1', frameId: 'f1', type: 'text', name: 'Title', x: 20, y: 20, width: 200, height: 40, text: 'Migrated!', color: '#111111', background: 'transparent' }]
    }))

    render(<CanvasEditor />)
    expect((screen.getByLabelText('Design name') as HTMLInputElement).value).toBe('Legacy Design')
    expect(screen.getByRole('button', { name: 'Title, select and drag' }).textContent).toBe('Migrated!')
  })

  it('supports prototype link navigation in Design Preview and React + Tailwind export', async () => {
    const user = userEvent.setup()
    render(<CanvasEditor />)

    // Add a second frame, then select Frame 1 and add a button linking to Frame 2
    await user.click(screen.getByTitle('Add frame'))
    await user.click(screen.getByRole('button', { name: 'Desktop' }))
    await user.click(screen.getByTitle('Add button'))

    await user.click(screen.getByRole('tab', { name: 'Interact' }))
    const linkSelect = screen.getByLabelText('Prototype link') as HTMLSelectElement
    const targetOption = Array.from(linkSelect.options).find((opt) => opt.text.includes('Frame 2'))!
    await user.selectOptions(linkSelect, targetOption.value)

    // Verify clicking the button in Design Preview navigates to Frame 2
    await user.click(screen.getByRole('button', { name: 'Preview design' }))
    expect(screen.getByRole('article', { name: 'Live preview page: Desktop' })).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Button' }))
    expect(screen.getByRole('article', { name: 'Live preview page: Frame 2' })).toBeTruthy()

    // Open Export modal and verify generated React + Tailwind code
    await user.click(screen.getByRole('button', { name: 'Edit design' }))
    await user.click(screen.getByRole('button', { name: 'Desktop' }))
    await user.click(screen.getByRole('button', { name: 'Export code' }))
    const exportDialog = await screen.findByRole('dialog', { name: 'Export design' })
    expect(exportDialog.textContent).toContain('export function Desktop')
    expect(exportDialog.textContent).toContain('onNavigate?.(')
  })

  it('supports keyboard navigation for linked text layers in Design Preview', async () => {
    const user = userEvent.setup()
    render(<CanvasEditor />)

    await user.click(screen.getByTitle('Add frame'))
    await user.click(screen.getByRole('button', { name: 'Desktop' }))
    await user.click(screen.getByTitle('Add text'))

    await user.click(screen.getByRole('tab', { name: 'Interact' }))
    const linkSelect = screen.getByLabelText('Prototype link') as HTMLSelectElement
    const targetOption = Array.from(linkSelect.options).find((option) => option.text.includes('Frame 2'))!
    await user.selectOptions(linkSelect, targetOption.value)

    await user.click(screen.getByRole('button', { name: 'Preview design' }))
    const previewLink = screen.getByRole('link', { name: 'Add your text' })
    expect(previewLink.tabIndex).toBe(0)
    previewLink.focus()
    await user.keyboard('{Enter}')

    expect(screen.getByRole('article', { name: 'Live preview page: Frame 2' })).toBeTruthy()
  })
})
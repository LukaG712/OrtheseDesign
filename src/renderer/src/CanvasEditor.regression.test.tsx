import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createDefaultDocument, defaultCanvasPreferences } from '../../shared/schema'
import CanvasEditor from './CanvasEditor'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  window.localStorage.clear()
})

describe('CanvasEditor regression checks', () => {
  it('commits a single undo entry per drag and ignores zero-movement pointer clicks', async () => {
    const user = userEvent.setup()
    const previousBridge = window.frontwork
    const previousPointerEvent = globalThis.PointerEvent
    class TestPointerEvent extends MouseEvent {
      readonly pointerId: number
      constructor(type: string, params: PointerEventInit = {}) {
        super(type, { bubbles: true, cancelable: true, ...params })
        this.pointerId = params.pointerId ?? 1
      }
    }
    globalThis.PointerEvent = TestPointerEvent as unknown as typeof PointerEvent
    window.frontwork = undefined as unknown as Window['frontwork']

    try {
      const { container } = render(
        <CanvasEditor
          projectId="drag-regression"
          projectTitle="Drag Regression"
          canvasPrefs={{ ...defaultCanvasPreferences, defaultZoom: 1 }}
        />
      )

      const undoButton = screen.getByRole('button', { name: 'Undo' }) as HTMLButtonElement
      expect(undoButton.disabled).toBe(true)

      const frameArticle = screen.getByRole('article', { name: /frame$/i })
      const frameHeader = frameArticle.querySelector('.canvas-frame-header') as HTMLElement
      const canvasWorld = container.querySelector('.canvas-world') as HTMLElement
      expect(frameHeader).toBeTruthy()
      expect(canvasWorld).toBeTruthy()

      const initialLeft = frameArticle.style.left
      const initialTop = frameArticle.style.top

      // Click without moving must not push an undo history entry.
      fireEvent.pointerDown(frameHeader, { button: 0, pointerId: 1, clientX: 100, clientY: 100 })
      fireEvent.pointerUp(canvasWorld, { pointerId: 1, clientX: 100, clientY: 100 })
      expect(undoButton.disabled).toBe(true)
      expect(frameArticle.style.left).toBe(initialLeft)
      expect(frameArticle.style.top).toBe(initialTop)

      // Drag through multiple pointermove steps -> must collapse into 1 undo entry.
      fireEvent.pointerDown(frameHeader, { button: 0, pointerId: 2, clientX: 100, clientY: 100 })
      fireEvent.pointerMove(canvasWorld, { pointerId: 2, clientX: 124, clientY: 116 })
      fireEvent.pointerMove(canvasWorld, { pointerId: 2, clientX: 156, clientY: 140 })
      fireEvent.pointerMove(canvasWorld, { pointerId: 2, clientX: 188, clientY: 164 })
      fireEvent.pointerUp(canvasWorld, { pointerId: 2, clientX: 188, clientY: 164 })

      expect(frameArticle.style.left).not.toBe(initialLeft)
      expect(undoButton.disabled).toBe(false)

      await user.click(undoButton)
      expect(frameArticle.style.left).toBe(initialLeft)
      expect(frameArticle.style.top).toBe(initialTop)
      expect(undoButton.disabled).toBe(true)
    } finally {
      globalThis.PointerEvent = previousPointerEvent
      window.frontwork = previousBridge
    }
  })

  it('gates recovery and document autosaves on disk hydration and real edits', async () => {
    const user = userEvent.setup()
    const previousBridge = window.frontwork

    let resolveDoc!: (doc: ReturnType<typeof createDefaultDocument>) => void
    const loadDocument = vi.fn(
      () =>
        new Promise<ReturnType<typeof createDefaultDocument>>((resolve) => {
          resolveDoc = resolve
        })
    )
    const loadRecovery = vi.fn(async () => null)
    const saveRecovery = vi.fn(async () => undefined)
    const saveDocument = vi.fn(async () => undefined)
    const clearRecovery = vi.fn(async () => undefined)

    window.frontwork = {
      platform: 'test',
      selectDevelopmentProject: async () => null,
      startDevelopmentServer: async () => ({ ok: false, message: '' }),
      stopDevelopmentServer: async () => ({ ok: false, message: '' }),
      getDevelopmentServerStatus: async () => ({ state: 'idle', message: '' }),
      onDevelopmentServerStatus: () => () => undefined,
      storage: {
        hasWorkspace: vi.fn(async () => true),
        loadWorkspace: vi.fn(),
        saveWorkspace: vi.fn(),
        loadLibraries: vi.fn(),
        saveLibraries: vi.fn(),
        loadDocument,
        saveDocument,
        deleteProject: vi.fn(async () => undefined),
        saveRecovery,
        loadRecovery,
        clearRecovery,
        importImage: vi.fn(async () => null)
      }
    }

    try {
      render(
        <CanvasEditor
          projectId="recovery-gate"
          projectTitle="Recovery Gate"
          canvasPrefs={{ ...defaultCanvasPreferences, autosaveDelayMs: 300 }}
        />
      )

      // Before disk hydration finishes, neither recovery nor document save runs.
      await new Promise((r) => setTimeout(r, 120))
      expect(saveRecovery).not.toHaveBeenCalled()
      expect(saveDocument).not.toHaveBeenCalled()

      // Resolve initial disk load: hydrating history itself is NOT a user edit.
      resolveDoc(createDefaultDocument('Hydrated Canvas'))
      await waitFor(() => {
        expect((screen.getByLabelText('Design name') as HTMLInputElement).value).toBe('Hydrated Canvas')
      })
      await new Promise((r) => setTimeout(r, 200))
      expect(saveRecovery).not.toHaveBeenCalled()
      expect(saveDocument).not.toHaveBeenCalled()

      // Perform a real edit -> throttled recovery fires, then document save clears recovery.
      await user.click(screen.getByTitle('Add frame'))
      await waitFor(() => {
        expect(saveRecovery).toHaveBeenCalledTimes(1)
      }, { timeout: 1500 })
      await waitFor(() => {
        expect(saveDocument).toHaveBeenCalledTimes(1)
        expect(clearRecovery).toHaveBeenCalledTimes(1)
      }, { timeout: 1500 })
    } finally {
      window.frontwork = previousBridge
    }
  })
})

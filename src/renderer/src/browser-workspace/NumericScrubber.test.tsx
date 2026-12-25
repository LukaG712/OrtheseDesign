import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { NumericScrubber } from './NumericScrubber'
import { CanvasEngine } from './engine'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('NumericScrubber', () => {
  it('updates the live input and canvas during a drag, then commits on pointer up', () => {
    vi.stubGlobal('PointerEvent', MouseEvent)
    const callbacks: FrameRequestCallback[] = []
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      callbacks.push(callback)
      return callbacks.length
    })
    vi.stubGlobal('cancelAnimationFrame', vi.fn())
    const engine = new CanvasEngine(document.createElement('div'))
    engine.registerNode('page', document.createElement('div'), { x: 20, y: 0, w: 400, h: 300 })
    const onCommit = vi.fn()

    render(<NumericScrubber label="X" nodeId="page" prop="x" value={20} engine={engine} onCommit={onCommit} />)
    const label = screen.getByText('X')
    const input = screen.getByRole('textbox', { name: 'X' }) as HTMLInputElement

    fireEvent.pointerDown(label, { pointerId: 1, button: 0, clientX: 10 })
    fireEvent.pointerMove(label, { pointerId: 1, clientX: 15 })

    expect(input.value).toBe('25')
    expect(engine.getNodeProps('page')?.x).toBe(25)
    expect(onCommit).not.toHaveBeenCalled()

    fireEvent.pointerUp(label, { pointerId: 1, clientX: 15 })
    expect(onCommit).toHaveBeenCalledWith(25)
  })

  it('supports shift acceleration and alt precision while scrubbing', () => {
    vi.stubGlobal('PointerEvent', MouseEvent)
    const callbacks: FrameRequestCallback[] = []
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      callbacks.push(callback)
      return callbacks.length
    })
    vi.stubGlobal('cancelAnimationFrame', vi.fn())
    const onCommit = vi.fn()

    render(<NumericScrubber label="Y" nodeId="page" prop="y" value={8} engine={null} onCommit={onCommit} />)
    const label = screen.getByText('Y')
    const input = screen.getByRole('textbox', { name: 'Y' }) as HTMLInputElement

    fireEvent.pointerDown(label, { pointerId: 2, button: 0, clientX: 0 })
    fireEvent.pointerMove(label, { pointerId: 2, clientX: 2, shiftKey: true })
    expect(input.value).toBe('28')
    fireEvent.pointerMove(label, { pointerId: 2, clientX: 1, altKey: true })
    expect(input.value).toBe('8.1')
    fireEvent.pointerUp(label, { pointerId: 2, clientX: 1 })
    expect(onCommit).toHaveBeenCalledWith(8.1)
  })

  it('commits typed input on blur rather than on each keystroke', () => {
    const onCommit = vi.fn()
    render(<NumericScrubber label="W" nodeId="page" prop="w" value={400} engine={null} onCommit={onCommit} />)
    const input = screen.getByRole('textbox', { name: 'W' })

    fireEvent.change(input, { target: { value: '520' } })
    expect(onCommit).not.toHaveBeenCalled()
    fireEvent.blur(input)

    expect(onCommit).toHaveBeenCalledWith(520)
  })
})
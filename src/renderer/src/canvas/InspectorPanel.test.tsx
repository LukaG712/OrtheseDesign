import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { InspectorPanel } from './InspectorPanel'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('InspectorPanel accessibility checks', () => {
  it('shows actionable findings and selects the affected canvas layer', () => {
    const onSelectElement = vi.fn()
    const frame = {
      id: 'frame-1',
      name: 'Frame',
      x: 0,
      y: 0,
      width: 390,
      height: 844,
      background: '#ffffff'
    }
    const element = {
      id: 'text-1',
      frameId: frame.id,
      type: 'text' as const,
      name: 'Heading',
      x: 0,
      y: 0,
      width: 200,
      height: 40,
      text: 'Hello',
      color: '#777777',
      background: 'transparent'
    }

    render(
      <InspectorPanel
        selectedFrame={frame}
        allFrames={[frame]}
        elements={[element]}
        onUpdateElement={vi.fn()}
        onUpdateFrame={vi.fn()}
        onDeleteSelection={vi.fn()}
        onDuplicateSelection={vi.fn()}
        onSelectElement={onSelectElement}
      />
    )

    fireEvent.click(screen.getByRole('tab', { name: 'A11y' }))

    expect(screen.getByText('Text contrast is 4.48:1; aim for at least 4.5:1.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Select Heading' }))
    expect(onSelectElement).toHaveBeenCalledWith(element.id)
  })
})

describe('InspectorPanel handoff notes', () => {
  it('updates concise notes on selected layers and frames', () => {
    const frame = {
      id: 'frame-1',
      name: 'Frame',
      x: 0,
      y: 0,
      width: 390,
      height: 844,
      background: '#ffffff'
    }
    const element = {
      id: 'text-1',
      frameId: frame.id,
      type: 'text' as const,
      name: 'Heading',
      x: 0,
      y: 0,
      width: 200,
      height: 40,
      text: 'Hello',
      color: '#000000',
      background: 'transparent'
    }
    const onUpdateElement = vi.fn()
    const onUpdateFrame = vi.fn()
    const commonProps = {
      allFrames: [frame],
      onUpdateElement,
      onUpdateFrame,
      onDeleteSelection: vi.fn(),
      onDuplicateSelection: vi.fn()
    }
    const { unmount } = render(
      <InspectorPanel {...commonProps} selectedElement={element} />
    )

    fireEvent.change(screen.getByLabelText('Handoff note'), { target: { value: 'Use the display type scale.' } })
    expect(onUpdateElement).toHaveBeenCalledWith(element.id, { handoffNote: 'Use the display type scale.' })

    unmount()
    render(<InspectorPanel {...commonProps} selectedFrame={frame} />)

    fireEvent.change(screen.getByLabelText('Handoff note'), { target: { value: 'Keep this frame mobile-first.' } })
    expect(onUpdateFrame).toHaveBeenCalledWith(frame.id, { handoffNote: 'Keep this frame mobile-first.' })
  })
})

describe('InspectorPanel code references', () => {
  const frame = { id: 'frame-1', name: 'Frame', x: 0, y: 0, width: 390, height: 844, background: '#ffffff' }
  const element = {
    id: 'text-1', frameId: frame.id, type: 'text' as const, name: 'Hero', x: 0, y: 0,
    width: 200, height: 40, text: 'Hello', color: '#000000', background: 'transparent',
    codeReference: { path: 'src/Hero.tsx', symbol: 'Hero', line: 12 }
  }

  it('captures a source baseline through the restricted reader without editing code', async () => {
    const readSnippet = vi.fn().mockResolvedValue({ ok: true, relativePath: 'src/Hero.tsx', startLine: 8, lines: ['export function Hero() {', '  return <h1>Hello</h1>', '}'] })
    const onUpdateElement = vi.fn()
    vi.stubGlobal('frontwork', { liveCode: { readSnippet } })
    render(<InspectorPanel selectedElement={element} allFrames={[frame]} onUpdateElement={onUpdateElement} onUpdateFrame={vi.fn()} onDeleteSelection={vi.fn()} onDuplicateSelection={vi.fn()} />)

    fireEvent.click(screen.getByRole('button', { name: 'Capture source baseline' }))

    expect(await screen.findByText('Baseline saved for src/Hero.tsx.')).toBeTruthy()
    expect(readSnippet).toHaveBeenCalledWith('src/Hero.tsx', 12)
    expect(onUpdateElement).toHaveBeenCalledWith(element.id, {
      codeReference: { ...element.codeReference, path: 'src/Hero.tsx', sourceSnapshot: 'export function Hero() {\n  return <h1>Hello</h1>\n}' }
    })
  })

  it('reports source drift without applying or replacing the saved baseline', async () => {
    const readSnippet = vi.fn().mockResolvedValue({ ok: true, relativePath: 'src/Hero.tsx', startLine: 8, lines: ['export function Hero() {', '  return <h1>Updated</h1>', '}'] })
    const onUpdateElement = vi.fn()
    vi.stubGlobal('frontwork', { liveCode: { readSnippet } })
    render(<InspectorPanel selectedElement={{ ...element, codeReference: { ...element.codeReference, sourceSnapshot: 'old source' } }} allFrames={[frame]} onUpdateElement={onUpdateElement} onUpdateFrame={vi.fn()} onDeleteSelection={vi.fn()} onDuplicateSelection={vi.fn()} />)

    fireEvent.click(screen.getByRole('button', { name: 'Check for source changes' }))

    expect(await screen.findByText('Source differs from the saved baseline; review the excerpt before changing either side.')).toBeTruthy()
    expect(onUpdateElement).not.toHaveBeenCalled()
  })

  it('updates the saved baseline only after an explicit confirmation', async () => {
    const readSnippet = vi.fn().mockResolvedValue({ ok: true, relativePath: 'src/Hero.tsx', startLine: 8, lines: ['updated source'] })
    const onUpdateElement = vi.fn()
    vi.stubGlobal('frontwork', { liveCode: { readSnippet } })
    render(<InspectorPanel selectedElement={{ ...element, codeReference: { ...element.codeReference, sourceSnapshot: 'old source' } }} allFrames={[frame]} onUpdateElement={onUpdateElement} onUpdateFrame={vi.fn()} onDeleteSelection={vi.fn()} onDuplicateSelection={vi.fn()} />)

    fireEvent.click(screen.getByRole('button', { name: 'Check for source changes' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Accept current source as new baseline' }))

    expect(onUpdateElement).toHaveBeenLastCalledWith(element.id, {
      codeReference: { ...element.codeReference, sourceSnapshot: 'updated source' }
    })
  })
})
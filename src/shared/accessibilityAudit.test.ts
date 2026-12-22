import { describe, expect, it } from 'vitest'
import { auditCanvasFrame } from './accessibilityAudit'
import type { CanvasElement, CanvasFrame } from './schema'

const frame: CanvasFrame = {
  id: 'frame-1',
  name: 'Frame',
  x: 0,
  y: 0,
  width: 390,
  height: 844,
  background: '#ffffff'
}

function textElement(overrides: Partial<CanvasElement> = {}): CanvasElement {
  return {
    id: 'text-1',
    frameId: frame.id,
    type: 'text',
    name: 'Heading',
    x: 0,
    y: 0,
    width: 200,
    height: 40,
    text: 'Hello',
    color: '#000000',
    background: 'transparent',
    ...overrides
  }
}

describe('canvas accessibility audit', () => {
  it('reports low contrast for text on a transparent fill against the frame background', () => {
    const findings = auditCanvasFrame(frame, [textElement({ color: '#777777' })])
    expect(findings).toHaveLength(1)
    expect(findings[0]).toMatchObject({
      elementId: 'text-1',
      rule: 'text-contrast',
      message: 'Text contrast is 4.48:1; aim for at least 4.5:1.'
    })
  })

  it('uses the large bold text threshold and resolved color tokens', () => {
    const findings = auditCanvasFrame(
      frame,
      [textElement({ fontSize: 20, fontWeight: '700', colorTokenId: 'muted' })],
      [{ id: 'muted', name: 'Muted', value: '#777777' }]
    )
    expect(findings).toEqual([])
  })

  it('reports unlabeled visible native buttons but ignores hidden and component-rendered controls', () => {
    const button: CanvasElement = {
      ...textElement(),
      id: 'button-1',
      name: 'Save',
      type: 'button',
      text: '',
      background: '#000000',
      color: '#ffffff'
    }
    const findings = auditCanvasFrame(frame, [
      button,
      { ...button, id: 'hidden', visible: false },
      { ...button, id: 'custom', astryxComponent: 'Button' }
    ])
    expect(findings).toEqual([{
      elementId: 'button-1',
      elementName: 'Save',
      rule: 'button-label',
      message: 'Add visible button text so the control has an accessible name.'
    }])
  })

  it('reports prototype links without visible text or a layer name', () => {
    const findings = auditCanvasFrame(frame, [textElement({ text: '', name: '', linkFrameId: 'frame-2' })])
    expect(findings).toEqual([{
      elementId: 'text-1',
      elementName: '',
      rule: 'preview-link-label',
      message: 'Add visible text or a layer name so the prototype link has an accessible name.'
    }])
  })

  it('does not report contrast when colors cannot be evaluated or the element is translucent', () => {
    const findings = auditCanvasFrame(frame, [
      textElement({ color: 'var(--foreground)' }),
      textElement({ id: 'translucent', color: '#777777', opacity: 0.5 })
    ])
    expect(findings).toEqual([])
  })
})
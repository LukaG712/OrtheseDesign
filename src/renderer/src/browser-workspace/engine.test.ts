import { afterEach, describe, expect, it, vi } from 'vitest'
import { CanvasEngine } from './engine'

afterEach(() => vi.unstubAllGlobals())

describe('CanvasEngine', () => {
  it('batches camera and node DOM writes into one animation frame', () => {
    const callbacks: FrameRequestCallback[] = []
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      callbacks.push(callback)
      return callbacks.length
    })
    vi.stubGlobal('cancelAnimationFrame', vi.fn())

    const world = document.createElement('div')
    const node = document.createElement('div')
    const engine = new CanvasEngine(world)
    engine.registerNode('page', node, { x: 10, y: 20, w: 800, h: 600 })

    engine.panBy(12, -4)
    engine.setNodeProp('page', 'x', 34)
    engine.setNodeProp('page', 'w', 920)

    expect(callbacks).toHaveLength(1)
    expect(world.style.transform).toBe('translate3d(0px, 0px, 0) scale(1)')
    callbacks[0](0)

    expect(world.style.transform).toBe('translate3d(12px, -4px, 0) scale(1)')
    expect(node.style.transform).toBe('translate3d(34px, 20px, 0)')
    expect(node.style.width).toBe('920px')
    expect(node.style.height).toBe('600px')
  })

  it('keeps the cursor anchor fixed while zooming and clamps the zoom range', () => {
    const callbacks: FrameRequestCallback[] = []
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      callbacks.push(callback)
      return callbacks.length
    })
    vi.stubGlobal('cancelAnimationFrame', vi.fn())

    const world = document.createElement('div')
    const engine = new CanvasEngine(world)
    engine.setCamera({ x: 50, y: 30, zoom: 1 })
    callbacks.shift()?.(0)
    engine.setZoomAt(2, 150, 130)
    callbacks.shift()?.(0)

    expect(engine.camera).toEqual({ x: -50, y: -70, zoom: 2 })
    expect(world.style.transform).toBe('translate3d(-50px, -70px, 0) scale(2)')

    engine.setCamera({ x: 0, y: 0, zoom: 8 })
    callbacks.shift()?.(0)
    expect(engine.camera.zoom).toBe(3)
  })

  it('returns copies of node state and clamps sizes to a positive dimension', () => {
    const callbacks: FrameRequestCallback[] = []
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      callbacks.push(callback)
      return callbacks.length
    })
    vi.stubGlobal('cancelAnimationFrame', vi.fn())

    const node = document.createElement('div')
    const engine = new CanvasEngine(document.createElement('div'))
    engine.registerNode('page', node, { x: 0, y: 0, w: 20, h: 30 })
    const props = engine.getNodeProps('page')!
    props.x = 100
    engine.setNodeProp('page', 'w', -4)
    callbacks.shift()?.(0)

    expect(engine.getNodeProps('page')).toEqual({ x: 0, y: 0, w: 1, h: 30 })
    expect(node.style.width).toBe('1px')
  })
})
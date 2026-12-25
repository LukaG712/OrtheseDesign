export type CanvasNodeProp = 'x' | 'y' | 'w' | 'h'

export type CanvasNodeProps = Record<CanvasNodeProp, number>

export type CameraState = {
  x: number
  y: number
  zoom: number
}

type CanvasNode = {
  element: HTMLElement
  props: CanvasNodeProps
}

const MIN_ZOOM = 0.2
const MAX_ZOOM = 3

function finiteOrThrow(value: number, label: string): number {
  if (!Number.isFinite(value)) throw new Error(`${label} must be a finite number.`)
  return value
}

export class CanvasEngine {
  private cameraState: CameraState = { x: 0, y: 0, zoom: 1 }
  private readonly nodes = new Map<string, CanvasNode>()
  private readonly dirtyNodes = new Set<string>()
  private cameraDirty = false
  private frameHandle: number | null = null
  private disposed = false

  constructor(private readonly worldElement: HTMLElement) {
    this.worldElement.style.transformOrigin = '0 0'
    this.worldElement.style.willChange = 'transform'
    this.worldElement.style.touchAction = 'none'
    this.writeCamera()
  }

  get camera(): CameraState {
    return { ...this.cameraState }
  }

  registerNode(id: string, element: HTMLElement, props: CanvasNodeProps): () => void {
    if (!id.trim()) throw new Error('Canvas node ids must not be empty.')
    this.nodes.set(id, { element, props: { ...props } })
    element.style.position = 'absolute'
    element.style.top = '0'
    element.style.left = '0'
    element.style.willChange = 'transform, width, height'
    element.style.touchAction = 'none'
    this.writeNode(id)
    return () => this.unregisterNode(id)
  }

  unregisterNode(id: string): void {
    this.nodes.delete(id)
    this.dirtyNodes.delete(id)
  }

  getNodeProps(id: string): CanvasNodeProps | null {
    const node = this.nodes.get(id)
    return node ? { ...node.props } : null
  }

  setNodeProp(id: string, prop: CanvasNodeProp, value: number): void {
    const node = this.nodes.get(id)
    if (!node) return
    const next = finiteOrThrow(value, `Canvas node ${prop}`)
    node.props[prop] = prop === 'w' || prop === 'h' ? Math.max(1, next) : next
    this.dirtyNodes.add(id)
    this.scheduleFlush()
  }

  panBy(deltaX: number, deltaY: number): void {
    this.cameraState.x += finiteOrThrow(deltaX, 'Camera x')
    this.cameraState.y += finiteOrThrow(deltaY, 'Camera y')
    this.cameraDirty = true
    this.scheduleFlush()
  }

  setCamera(camera: CameraState): void {
    this.cameraState = {
      x: finiteOrThrow(camera.x, 'Camera x'),
      y: finiteOrThrow(camera.y, 'Camera y'),
      zoom: Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, finiteOrThrow(camera.zoom, 'Camera zoom')))
    }
    this.cameraDirty = true
    this.scheduleFlush()
  }

  setZoomAt(zoom: number, originX: number, originY: number): void {
    const nextZoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, finiteOrThrow(zoom, 'Camera zoom')))
    const previousZoom = this.cameraState.zoom
    if (nextZoom === previousZoom) return
    this.cameraState.x = originX - ((originX - this.cameraState.x) / previousZoom) * nextZoom
    this.cameraState.y = originY - ((originY - this.cameraState.y) / previousZoom) * nextZoom
    this.cameraState.zoom = nextZoom
    this.cameraDirty = true
    this.scheduleFlush()
  }

  flush(): void {
    if (this.disposed) return
    if (this.cameraDirty) {
      this.writeCamera()
      this.cameraDirty = false
    }
    for (const id of this.dirtyNodes) this.writeNode(id)
    this.dirtyNodes.clear()
  }

  dispose(): void {
    this.disposed = true
    if (this.frameHandle !== null) cancelAnimationFrame(this.frameHandle)
    this.frameHandle = null
    this.dirtyNodes.clear()
    this.nodes.clear()
  }

  private scheduleFlush(): void {
    if (this.disposed || this.frameHandle !== null) return
    this.frameHandle = requestAnimationFrame(() => {
      this.frameHandle = null
      this.flush()
    })
  }

  private writeCamera(): void {
    const { x, y, zoom } = this.cameraState
    this.worldElement.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${zoom})`
  }

  private writeNode(id: string): void {
    const node = this.nodes.get(id)
    if (!node) return
    const { x, y, w, h } = node.props
    node.element.style.transform = `translate3d(${x}px, ${y}px, 0)`
    node.element.style.width = `${w}px`
    node.element.style.height = `${h}px`
  }
}
import { useCallback, useLayoutEffect, useRef, useState, type PointerEvent } from 'react'
import { Collapsible } from '@base-ui/react/collapsible'
import { Popover } from '@base-ui/react/popover'
import { ToggleGroup } from '@base-ui/react/toggle-group'
import { Toggle } from '@base-ui/react/toggle'
import { Toolbar } from '@base-ui/react/toolbar'
import {
  AlignCenterHorizontal,
  AlignEndHorizontal,
  AlignStartHorizontal,
  Circle,
  ChevronDown,
  ChevronRight,
  Check,
  Columns2,
  Component,
  Diamond,
  File,
  Grid2X2,
  Hand,
  Image,
  Layers2,
  Link,
  Menu,
  MessageSquarePlus,
  MousePointer2,
  PanelLeftClose,
  PenTool,
  Pipette,
  Plus,
  Type,
  UserRound,
  X
} from 'lucide-react'
import { CanvasEngine, type CanvasNodeProp, type CanvasNodeProps } from './engine'
import { NumericScrubber } from './NumericScrubber'
import './shell.css'

const FRAME_ID = 'studio-home'
const INITIAL_FRAME: CanvasNodeProps = { x: 0, y: 0, w: 920, h: 620 }
const INITIAL_ZOOM = 0.82
const ZOOM_PRESETS = [0.5, 0.75, 0.82, 1, 1.25, 1.5, 2]

type CanvasTool = 'select' | 'hand'
type FillMode = 'solid' | 'gradient' | 'image'
type SidebarTab = 'design' | 'components' | 'theme'

function Section({ title, children, defaultOpen = true }: { title: string; children: React.ReactNode; defaultOpen?: boolean }) {
  return (
    <Collapsible.Root className="nw-section" defaultOpen={defaultOpen}>
      <Collapsible.Trigger className="nw-section-trigger">
        <span>{title}</span>
        <ChevronDown size={13} strokeWidth={1.7} aria-hidden="true" />
      </Collapsible.Trigger>
      <Collapsible.Panel className="nw-section-panel">{children}</Collapsible.Panel>
    </Collapsible.Root>
  )
}

function SiteFrame() {
  return (
    <div className="nw-frame-content">
      <header className="nw-site-header">
        <div className="nw-site-wordmark"><span className="nw-site-symbol">N</span> NORTHLINE</div>
        <nav className="nw-site-nav" aria-label="Page navigation">
          <span>Approach</span><span>Work</span><span>Studio</span><span className="nw-site-contact">Get in touch</span>
        </nav>
      </header>
      <section className="nw-site-main" aria-label="Studio introduction">
        <div className="nw-site-eyebrow">Independent digital studio · Est. 2016</div>
        <h1 className="nw-site-headline">A clear point of view makes all the difference.</h1>
        <p className="nw-site-copy">We partner with ambitious teams to make useful, thoughtful digital products that feel unmistakably their own.</p>
        <div className="nw-site-actions"><span className="nw-site-primary">See our work <ChevronRight size={13} /></span><span>Selected projects, 2022—24</span></div>
        <div className="nw-site-cards">
          <article className="nw-site-card"><span className="nw-site-card-mark"><Columns2 size={13} /></span><div className="nw-site-card-title">Product direction</div><div className="nw-site-card-copy">Find the signal, make the hard decisions, and set a direction.</div></article>
          <article className="nw-site-card"><span className="nw-site-card-mark"><Layers2 size={13} /></span><div className="nw-site-card-title">Brand systems</div><div className="nw-site-card-copy">Build a coherent visual language for every customer touchpoint.</div></article>
          <article className="nw-site-card"><span className="nw-site-card-mark"><AlignCenterHorizontal size={13} /></span><div className="nw-site-card-title">Digital experiences</div><div className="nw-site-card-copy">Turn complex ideas into simple, well-crafted interfaces.</div></article>
        </div>
      </section>
    </div>
  )
}

export default function App() {
  const viewportRef = useRef<HTMLDivElement>(null)
  const worldRef = useRef<HTMLDivElement>(null)
  const frameElementRef = useRef<HTMLDivElement>(null)
  const engineRef = useRef<CanvasEngine | null>(null)
  const dragRef = useRef<{ pointerId: number; clientX: number; clientY: number; x: number; y: number } | null>(null)
  const panRef = useRef<{ pointerId: number; clientX: number; clientY: number } | null>(null)
  const [frame, setFrame] = useState(INITIAL_FRAME)
  const [selected, setSelected] = useState(false)
  const [leftOpen, setLeftOpen] = useState(true)
  const [tool, setTool] = useState<CanvasTool>('select')
  const [zoom, setZoom] = useState(INITIAL_ZOOM)
  const [zoomOpen, setZoomOpen] = useState(false)
  const [fillMode, setFillMode] = useState<FillMode>('solid')
  const [alignment, setAlignment] = useState('center')
  const [sidebarTab, setSidebarTab] = useState<SidebarTab>('design')

  useLayoutEffect(() => {
    if (!worldRef.current || !viewportRef.current || !frameElementRef.current) return
    const engine = new CanvasEngine(worldRef.current)
    const bounds = viewportRef.current.getBoundingClientRect()
    const fitZoom = Math.max(0.2, Math.min(
      INITIAL_ZOOM,
      (bounds.width - 48) / frame.w,
      (bounds.height - 48) / frame.h
    ))
    setZoom(fitZoom)
    engine.setCamera({
      x: (bounds.width - frame.w * fitZoom) / 2,
      y: (bounds.height - frame.h * fitZoom) / 2,
      zoom: fitZoom
    })
    const unregister = engine.registerNode(FRAME_ID, frameElementRef.current, frame)
    engineRef.current = engine

    return () => {
      unregister()
      engine.dispose()
      if (engineRef.current === engine) engineRef.current = null
    }
  }, [])

  const commitProp = useCallback((prop: CanvasNodeProp, value: number) => {
    setFrame(current => ({ ...current, [prop]: value }))
  }, [])

  const changeZoom = (nextZoom: number) => {
    const viewport = viewportRef.current
    const engine = engineRef.current
    if (viewport && engine) {
      const bounds = viewport.getBoundingClientRect()
      engine.setZoomAt(nextZoom, bounds.width / 2, bounds.height / 2)
    }
    setZoom(nextZoom)
  }

  const onViewportPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 1 && tool !== 'hand') return
    event.preventDefault()
    panRef.current = { pointerId: event.pointerId, clientX: event.clientX, clientY: event.clientY }
    event.currentTarget.setPointerCapture?.(event.pointerId)
  }

  const onViewportPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const pan = panRef.current
    if (!pan || pan.pointerId !== event.pointerId) return
    engineRef.current?.panBy(event.clientX - pan.clientX, event.clientY - pan.clientY)
    panRef.current = { ...pan, clientX: event.clientX, clientY: event.clientY }
  }

  const onViewportPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (panRef.current?.pointerId === event.pointerId) panRef.current = null
  }

  const onFramePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || tool !== 'select') return
    event.preventDefault()
    event.stopPropagation()
    setSelected(true)
    const current = engineRef.current?.getNodeProps(FRAME_ID) ?? frame
    dragRef.current = { pointerId: event.pointerId, clientX: event.clientX, clientY: event.clientY, x: current.x, y: current.y }
    event.currentTarget.setPointerCapture?.(event.pointerId)
  }

  const onFramePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current
    const engine = engineRef.current
    if (!drag || drag.pointerId !== event.pointerId || !engine) return
    const scale = engine.camera.zoom
    engine.setNodeProp(FRAME_ID, 'x', drag.x + (event.clientX - drag.clientX) / scale)
    engine.setNodeProp(FRAME_ID, 'y', drag.y + (event.clientY - drag.clientY) / scale)
  }

  const onFramePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (dragRef.current?.pointerId !== event.pointerId) return
    dragRef.current = null
    const current = engineRef.current?.getNodeProps(FRAME_ID)
    if (current) setFrame(current)
  }

  return (
    <main className="nw-root" data-left-open={leftOpen}>
      <header className="nw-topbar">
        <div className="nw-topbar-leading">
          <button className="nw-app-menu" type="button" aria-label="Open workspace menu"><Menu size={17} strokeWidth={1.7} /></button>
          <button className="nw-dashboard-tab" type="button"><Grid2X2 size={16} strokeWidth={1.6} /><span>Dashboard</span></button>
          <span className="nw-topbar-divider" />
          <button className="nw-document-tab" type="button" aria-current="page">
            <File size={16} strokeWidth={1.6} /><span>Scratchpad</span><X size={14} strokeWidth={1.6} />
          </button>
          <button className="nw-new-tab" type="button" aria-label="New document"><Plus size={18} strokeWidth={1.5} /></button>
        </div>
      </header>

      <div className="nw-workspace-grid">
        <aside className="nw-left-rail" aria-label="Project pages">
          <div className="nw-project-header">
            <div className="nw-project-name"><Grid2X2 size={16} strokeWidth={1.7} /><span>Scratchpad</span></div>
            <button className="nw-control-button" type="button" aria-label="Collapse pages panel" onClick={() => setLeftOpen(false)}><PanelLeftClose size={16} strokeWidth={1.6} /></button>
          </div>
          <div className="nw-left-tabs" role="tablist" aria-label="Project sidebar">
            {(['design', 'components', 'theme'] as const).map(tab => (
              <button
                key={tab}
                className="nw-left-tab"
                type="button"
                role="tab"
                aria-selected={sidebarTab === tab}
                onClick={() => setSidebarTab(tab)}
              >
                {tab[0].toUpperCase() + tab.slice(1)}
              </button>
            ))}
          </div>
          <div className="nw-pages-heading">
            <span><ChevronDown size={13} strokeWidth={1.8} />Pages</span>
            <button className="nw-control-button" type="button" aria-label="Add page"><Plus size={16} /></button>
          </div>
          <button className="nw-page-row" type="button" aria-selected="true" onClick={() => setSelected(true)}>
            <File size={14} strokeWidth={1.5} /><span>Page 1</span><Check size={14} strokeWidth={2} />
          </button>
          <div className="nw-sidebar-footer"><span>What’s new</span><span aria-hidden="true">·</span><span>Feedback</span></div>
        </aside>

        <Toolbar.Root className="nw-tool-rail" orientation="vertical" aria-label="Design tools">
          <ToggleGroup
            className="nw-vertical-tool-group"
            aria-label="Canvas tool"
            value={[tool]}
            onValueChange={value => {
              const next = value[0]
              if (next === 'select' || next === 'hand') setTool(next)
            }}
          >
            <Toggle className="nw-tool-button" value="select" aria-label="Select tool"><MousePointer2 size={20} strokeWidth={1.5} /></Toggle>
            <Toggle className="nw-tool-button" value="hand" aria-label="Pan tool"><Hand size={20} strokeWidth={1.5} /></Toggle>
          </ToggleGroup>
          <Toolbar.Separator className="nw-tool-separator" />
          <Toolbar.Button className="nw-tool-button" aria-label="Frame tool"><PanelLeftClose size={20} strokeWidth={1.4} /></Toolbar.Button>
          <Toolbar.Button className="nw-tool-button" aria-label="Rectangle tool"><span className="nw-tool-shape nw-tool-square" /></Toolbar.Button>
          <Toolbar.Button className="nw-tool-button" aria-label="Ellipse tool"><Circle size={21} strokeWidth={1.4} /></Toolbar.Button>
          <Toolbar.Button className="nw-tool-button" aria-label="Pen tool"><PenTool size={20} strokeWidth={1.4} /></Toolbar.Button>
          <Toolbar.Button className="nw-tool-button" aria-label="Text tool"><Type size={21} strokeWidth={1.5} /></Toolbar.Button>
          <Toolbar.Button className="nw-tool-button" aria-label="Comment tool"><MessageSquarePlus size={20} strokeWidth={1.4} /></Toolbar.Button>
          <Toolbar.Separator className="nw-tool-separator" />
          <Toolbar.Button className="nw-tool-button" aria-label="Components"><Component size={20} strokeWidth={1.4} /></Toolbar.Button>
          <Toolbar.Button className="nw-tool-button" aria-label="Assets"><Diamond size={20} strokeWidth={1.4} /></Toolbar.Button>
          <Toolbar.Button className="nw-tool-button" aria-label="Insert image"><Image size={20} strokeWidth={1.4} /></Toolbar.Button>
        </Toolbar.Root>

        <section
          ref={viewportRef}
          className="nw-canvas-region"
          aria-label="Design canvas"
          data-tool={tool}
          data-panning={panRef.current !== null}
          onPointerDown={onViewportPointerDown}
          onPointerMove={onViewportPointerMove}
          onPointerUp={onViewportPointerUp}
          onPointerCancel={onViewportPointerUp}
          onWheel={event => {
            event.preventDefault()
            engineRef.current?.panBy(-event.deltaX, -event.deltaY)
          }}
        >
          <div ref={worldRef} className="nw-canvas-world">
            <div
              ref={frameElementRef}
              className={`nw-frame${selected ? ' is-selected' : ''}`}
              role="button"
              aria-label="Northline homepage frame"
              aria-pressed={selected}
              tabIndex={0}
              onClick={() => setSelected(true)}
              onPointerDown={onFramePointerDown}
              onPointerMove={onFramePointerMove}
              onPointerUp={onFramePointerUp}
              onPointerCancel={onFramePointerUp}
              onKeyDown={event => {
                if (event.key === 'Enter' || event.key === ' ') setSelected(true)
              }}
            >
              <SiteFrame />
            </div>
          </div>
          <div className="nw-canvas-hud">{Math.round(zoom * 100)}% · {frame.w} × {frame.h}</div>
        </section>

        <aside className="nw-inspector" aria-label="Page properties">
          <div className="nw-inspector-toolbar">
            <div className="nw-avatar" aria-label="Current user"><UserRound size={16} strokeWidth={1.5} /></div>
            <div className="nw-inspector-actions">
              <Popover.Root open={zoomOpen} onOpenChange={setZoomOpen}>
                <Popover.Trigger render={<button className="nw-toolbar-button nw-zoom-trigger" type="button" aria-label="Zoom level" />}>
                  {Math.round(zoom * 100)}% <ChevronDown size={13} />
                </Popover.Trigger>
                <Popover.Portal>
                  <Popover.Positioner className="nw-popover-positioner" side="bottom" align="end" sideOffset={4}>
                    <Popover.Popup className="nw-zoom-popup">
                      <Popover.Title className="nw-zoom-title">Zoom</Popover.Title>
                      {ZOOM_PRESETS.map(preset => (
                        <Popover.Close
                          key={preset}
                          render={<button className="nw-zoom-option" type="button" aria-current={zoom === preset} onClick={() => changeZoom(preset)} />}
                        >
                          <span>{Math.round(preset * 100)}%</span>
                          {zoom === preset && <Check size={12} aria-hidden="true" />}
                        </Popover.Close>
                      ))}
                    </Popover.Popup>
                  </Popover.Positioner>
                </Popover.Portal>
              </Popover.Root>
              <button className="nw-share-button" type="button">Share</button>
              <button className="nw-link-button" type="button" aria-label="Copy link"><Link size={16} strokeWidth={1.6} /></button>
            </div>
          </div>
          <div className="nw-page-properties">
            <div className="nw-inspector-heading">Page</div>
            <div className="nw-page-color-row">
              <div className="nw-page-color-field"><span className="nw-page-color-swatch" /><span>282828</span><span className="nw-page-opacity">100%</span></div>
              <button className="nw-inspector-icon" type="button" aria-label="Color styles"><Grid2X2 size={16} strokeWidth={1.5} /></button>
              <button className="nw-inspector-icon" type="button" aria-label="Pick color"><Pipette size={16} strokeWidth={1.5} /></button>
            </div>
          </div>
          <div className="nw-mcp-section">
            <div className="nw-inspector-heading">MCP</div>
            <button className="nw-connect-button" type="button">Connect your agent</button>
          </div>
          {selected && (
            <Section title="Selected frame" defaultOpen={false}>
              <Section title="Transform">
                <div className="nw-coordinate-grid">
                  <NumericScrubber label="X" nodeId={FRAME_ID} prop="x" value={frame.x} engine={engineRef.current} onCommit={value => commitProp('x', value)} />
                  <NumericScrubber label="Y" nodeId={FRAME_ID} prop="y" value={frame.y} engine={engineRef.current} onCommit={value => commitProp('y', value)} />
                  <NumericScrubber label="W" nodeId={FRAME_ID} prop="w" value={frame.w} engine={engineRef.current} onCommit={value => commitProp('w', value)} />
                  <NumericScrubber label="H" nodeId={FRAME_ID} prop="h" value={frame.h} engine={engineRef.current} onCommit={value => commitProp('h', value)} />
                </div>
                <div className="nw-inspector-help">Drag a label horizontally to scrub. Shift accelerates; Alt fine-tunes.</div>
              </Section>
              <Section title="Layout">
                <div className="nw-property-label">Alignment</div>
                <ToggleGroup
                  className="nw-align-track"
                  aria-label="Frame alignment"
                  value={[alignment]}
                  onValueChange={value => { if (value[0]) setAlignment(value[0]) }}
                >
                  <Toggle className="nw-align-button" value="start" aria-label="Align start"><AlignStartHorizontal size={14} strokeWidth={1.7} /></Toggle>
                  <Toggle className="nw-align-button" value="center" aria-label="Align center"><AlignCenterHorizontal size={14} strokeWidth={1.7} /></Toggle>
                  <Toggle className="nw-align-button" value="end" aria-label="Align end"><AlignEndHorizontal size={14} strokeWidth={1.7} /></Toggle>
                </ToggleGroup>
                <div className="nw-property-label">Resize</div>
                <div className="nw-effects-placeholder"><span>Fixed dimensions</span><span>{frame.w} × {frame.h}</span></div>
              </Section>
              <Section title="Fill">
                <div className="nw-property-label">Type</div>
                <ToggleGroup
                  className="nw-segment-track"
                  aria-label="Fill type"
                  value={[fillMode]}
                  onValueChange={value => { if (value[0] === 'solid' || value[0] === 'gradient' || value[0] === 'image') setFillMode(value[0]) }}
                >
                  <Toggle className="nw-segment-option" value="solid">Solid</Toggle>
                  <Toggle className="nw-segment-option" value="gradient">Gradient</Toggle>
                  <Toggle className="nw-segment-option" value="image">Image</Toggle>
                </ToggleGroup>
                <div className="nw-fill-swatch-row"><span className="nw-fill-swatch" /><span className="nw-fill-value">#FFFFFF</span><span style={{ marginLeft: 'auto', color: 'var(--text-muted)' }}>100%</span></div>
              </Section>
              <Section title="Effects" defaultOpen={false}>
                <div className="nw-effects-placeholder"><span>Drop shadow</span><span>—</span></div>
              </Section>
            </Section>
          )}
        </aside>
      </div>
    </main>
  )
}
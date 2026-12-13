import { useState } from 'react'
import type { CanvasElement, CanvasFrame, CanvasPage } from '../../../shared/schema'

export type Selection = { type: 'frame' | 'element'; id: string }

type LayersPanelProps = {
  pages: CanvasPage[]
  activePageId: string
  frames: CanvasFrame[]
  elements: CanvasElement[]
  selection: Selection | null
  onSelectPage: (pageId: string) => void
  onAddPage: () => void
  onDeletePage: (pageId: string) => void
  onSelect: (selection: Selection) => void
  onAddFrame: () => void
  onToggleElementVisibility: (id: string) => void
  onToggleElementLock: (id: string) => void
  onMoveElementOrder: (id: string, direction: 'up' | 'down') => void
}

function getElementIcon(type: CanvasElement['type']) {
  if (type === 'text') return 'T'
  if (type === 'button') return '▰'
  if (type === 'image') return '◪'
  return '□'
}

export function LayersPanel({
  pages,
  activePageId,
  frames,
  elements,
  selection,
  onSelectPage,
  onAddPage,
  onDeletePage,
  onSelect,
  onAddFrame,
  onToggleElementVisibility,
  onToggleElementLock,
  onMoveElementOrder
}: LayersPanelProps) {
  const [layerQuery, setLayerQuery] = useState('')
  const normalizedQuery = layerQuery.trim().toLowerCase()

  return (
    <aside className="canvas-panel canvas-layers-panel" aria-label="Layers">
      <div className="canvas-pages-section">
        <div className="canvas-panel-heading">
          <span>Pages</span>
          <button aria-label="Add page" onClick={onAddPage}>＋</button>
        </div>
        <div className="canvas-page-list" role="tablist" aria-label="Canvas pages">
          {pages.map((page) => (
            <div className={`canvas-page-row${page.id === activePageId ? ' selected' : ''}`} key={page.id}>
              <button
                role="tab"
                aria-selected={page.id === activePageId}
                className="canvas-page-tab"
                onClick={() => onSelectPage(page.id)}
              >
                {page.name}
              </button>
              {pages.length > 1 && (
                <button
                  className="layer-mini-button"
                  aria-label={`Delete ${page.name}`}
                  title="Delete page"
                  onClick={() => onDeletePage(page.id)}
                >
                  ×
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="canvas-panel-heading">
        <span>Layers</span>
        <button aria-label="Add frame" onClick={onAddFrame}>＋</button>
      </div>
      <div className="layer-search-wrap">
        <input
          aria-label="Filter layers"
          className="layer-search-input"
          placeholder="Filter layers…"
          value={layerQuery}
          onChange={(event) => setLayerQuery(event.target.value)}
        />
      </div>
      <div className="canvas-layer-list">
        {frames.map((frame) => {
          const allFrameElements = elements.filter((element) => element.frameId === frame.id)
          const frameElements = normalizedQuery
            ? allFrameElements.filter((el) =>
                `${el.name} ${el.type} ${el.astryxComponent ?? ''} ${el.text}`.toLowerCase().includes(normalizedQuery)
              )
            : allFrameElements
          if (normalizedQuery && !frame.name.toLowerCase().includes(normalizedQuery) && frameElements.length === 0) {
            return null
          }
          return (
            <div className="canvas-layer-group" key={frame.id}>
              <button
                className={`canvas-layer-row frame-layer${selection?.type === 'frame' && selection.id === frame.id ? ' selected' : ''}`}
                onClick={() => onSelect({ type: 'frame', id: frame.id })}
              >
                <span aria-hidden="true">▱</span>
                <span>{frame.name}</span>
              </button>
              {frameElements.map((element) => {
                const isVisible = element.visible !== false
                const isLocked = element.locked === true
                const fullIndex = allFrameElements.indexOf(element)
                return (
                  <div
                    className={`canvas-layer-item${selection?.type === 'element' && selection.id === element.id ? ' selected' : ''}${!isVisible ? ' is-hidden-layer' : ''}`}
                    key={element.id}
                  >
                    <button
                      className={`canvas-layer-row element-layer${selection?.type === 'element' && selection.id === element.id ? ' selected' : ''}`}
                      onClick={() => onSelect({ type: 'element', id: element.id })}
                    >
                      <span aria-hidden="true">{getElementIcon(element.type)}</span>
                      <span>{element.name}</span>
                      {element.groupId && (
                        <span className="layer-group-badge" title="Grouped layer" aria-label="Grouped">⊞</span>
                      )}
                    </button>
                    <div className="canvas-layer-actions">
                      <button
                        className="layer-mini-button"
                        aria-label={`Move ${element.name} backward`}
                        title="Move backward"
                        disabled={fullIndex <= 0}
                        onClick={() => onMoveElementOrder(element.id, 'down')}
                      >
                        ↓
                      </button>
                      <button
                        className="layer-mini-button"
                        aria-label={`Move ${element.name} forward`}
                        title="Move forward"
                        disabled={fullIndex === -1 || fullIndex >= allFrameElements.length - 1}
                        onClick={() => onMoveElementOrder(element.id, 'up')}
                      >
                        ↑
                      </button>
                      <button
                        className="layer-mini-button"
                        aria-label={isVisible ? `Hide ${element.name}` : `Show ${element.name}`}
                        title={isVisible ? 'Hide layer' : 'Show layer'}
                        onClick={() => onToggleElementVisibility(element.id)}
                      >
                        {isVisible ? '◉' : '◌'}
                      </button>
                      <button
                        className="layer-mini-button"
                        aria-label={isLocked ? `Unlock ${element.name}` : `Lock ${element.name}`}
                        title={isLocked ? 'Unlock layer' : 'Lock layer'}
                        onClick={() => onToggleElementLock(element.id)}
                      >
                        {isLocked ? '■' : '□'}
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )
        })}
      </div>
    </aside>
  )
}

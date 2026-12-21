type CanvasEditorToolbarProps = {
  title: string
  saveStatus: 'saving' | 'saved' | 'error'
  showGrid: boolean
  snapToGrid: boolean
  gridSize: number
  previewMode: boolean
  zoom: number
  onTitleChange: (title: string) => void
  onToggleGrid: () => void
  onToggleSnapToGrid: () => void
  onExport: () => void
  onTogglePreview: () => void
  onZoomOut: () => void
  onZoomIn: () => void
  onZoomToFit: () => void
}

export function CanvasEditorToolbar({
  title,
  saveStatus,
  showGrid,
  snapToGrid,
  gridSize,
  previewMode,
  zoom,
  onTitleChange,
  onToggleGrid,
  onToggleSnapToGrid,
  onExport,
  onTogglePreview,
  onZoomOut,
  onZoomIn,
  onZoomToFit
}: CanvasEditorToolbarProps) {
  return (
    <header className="canvas-toolbar">
      <div className="canvas-title-group">
        <input
          className="canvas-title-input"
          aria-label="Design name"
          value={title}
          onChange={(event) => onTitleChange(event.target.value)}
        />
        <span className={`canvas-save-status${saveStatus === 'error' ? ' save-error' : ''}`}>
          <span className="status-dot" />
          {saveStatus === 'saving' ? 'Saving…' : saveStatus === 'error' ? 'Save failed' : 'Saved locally'}
        </span>
      </div>

      <div className="canvas-toolbar-right">
        <button
          type="button"
          className="canvas-action-button"
          aria-pressed={showGrid}
          title="Toggle canvas dot grid"
          onClick={onToggleGrid}
        >
          <span aria-hidden="true">∷</span> Grid
        </button>
        <button
          type="button"
          className="canvas-action-button"
          aria-pressed={snapToGrid}
          title={`Snap layers to ${gridSize}px grid`}
          onClick={onToggleSnapToGrid}
        >
          <span aria-hidden="true">⊞</span> {gridSize}px
        </button>
        <button
          className="canvas-action-button"
          aria-label="Export code"
          title="Export React + Tailwind or Astryx React code"
          onClick={onExport}
        >
          <span aria-hidden="true">⇪</span> Export
        </button>
        <button
          className="canvas-action-button preview-mode-button"
          aria-label={previewMode ? 'Edit design' : 'Preview design'}
          aria-pressed={previewMode}
          onClick={onTogglePreview}
        >
          <span aria-hidden="true">{previewMode ? '▧' : '▶'}</span>{previewMode ? 'Edit design' : 'Preview'}
        </button>
      </div>

      <div className="canvas-zoom-controls" aria-label="Canvas zoom controls">
        <button aria-label="Zoom out" onClick={onZoomOut}>−</button>
        <span>{Math.round(zoom * 100)}%</span>
        <button aria-label="Zoom in" onClick={onZoomIn}>＋</button>
        <button aria-label="Zoom to fit" title="Zoom to fit (Shift+1)" onClick={onZoomToFit}>Fit</button>
      </div>
    </header>
  )
}
import { useEffect } from 'react'

export type ContextMenuAction = {
  id: string
  label: string
  shortcut?: string
  danger?: boolean
  disabled?: boolean
  onRun: () => void
}

type CanvasContextMenuProps = {
  x: number
  y: number
  title: string
  actions: ContextMenuAction[]
  onClose: () => void
}

export function CanvasContextMenu({ x, y, title, actions, onClose }: CanvasContextMenuProps) {
  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    function handleClick() {
      onClose()
    }
    window.addEventListener('keydown', handleKey)
    window.addEventListener('pointerdown', handleClick)
    return () => {
      window.removeEventListener('keydown', handleKey)
      window.removeEventListener('pointerdown', handleClick)
    }
  }, [onClose])

  return (
    <div
      className="canvas-context-menu"
      role="menu"
      aria-label={`Actions for ${title}`}
      style={{
        left: Math.max(8, Math.min(x, window.innerWidth - 220)),
        top: Math.max(8, Math.min(y, window.innerHeight - 320))
      }}
      onPointerDown={(event) => event.stopPropagation()}
    >
      <div className="canvas-context-menu-title">{title}</div>
      {actions.map((action) => (
        <button
          key={action.id}
          type="button"
          role="menuitem"
          disabled={action.disabled}
          className={`canvas-context-menu-item${action.danger ? ' is-danger' : ''}`}
          onClick={() => {
            onClose()
            action.onRun()
          }}
        >
          <span>{action.label}</span>
          {action.shortcut && <kbd className="command-kbd">{action.shortcut}</kbd>}
        </button>
      ))}
    </div>
  )
}

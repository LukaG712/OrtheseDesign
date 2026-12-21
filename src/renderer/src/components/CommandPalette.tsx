import { useEffect, useMemo, useRef, useState } from 'react'

export type CommandItem = {
  id: string
  label: string
  group: string
  shortcut?: string
  keywords?: string
  onRun: () => void
}

type CommandPaletteProps = {
  open: boolean
  commands: CommandItem[]
  onClose: () => void
}

export function CommandPalette({ open, commands, onClose }: CommandPaletteProps) {
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement | null>(null)
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([])
  const listRef = useRef<HTMLDivElement | null>(null)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return commands
    return commands.filter((cmd) => {
      const haystack = `${cmd.label} ${cmd.group} ${cmd.keywords ?? ''}`.toLowerCase()
      return q.split(/\s+/).every((part) => haystack.includes(part))
    })
  }, [commands, query])

  useEffect(() => {
    if (!open) return
    setQuery('')
    setActiveIndex(0)
    const timerId = window.setTimeout(() => inputRef.current?.focus(), 0)
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
      }
    }
    window.addEventListener('keydown', handleEscape)
    return () => {
      window.clearTimeout(timerId)
      window.removeEventListener('keydown', handleEscape)
    }
  }, [open, onClose])

  useEffect(() => {
    setActiveIndex((current) => Math.min(current, Math.max(0, filtered.length - 1)))
  }, [filtered.length])

  useEffect(() => {
    if (!open) return
    itemRefs.current[activeIndex]?.scrollIntoView?.({ block: 'nearest' })
  }, [open, activeIndex, filtered.length])

  if (!open) return null

  function runItem(item: CommandItem) {
    onClose()
    item.onRun()
  }

  return (
    <div
      className="command-palette-backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="command-palette" role="dialog" aria-modal="true" aria-label="Command palette">
        <div className="command-palette-search">
          <span className="command-palette-icon" aria-hidden="true">⌘</span>
          <input
            ref={inputRef}
            aria-label="Search commands"
            placeholder="Type a command, view, UI component, or AI action…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'ArrowDown') {
                event.preventDefault()
                setActiveIndex((current) => (filtered.length ? (current + 1) % filtered.length : 0))
              } else if (event.key === 'ArrowUp') {
                event.preventDefault()
                setActiveIndex((current) => (filtered.length ? (current - 1 + filtered.length) % filtered.length : 0))
              } else if (event.key === 'Enter' && filtered[activeIndex]) {
                event.preventDefault()
                runItem(filtered[activeIndex])
              }
            }}
          />
          <span className="command-palette-count" aria-hidden="true">{filtered.length}</span>
          <kbd className="command-kbd">Esc</kbd>
        </div>

        <div ref={listRef} className="command-palette-list" role="listbox" aria-label="Command results">
          {filtered.length === 0 ? (
            <div className="command-palette-empty">No matching commands for “{query}”.</div>
          ) : (
            filtered.map((item, idx) => (
              <button
                key={item.id}
                ref={(el) => { itemRefs.current[idx] = el }}
                type="button"
                role="option"
                aria-selected={idx === activeIndex}
                className={`command-palette-item${idx === activeIndex ? ' is-active' : ''}`}
                onMouseEnter={() => setActiveIndex(idx)}
                onClick={() => runItem(item)}
              >
                <span className="command-item-main">
                  <span className="command-item-group">{item.group}</span>
                  <strong>{item.label}</strong>
                </span>
                {item.shortcut && <kbd className="command-kbd">{item.shortcut}</kbd>}
              </button>
            ))
          )}
        </div>

        <div className="command-palette-footer" aria-hidden="true">
          <span>↑↓ Navigate</span>
          <span>↵ Run</span>
          <span>Esc Close</span>
        </div>
      </div>
    </div>
  )
}

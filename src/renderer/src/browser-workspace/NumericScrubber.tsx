import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { CanvasEngine, type CanvasNodeProp } from './engine'

type NumericScrubberProps = {
  label: string
  nodeId: string
  prop: CanvasNodeProp
  value: number
  engine: CanvasEngine | null
  onCommit: (value: number) => void
}

type ScrubStart = {
  pointerId: number
  startX: number
  startValue: number
}

function formatValue(value: number): string {
  return Number.isInteger(value) ? String(value) : String(Number(value.toFixed(2)))
}

export function NumericScrubber({ label, nodeId, prop, value, engine, onCommit }: NumericScrubberProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const scrubStartRef = useRef<ScrubStart | null>(null)
  const dirtyRef = useRef(false)
  const [draft, setDraft] = useState(formatValue(value))

  useEffect(() => {
    if (!dirtyRef.current) setDraft(formatValue(value))
  }, [value])

  const commit = (nextValue: number) => {
    if (!Number.isFinite(nextValue)) return
    const rounded = Number(nextValue.toFixed(2))
    engine?.setNodeProp(nodeId, prop, rounded)
    dirtyRef.current = false
    setDraft(formatValue(rounded))
    onCommit(rounded)
  }

  const onLabelPointerDown = (event: PointerEvent<HTMLLabelElement>) => {
    if (event.button !== 0) return
    event.preventDefault()
    scrubStartRef.current = { pointerId: event.pointerId, startX: event.clientX, startValue: value }
    event.currentTarget.setPointerCapture?.(event.pointerId)
  }

  const onLabelPointerMove = (event: PointerEvent<HTMLLabelElement>) => {
    const start = scrubStartRef.current
    if (!start || start.pointerId !== event.pointerId) return
    const modifier = event.shiftKey ? 10 : event.altKey ? 0.1 : 1
    const nextValue = Number((start.startValue + (event.clientX - start.startX) * modifier).toFixed(2))
    const boundedValue = prop === 'w' || prop === 'h' ? Math.max(1, nextValue) : nextValue
    if (inputRef.current) inputRef.current.value = formatValue(boundedValue)
    dirtyRef.current = true
    engine?.setNodeProp(nodeId, prop, boundedValue)
  }

  const onLabelPointerUp = (event: PointerEvent<HTMLLabelElement>) => {
    const start = scrubStartRef.current
    if (!start || start.pointerId !== event.pointerId) return
    scrubStartRef.current = null
    if (dirtyRef.current) {
      const currentValue = Number(inputRef.current?.value)
      if (Number.isFinite(currentValue)) commit(currentValue)
    }
  }

  const onInputBlur = () => {
    scrubStartRef.current = null
    if (!dirtyRef.current) return
    const nextValue = Number(inputRef.current?.value)
    if (Number.isFinite(nextValue)) commit(nextValue)
    else {
      dirtyRef.current = false
      setDraft(formatValue(value))
    }
  }

  return (
    <div className="nw-scrubber">
      <label
        className="nw-scrubber-label"
        htmlFor={`scrub-${nodeId}-${prop}`}
        onPointerDown={onLabelPointerDown}
        onPointerMove={onLabelPointerMove}
        onPointerUp={onLabelPointerUp}
        onPointerCancel={onLabelPointerUp}
      >
        {label}
      </label>
      <input
        ref={inputRef}
        id={`scrub-${nodeId}-${prop}`}
        aria-label={label}
        inputMode="decimal"
        value={draft}
        onChange={event => {
          dirtyRef.current = true
          setDraft(event.currentTarget.value)
        }}
        onBlur={onInputBlur}
        onKeyDown={event => {
          if (event.key === 'Enter') event.currentTarget.blur()
        }}
      />
    </div>
  )
}
import type { CanvasElement } from '../../../shared/schema'

export type AlignMode = 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom'
export type DistributeAxis = 'horizontal' | 'vertical'

export function alignElements(elements: CanvasElement[], selectedIds: Set<string>, mode: AlignMode): CanvasElement[] {
  const targets = elements.filter((el) => selectedIds.has(el.id))
  const unlockedTargets = targets.filter((el) => !el.locked)
  if (targets.length < 2 || unlockedTargets.length < 2) return elements

  const minX = Math.min(...targets.map((el) => el.x))
  const maxX = Math.max(...targets.map((el) => el.x + el.width))
  const centerX = (minX + maxX) / 2

  const minY = Math.min(...targets.map((el) => el.y))
  const maxY = Math.max(...targets.map((el) => el.y + el.height))
  const centerY = (minY + maxY) / 2

  let changed = false
  const next = elements.map((el) => {
    if (!selectedIds.has(el.id) || el.locked) return el
    let nextX = el.x
    let nextY = el.y
    switch (mode) {
      case 'left': nextX = Math.round(minX); break
      case 'center': nextX = Math.max(0, Math.round(centerX - el.width / 2)); break
      case 'right': nextX = Math.max(0, Math.round(maxX - el.width)); break
      case 'top': nextY = Math.round(minY); break
      case 'middle': nextY = Math.max(0, Math.round(centerY - el.height / 2)); break
      case 'bottom': nextY = Math.max(0, Math.round(maxY - el.height)); break
    }
    if (nextX === el.x && nextY === el.y) return el
    changed = true
    return { ...el, x: nextX, y: nextY }
  })
  return changed ? next : elements
}

export function distributeElements(elements: CanvasElement[], selectedIds: Set<string>, axis: DistributeAxis): CanvasElement[] {
  const targets = elements.filter((el) => selectedIds.has(el.id) && !el.locked)
  if (targets.length < 3) return elements

  const sorted = [...targets].sort((a, b) => axis === 'horizontal' ? a.x - b.x : a.y - b.y)
  const first = sorted[0]
  const last = sorted[sorted.length - 1]

  const updates = new Map<string, { x?: number; y?: number }>()

  if (axis === 'horizontal') {
    const totalWidths = sorted.reduce((sum, el) => sum + el.width, 0)
    const span = (last.x + last.width) - first.x
    const gap = (span - totalWidths) / (sorted.length - 1)
    let cursor = first.x
    for (const el of sorted) {
      updates.set(el.id, { x: Math.max(0, Math.round(cursor)) })
      cursor += el.width + gap
    }
  } else {
    const totalHeights = sorted.reduce((sum, el) => sum + el.height, 0)
    const span = (last.y + last.height) - first.y
    const gap = (span - totalHeights) / (sorted.length - 1)
    let cursor = first.y
    for (const el of sorted) {
      updates.set(el.id, { y: Math.max(0, Math.round(cursor)) })
      cursor += el.height + gap
    }
  }

  let changed = false
  const next = elements.map((el) => {
    const patch = updates.get(el.id)
    if (!patch) return el
    const nextX = patch.x ?? el.x
    const nextY = patch.y ?? el.y
    if (nextX === el.x && nextY === el.y) return el
    changed = true
    return { ...el, ...patch }
  })
  return changed ? next : elements
}

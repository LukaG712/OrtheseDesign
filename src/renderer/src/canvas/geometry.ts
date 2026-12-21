export type ResizeHandle = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w'

export type Rect = {
  x: number
  y: number
  width: number
  height: number
}

export type SnapGuide = {
  orientation: 'vertical' | 'horizontal'
  position: number
}

export const RESIZE_HANDLES: ResizeHandle[] = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w']

export function computeResizedBounds(
  origin: Rect,
  handle: ResizeHandle,
  dx: number,
  dy: number,
  options: { minWidth?: number; minHeight?: number; preserveAspect?: boolean } = {}
): Rect {
  const minWidth = options.minWidth ?? 20
  const minHeight = options.minHeight ?? 20
  let { x, y, width, height } = origin

  if (options.preserveAspect && origin.width > 0 && origin.height > 0) {
    const aspect = origin.width / origin.height
    const sx = handle.includes('e') ? 1 : handle.includes('w') ? -1 : 0
    const sy = handle.includes('s') ? 1 : handle.includes('n') ? -1 : 0

    const rawW = Math.max(minWidth, Math.round(origin.width + sx * dx))
    const rawH = Math.max(minHeight, Math.round(origin.height + sy * dy))
    const driveWidth =
      sy === 0 || (sx !== 0 && Math.abs(dx) / origin.width >= Math.abs(dy) / origin.height)

    if (driveWidth) {
      width = rawW
      height = Math.max(minHeight, Math.round(width / aspect))
      if (height === minHeight && Math.round(minHeight * aspect) > width) {
        width = Math.max(minWidth, Math.round(height * aspect))
      }
    } else {
      height = rawH
      width = Math.max(minWidth, Math.round(height * aspect))
      if (width === minWidth && Math.round(minWidth / aspect) > height) {
        height = Math.max(minHeight, Math.round(width / aspect))
      }
    }

    if (handle.includes('w')) {
      x = origin.x + origin.width - width
      if (x < 0) {
        x = 0
        width = Math.max(minWidth, origin.x + origin.width)
        height = Math.max(minHeight, Math.round(width / aspect))
      }
    }
    if (handle.includes('n')) {
      y = origin.y + origin.height - height
      if (y < 0) {
        y = 0
        height = Math.max(minHeight, origin.y + origin.height)
        width = Math.max(minWidth, Math.round(height * aspect))
        if (handle.includes('w')) {
          x = Math.max(0, origin.x + origin.width - width)
        }
      }
    }
    return { x, y, width, height }
  }

  if (handle.includes('e')) {
    width = Math.max(minWidth, Math.round(origin.width + dx))
  }
  if (handle.includes('s')) {
    height = Math.max(minHeight, Math.round(origin.height + dy))
  }
  if (handle.includes('w')) {
    const nextWidth = Math.max(minWidth, Math.round(origin.width - dx))
    x = Math.max(0, Math.round(origin.x + (origin.width - nextWidth)))
    width = Math.max(minWidth, origin.x + origin.width - x)
  }
  if (handle.includes('n')) {
    const nextHeight = Math.max(minHeight, Math.round(origin.height - dy))
    y = Math.max(0, Math.round(origin.y + (origin.height - nextHeight)))
    height = Math.max(minHeight, origin.y + origin.height - y)
  }

  return { x, y, width, height }
}

export function computeSnapPosition(
  moving: Rect,
  targets: Rect[],
  threshold = 6
): { x: number; y: number; guides: SnapGuide[] } {
  let bestDx = threshold + 1
  let snappedX = moving.x
  let verticalGuide: number | null = null

  let bestDy = threshold + 1
  let snappedY = moving.y
  let horizontalGuide: number | null = null

  const movingXPoints = [
    { offset: 0, value: moving.x },
    { offset: moving.width / 2, value: moving.x + moving.width / 2 },
    { offset: moving.width, value: moving.x + moving.width }
  ]
  const movingYPoints = [
    { offset: 0, value: moving.y },
    { offset: moving.height / 2, value: moving.y + moving.height / 2 },
    { offset: moving.height, value: moving.y + moving.height }
  ]

  for (const target of targets) {
    const targetXs = [target.x, target.x + target.width / 2, target.x + target.width]
    for (const point of movingXPoints) {
      for (const tx of targetXs) {
        const delta = Math.abs(point.value - tx)
        if (delta <= threshold && delta < bestDx) {
          bestDx = delta
          snappedX = Math.max(0, Math.round(tx - point.offset))
          verticalGuide = tx
        }
      }
    }

    const targetYs = [target.y, target.y + target.height / 2, target.y + target.height]
    for (const point of movingYPoints) {
      for (const ty of targetYs) {
        const delta = Math.abs(point.value - ty)
        if (delta <= threshold && delta < bestDy) {
          bestDy = delta
          snappedY = Math.max(0, Math.round(ty - point.offset))
          horizontalGuide = ty
        }
      }
    }
  }

  const guides: SnapGuide[] = []
  if (verticalGuide !== null) guides.push({ orientation: 'vertical', position: verticalGuide })
  if (horizontalGuide !== null) guides.push({ orientation: 'horizontal', position: horizontalGuide })

  return { x: snappedX, y: snappedY, guides }
}

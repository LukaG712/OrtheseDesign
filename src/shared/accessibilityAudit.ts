import { resolveColorToken, type CanvasElement, type CanvasFrame, type ColorToken } from './schema'

export type AccessibilityFinding = {
  elementId: string
  elementName: string
  rule: 'button-label' | 'preview-link-label' | 'text-contrast'
  message: string
}

function parseHexColor(value: string): [number, number, number] | null {
  const trimmed = value.trim()
  const match = /^#([\da-f]{3}|[\da-f]{6})$/i.exec(trimmed)
  if (!match) return null
  const hex = match[1].length === 3
    ? [...match[1]].map((digit) => `${digit}${digit}`).join('')
    : match[1]
  return [0, 2, 4].map((index) => Number.parseInt(hex.slice(index, index + 2), 16)) as [number, number, number]
}

function relativeLuminance(color: [number, number, number]): number {
  const [red, green, blue] = color.map((channel) => {
    const srgb = channel / 255
    return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue
}

function contrastRatio(foreground: string, background: string): number | null {
  const foregroundRgb = parseHexColor(foreground)
  const backgroundRgb = parseHexColor(background)
  if (!foregroundRgb || !backgroundRgb) return null
  const luminances = [relativeLuminance(foregroundRgb), relativeLuminance(backgroundRgb)].sort((a, b) => b - a)
  return (luminances[0] + 0.05) / (luminances[1] + 0.05)
}

function isLargeText(element: CanvasElement): boolean {
  const fontSize = element.fontSize ?? 16
  const fontWeight = Number(element.fontWeight ?? '400')
  return fontSize >= 24 || (fontSize >= 18.67 && fontWeight >= 700)
}

export function auditCanvasFrame(
  frame: CanvasFrame,
  elements: CanvasElement[],
  colorTokens: ColorToken[] = []
): AccessibilityFinding[] {
  const findings: AccessibilityFinding[] = []
  const frameBackground = resolveColorToken(frame.backgroundTokenId, frame.background, colorTokens)

  for (const element of elements) {
    if (element.frameId !== frame.id || element.visible === false || element.opacity === 0) continue
    if (element.astryxComponent || element.studioComponent || element.externalLibrary) continue

    if (element.type === 'button' && !element.text.trim()) {
      findings.push({
        elementId: element.id,
        elementName: element.name,
        rule: 'button-label',
        message: 'Add visible button text so the control has an accessible name.'
      })
    }

    if (element.linkFrameId && !element.text.trim() && !element.name.trim()) {
      findings.push({
        elementId: element.id,
        elementName: element.name,
        rule: 'preview-link-label',
        message: 'Add visible text or a layer name so the prototype link has an accessible name.'
      })
    }

    if ((element.type !== 'text' && element.type !== 'button') || !element.text.trim() || (element.opacity ?? 1) < 1) continue

    const background = element.background.trim().toLowerCase() === 'transparent'
      ? frameBackground
      : resolveColorToken(element.fillTokenId, element.background, colorTokens)
    const foreground = resolveColorToken(element.colorTokenId, element.color, colorTokens)
    const ratio = contrastRatio(foreground, background)
    if (ratio === null) continue

    const requiredRatio = isLargeText(element) ? 3 : 4.5
    if (ratio < requiredRatio) {
      findings.push({
        elementId: element.id,
        elementName: element.name,
        rule: 'text-contrast',
        message: `Text contrast is ${ratio.toFixed(2)}:1; aim for at least ${requiredRatio}:1.`
      })
    }
  }

  return findings
}
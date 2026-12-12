import {
  resolveColorToken,
  resolveScaleToken,
  type CanvasElement,
  type CanvasFrame,
  type ColorToken,
  type ScaleToken
} from './schema'

const SPACING_SCALE: Record<number, string> = {
  0: '0',
  4: '1',
  8: '2',
  12: '3',
  16: '4',
  20: '5',
  24: '6',
  28: '7',
  32: '8',
  40: '10',
  48: '12',
  64: '16'
}

const RADIUS_SCALE: Record<number, string> = {
  0: 'rounded-none',
  2: 'rounded-xs',
  4: 'rounded-sm',
  6: 'rounded-md',
  8: 'rounded-lg',
  12: 'rounded-xl',
  16: 'rounded-2xl',
  24: 'rounded-3xl',
  9999: 'rounded-full'
}

const FONT_WEIGHT_CLASS: Record<string, string> = {
  '400': 'font-normal',
  '500': 'font-medium',
  '600': 'font-semibold',
  '700': 'font-bold'
}

const SHADOW_CLASS: Record<string, string> = {
  none: '',
  sm: 'shadow-sm',
  md: 'shadow-md',
  lg: 'shadow-lg'
}

function toPascalCase(name: string): string {
  const cleaned = name
    .replace(/[^a-zA-Z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word[0].toUpperCase() + word.slice(1))
    .join('')
  if (!cleaned) return 'OrtheseDesignFrame'
  return /^[0-9]/.test(cleaned) ? `Frame${cleaned}` : cleaned
}

function toKebabCase(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'token'
}

function escapeJsxText(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/{/g, '&#123;').replace(/}/g, '&#125;')
}

function escapeAttr(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/"/g, '&quot;')
}

function twSpacing(prefix: string, px: number | undefined): string {
  if (px === undefined) return ''
  const mapped = SPACING_SCALE[px]
  return mapped !== undefined ? `${prefix}-${mapped}` : `${prefix}-[${px}px]`
}

function twRadius(px: number | undefined): string {
  if (px === undefined) return ''
  return RADIUS_SCALE[px] ?? `rounded-[${px}px]`
}

function twAlignItems(value: CanvasFrame['alignItems']): string {
  if (value === 'center') return 'items-center'
  if (value === 'flex-end') return 'items-end'
  if (value === 'stretch') return 'items-stretch'
  return 'items-start'
}

function twJustifyContent(value: CanvasFrame['justifyContent']): string {
  if (value === 'center') return 'justify-center'
  if (value === 'flex-end') return 'justify-end'
  if (value === 'space-between') return 'justify-between'
  return 'justify-start'
}

export type ExportOptions = {
  colorTokens?: ColorToken[]
  radiusTokens?: ScaleToken[]
  allFrames?: CanvasFrame[]
}

export function exportFrameToReactTailwind(
  frame: CanvasFrame,
  elements: CanvasElement[],
  options: ExportOptions = {}
): string {
  const componentName = toPascalCase(frame.name)
  const isFlex = frame.layoutMode === 'flex-row' || frame.layoutMode === 'flex-col'
  const frameBg = resolveColorToken(frame.backgroundTokenId, frame.background, options.colorTokens)

  const frameClasses = [
    isFlex ? 'flex' : 'relative',
    frame.layoutMode === 'flex-row' ? 'flex-row' : frame.layoutMode === 'flex-col' ? 'flex-col' : '',
    isFlex ? twAlignItems(frame.alignItems) : '',
    isFlex ? twJustifyContent(frame.justifyContent) : '',
    isFlex ? twSpacing('gap', frame.gap ?? 16) : '',
    isFlex ? twSpacing('p', frame.padding ?? 24) : '',
    `w-[${frame.width}px]`,
    `min-h-[${frame.height}px]`,
    `bg-[${frameBg}]`,
    'overflow-hidden'
  ].filter(Boolean)

  const visibleElements = elements.filter((el) => el.frameId === frame.id && el.visible !== false)
  const linkedTargets = new Set(
    visibleElements.map((el) => el.linkFrameId).filter((id): id is string => Boolean(id))
  )

  const lines: string[] = []
  if (linkedTargets.size > 0) {
    lines.push(`type ${componentName}Props = {`)
    lines.push('  onNavigate?: (frameId: string) => void')
    lines.push('}')
    lines.push('')
    lines.push(`export function ${componentName}({ onNavigate }: ${componentName}Props) {`)
  } else {
    lines.push(`export function ${componentName}() {`)
  }

  lines.push('  return (')
  lines.push(`    <section className="${frameClasses.join(' ')}" aria-label="${escapeAttr(frame.name)}">`)

  for (const el of visibleElements) {
    const color = resolveColorToken(el.colorTokenId, el.color, options.colorTokens)
    const bg = resolveColorToken(el.fillTokenId, el.background, options.colorTokens)
    const radius = resolveScaleToken(el.radiusTokenId, el.borderRadius, options.radiusTokens)

    const classes: string[] = []
    if (!isFlex) {
      classes.push('absolute', `left-[${el.x}px]`, `top-[${el.y}px]`)
    }
    classes.push(`w-[${el.width}px]`, `h-[${el.height}px]`)

    if (el.type === 'text') {
      classes.push(`text-[${color}]`)
      if (el.fontSize) classes.push(`text-[${el.fontSize}px]`)
      if (el.fontWeight && FONT_WEIGHT_CLASS[el.fontWeight]) classes.push(FONT_WEIGHT_CLASS[el.fontWeight])
      if (el.textAlign === 'center') classes.push('text-center')
      else if (el.textAlign === 'right') classes.push('text-right')
    } else if (el.type === 'button') {
      classes.push(
        'inline-flex',
        'items-center',
        'justify-center',
        `text-[${color}]`,
        `bg-[${bg}]`,
        twRadius(radius ?? 8),
        el.fontSize ? `text-[${el.fontSize}px]` : 'text-[13px]',
        FONT_WEIGHT_CLASS[el.fontWeight ?? '600'] ?? 'font-semibold',
        'cursor-pointer'
      )
    } else if (el.type === 'rectangle') {
      classes.push(`bg-[${bg}]`)
      if (radius !== undefined) classes.push(twRadius(radius))
    } else if (el.type === 'image') {
      classes.push('overflow-hidden', twRadius(radius ?? 4))
    }

    if (el.borderWidth && el.borderWidth > 0) {
      classes.push(el.borderWidth === 1 ? 'border' : `border-[${el.borderWidth}px]`)
      classes.push(`border-[${el.borderColor ?? '#dcd9e4'}]`)
    }
    if (el.shadow && SHADOW_CLASS[el.shadow]) {
      classes.push(SHADOW_CLASS[el.shadow])
    }
    if (el.hoverEffect === 'lift') {
      classes.push('transition-all', 'duration-200', 'hover:-translate-y-0.5', 'hover:shadow-lg')
    } else if (el.hoverEffect === 'glow') {
      classes.push('transition-all', 'duration-200', 'hover:ring-2', 'hover:ring-[#6f5be8]/50')
    } else if (el.hoverEffect === 'fade') {
      classes.push('transition-opacity', 'duration-200', 'hover:opacity-80')
    }
    if (el.opacity !== undefined && el.opacity < 1) {
      classes.push(`opacity-[${Math.round(el.opacity * 100)}%]`)
    }

    const classStr = classes.filter(Boolean).join(' ')
    const clickAttr = el.linkFrameId ? ` onClick={() => onNavigate?.('${el.linkFrameId}')}` : ''

    if (el.type === 'button') {
      lines.push(`      <button type="button" className="${classStr}"${clickAttr}>`)
      lines.push(`        ${escapeJsxText(el.text)}`)
      lines.push('      </button>')
    } else if (el.type === 'text') {
      lines.push(`      <p className="${classStr}"${clickAttr}>${escapeJsxText(el.text)}</p>`)
    } else if (el.type === 'image') {
      const fitClass = el.imageFit === 'contain' ? 'object-contain' : 'object-cover'
      const src = el.imageUrl ? escapeAttr(el.imageUrl) : '/placeholder.png'
      lines.push(`      <img src="${src}" alt="${escapeAttr(el.name)}" className="${classStr} ${fitClass}"${clickAttr} />`)
    } else {
      lines.push(`      <div className="${classStr}"${clickAttr} />`)
    }
  }

  lines.push('    </section>')
  lines.push('  )')
  lines.push('}')
  lines.push('')
  return lines.join('\n')
}

export function generateTokensCss(
  colorTokens: ColorToken[],
  spacingTokens: ScaleToken[] = [],
  radiusTokens: ScaleToken[] = []
): string {
  const lines: string[] = ['@theme {']
  for (const token of colorTokens) {
    lines.push(`  --color-${toKebabCase(token.name)}: ${token.value};`)
  }
  for (const token of spacingTokens) {
    lines.push(`  --spacing-${toKebabCase(token.name)}: ${token.value}px;`)
  }
  for (const token of radiusTokens) {
    lines.push(`  --radius-${toKebabCase(token.name)}: ${token.value}px;`)
  }
  lines.push('}')
  lines.push('')
  return lines.join('\n')
}

export function exportFrameToNextJs(
  frame: CanvasFrame,
  elements: CanvasElement[],
  options: ExportOptions = {}
): string {
  const reactCode = exportFrameToReactTailwind(frame, elements, options)
  const needsClient = reactCode.includes('onClick=')
  return `${needsClient ? "'use client'\n\n" : ''}${reactCode}`
}

export function exportFrameToHtmlCss(
  frame: CanvasFrame,
  elements: CanvasElement[],
  options: ExportOptions = {}
): string {
  const isFlex = frame.layoutMode === 'flex-row' || frame.layoutMode === 'flex-col'
  const frameBg = resolveColorToken(frame.backgroundTokenId, frame.background, options.colorTokens)
  const visibleElements = elements.filter((el) => el.frameId === frame.id && el.visible !== false)

  const frameStyle = [
    isFlex ? 'display: flex;' : 'position: relative;',
    frame.layoutMode === 'flex-row' ? 'flex-direction: row;' : frame.layoutMode === 'flex-col' ? 'flex-direction: column;' : '',
    isFlex ? `gap: ${frame.gap ?? 16}px;` : '',
    isFlex ? `padding: ${frame.padding ?? 24}px;` : '',
    `width: ${frame.width}px;`,
    `min-height: ${frame.height}px;`,
    `background: ${frameBg};`,
    'overflow: hidden;'
  ].filter(Boolean).join(' ')

  const childLines = visibleElements.map((el) => {
    const color = resolveColorToken(el.colorTokenId, el.color, options.colorTokens)
    const bg = resolveColorToken(el.fillTokenId, el.background, options.colorTokens)
    const radius = resolveScaleToken(el.radiusTokenId, el.borderRadius, options.radiusTokens)
    const styleParts = [
      !isFlex ? `position: absolute; left: ${el.x}px; top: ${el.y}px;` : '',
      `width: ${el.width}px; height: ${el.height}px;`,
      el.type !== 'image' ? `color: ${color};` : '',
      el.type !== 'text' ? `background: ${bg};` : '',
      el.fontSize ? `font-size: ${el.fontSize}px;` : '',
      el.fontWeight ? `font-weight: ${el.fontWeight};` : '',
      radius !== undefined ? `border-radius: ${radius}px;` : '',
      el.opacity !== undefined && el.opacity < 1 ? `opacity: ${el.opacity};` : ''
    ].filter(Boolean).join(' ')

    if (el.type === 'button') {
      return `    <button type="button" style="${styleParts} border: 0; cursor: pointer;">${escapeJsxText(el.text)}</button>`
    }
    if (el.type === 'text') {
      return `    <p style="${styleParts} margin: 0;">${escapeJsxText(el.text)}</p>`
    }
    if (el.type === 'image') {
      const src = el.imageUrl ? escapeAttr(el.imageUrl) : './placeholder.png'
      return `    <img src="${src}" alt="${escapeAttr(el.name)}" style="${styleParts} object-fit: ${el.imageFit ?? 'cover'};" />`
    }
    return `    <div style="${styleParts}"></div>`
  })

  return [
    '<!doctype html>',
    '<html lang="en">',
    '<head>',
    '  <meta charset="utf-8" />',
    `  <title>${escapeJsxText(frame.name)}</title>`,
    '</head>',
    '<body style="margin: 0; font-family: system-ui, sans-serif;">',
    `  <section aria-label="${escapeAttr(frame.name)}" style="${frameStyle}">`,
    ...childLines,
    '  </section>',
    '</body>',
    '</html>',
    ''
  ].join('\n')
}

export type AstryxExportOptions = ExportOptions & {
  astryxTheme?: 'neutral' | 'matcha' | 'butter' | 'chocolate' | 'stone' | 'gothic' | 'y2k'
}

export function exportFrameToAstryxReact(
  frame: CanvasFrame,
  elements: CanvasElement[],
  options: AstryxExportOptions = {}
): string {
  const themeId = options.astryxTheme ?? 'neutral'
  const themeExport = `${themeId}Theme`
  const themePkg = `@astryxdesign/theme-${themeId}`
  const componentName = toPascalCase(frame.name)
  const frameElements = elements.filter((el) => el.frameId === frame.id && el.visible !== false)
  const isFlex = frame.layoutMode === 'flex-row' || frame.layoutMode === 'flex-col'

  const coreImports = new Set<string>()
  const lines = frameElements.map((el) => {
    const posStyle = isFlex
      ? `style={{ width: ${el.width}, minHeight: ${el.height} }}`
      : `style={{ position: 'absolute', left: ${el.x}, top: ${el.y}, width: ${el.width}, height: ${el.height} }}`

    const clickProp = el.linkFrameId ? ` onClick={() => onNavigate?.('${escapeAttr(el.linkFrameId)}')}` : ''
    const astryxName = el.astryxComponent

    if (astryxName === 'Badge') {
      coreImports.add('Badge')
      return `        <div ${posStyle}><Badge label="${escapeAttr(el.text || el.name)}" variant="${escapeAttr(el.astryxVariant ?? 'neutral')}" /></div>`
    }
    if (astryxName === 'Banner') {
      coreImports.add('Banner')
      return `        <div ${posStyle}><Banner title="${escapeAttr(el.text || el.name)}" /></div>`
    }
    if (astryxName === 'Card' || astryxName === 'ClickableCard') {
      coreImports.add('Card')
      return `        <Card ${posStyle}>${el.text ? escapeJsxText(el.text) : `{/* ${escapeJsxText(el.name)} */}`}</Card>`
    }
    if (astryxName === 'TextInput' || astryxName === 'SearchInput') {
      coreImports.add('TextInput')
      return `        <div ${posStyle}><TextInput label="${escapeAttr(el.name)}" placeholder="${escapeAttr(el.text)}" /></div>`
    }
    if (astryxName === 'Button' || el.type === 'button') {
      coreImports.add('Button')
      const variant = el.astryxVariant === 'secondary' ? 'secondary' : 'primary'
      return `        <div ${posStyle}><Button label="${escapeAttr(el.text || el.name)}" variant="${variant}"${clickProp} /></div>`
    }
    if (el.type === 'text') {
      coreImports.add('Text')
      return `        <div ${posStyle}><Text>${escapeJsxText(el.text)}</Text></div>`
    }
    if (el.type === 'image') {
      const src = el.imageUrl ? escapeAttr(el.imageUrl) : '/placeholder.png'
      return `        <img src="${src}" alt="${escapeAttr(el.name)}" ${posStyle} />`
    }
    coreImports.add('Card')
    return `        <Card ${posStyle} />`
  })

  const importStatements = [
    `// Install: npm install @astryxdesign/core ${themePkg} @stylexjs/stylex`,
    `// In your root CSS:`,
    `//   @import '${themePkg}/fonts.css';`,
    `//   @import '@astryxdesign/core/reset.css';`,
    `//   @import '@astryxdesign/core/astryx.css';`,
    `//   @import '${themePkg}/theme.css';`,
    `import { Theme } from '@astryxdesign/core/theme'`,
    `import { ${themeExport} } from '${themePkg}/built'`,
    ...Array.from(coreImports).sort().map((comp) => `import { ${comp} } from '@astryxdesign/core/${comp}'`)
  ]

  const containerStyle = isFlex
    ? `display: 'flex', flexDirection: '${frame.layoutMode === 'flex-row' ? 'row' : 'column'}', gap: ${frame.gap ?? 16}, padding: ${frame.padding ?? 24}, width: ${frame.width}, minHeight: ${frame.height}`
    : `position: 'relative', width: ${frame.width}, height: ${frame.height}`

  return [
    ...importStatements,
    '',
    `export function ${componentName}({ onNavigate }: { onNavigate?: (frameId: string) => void }) {`,
    '  return (',
    `    <Theme theme={${themeExport}}>`,
    `      <section aria-label="${escapeAttr(frame.name)}" style={{ ${containerStyle} }}>`,
    ...lines,
    '      </section>',
    '    </Theme>',
    '  )',
    '}',
    ''
  ].join('\n')
}

export function exportFrameToSvg(
  frame: CanvasFrame,
  elements: CanvasElement[],
  options: ExportOptions = {}
): string {
  const frameBg = resolveColorToken(frame.backgroundTokenId, frame.background, options.colorTokens)
  const frameElements = elements.filter((el) => el.frameId === frame.id && el.visible !== false)

  const body = frameElements.map((el) => {
    const color = resolveColorToken(el.colorTokenId, el.color, options.colorTokens)
    const fill = resolveColorToken(el.fillTokenId, el.background, options.colorTokens)
    const rx = resolveScaleToken(el.radiusTokenId, el.borderRadius, options.radiusTokens) ?? (el.type === 'button' ? 8 : 4)
    const opacity = el.opacity ?? 1
    const strokeAttr = el.borderWidth ? ` stroke="${escapeAttr(el.borderColor ?? '#3f3f46')}" stroke-width="${el.borderWidth}"` : ''

    if (el.type === 'text') {
      const fontSize = el.fontSize ?? 16
      const fontWeight = el.fontWeight ?? '400'
      const anchor = el.textAlign === 'center' ? 'middle' : el.textAlign === 'right' ? 'end' : 'start'
      const textX = el.textAlign === 'center' ? el.x + el.width / 2 : el.textAlign === 'right' ? el.x + el.width : el.x
      return `  <text x="${textX}" y="${el.y + fontSize}" fill="${escapeAttr(color)}" font-family="system-ui, -apple-system, sans-serif" font-size="${fontSize}" font-weight="${fontWeight}" text-anchor="${anchor}" opacity="${opacity}">${escapeJsxText(el.text)}</text>`
    }
    if (el.type === 'button') {
      const fontSize = el.fontSize ?? 13
      const fontWeight = el.fontWeight ?? '600'
      return [
        `  <g opacity="${opacity}">`,
        `    <rect x="${el.x}" y="${el.y}" width="${el.width}" height="${el.height}" rx="${rx}" fill="${escapeAttr(fill)}"${strokeAttr} />`,
        `    <text x="${el.x + el.width / 2}" y="${el.y + el.height / 2 + fontSize * 0.35}" fill="${escapeAttr(color)}" font-family="system-ui, -apple-system, sans-serif" font-size="${fontSize}" font-weight="${fontWeight}" text-anchor="middle">${escapeJsxText(el.text)}</text>`,
        '  </g>'
      ].join('\n')
    }
    return `  <rect x="${el.x}" y="${el.y}" width="${el.width}" height="${el.height}" rx="${rx}" fill="${escapeAttr(fill)}" opacity="${opacity}"${strokeAttr} />`
  })

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${frame.width}" height="${frame.height}" viewBox="0 0 ${frame.width} ${frame.height}">`,
    `  <rect width="100%" height="100%" fill="${escapeAttr(frameBg)}" />`,
    ...body,
    '</svg>',
    ''
  ].join('\n')
}

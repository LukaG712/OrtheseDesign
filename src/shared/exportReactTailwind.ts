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
  '700': 'font-bold',
  '800': 'font-extrabold',
  '900': 'font-black'
}

const SHADOW_CLASS: Record<string, string> = {
  none: '',
  sm: 'shadow-sm',
  md: 'shadow-md',
  lg: 'shadow-lg'
}

const SHADOW_CSS: Record<string, string> = {
  none: '',
  sm: '0 1px 3px rgba(24, 20, 40, 0.14)',
  md: '0 6px 16px rgba(24, 20, 40, 0.16)',
  lg: '0 14px 32px rgba(24, 20, 40, 0.22)'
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
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/{/g, '&#123;')
    .replace(/}/g, '&#125;')
}

function escapeJsxComment(text: string): string {
  return text.replace(/\*\//g, '* /')
}

function escapeAttr(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function toJsStringLiteral(value: string, quote: "'" | '"' = "'"): string {
  const json = JSON.stringify(value)
  const inner = json.slice(1, -1)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')
  if (quote === '"') return `"${inner}"`
  return `'${inner.replace(/\\"/g, '"').replace(/'/g, "\\'")}'`
}

function sanitizeCssValue(value: string, fallback: string): string {
  const trimmed = value.trim()
  if (!trimmed) return fallback
  if (/[;{}<>\r\n\0]/.test(trimmed) || /url\s*\(/i.test(trimmed) || /expression\s*\(/i.test(trimmed)) {
    return fallback
  }
  return trimmed
}

function toTailwindArbitraryValue(value: string, fallback: string): string {
  const safe = sanitizeCssValue(value, fallback)
  return safe.replace(/["'\]\\]/g, '').replace(/\s+/g, '_') || fallback
}

function sanitizeImageSrc(value: string | undefined, fallback: string): string {
  if (!value) return fallback
  const trimmed = value.trim()
  if (!trimmed) return fallback
  if (/^data:image\/(?:png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) return trimmed
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed
  if (trimmed.startsWith('./')) return trimmed
  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:' || parsed.protocol === 'frontwork-asset:') {
      return parsed.href
    }
  } catch {
    return fallback
  }
  return fallback
}

function twSpacing(prefix: string, px: number | undefined): string {
  if (px === undefined || !Number.isFinite(px)) return ''
  const rounded = Math.round(px)
  const mapped = SPACING_SCALE[rounded]
  return mapped !== undefined ? `${prefix}-${mapped}` : `${prefix}-[${rounded}px]`
}

function twRadius(px: number | undefined): string {
  if (px === undefined || !Number.isFinite(px)) return ''
  const rounded = Math.max(0, Math.round(px))
  return RADIUS_SCALE[rounded] ?? `rounded-[${rounded}px]`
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
  const frameBgRaw = resolveColorToken(frame.backgroundTokenId, frame.background, options.colorTokens)
  const frameBg = toTailwindArbitraryValue(frameBgRaw, '#ffffff')

  const frameClasses = [
    isFlex ? 'flex' : 'relative',
    frame.layoutMode === 'flex-row' ? 'flex-row flex-wrap' : frame.layoutMode === 'flex-col' ? 'flex-col' : '',
    isFlex ? twAlignItems(frame.alignItems) : '',
    isFlex ? twJustifyContent(frame.justifyContent) : '',
    isFlex ? twSpacing('gap', frame.gap ?? 16) : '',
    isFlex ? twSpacing('p', frame.padding ?? 24) : '',
    `w-[${Math.round(frame.width)}px]`,
    `min-h-[${Math.round(frame.height)}px]`,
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
    const color = toTailwindArbitraryValue(resolveColorToken(el.colorTokenId, el.color, options.colorTokens), '#292735')
    const bg = toTailwindArbitraryValue(resolveColorToken(el.fillTokenId, el.background, options.colorTokens), 'transparent')
    const radius = resolveScaleToken(el.radiusTokenId, el.borderRadius, options.radiusTokens)

    const classes: string[] = []
    if (!isFlex) {
      classes.push('absolute', `left-[${Math.round(el.x)}px]`, `top-[${Math.round(el.y)}px]`)
    }
    classes.push(`w-[${Math.round(el.width)}px]`, `h-[${Math.round(el.height)}px]`)

    if (el.type === 'text') {
      classes.push(`text-[${color}]`)
      if (el.fontSize) classes.push(`text-[${Math.round(el.fontSize)}px]`)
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
        el.fontSize ? `text-[${Math.round(el.fontSize)}px]` : 'text-[13px]',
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
      classes.push(el.borderWidth === 1 ? 'border' : `border-[${Math.round(el.borderWidth)}px]`)
      classes.push(`border-[${toTailwindArbitraryValue(el.borderColor ?? '#dcd9e4', '#dcd9e4')}]`)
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
    const clickAttr = el.linkFrameId ? ` onClick={() => onNavigate?.(${toJsStringLiteral(el.linkFrameId, "'")})}` : ''
    const inlineStyleParts: string[] = []
    if (el.fontFamily) inlineStyleParts.push(`fontFamily: ${toJsStringLiteral(sanitizeCssValue(el.fontFamily, 'inherit'))}`)
    if (el.type !== 'text' && el.gradient) {
      inlineStyleParts.push(`backgroundImage: ${toJsStringLiteral(sanitizeCssValue(el.gradient, 'none'))}`)
    }
    const styleAttr = inlineStyleParts.length > 0 ? ` style={{ ${inlineStyleParts.join(', ')} }}` : ''

    if (el.type === 'button') {
      lines.push(`      <button type="button" className="${classStr}"${styleAttr}${clickAttr}>`)
      lines.push(`        ${escapeJsxText(el.text)}`)
      lines.push('      </button>')
    } else if (el.type === 'text') {
      lines.push(`      <p className="${classStr}"${styleAttr}${clickAttr}>${escapeJsxText(el.text)}</p>`)
    } else if (el.type === 'image') {
      const fitClass = el.imageFit === 'contain' ? 'object-contain' : 'object-cover'
      const src = escapeAttr(sanitizeImageSrc(el.imageUrl, '/placeholder.png'))
      lines.push(`      <img src="${src}" alt="${escapeAttr(el.name)}" className="${classStr} ${fitClass}"${styleAttr}${clickAttr} />`)
    } else if (el.text.trim()) {
      lines.push(`      <div className="${classStr}"${styleAttr}${clickAttr}>${escapeJsxText(el.text)}</div>`)
    } else {
      lines.push(`      <div className="${classStr}"${styleAttr}${clickAttr} />`)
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
    lines.push(`  --color-${toKebabCase(token.name)}: ${sanitizeCssValue(token.value, '#000000')};`)
  }
  for (const token of spacingTokens) {
    lines.push(`  --spacing-${toKebabCase(token.name)}: ${Math.round(token.value)}px;`)
  }
  for (const token of radiusTokens) {
    lines.push(`  --radius-${toKebabCase(token.name)}: ${Math.round(token.value)}px;`)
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
  const frameBg = sanitizeCssValue(resolveColorToken(frame.backgroundTokenId, frame.background, options.colorTokens), '#ffffff')
  const visibleElements = elements.filter((el) => el.frameId === frame.id && el.visible !== false)

  const frameStyle = [
    'box-sizing: border-box;',
    isFlex ? 'display: flex;' : 'position: relative;',
    frame.layoutMode === 'flex-row' ? 'flex-direction: row; flex-wrap: wrap;' : frame.layoutMode === 'flex-col' ? 'flex-direction: column;' : '',
    isFlex && frame.alignItems ? `align-items: ${frame.alignItems};` : '',
    isFlex && frame.justifyContent ? `justify-content: ${frame.justifyContent};` : '',
    isFlex ? `gap: ${frame.gap ?? 16}px;` : '',
    isFlex ? `padding: ${frame.padding ?? 24}px;` : '',
    `width: ${Math.round(frame.width)}px;`,
    `min-height: ${Math.round(frame.height)}px;`,
    `background: ${frameBg};`,
    'overflow: hidden;'
  ].filter(Boolean).join(' ')

  const childLines = visibleElements.map((el) => {
    const color = sanitizeCssValue(resolveColorToken(el.colorTokenId, el.color, options.colorTokens), '#292735')
    const bg = sanitizeCssValue(resolveColorToken(el.fillTokenId, el.background, options.colorTokens), 'transparent')
    const radius = resolveScaleToken(el.radiusTokenId, el.borderRadius, options.radiusTokens)
    const gradient = el.gradient ? sanitizeCssValue(el.gradient, '') : ''
    const shadow = el.shadow && SHADOW_CSS[el.shadow] ? SHADOW_CSS[el.shadow] : ''
    const borderCss = el.borderWidth && el.borderWidth > 0
      ? `border: ${Math.round(el.borderWidth)}px solid ${sanitizeCssValue(el.borderColor ?? '#dcd9e4', '#dcd9e4')};`
      : ''

    const styleParts = [
      'box-sizing: border-box;',
      !isFlex ? `position: absolute; left: ${Math.round(el.x)}px; top: ${Math.round(el.y)}px;` : '',
      `width: ${Math.round(el.width)}px; height: ${Math.round(el.height)}px;`,
      el.type !== 'image' ? `color: ${color};` : '',
      el.type !== 'text' ? (gradient ? `background: ${gradient};` : `background: ${bg};`) : '',
      el.fontFamily ? `font-family: ${sanitizeCssValue(el.fontFamily, 'inherit')};` : '',
      el.fontSize ? `font-size: ${Math.round(el.fontSize)}px;` : '',
      el.fontWeight ? `font-weight: ${el.fontWeight};` : '',
      el.textAlign ? `text-align: ${el.textAlign};` : '',
      radius !== undefined ? `border-radius: ${Math.round(radius)}px;` : '',
      borderCss,
      shadow ? `box-shadow: ${shadow};` : '',
      el.opacity !== undefined && el.opacity < 1 ? `opacity: ${el.opacity};` : ''
    ].filter(Boolean).join(' ')

    if (el.type === 'button') {
      const btnBorder = el.borderWidth && el.borderWidth > 0 ? '' : ' border: 0;'
      return `    <button type="button" style="${escapeAttr(styleParts)}${btnBorder} cursor: pointer;">${escapeJsxText(el.text)}</button>`
    }
    if (el.type === 'text') {
      return `    <p style="${escapeAttr(styleParts)} margin: 0;">${escapeJsxText(el.text)}</p>`
    }
    if (el.type === 'image') {
      const src = escapeAttr(sanitizeImageSrc(el.imageUrl, './placeholder.png'))
      return `    <img src="${src}" alt="${escapeAttr(el.name)}" style="${escapeAttr(styleParts)} object-fit: ${el.imageFit === 'contain' ? 'contain' : 'cover'};" />`
    }
    return `    <div style="${escapeAttr(styleParts)}">${el.text ? escapeJsxText(el.text) : ''}</div>`
  })

  return [
    '<!doctype html>',
    '<html lang="en">',
    '<head>',
    '  <meta charset="utf-8" />',
    `  <title>${escapeJsxText(frame.name)}</title>`,
    '</head>',
    '<body style="margin: 0; font-family: system-ui, sans-serif;">',
    `  <section aria-label="${escapeAttr(frame.name)}" style="${escapeAttr(frameStyle)}">`,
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

const VALID_ASTRYX_THEME_IDS = new Set(['neutral', 'matcha', 'butter', 'chocolate', 'stone', 'gothic', 'y2k'])

export function exportFrameToAstryxReact(
  frame: CanvasFrame,
  elements: CanvasElement[],
  options: AstryxExportOptions = {}
): string {
  const themeId = options.astryxTheme && VALID_ASTRYX_THEME_IDS.has(options.astryxTheme) ? options.astryxTheme : 'neutral'
  const themeExport = `${themeId}Theme`
  const themePkg = `@astryxdesign/theme-${themeId}`
  const componentName = toPascalCase(frame.name)
  const frameElements = elements.filter((el) => el.frameId === frame.id && el.visible !== false)
  const isFlex = frame.layoutMode === 'flex-row' || frame.layoutMode === 'flex-col'

  const coreImports = new Map<string, Set<string>>()
  const addImport = (moduleName: string, symbolName: string) => {
    const existing = coreImports.get(moduleName) ?? new Set<string>()
    existing.add(symbolName)
    coreImports.set(moduleName, existing)
  }

  const lines = frameElements.map((el) => {
    const posStyle = isFlex
      ? `style={{ width: ${Math.round(el.width)}, minHeight: ${Math.round(el.height)} }}`
      : `style={{ position: 'absolute', left: ${Math.round(el.x)}, top: ${Math.round(el.y)}, width: ${Math.round(el.width)}, height: ${Math.round(el.height)} }}`

    const clickProp = el.linkFrameId ? ` onClick={() => onNavigate?.(${toJsStringLiteral(el.linkFrameId, "'")})}` : ''
    const astryxName = el.astryxComponent

    if (astryxName === 'Badge') {
      addImport('Badge', 'Badge')
      return `        <div ${posStyle}><Badge label={${toJsStringLiteral(el.text || el.name, '"')}} variant={${toJsStringLiteral(el.astryxVariant ?? 'neutral', '"')}} /></div>`
    }
    if (astryxName === 'Banner') {
      addImport('Banner', 'Banner')
      return `        <div ${posStyle}><Banner title={${toJsStringLiteral(el.text || el.name, '"')}} /></div>`
    }
    if (astryxName === 'Card' || astryxName === 'ClickableCard') {
      addImport('Card', 'Card')
      return `        <Card ${posStyle}>${el.text ? escapeJsxText(el.text) : `{/* ${escapeJsxComment(el.name)} */}`}</Card>`
    }
    if (astryxName === 'TextInput' || astryxName === 'SearchInput') {
      addImport('TextInput', 'TextInput')
      return `        <div ${posStyle}><TextInput label={${toJsStringLiteral(el.name, '"')}} placeholder={${toJsStringLiteral(el.text, '"')}} /></div>`
    }
    if (astryxName === 'Switch') {
      addImport('Switch', 'Switch')
      return `        <div ${posStyle}><Switch label={${toJsStringLiteral(el.text || el.name, '"')}} value onChange={() => undefined} /></div>`
    }
    if (astryxName === 'Avatar') {
      addImport('Avatar', 'Avatar')
      return `        <div ${posStyle}><Avatar name={${toJsStringLiteral(el.text || el.name, '"')}} /></div>`
    }
    if (astryxName === 'Tabs') {
      addImport('TabList', 'TabList')
      addImport('TabList', 'Tab')
      const items = (el.text || 'Overview, Activity, Settings').split(/[·,|/]+/).map((s) => s.trim()).filter(Boolean).slice(0, 4)
      const tabs = (items.length ? items : ['Overview', 'Details']).map((label, i) => `<Tab value="tab-${i}" label={${toJsStringLiteral(label, '"')}} />`).join('')
      return `        <div ${posStyle}><TabList value="tab-0" onChange={() => undefined}>${tabs}</TabList></div>`
    }
    if (astryxName === 'ButtonGroup') {
      addImport('ButtonGroup', 'ButtonGroup')
      addImport('Button', 'Button')
      const parts = (el.text || 'Cancel, Save').split(/[·,|/]+/).map((s) => s.trim()).filter(Boolean).slice(0, 3)
      const btns = (parts.length ? parts : ['Primary', 'Secondary']).map((label, i) => `<Button label={${toJsStringLiteral(label, '"')}} variant="${i === 0 ? 'primary' : 'secondary'}"${i === 0 ? clickProp : ''} />`).join('')
      return `        <div ${posStyle}><ButtonGroup label={${toJsStringLiteral(el.name, '"')}}>${btns}</ButtonGroup></div>`
    }
    if (astryxName === 'AlertDialog') {
      addImport('AlertDialog', 'AlertDialog')
      return `        <div ${posStyle}><AlertDialog isOpen isInline onOpenChange={() => undefined} title={${toJsStringLiteral(el.name, '"')}} description={${toJsStringLiteral(el.text || el.name, '"')}} actionLabel="Confirm" /></div>`
    }
    if (astryxName === 'Breadcrumbs') {
      addImport('Breadcrumbs', 'Breadcrumbs')
      addImport('Breadcrumbs', 'BreadcrumbItem')
      const crumbs = (el.text || 'Home, Workspace, Current').split(/[/>,|]+/).map((s) => s.trim()).filter(Boolean).slice(0, 4)
      const items = (crumbs.length ? crumbs : ['Home', 'Current']).map((label, i, arr) => `<BreadcrumbItem isCurrent={${i === arr.length - 1}}>${escapeJsxText(label)}</BreadcrumbItem>`).join('')
      return `        <div ${posStyle}><Breadcrumbs>${items}</Breadcrumbs></div>`
    }
    if (astryxName === 'TopNav') {
      addImport('TopNav', 'TopNav')
      addImport('TopNav', 'TopNavHeading')
      addImport('TopNav', 'TopNavItem')
      return `        <div ${posStyle}><TopNav heading={<TopNavHeading>${escapeJsxText(el.name)}</TopNavHeading>} startContent={<TopNavItem label={${toJsStringLiteral(el.text || 'Overview', '"')}} isSelected />} /></div>`
    }
    if (astryxName === 'Button' || el.type === 'button') {
      addImport('Button', 'Button')
      const variant = el.astryxVariant === 'secondary' ? 'secondary' : 'primary'
      return `        <div ${posStyle}><Button label="${escapeAttr(el.text || el.name)}" variant="${variant}"${clickProp} /></div>`
    }
    if (el.type === 'text' || astryxName === 'Text') {
      addImport('Text', 'Text')
      return `        <div ${posStyle}><Text>${escapeJsxText(el.text)}</Text></div>`
    }
    if (el.type === 'image') {
      const src = escapeAttr(sanitizeImageSrc(el.imageUrl, '/placeholder.png'))
      return `        <img src="${src}" alt="${escapeAttr(el.name)}" ${posStyle} />`
    }
    addImport('Card', 'Card')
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
    ...Array.from(coreImports.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([mod, syms]) => `import { ${Array.from(syms).sort().join(', ')} } from '@astryxdesign/core/${mod}'`)
  ]

  const containerStyle = isFlex
    ? `display: 'flex', flexDirection: '${frame.layoutMode === 'flex-row' ? 'row' : 'column'}', gap: ${frame.gap ?? 16}, padding: ${frame.padding ?? 24}, width: ${Math.round(frame.width)}, minHeight: ${Math.round(frame.height)}`
    : `position: 'relative', width: ${Math.round(frame.width)}, height: ${Math.round(frame.height)}`

  return [
    ...importStatements,
    '',
    `export function ${componentName}({ onNavigate }: { onNavigate?: (frameId: string) => void }) {`,
    '  return (',
    `    <Theme theme={${themeExport}}>`,
    `      <section aria-label=${toJsStringLiteral(frame.name, '"')} style={{ ${containerStyle} }}>`,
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
  const frameBg = sanitizeCssValue(resolveColorToken(frame.backgroundTokenId, frame.background, options.colorTokens), '#ffffff')
  const frameElements = elements.filter((el) => el.frameId === frame.id && el.visible !== false)

  // Compute coordinates in flex frames so SVG elements don't overlap at (0, 0).
  const coords = new Map<string, { x: number; y: number }>()
  if (frame.layoutMode === 'flex-row' || frame.layoutMode === 'flex-col') {
    const gap = frame.gap ?? 16
    const padding = frame.padding ?? 24
    let cursorX = padding
    let cursorY = padding
    let rowHeight = 0
    for (const el of frameElements) {
      if (frame.layoutMode === 'flex-row') {
        if (cursorX > padding && cursorX + el.width > frame.width - padding) {
          cursorX = padding
          cursorY += rowHeight + gap
          rowHeight = 0
        }
        coords.set(el.id, { x: cursorX, y: cursorY })
        cursorX += el.width + gap
        rowHeight = Math.max(rowHeight, el.height)
      } else {
        let alignedX = padding
        if (frame.alignItems === 'center') alignedX = Math.max(padding, Math.round((frame.width - el.width) / 2))
        else if (frame.alignItems === 'flex-end') alignedX = Math.max(padding, frame.width - padding - el.width)
        coords.set(el.id, { x: alignedX, y: cursorY })
        cursorY += el.height + gap
      }
    }
  } else {
    for (const el of frameElements) {
      coords.set(el.id, { x: el.x, y: el.y })
    }
  }

  const body = frameElements.map((el) => {
    const pos = coords.get(el.id) ?? { x: el.x, y: el.y }
    const color = sanitizeCssValue(resolveColorToken(el.colorTokenId, el.color, options.colorTokens), '#292735')
    const fill = sanitizeCssValue(resolveColorToken(el.fillTokenId, el.background, options.colorTokens), 'transparent')
    const rx = resolveScaleToken(el.radiusTokenId, el.borderRadius, options.radiusTokens) ?? (el.type === 'button' ? 8 : 4)
    const opacity = el.opacity ?? 1
    const strokeAttr = el.borderWidth ? ` stroke="${escapeAttr(sanitizeCssValue(el.borderColor ?? '#3f3f46', '#3f3f46'))}" stroke-width="${el.borderWidth}"` : ''

    if (el.type === 'text') {
      const fontSize = el.fontSize ?? 16
      const fontWeight = el.fontWeight ?? '400'
      const anchor = el.textAlign === 'center' ? 'middle' : el.textAlign === 'right' ? 'end' : 'start'
      const textX = el.textAlign === 'center' ? pos.x + el.width / 2 : el.textAlign === 'right' ? pos.x + el.width : pos.x
      return `  <text x="${textX}" y="${pos.y + fontSize}" fill="${escapeAttr(color)}" font-family="system-ui, -apple-system, sans-serif" font-size="${fontSize}" font-weight="${fontWeight}" text-anchor="${anchor}" opacity="${opacity}">${escapeJsxText(el.text)}</text>`
    }
    if (el.type === 'button') {
      const fontSize = el.fontSize ?? 13
      const fontWeight = el.fontWeight ?? '600'
      return [
        `  <g opacity="${opacity}">`,
        `    <rect x="${pos.x}" y="${pos.y}" width="${el.width}" height="${el.height}" rx="${rx}" fill="${escapeAttr(fill)}"${strokeAttr} />`,
        `    <text x="${pos.x + el.width / 2}" y="${pos.y + el.height / 2 + fontSize * 0.35}" fill="${escapeAttr(color)}" font-family="system-ui, -apple-system, sans-serif" font-size="${fontSize}" font-weight="${fontWeight}" text-anchor="middle">${escapeJsxText(el.text)}</text>`,
        '  </g>'
      ].join('\n')
    }
    if (el.type === 'image') {
      const src = sanitizeImageSrc(el.imageUrl, '')
      const preserve = el.imageFit === 'contain' ? 'xMidYMid meet' : 'xMidYMid slice'
      if (src) {
        return `  <image href="${escapeAttr(src)}" x="${pos.x}" y="${pos.y}" width="${el.width}" height="${el.height}" preserveAspectRatio="${preserve}" opacity="${opacity}" />`
      }
    }
    return `  <rect x="${pos.x}" y="${pos.y}" width="${el.width}" height="${el.height}" rx="${rx}" fill="${escapeAttr(fill)}" opacity="${opacity}"${strokeAttr} />`
  })

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${frame.width}" height="${frame.height}" viewBox="0 0 ${frame.width} ${frame.height}">`,
    `  <rect width="100%" height="100%" fill="${escapeAttr(frameBg)}" />`,
    ...body,
    '</svg>',
    ''
  ].join('\n')
}

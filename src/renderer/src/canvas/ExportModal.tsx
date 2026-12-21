import { useEffect, useMemo, useRef, useState } from 'react'
import { exportW3cDesignTokens } from '../../../shared/designTokensCodec'
import {
  exportFrameToAstryxReact,
  exportFrameToHtmlCss,
  exportFrameToNextJs,
  exportFrameToReactTailwind,
  exportFrameToSvg,
  generateTokensCss
} from '../../../shared/exportReactTailwind'
import type { AstryxThemeId, CanvasDocument, CanvasElement, CanvasFrame, ColorToken, ScaleToken } from '../../../shared/schema'

type ExportTab = 'react-tailwind' | 'astryx-react' | 'nextjs' | 'html-css' | 'svg-png' | 'tokens-css' | 'w3c-tokens' | 'orthese-design-json'

type ExportModalProps = {
  document: CanvasDocument
  frame: CanvasFrame
  elements: CanvasElement[]
  colorTokens?: ColorToken[]
  spacingTokens?: ScaleToken[]
  radiusTokens?: ScaleToken[]
  astryxTheme?: AstryxThemeId
  defaultFormat?: ExportTab
  onClose: () => void
}

export function ExportModal({
  document: canvasDocument,
  frame,
  elements,
  colorTokens = [],
  spacingTokens = [],
  radiusTokens = [],
  astryxTheme = 'neutral',
  defaultFormat = 'react-tailwind',
  onClose
}: ExportModalProps) {
  const [tab, setTab] = useState<ExportTab>(defaultFormat)
  const [copied, setCopied] = useState(false)
  const copyTimerRef = useRef<number | null>(null)

  useEffect(() => {
    setTab(defaultFormat)
  }, [defaultFormat])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      if (copyTimerRef.current) {
        window.clearTimeout(copyTimerRef.current)
        copyTimerRef.current = null
      }
    }
  }, [onClose])

  const svgMarkup = useMemo(
    () => exportFrameToSvg(frame, elements, { colorTokens, radiusTokens }),
    [frame, elements, colorTokens, radiusTokens]
  )

  const code = useMemo(() => {
    if (tab === 'react-tailwind') {
      return exportFrameToReactTailwind(frame, elements, { colorTokens, radiusTokens })
    }
    if (tab === 'astryx-react') {
      return exportFrameToAstryxReact(frame, elements, { colorTokens, radiusTokens, astryxTheme })
    }
    if (tab === 'nextjs') {
      return exportFrameToNextJs(frame, elements, { colorTokens, radiusTokens })
    }
    if (tab === 'html-css') {
      return exportFrameToHtmlCss(frame, elements, { colorTokens, radiusTokens })
    }
    if (tab === 'svg-png') {
      return svgMarkup
    }
    if (tab === 'tokens-css') {
      return generateTokensCss(colorTokens, spacingTokens, radiusTokens)
    }
    if (tab === 'w3c-tokens') {
      return exportW3cDesignTokens(colorTokens, spacingTokens, radiusTokens)
    }
    return JSON.stringify(canvasDocument, null, 2)
  }, [tab, frame, elements, colorTokens, spacingTokens, radiusTokens, astryxTheme, canvasDocument, svgMarkup])

  const safeBase = frame.name.replace(/[^a-zA-Z0-9]+/g, '') || 'Frame'
  const filename = tab === 'react-tailwind' || tab === 'astryx-react' || tab === 'nextjs'
    ? `${safeBase}.tsx`
    : tab === 'html-css'
      ? `${safeBase.toLowerCase()}.html`
      : tab === 'svg-png'
        ? `${safeBase.toLowerCase()}.svg`
        : tab === 'tokens-css'
          ? 'tokens.css'
          : tab === 'w3c-tokens'
            ? 'design.tokens.json'
            : `${canvasDocument.title.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'design'}.frontwork.json`

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current)
      copyTimerRef.current = window.setTimeout(() => {
        setCopied(false)
        copyTimerRef.current = null
      }, 1800)
    } catch {
      // Clipboard may be unavailable in restricted environments.
    }
  }

  function downloadFile() {
    const mime = tab === 'svg-png' ? 'image/svg+xml;charset=utf-8' : 'text/plain;charset=utf-8'
    const blob = new Blob([code], { type: mime })
    const url = URL.createObjectURL(blob)
    const link = window.document.createElement('a')
    link.href = url
    link.download = filename
    link.click()
    URL.revokeObjectURL(url)
  }

  function downloadPng() {
    const svgBlob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' })
    const url = URL.createObjectURL(svgBlob)
    const img = new Image()
    img.onload = () => {
      try {
        const scale = 2
        const canvas = window.document.createElement('canvas')
        canvas.width = frame.width * scale
        canvas.height = frame.height * scale
        const ctx = canvas.getContext('2d')
        if (ctx) {
          ctx.scale(scale, scale)
          ctx.drawImage(img, 0, 0)
          const pngUrl = canvas.toDataURL('image/png')
          const link = window.document.createElement('a')
          link.href = pngUrl
          link.download = `${safeBase.toLowerCase()}@2x.png`
          link.click()
        }
      } catch {
        // Ignore SecurityError when external images taint canvas
      } finally {
        URL.revokeObjectURL(url)
      }
    }
    img.onerror = () => URL.revokeObjectURL(url)
    img.src = url
  }

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Export design"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="export-modal">
        <header className="export-modal-header">
          <div>
            <h2>Export “{frame.name}”</h2>
            <p>Generate React + Tailwind, Astryx React, Next.js, HTML/CSS, SVG/PNG image, W3C tokens, or Orthese Design JSON (`.frontwork.json`).</p>
          </div>
          <button className="layer-mini-button" aria-label="Close export dialog" onClick={onClose}>×</button>
        </header>

        <div className="export-modal-tabs" role="tablist" aria-label="Export format">
          <button role="tab" aria-selected={tab === 'react-tailwind'} onClick={() => setTab('react-tailwind')}>React + Tailwind</button>
          <button role="tab" aria-selected={tab === 'astryx-react'} onClick={() => setTab('astryx-react')}>Astryx React</button>
          <button role="tab" aria-selected={tab === 'nextjs'} onClick={() => setTab('nextjs')}>Next.js</button>
          <button role="tab" aria-selected={tab === 'html-css'} onClick={() => setTab('html-css')}>HTML + CSS</button>
          <button role="tab" aria-selected={tab === 'svg-png'} onClick={() => setTab('svg-png')}>SVG / PNG</button>
          <button role="tab" aria-selected={tab === 'tokens-css'} onClick={() => setTab('tokens-css')}>CSS Tokens</button>
          <button role="tab" aria-selected={tab === 'w3c-tokens'} onClick={() => setTab('w3c-tokens')}>W3C Tokens</button>
          <button role="tab" aria-selected={tab === 'orthese-design-json'} onClick={() => setTab('orthese-design-json')}>Orthese Design JSON</button>
        </div>

        <pre className="export-code-preview"><code>{code}</code></pre>

        <footer className="export-modal-footer">
          <span className="export-filename">{filename}</span>
          <div className="export-modal-actions">
            <button className="secondary-button" style={{ marginTop: 0 }} onClick={() => void copyCode()}>{copied ? 'Copied!' : 'Copy code'}</button>
            {tab === 'svg-png' && (
              <button className="secondary-button" style={{ marginTop: 0 }} onClick={downloadPng}>Download PNG (2x)</button>
            )}
            <button className="primary-button" style={{ marginTop: 0 }} onClick={downloadFile}>Download {filename}</button>
          </div>
        </footer>
      </div>
    </div>
  )
}

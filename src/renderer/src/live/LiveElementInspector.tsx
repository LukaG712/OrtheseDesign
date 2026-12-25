import { useEffect, useRef, useState, type FormEvent } from 'react'
import type { AiRequestConfig } from '../../../shared/aiTypes'
import type { SelectedLiveElement, VisualPatchRequest } from '../../../shared/liveEditing'
import { getOrtheseDesignVitePluginSnippet } from '../../../shared/viteSourcePlugin'

type LiveElementInspectorProps = {
  element: SelectedLiveElement
  staging: boolean
  error?: string
  aiConfig?: AiRequestConfig
  onStagePatch: (request: VisualPatchRequest) => void
  onClearSelection: () => void
  onOpenSettings?: () => void
}

const PADDING_OPTIONS = ['', 'p-0', 'p-2', 'p-4', 'p-6', 'p-8']
const RADIUS_OPTIONS = ['', 'rounded-none', 'rounded-sm', 'rounded-md', 'rounded-lg', 'rounded-xl', 'rounded-full']

export function LiveElementInspector({
  element,
  staging,
  error,
  aiConfig,
  onStagePatch,
  onClearSelection,
  onOpenSettings
}: LiveElementInspectorProps) {
  const [textValue, setTextValue] = useState(element.textContent)
  const [bgHex, setBgHex] = useState('#6f5be8')
  const [useBgColor, setUseBgColor] = useState(false)
  const [textHex, setTextHex] = useState('#1a1924')
  const [useTextColor, setUseTextColor] = useState(false)
  const [paddingClass, setPaddingClass] = useState('')
  const [radiusClass, setRadiusClass] = useState('')
  const [extraClasses, setExtraClasses] = useState('')
  const [copiedPlugin, setCopiedPlugin] = useState(false)
  const copiedTimerRef = useRef<number | null>(null)
  const [snippet, setSnippet] = useState<{ startLine: number; lines: string[] } | null>(null)
  const [aiInstruction, setAiInstruction] = useState('')
  const [aiBusy, setAiBusy] = useState(false)
  const [aiError, setAiError] = useState('')

  useEffect(() => () => {
    if (copiedTimerRef.current) {
      window.clearTimeout(copiedTimerRef.current)
      copiedTimerRef.current = null
    }
  }, [])

  useEffect(() => {
    setTextValue(element.textContent)
    setUseBgColor(false)
    setUseTextColor(false)
    setPaddingClass('')
    setRadiusClass('')
    setExtraClasses('')
    setSnippet(null)

    if (element.source && window.frontwork?.liveCode?.readSnippet) {
      let active = true
      void window.frontwork.liveCode.readSnippet(element.source.filePath, element.source.line).then((res) => {
        if (active && res.ok) setSnippet({ startLine: res.startLine, lines: res.lines })
      }).catch(() => undefined)
      return () => { active = false }
    }
    return undefined
  }, [element])

  const textChanged = textValue !== element.textContent
  const hasStyleChanges = Boolean(
    useBgColor || useTextColor || paddingClass || radiusClass || extraClasses.trim()
  )
  const hasAnyPatchChanges = textChanged || hasStyleChanges

  function handleStage() {
    if (!element.source || !hasAnyPatchChanges) return
    const classChanges: string[] = []
    if (useBgColor) classChanges.push(`bg-[${bgHex}]`)
    if (useTextColor) classChanges.push(`text-[${textHex}]`)
    if (paddingClass) classChanges.push(paddingClass)
    if (radiusClass) classChanges.push(radiusClass)
    if (extraClasses.trim()) {
      classChanges.push(...extraClasses.trim().split(/\s+/).filter(Boolean))
    }

    onStagePatch({
      filePath: element.source.filePath,
      line: element.source.line,
      column: element.source.column,
      classChanges: classChanges.length > 0 ? classChanges : undefined,
      textContent: textChanged ? textValue : undefined
    })
  }

  async function copyPluginSnippet() {
    try {
      await navigator.clipboard.writeText(getOrtheseDesignVitePluginSnippet())
      setCopiedPlugin(true)
      if (copiedTimerRef.current) window.clearTimeout(copiedTimerRef.current)
      copiedTimerRef.current = window.setTimeout(() => {
        setCopiedPlugin(false)
        copiedTimerRef.current = null
      }, 1800)
    } catch {
      // Clipboard may be unavailable.
    }
  }

  async function handleAskAi(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!element.source || !aiInstruction.trim() || !aiConfig) return
    const aiBridge = window.frontwork?.ai
    if (!aiBridge) {
      setAiError('AI code edits require the Gosseye Design desktop app.')
      return
    }
    setAiBusy(true)
    setAiError('')
    try {
      const result = await aiBridge.proposeCodePatch(aiConfig, {
        filePath: element.source.filePath,
        line: element.source.line,
        column: element.source.column,
        tagName: element.tagName,
        className: element.className,
        textContent: element.textContent,
        snippet: snippet ? snippet.lines.join('\n') : undefined,
        instruction: aiInstruction.trim()
      })
      if (!result.ok) {
        setAiError(result.error)
      } else {
        const firstPatch = result.data.patches[0]
        if (!firstPatch) {
          setAiError('AI did not return a valid code patch.')
        } else {
          setAiInstruction('')
          onStagePatch({
            ...firstPatch,
            filePath: element.source.filePath,
            line: element.source.line,
            column: element.source.column
          })
        }
      }
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Failed to propose code edit.')
    } finally {
      setAiBusy(false)
    }
  }

  return (
    <aside className="canvas-panel canvas-inspector-panel live-element-inspector" aria-label="Live element properties">
      <div className="canvas-panel-heading">
        <span>Live Element</span>
        <button aria-label="Clear live element selection" onClick={onClearSelection} title="Clear selection">×</button>
      </div>

      <div className="canvas-inspector-fields">
        <div className="canvas-selection-label">
          <span className="canvas-property-icon">&lt;/&gt;</span>
          &lt;{element.tagName}&gt;
        </div>

        {element.source ? (
          <div className="instance-badge">
            <span title={`${element.source.filePath}:${element.source.line}:${element.source.column}`}>
              {element.source.filePath.split(/[\\/]/).pop()}:{element.source.line}
            </span>
          </div>
        ) : (
          <div className="diff-conflict-banner" role="status">
            No JSX source location found on this element. Enable the optional Vite source-tag plugin for exact React 19 mapping.
            <div style={{ marginTop: 6 }}>
              <button type="button" className="live-pill-button" onClick={() => void copyPluginSnippet()}>
                {copiedPlugin ? 'Copied Vite plugin!' : 'Copy Vite plugin snippet'}
              </button>
            </div>
          </div>
        )}

        {element.source && aiConfig && (
          <form className="live-ai-box" onSubmit={(event) => void handleAskAi(event)}>
            <span className="ai-prompt-badge">✦ Ask AI to edit this element</span>
            <input
              aria-label="Ask AI to edit live element"
              placeholder="e.g. Make it a rounded pill with soft shadow"
              value={aiInstruction}
              disabled={aiBusy || staging}
              onChange={(event) => setAiInstruction(event.target.value)}
            />
            <button
              type="submit"
              className="secondary-button"
              style={{ marginTop: 0 }}
              disabled={aiBusy || staging || !aiInstruction.trim()}
            >
              {aiBusy ? 'Proposing diff…' : 'Propose AI diff'}
            </button>
            {aiError && (
              <div className="ai-prompt-error" role="alert">
                <span>{aiError}</span>
                {onOpenSettings && (
                  <button type="button" className="icon-text-button" onClick={onOpenSettings}>AI Settings</button>
                )}
              </div>
            )}
          </form>
        )}

        <label className="canvas-field canvas-field-stack">
          <span>Text content</span>
          <input
            aria-label="Live element text"
            value={textValue}
            onChange={(event) => setTextValue(event.target.value)}
            disabled={!element.source}
          />
        </label>

        <div className="canvas-field-grid">
          <label className="canvas-field">
            <span>Padding</span>
            <select aria-label="Live element padding" value={paddingClass} onChange={(event) => setPaddingClass(event.target.value)} disabled={!element.source}>
              <option value="">Keep current</option>
              {PADDING_OPTIONS.filter(Boolean).map((cls) => <option value={cls} key={cls}>{cls}</option>)}
            </select>
          </label>
          <label className="canvas-field">
            <span>Radius</span>
            <select aria-label="Live element radius" value={radiusClass} onChange={(event) => setRadiusClass(event.target.value)} disabled={!element.source}>
              <option value="">Keep current</option>
              {RADIUS_OPTIONS.filter(Boolean).map((cls) => <option value={cls} key={cls}>{cls}</option>)}
            </select>
          </label>
        </div>

        <label className="canvas-field canvas-color-field">
          <span>
            <input type="checkbox" checked={useBgColor} onChange={(event) => setUseBgColor(event.target.checked)} disabled={!element.source} /> Fill (bg)
          </span>
          <input
            aria-label="Live element fill"
            type="color"
            value={bgHex}
            onChange={(event) => {
              setBgHex(event.target.value)
              setUseBgColor(true)
            }}
            disabled={!element.source}
          />
        </label>

        <label className="canvas-field canvas-color-field">
          <span>
            <input type="checkbox" checked={useTextColor} onChange={(event) => setUseTextColor(event.target.checked)} disabled={!element.source} /> Text color
          </span>
          <input
            aria-label="Live element text color"
            type="color"
            value={textHex}
            onChange={(event) => {
              setTextHex(event.target.value)
              setUseTextColor(true)
            }}
            disabled={!element.source}
          />
        </label>

        <label className="canvas-field canvas-field-stack">
          <span>Extra Tailwind classes</span>
          <input
            aria-label="Extra Tailwind classes"
            placeholder="e.g. shadow-lg font-bold"
            value={extraClasses}
            onChange={(event) => setExtraClasses(event.target.value)}
            disabled={!element.source}
          />
        </label>

        {error && <p className="website-preview-error" role="alert">{error}</p>}

        <button
          type="button"
          className="primary-button"
          style={{ marginTop: 4, justifyContent: 'center' }}
          disabled={!element.source || staging || !hasAnyPatchChanges}
          onClick={handleStage}
        >
          {staging ? 'Staging diff…' : 'Stage code edit'}
        </button>

        <div className="live-computed-meta">
          <strong>Current classes</strong>
          <code>{element.className || '(none)'}</code>
        </div>

        {snippet && (
          <div className="live-computed-meta">
            <strong>Source preview</strong>
            <pre className="mcp-config-block">
              {snippet.lines.map((text, idx) => {
                const lineNum = snippet.startLine + idx
                const isTarget = element.source?.line === lineNum
                return (
                  <div key={lineNum} className={isTarget ? 'diff-line-add' : ''}>
                    {String(lineNum).padStart(3, ' ')} | {text}
                  </div>
                )
              })}
            </pre>
          </div>
        )}
      </div>
    </aside>
  )
}

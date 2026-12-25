import { useEffect, useState } from 'react'
import type { AiCritiqueResult, AiCritiqueSuggestion } from '../../../shared/aiTypes'
import { auditCanvasFrame } from '../../../shared/accessibilityAudit'
import { ensureDisplayFontsLoaded, ORTHESE_DESIGN_DISPLAY_FONTS } from '../../../shared/fontCatalog'
import {
  defaultTypographyTokens,
  FRAME_PRESETS,
  isSafeCanvasCodeReferencePath,
  resolveColorToken,
  type AlignItems,
  type CanvasElement,
  type CanvasFrame,
  type ColorToken,
  type FontWeight,
  type HoverEffect,
  type ImageFit,
  type JustifyContent,
  type LayoutMode,
  type LibraryComponent,
  type ScaleToken,
  type ShadowSize,
  type TextAlign
} from '../../../shared/schema'

export type InspectorTab = 'design' | 'layout' | 'interact' | 'accessibility' | 'ai'

type InspectorPanelProps = {
  selectedElement?: CanvasElement
  selectedFrame?: CanvasFrame
  allFrames: CanvasFrame[]
  elements?: CanvasElement[]
  colorTokens?: ColorToken[]
  radiusTokens?: ScaleToken[]
  onUpdateElement: (id: string, changes: Partial<CanvasElement>) => void
  onUpdateFrame: (id: string, changes: Partial<CanvasFrame>) => void
  onDeleteSelection: () => void
  onDuplicateSelection: () => void
  onSaveComponent?: (component: Omit<LibraryComponent, 'id'>) => void
  critique?: AiCritiqueResult | null
  critiqueBusy?: boolean
  critiqueError?: string
  aiAvailable?: boolean
  onRunCritique?: () => void
  onApplySuggestion?: (suggestion: AiCritiqueSuggestion) => void
  onAutoPolishAll?: () => void
  onOpenAiPrompt?: () => void
  onOpenSettings?: () => void
  onSelectElement?: (id: string) => void
}

function updateDimension(value: string, update: (value: number) => void, allowZero = false, min?: number, max?: number) {
  const dimension = Number(value)
  if (Number.isFinite(dimension) && (allowZero ? dimension >= 0 : dimension > 0)) {
    let next = Math.round(dimension)
    if (min !== undefined) next = Math.max(min, next)
    if (max !== undefined) next = Math.min(max, next)
    update(next)
  }
}

function toSafeHexColor(value: string | undefined, fallback = '#000000'): string {
  if (!value) return fallback
  const trimmed = value.trim()
  if (/^#[0-9a-f]{6}$/i.test(trimmed)) return trimmed.toLowerCase()
  const short = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(trimmed)
  if (short) return `#${short[1]}${short[1]}${short[2]}${short[2]}${short[3]}${short[3]}`.toLowerCase()
  return fallback
}

function getElementIcon(type: CanvasElement['type']) {
  if (type === 'text') return 'T'
  if (type === 'button') return '▰'
  if (type === 'image') return '◪'
  return '□'
}

export function InspectorPanel({
  selectedElement,
  selectedFrame,
  allFrames,
  elements = [],
  colorTokens,
  radiusTokens,
  onUpdateElement,
  onUpdateFrame,
  onDeleteSelection,
  onDuplicateSelection,
  onSaveComponent,
  critique,
  critiqueBusy = false,
  critiqueError,
  aiAvailable = true,
  onRunCritique,
  onApplySuggestion,
  onAutoPolishAll,
  onOpenAiPrompt,
  onOpenSettings,
  onSelectElement
}: InspectorPanelProps) {
  const [activeTab, setActiveTab] = useState<InspectorTab>('design')
  const [sourceCheck, setSourceCheck] = useState<{ status: 'captured' | 'same' | 'changed' | 'error'; message: string; snippet?: string } | null>(null)
  const [sourceCheckBusy, setSourceCheckBusy] = useState(false)

  useEffect(() => setSourceCheck(null), [selectedElement?.id])
  useEffect(() => {
    if (!aiAvailable && activeTab === 'ai') setActiveTab('design')
  }, [activeTab, aiAvailable])

  async function checkCodeReference() {
    if (!selectedElement?.codeReference?.path.trim()) return
    const readSnippet = window.frontwork.liveCode?.readSnippet
    if (!readSnippet) {
      setSourceCheck({ status: 'error', message: 'Connect a local code project to check this reference.' })
      return
    }
    setSourceCheckBusy(true)
    try {
      const result = await readSnippet(selectedElement.codeReference.path, selectedElement.codeReference.line ?? 1)
      if (!result.ok) {
        setSourceCheck({ status: 'error', message: result.error })
        return
      }
      const snapshot = result.lines.join('\n')
      if (snapshot.length > 10_000) {
        setSourceCheck({ status: 'error', message: 'The source excerpt is too large to snapshot.' })
        return
      }
      const baseline = selectedElement.codeReference.sourceSnapshot
      if (baseline === undefined) {
        onUpdateElement(selectedElement.id, {
          codeReference: { ...selectedElement.codeReference, path: result.relativePath, sourceSnapshot: snapshot }
        })
        setSourceCheck({ status: 'captured', message: `Baseline saved for ${result.relativePath}.`, snippet: snapshot })
      } else {
        setSourceCheck({
          status: snapshot === baseline ? 'same' : 'changed',
          message: snapshot === baseline ? 'Source matches the saved baseline.' : 'Source differs from the saved baseline; review the excerpt before changing either side.',
          snippet: snapshot
        })
      }
    } catch (reason) {
      setSourceCheck({ status: 'error', message: reason instanceof Error ? reason.message : 'Could not read the source excerpt.' })
    } finally {
      setSourceCheckBusy(false)
    }
  }

  const resolvedElementColor = selectedElement
    ? resolveColorToken(selectedElement.colorTokenId, selectedElement.color, colorTokens)
    : '#292735'
  const resolvedElementFill = selectedElement
    ? resolveColorToken(selectedElement.fillTokenId, selectedElement.background, colorTokens)
    : '#ffffff'
  const resolvedFrameBg = selectedFrame
    ? resolveColorToken(selectedFrame.backgroundTokenId, selectedFrame.background, colorTokens)
    : '#ffffff'

  const patchableSuggestions = critique?.suggestions.filter((s) => s.targetElementId && s.patch) ?? []
  const accessibilityFindings = selectedFrame
    ? auditCanvasFrame(selectedFrame, elements, colorTokens)
    : []

  return (
    <aside className="canvas-panel canvas-inspector-panel" aria-label="Properties">
      <div className="canvas-panel-heading"><span>Inspector</span></div>

      <div className="inspector-tabs" role="tablist" aria-label="Inspector sections">
        {([
          { id: 'design', label: 'Design' },
          { id: 'layout', label: 'Layout' },
          { id: 'interact', label: 'Interact' },
          { id: 'accessibility', label: 'A11y' },
          { id: 'ai', label: 'AI ✦' }
        ] as const).filter((tab) => aiAvailable || tab.id !== 'ai').map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            className={`inspector-tab${activeTab === tab.id ? ' is-active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'ai' ? (
        <div className="canvas-inspector-fields">
          <div className="ai-inspector-hero">
            <strong>AI Design Critique</strong>
            <p>Audit contrast, hierarchy, and spacing on {selectedFrame ? `“${selectedFrame.name}”` : 'your active frame'} and apply fixes with animated agents.</p>
            <div className="ai-inspector-actions">
              <button
                type="button"
                className="primary-button ai-inspector-btn"
                disabled={critiqueBusy || !selectedFrame || !onRunCritique}
                onClick={onRunCritique}
              >
                {critiqueBusy ? 'Analyzing frame…' : '✦ Critique frame'}
              </button>
              {onOpenAiPrompt && (
                <button type="button" className="canvas-save-component" onClick={onOpenAiPrompt}>
                  Generate new frame (Ctrl+J)
                </button>
              )}
            </div>
          </div>

          {critiqueError && (
            <div className="ai-prompt-error" role="alert">
              <span>{critiqueError}</span>
              {onOpenSettings && (
                <button type="button" className="icon-text-button" onClick={onOpenSettings}>
                  Open AI Settings
                </button>
              )}
            </div>
          )}

          {critique && (
            <div className="ai-critique-results">
              <div className="ai-score-card">
                <span className="ai-score-ring">{critique.score}</span>
                <div>
                  <strong>Design score</strong>
                  <p>{critique.summary}</p>
                </div>
              </div>

              {patchableSuggestions.length > 0 && onAutoPolishAll && (
                <button
                  type="button"
                  className="ai-polish-all-btn"
                  onClick={onAutoPolishAll}
                >
                  ✦ Auto-Polish all ({patchableSuggestions.length})
                </button>
              )}

              <div className="ai-suggestion-list">
                {critique.suggestions.map((suggestion, index) => (
                  <article className="ai-suggestion-card" key={`${suggestion.title}-${index}`}>
                    <strong>{suggestion.title}</strong>
                    <p>{suggestion.detail}</p>
                    {suggestion.targetElementId && suggestion.patch && onApplySuggestion && (
                      <button
                        type="button"
                        className="library-add-button"
                        onClick={() => onApplySuggestion(suggestion)}
                      >
                        Apply fix
                      </button>
                    )}
                  </article>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : activeTab === 'accessibility' ? (
        <div className="canvas-inspector-fields">
          <div className="ai-inspector-hero">
            <strong>Canvas accessibility checks</strong>
            <p>Focused checks for basic text contrast and native button labels, not a WCAG certification.</p>
          </div>
          {selectedFrame ? (
            <>
              {accessibilityFindings.length > 0 ? (
                <div className="accessibility-finding-list" role="list" aria-label="Accessibility findings">
                  {accessibilityFindings.map((finding, index) => (
                    <article className="accessibility-finding" key={`${finding.elementId}-${finding.rule}-${index}`} role="listitem">
                      <strong>{finding.elementName}</strong>
                      <p>{finding.message}</p>
                      {onSelectElement && (
                        <button type="button" className="library-add-button" onClick={() => onSelectElement(finding.elementId)}>
                          Select {finding.elementName}
                        </button>
                      )}
                    </article>
                  ))}
                </div>
              ) : (
                <p className="canvas-inspector-hint">No findings in the checks this audit currently supports.</p>
              )}
              <p className="canvas-inspector-hint">
                Uses each element fill or the frame background for transparent fills. Basic prototype links support keyboard activation; component internals and website-preview semantics are not assessed.
              </p>
            </>
          ) : (
            <p className="canvas-inspector-hint">Select a frame or one of its layers to run these checks.</p>
          )}
        </div>
      ) : selectedElement ? (
        <div className="canvas-inspector-fields">
          <div className="canvas-selection-label">
            <span className="canvas-property-icon">{getElementIcon(selectedElement.type)}</span>
            {selectedElement.name}
          </div>

          {activeTab === 'design' && (
            <>
              {selectedElement.componentId && (
                <div className="instance-badge">
                  <span>Linked instance</span>
                  <button
                    type="button"
                    className="icon-text-button"
                    onClick={() => onUpdateElement(selectedElement.id, { componentId: undefined })}
                  >
                    Detach instance
                  </button>
                </div>
              )}

              <label className="canvas-field canvas-field-stack">
                <span>Layer name</span>
                <input
                  aria-label="Layer name"
                  value={selectedElement.name}
                  onChange={(event) => onUpdateElement(selectedElement.id, { name: event.target.value })}
                />
              </label>
              <label className="canvas-field canvas-field-stack">
                <span>Handoff note</span>
                <textarea
                  aria-label="Handoff note"
                  value={selectedElement.handoffNote ?? ''}
                  maxLength={500}
                  rows={3}
                  placeholder="Notes for implementation or review"
                  onChange={(event) => onUpdateElement(selectedElement.id, { handoffNote: event.target.value })}
                />
              </label>
              <fieldset className="canvas-fieldset">
                <legend>Code reference</legend>
                <label className="canvas-field canvas-field-stack">
                  <span>Relative file path</span>
                  <input
                    aria-label="Code reference path"
                    value={selectedElement.codeReference?.path ?? ''}
                    maxLength={300}
                    placeholder="src/components/Hero.tsx"
                    onChange={(event) => {
                      const path = event.target.value.trim()
                      if (path && !isSafeCanvasCodeReferencePath(path)) return
                      onUpdateElement(selectedElement.id, {
                        codeReference: path ? { ...(selectedElement.codeReference ?? { path: '' }), path, sourceSnapshot: undefined } : undefined
                      })
                      setSourceCheck(null)
                    }}
                  />
                  <small>Use a path inside the connected project; absolute paths and `..` traversal are not accepted.</small>
                </label>
                <div className="canvas-field-grid">
                  <label className="canvas-field">
                    <span>Symbol</span>
                    <input
                      aria-label="Code reference symbol"
                      value={selectedElement.codeReference?.symbol ?? ''}
                      maxLength={160}
                      placeholder="HeroSection"
                      onChange={(event) => {
                        const symbol = event.target.value
                        const current = selectedElement.codeReference
                        if (current) onUpdateElement(selectedElement.id, { codeReference: { ...current, symbol: symbol || undefined } })
                      }}
                    />
                  </label>
                  <label className="canvas-field">
                    <span>Line</span>
                    <input
                      aria-label="Code reference line"
                      type="number"
                      min={1}
                      max={1_000_000}
                      value={selectedElement.codeReference?.line ?? 1}
                      onChange={(event) => {
                        const line = Number(event.target.value)
                        const current = selectedElement.codeReference
                        if (current && Number.isInteger(line) && line >= 1 && line <= 1_000_000) {
                          onUpdateElement(selectedElement.id, { codeReference: { ...current, line, sourceSnapshot: undefined } })
                          setSourceCheck(null)
                        }
                      }}
                    />
                  </label>
                </div>
                <button type="button" className="secondary-button" disabled={!selectedElement.codeReference?.path.trim() || sourceCheckBusy} onClick={() => void checkCodeReference()}>
                  {sourceCheckBusy ? 'Checking source…' : selectedElement.codeReference?.sourceSnapshot === undefined ? 'Capture source baseline' : 'Check for source changes'}
                </button>
                {sourceCheck?.status === 'changed' && sourceCheck.snippet !== undefined && selectedElement.codeReference && (
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={() => {
                      onUpdateElement(selectedElement.id, { codeReference: { ...selectedElement.codeReference!, sourceSnapshot: sourceCheck.snippet } })
                      setSourceCheck({ status: 'captured', message: 'Source baseline updated.', snippet: sourceCheck.snippet })
                    }}
                  >
                    Accept current source as new baseline
                  </button>
                )}
                <p className="canvas-inspector-hint">Snapshots are saved in this project file. Avoid capturing secrets; this check never edits source files.</p>
                {sourceCheck && (
                  <div className={`code-reference-result is-${sourceCheck.status}`} role="status">
                    <span>{sourceCheck.message}</span>
                    {sourceCheck.snippet && <pre>{sourceCheck.snippet}</pre>}
                  </div>
                )}
              </fieldset>

              <div className="canvas-field-grid">
                <label className="canvas-field">
                  <span>Astryx component</span>
                  <select
                    aria-label="Astryx component"
                    value={selectedElement.astryxComponent ?? ''}
                    onChange={(event) => onUpdateElement(selectedElement.id, {
                      astryxComponent: event.target.value || undefined
                    })}
                  >
                    <option value="">Plain layer</option>
                    <option value="Button">Button</option>
                    <option value="ButtonGroup">ButtonGroup</option>
                    <option value="Badge">Badge</option>
                    <option value="Banner">Banner</option>
                    <option value="Card">Card</option>
                    <option value="AlertDialog">AlertDialog</option>
                    <option value="TextInput">TextInput</option>
                    <option value="Switch">Switch</option>
                    <option value="Avatar">Avatar</option>
                    <option value="Tabs">Tabs</option>
                    <option value="Breadcrumbs">Breadcrumbs</option>
                    <option value="TopNav">TopNav</option>
                    <option value="Text">Text</option>
                  </select>
                </label>
                {selectedElement.astryxComponent === 'Button' && (
                  <label className="canvas-field">
                    <span>Astryx variant</span>
                    <select
                      aria-label="Astryx variant"
                      value={selectedElement.astryxVariant ?? 'primary'}
                      onChange={(event) => onUpdateElement(selectedElement.id, { astryxVariant: event.target.value })}
                    >
                      <option value="primary">Primary</option>
                      <option value="secondary">Secondary</option>
                    </select>
                  </label>
                )}
              </div>

              {selectedElement.type !== 'image' && (
                <label className="canvas-field canvas-field-stack">
                  <span>Text</span>
                  <textarea
                    value={selectedElement.text}
                    onChange={(event) => onUpdateElement(selectedElement.id, { text: event.target.value })}
                    rows={3}
                  />
                </label>
              )}

              {selectedElement.type === 'image' && (
                <label className="canvas-field">
                  <span>Image fit</span>
                  <select
                    aria-label="Image fit"
                    value={selectedElement.imageFit ?? 'cover'}
                    onChange={(event) => onUpdateElement(selectedElement.id, { imageFit: event.target.value as ImageFit })}
                  >
                    <option value="cover">Cover</option>
                    <option value="contain">Contain</option>
                  </select>
                </label>
              )}

              {colorTokens && colorTokens.length > 0 && selectedElement.type !== 'image' && (
                <label className="canvas-field">
                  <span>{selectedElement.type === 'text' ? 'Apply color token to text' : 'Apply color token to fill'}</span>
                  <select
                    aria-label={selectedElement.type === 'text' ? 'Apply color token to text' : 'Apply color token to fill'}
                    value={selectedElement.type === 'text' ? (selectedElement.colorTokenId ?? '') : (selectedElement.fillTokenId ?? '')}
                    onChange={(event) => {
                      const token = colorTokens.find((item) => item.id === event.target.value)
                      if (selectedElement.type === 'text') {
                        onUpdateElement(selectedElement.id, token ? { color: token.value, colorTokenId: token.id } : { colorTokenId: undefined })
                      } else {
                        onUpdateElement(selectedElement.id, token ? { background: token.value, fillTokenId: token.id } : { fillTokenId: undefined })
                      }
                    }}
                  >
                    <option value="">Choose a token</option>
                    {colorTokens.map((token) => <option value={token.id} key={token.id}>{token.name}</option>)}
                  </select>
                </label>
              )}

              <div className="canvas-field-grid">
                <label className="canvas-field">
                  <span>Width</span>
                  <input
                    type="number"
                    min="1"
                    value={selectedElement.width}
                    onChange={(event) => updateDimension(event.target.value, (width) => onUpdateElement(selectedElement.id, { width }))}
                  />
                </label>
                <label className="canvas-field">
                  <span>Height</span>
                  <input
                    type="number"
                    min="1"
                    value={selectedElement.height}
                    onChange={(event) => updateDimension(event.target.value, (height) => onUpdateElement(selectedElement.id, { height }))}
                  />
                </label>
              </div>

              {(selectedElement.type === 'text' || selectedElement.type === 'button') && (
                <>
                  <label className="canvas-field">
                    <span>Typography token</span>
                    <select
                      aria-label="Typography token"
                      value={selectedElement.typographyTokenId ?? ''}
                      onChange={(event) => {
                        const token = defaultTypographyTokens.find((t) => t.id === event.target.value)
                        onUpdateElement(
                          selectedElement.id,
                          token ? { fontSize: token.fontSize, fontWeight: token.fontWeight, typographyTokenId: token.id } : { typographyTokenId: undefined }
                        )
                      }}
                    >
                      <option value="">Custom typography</option>
                      {defaultTypographyTokens.map((token) => (
                        <option value={token.id} key={token.id}>{token.name} ({token.fontSize}px / {token.fontWeight})</option>
                      ))}
                    </select>
                  </label>
                  <label className="canvas-field">
                    <span>Font family</span>
                    <select
                      aria-label="Font family"
                      value={selectedElement.fontFamily ?? ''}
                      onChange={(event) => {
                        const next = event.target.value || undefined
                        if (next) ensureDisplayFontsLoaded()
                        onUpdateElement(selectedElement.id, { fontFamily: next })
                      }}
                    >
                      <option value="">System UI (Default)</option>
                      {ORTHESE_DESIGN_DISPLAY_FONTS.map((font) => (
                        <option key={font.id} value={font.family}>{font.name} - {font.style}</option>
                      ))}
                    </select>
                  </label>
                  <div className="canvas-field-grid">
                    <label className="canvas-field">
                      <span>Font size</span>
                      <input
                        aria-label="Font size"
                        type="number"
                        min="8"
                        max="200"
                        value={selectedElement.fontSize ?? (selectedElement.type === 'button' ? 13 : 15)}
                        onChange={(event) => updateDimension(event.target.value, (fontSize) => onUpdateElement(selectedElement.id, { fontSize, typographyTokenId: undefined }), false, 8, 200)}
                      />
                    </label>
                    <label className="canvas-field">
                      <span>Weight</span>
                      <select
                        aria-label="Font weight"
                        value={selectedElement.fontWeight ?? (selectedElement.type === 'button' ? '600' : '400')}
                        onChange={(event) => onUpdateElement(selectedElement.id, { fontWeight: event.target.value as FontWeight, typographyTokenId: undefined })}
                      >
                        <option value="400">Regular</option>
                        <option value="500">Medium</option>
                        <option value="600">Semibold</option>
                        <option value="700">Bold</option>
                        <option value="800">ExtraBold</option>
                        <option value="900">Black</option>
                      </select>
                    </label>
                  </div>
                </>
              )}

              {selectedElement.type === 'text' && (
                <label className="canvas-field">
                  <span>Text align</span>
                  <select
                    aria-label="Text align"
                    value={selectedElement.textAlign ?? 'left'}
                    onChange={(event) => onUpdateElement(selectedElement.id, { textAlign: event.target.value as TextAlign })}
                  >
                    <option value="left">Left</option>
                    <option value="center">Center</option>
                    <option value="right">Right</option>
                  </select>
                </label>
              )}

              <div className="canvas-field-grid">
                <label className="canvas-field">
                  <span>Radius</span>
                  <input
                    aria-label="Border radius"
                    type="number"
                    min="0"
                    value={selectedElement.borderRadius ?? (selectedElement.type === 'button' ? 7 : 4)}
                    onChange={(event) => updateDimension(event.target.value, (borderRadius) => onUpdateElement(selectedElement.id, { borderRadius, radiusTokenId: undefined }), true)}
                  />
                </label>
                <label className="canvas-field">
                  <span>Shadow</span>
                  <select
                    aria-label="Shadow"
                    value={selectedElement.shadow ?? 'none'}
                    onChange={(event) => onUpdateElement(selectedElement.id, { shadow: event.target.value as ShadowSize })}
                  >
                    <option value="none">None</option>
                    <option value="sm">Small</option>
                    <option value="md">Medium</option>
                    <option value="lg">Large</option>
                  </select>
                </label>
              </div>

              {radiusTokens && radiusTokens.length > 0 && (
                <label className="canvas-field">
                  <span>Radius token</span>
                  <select
                    aria-label="Radius token"
                    value={selectedElement.radiusTokenId ?? ''}
                    onChange={(event) => {
                      const token = radiusTokens.find((item) => item.id === event.target.value)
                      onUpdateElement(selectedElement.id, token ? { borderRadius: token.value, radiusTokenId: token.id } : { radiusTokenId: undefined })
                    }}
                  >
                    <option value="">Custom radius</option>
                    {radiusTokens.map((token) => <option value={token.id} key={token.id}>{token.name} ({token.value}px)</option>)}
                  </select>
                </label>
              )}

              <label className="canvas-field">
                <span>Opacity ({Math.round((selectedElement.opacity ?? 1) * 100)}%)</span>
                <input
                  aria-label="Opacity"
                  type="range"
                  min="0"
                  max="100"
                  value={Math.round((selectedElement.opacity ?? 1) * 100)}
                  onChange={(event) => onUpdateElement(selectedElement.id, { opacity: Number(event.target.value) / 100 })}
                />
              </label>

              {selectedElement.type !== 'image' && (
                <label className="canvas-field canvas-color-field">
                  <span>Text color</span>
                  <input
                    type="color"
                    value={toSafeHexColor(resolvedElementColor, '#000000')}
                    onChange={(event) => onUpdateElement(selectedElement.id, { color: event.target.value, colorTokenId: undefined })}
                  />
                </label>
              )}

              {selectedElement.type !== 'text' && (
                <>
                  <label className="canvas-field canvas-color-field">
                    <span>Fill</span>
                    <input
                      type="color"
                      value={toSafeHexColor(resolvedElementFill === 'transparent' ? '#ffffff' : resolvedElementFill, '#ffffff')}
                      onChange={(event) => onUpdateElement(selectedElement.id, { background: event.target.value, fillTokenId: undefined, gradient: undefined })}
                    />
                  </label>
                  <label className="canvas-field">
                    <span>Gradient fill</span>
                    <select
                      aria-label="Gradient fill"
                      value={selectedElement.gradient ?? ''}
                      onChange={(event) => onUpdateElement(selectedElement.id, { gradient: event.target.value || undefined })}
                    >
                      <option value="">None (Solid)</option>
                      <option value="linear-gradient(135deg, #3b82f6 0%, #6366f1 100%)">Ocean Electric</option>
                      <option value="linear-gradient(135deg, #18181b 0%, #27272a 100%)">Obsidian Matte</option>
                      <option value="linear-gradient(135deg, #6f5be8 0%, #ec4899 100%)">Violet Sunset</option>
                      <option value="linear-gradient(135deg, #10b981 0%, #06b6d4 100%)">Emerald Cyan</option>
                      <option value="linear-gradient(135deg, #f59e0b 0%, #ef4444 100%)">Warm Amber</option>
                    </select>
                  </label>
                  <div className="canvas-field-grid">
                    <label className="canvas-field">
                      <span>Border (px)</span>
                      <input
                        aria-label="Border width"
                        type="number"
                        min="0"
                        max="40"
                        value={selectedElement.borderWidth ?? 0}
                        onChange={(event) => updateDimension(event.target.value, (borderWidth) => onUpdateElement(selectedElement.id, { borderWidth }), true, 0, 40)}
                      />
                    </label>
                    <label className="canvas-field canvas-color-field">
                      <span>Border</span>
                      <input
                        aria-label="Border color"
                        type="color"
                        value={toSafeHexColor(selectedElement.borderColor, '#3f3f46')}
                        onChange={(event) => onUpdateElement(selectedElement.id, { borderColor: event.target.value, borderWidth: selectedElement.borderWidth || 1 })}
                      />
                    </label>
                  </div>
                </>
              )}

              <button className="canvas-save-component" onClick={onDuplicateSelection}>Duplicate layer</button>

              {onSaveComponent && (
                <button
                  className="canvas-save-component"
                  onClick={() => onSaveComponent({
                    name: selectedElement.name,
                    type: selectedElement.type,
                    text: selectedElement.text,
                    width: selectedElement.width,
                    height: selectedElement.height,
                    color: resolvedElementColor,
                    background: resolvedElementFill,
                    fontFamily: selectedElement.fontFamily,
                    imageUrl: selectedElement.imageUrl,
                    imageFit: selectedElement.imageFit,
                    fontSize: selectedElement.fontSize,
                    fontWeight: selectedElement.fontWeight,
                    borderRadius: selectedElement.borderRadius,
                    astryxComponent: selectedElement.astryxComponent,
                    astryxVariant: selectedElement.astryxVariant,
                    studioComponent: selectedElement.studioComponent,
                    studioVariant: selectedElement.studioVariant,
                    externalLibrary: selectedElement.externalLibrary,
                    externalComponent: selectedElement.externalComponent,
                    externalVariant: selectedElement.externalVariant
                  })}
                >
                  Save as library component
                </button>
              )}

              <button className="canvas-delete-button" onClick={onDeleteSelection}>
                Delete layer <span aria-hidden="true">⌫</span>
              </button>
            </>
          )}

          {activeTab === 'layout' && (
            <>
              <div className="canvas-field-grid">
                <label className="canvas-field">
                  <span>X</span>
                  <input
                    type="number"
                    min="0"
                    value={selectedElement.x}
                    onChange={(event) => updateDimension(event.target.value, (x) => onUpdateElement(selectedElement.id, { x }), true)}
                  />
                </label>
                <label className="canvas-field">
                  <span>Y</span>
                  <input
                    type="number"
                    min="0"
                    value={selectedElement.y}
                    onChange={(event) => updateDimension(event.target.value, (y) => onUpdateElement(selectedElement.id, { y }), true)}
                  />
                </label>
              </div>
              <div className="canvas-field-grid">
                <label className="canvas-field">
                  <span>Width</span>
                  <input
                    type="number"
                    min="1"
                    value={selectedElement.width}
                    onChange={(event) => updateDimension(event.target.value, (width) => onUpdateElement(selectedElement.id, { width }))}
                  />
                </label>
                <label className="canvas-field">
                  <span>Height</span>
                  <input
                    type="number"
                    min="1"
                    value={selectedElement.height}
                    onChange={(event) => updateDimension(event.target.value, (height) => onUpdateElement(selectedElement.id, { height }))}
                  />
                </label>
              </div>
              <p className="canvas-inspector-hint">
                Hold Shift and click multiple layers on the canvas to access Align &amp; Distribute controls.
              </p>
            </>
          )}

          {activeTab === 'interact' && (
            <>
              <label className="canvas-field">
                <span>Hover interaction</span>
                <select
                  aria-label="Hover interaction"
                  value={selectedElement.hoverEffect ?? 'none'}
                  onChange={(event) => onUpdateElement(selectedElement.id, { hoverEffect: event.target.value as HoverEffect })}
                >
                  <option value="none">None</option>
                  <option value="lift">Lift on hover</option>
                  <option value="glow">Violet glow</option>
                  <option value="fade">Subtle fade</option>
                </select>
              </label>

              {allFrames.length > 1 ? (
                <label className="canvas-field">
                  <span>Prototype link (on click)</span>
                  <select
                    aria-label="Prototype link"
                    value={selectedElement.linkFrameId ?? ''}
                    onChange={(event) => onUpdateElement(selectedElement.id, { linkFrameId: event.target.value || undefined })}
                  >
                    <option value="">No link</option>
                    {allFrames.filter((f) => f.id !== selectedElement.frameId).map((frame) => (
                      <option value={frame.id} key={frame.id}>Navigate to {frame.name}</option>
                    ))}
                  </select>
                </label>
              ) : (
                <p className="canvas-inspector-hint">Add another frame to link this layer in Prototype Preview.</p>
              )}
            </>
          )}
        </div>
      ) : selectedFrame ? (
        <div className="canvas-inspector-fields">
          <div className="canvas-selection-label">
            <span className="canvas-property-icon">▱</span>{selectedFrame.name}
          </div>

          {activeTab === 'design' && (
            <>
              <label className="canvas-field canvas-field-stack">
                <span>Name</span>
                <input
                  value={selectedFrame.name}
                  onChange={(event) => onUpdateFrame(selectedFrame.id, { name: event.target.value })}
                />
              </label>
              <label className="canvas-field canvas-field-stack">
                <span>Handoff note</span>
                <textarea
                  aria-label="Handoff note"
                  value={selectedFrame.handoffNote ?? ''}
                  maxLength={500}
                  rows={3}
                  placeholder="Notes for implementation or review"
                  onChange={(event) => onUpdateFrame(selectedFrame.id, { handoffNote: event.target.value })}
                />
              </label>
              <label className="canvas-field">
                <span>Viewport preset</span>
                <select
                  aria-label="Viewport preset"
                  value=""
                  onChange={(event) => {
                    const preset = FRAME_PRESETS.find((item) => item.id === event.target.value)
                    if (preset) onUpdateFrame(selectedFrame.id, { width: preset.width, height: preset.height })
                  }}
                >
                  <option value="">Choose a preset</option>
                  {FRAME_PRESETS.map((preset) => (
                    <option value={preset.id} key={preset.id}>{preset.name} ({preset.width} × {preset.height})</option>
                  ))}
                </select>
              </label>
              <div className="canvas-field-grid">
                <label className="canvas-field">
                  <span>Width</span>
                  <input
                    type="number"
                    min="1"
                    value={selectedFrame.width}
                    onChange={(event) => updateDimension(event.target.value, (width) => onUpdateFrame(selectedFrame.id, { width }))}
                  />
                </label>
                <label className="canvas-field">
                  <span>Height</span>
                  <input
                    type="number"
                    min="1"
                    value={selectedFrame.height}
                    onChange={(event) => updateDimension(event.target.value, (height) => onUpdateFrame(selectedFrame.id, { height }))}
                  />
                </label>
              </div>
              <label className="canvas-field canvas-color-field">
                <span>Background</span>
                <input
                  type="color"
                  value={toSafeHexColor(resolvedFrameBg, '#ffffff')}
                  onChange={(event) => onUpdateFrame(selectedFrame.id, { background: event.target.value, backgroundTokenId: undefined })}
                />
              </label>
              {colorTokens && colorTokens.length > 0 && (
                <label className="canvas-field">
                  <span>Apply color token to frame</span>
                  <select
                    aria-label="Apply color token to frame"
                    value={selectedFrame.backgroundTokenId ?? ''}
                    onChange={(event) => {
                      const token = colorTokens.find((item) => item.id === event.target.value)
                      onUpdateFrame(selectedFrame.id, token ? { background: token.value, backgroundTokenId: token.id } : { backgroundTokenId: undefined })
                    }}
                  >
                    <option value="">Choose a token</option>
                    {colorTokens.map((token) => <option value={token.id} key={token.id}>{token.name}</option>)}
                  </select>
                </label>
              )}
              <button className="canvas-delete-button" onClick={onDeleteSelection} disabled={allFrames.length <= 1}>
                Delete frame <span aria-hidden="true">⌫</span>
              </button>
            </>
          )}

          {activeTab === 'layout' && (
            <>
              <label className="canvas-field">
                <span>Layout mode</span>
                <select
                  aria-label="Layout mode"
                  value={selectedFrame.layoutMode ?? 'free'}
                  onChange={(event) => onUpdateFrame(selectedFrame.id, { layoutMode: event.target.value as LayoutMode })}
                >
                  <option value="free">Freeform (Absolute)</option>
                  <option value="flex-col">Auto-layout (Vertical)</option>
                  <option value="flex-row">Auto-layout (Horizontal)</option>
                </select>
              </label>
              {selectedFrame.layoutMode && selectedFrame.layoutMode !== 'free' && (
                <>
                  <div className="canvas-field-grid">
                    <label className="canvas-field">
                      <span>Gap</span>
                      <input
                        aria-label="Layout gap"
                        type="number"
                        min="0"
                        value={selectedFrame.gap ?? 16}
                        onChange={(event) => updateDimension(event.target.value, (gap) => onUpdateFrame(selectedFrame.id, { gap }), true)}
                      />
                    </label>
                    <label className="canvas-field">
                      <span>Padding</span>
                      <input
                        aria-label="Layout padding"
                        type="number"
                        min="0"
                        value={selectedFrame.padding ?? 24}
                        onChange={(event) => updateDimension(event.target.value, (padding) => onUpdateFrame(selectedFrame.id, { padding }), true)}
                      />
                    </label>
                  </div>
                  <div className="canvas-field-grid">
                    <label className="canvas-field">
                      <span>Align</span>
                      <select
                        aria-label="Align items"
                        value={selectedFrame.alignItems ?? 'flex-start'}
                        onChange={(event) => onUpdateFrame(selectedFrame.id, { alignItems: event.target.value as AlignItems })}
                      >
                        <option value="flex-start">Start</option>
                        <option value="center">Center</option>
                        <option value="flex-end">End</option>
                        <option value="stretch">Stretch</option>
                      </select>
                    </label>
                    <label className="canvas-field">
                      <span>Justify</span>
                      <select
                        aria-label="Justify content"
                        value={selectedFrame.justifyContent ?? 'flex-start'}
                        onChange={(event) => onUpdateFrame(selectedFrame.id, { justifyContent: event.target.value as JustifyContent })}
                      >
                        <option value="flex-start">Start</option>
                        <option value="center">Center</option>
                        <option value="flex-end">End</option>
                        <option value="space-between">Space between</option>
                      </select>
                    </label>
                  </div>
                </>
              )}
            </>
          )}

          {activeTab === 'interact' && (
            <p className="canvas-inspector-hint">
              Select a button or layer inside this frame to configure hover animations and prototype click navigation.
            </p>
          )}
        </div>
      ) : (
        <p className="canvas-inspector-empty">Select a frame or layer to edit its properties.</p>
      )}
    </aside>
  )
}

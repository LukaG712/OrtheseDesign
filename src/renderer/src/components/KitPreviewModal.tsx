import { useEffect, useMemo, useState } from 'react'
import { ensureDisplayFontsLoaded } from '../../../shared/fontCatalog'
import type { OrtheseDesignKitPack } from '../../../shared/kitPack'
import { resolveStudioComponent } from '../../../shared/studioCatalog'
import { isExternalLibraryItem } from '../canvas/ExternalLibraryRenderer'
import { StudioElementRenderer } from '../canvas/StudioElementRenderer'

type KitPreviewModalProps = {
  pack: OrtheseDesignKitPack
  installed: boolean
  onInstall: () => void
  onClose: () => void
}

export function KitPreviewModal({ pack, installed, onInstall, onClose }: KitPreviewModalProps) {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('All')

  useEffect(() => {
    if (pack.components.some((c) => Boolean(c.fontFamily))) {
      ensureDisplayFontsLoaded()
    }
  }, [pack])

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  const categories = useMemo(() => {
    const set = new Set<string>()
    for (const c of pack.components) {
      if (c.category) set.add(c.category)
    }
    return ['All', ...Array.from(set)]
  }, [pack.components])

  const filteredComponents = useMemo(() => {
    const q = query.trim().toLowerCase()
    return pack.components.filter((c) => {
      if (category !== 'All' && (c.category ?? '') !== category) return false
      if (q && !`${c.name} ${c.type} ${c.text} ${c.category ?? ''}`.toLowerCase().includes(q)) return false
      return true
    })
  }, [pack.components, category, query])

  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}>
      <section
        className="kit-preview-modal"
        role="dialog"
        aria-modal="true"
        aria-label={`Preview ${pack.name}`}
        onClick={(event) => event.stopPropagation()}
      >
        <header className="kit-preview-header">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span className="kit-registry-dot" style={{ background: pack.accent ?? '#3b82f6' }} aria-hidden="true" />
              <h2 style={{ margin: 0, fontSize: 18 }}>{pack.name}</h2>
              <span className="kit-version-badge">v{pack.version}</span>
            </div>
            <p style={{ margin: '6px 0 0', fontSize: 12.5, color: 'var(--text-muted)' }}>{pack.description}</p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              type="button"
              className={installed ? 'secondary-button kit-install-btn' : 'primary-button kit-install-btn'}
              onClick={() => {
                onInstall()
                onClose()
              }}
            >
              {installed ? 'Installed ✓ (Reinstall)' : `Install kit (${pack.components.length})`}
            </button>
            <button type="button" className="secondary-button kit-install-btn" aria-label="Close kit preview" onClick={onClose}>
              ✕
            </button>
          </div>
        </header>

        {pack.tokens.length > 0 && (
          <div className="kit-preview-tokens">
            <span className="kit-preview-section-label">COLOR TOKENS ({pack.tokens.length})</span>
            <div className="kit-preview-token-strip">
              {pack.tokens.map((token) => (
                <div className="kit-preview-token-chip" key={token.name} title={`${token.name}: ${token.value}`}>
                  <span className="kit-preview-token-dot" style={{ backgroundColor: token.value }} />
                  <span>{token.name}</span>
                  <code>{token.value}</code>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="kit-preview-toolbar">
          <label className="page-search" style={{ flex: 1, maxWidth: 320 }}>
            <span aria-hidden="true">🔍</span>
            <input
              aria-label="Filter preview components"
              placeholder={`Search ${pack.components.length} components…`}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
          {categories.length > 1 && (
            <div className="category-pill-bar" style={{ margin: 0 }}>
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className="category-pill"
                  aria-pressed={category === cat}
                  onClick={() => setCategory(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="kit-preview-grid">
          {filteredComponents.map((component, idx) => {
            const isStudio = Boolean(resolveStudioComponent(component)) || isExternalLibraryItem(component) || Boolean(component.astryxComponent)
            return (
              <article className="library-component-card" key={`${component.name}-${idx}`}>
                <div className={`library-component-preview${isStudio ? ' has-studio-preview' : ''}`}>
                  {isStudio ? (
                    <StudioElementRenderer item={component} preview />
                  ) : (
                    <span
                      className={`library-sample sample-${component.type}`}
                      style={{
                        color: component.color,
                        backgroundColor: component.background,
                        width: Math.min(component.width, 230),
                        minHeight: Math.min(component.height, 74),
                        borderRadius: component.borderRadius,
                        fontSize: component.fontSize ? Math.min(component.fontSize, 15) : 12,
                        fontWeight: component.fontWeight,
                        fontFamily: component.fontFamily,
                        whiteSpace: 'pre-line',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        padding: component.type === 'rectangle' && component.text ? '8px 10px' : undefined,
                        lineHeight: 1.35
                      }}
                    >
                      {component.text || component.name}
                    </span>
                  )}
                </div>
                <div className="library-component-details">
                  <strong>{component.name}</strong>
                  <span>{component.category ? `${component.category} · ` : ''}{component.width} × {component.height}</span>
                </div>
              </article>
            )
          })}
        </div>
      </section>
    </div>
  )
}

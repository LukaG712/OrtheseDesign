import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from 'react'
import { Badge } from '@astryxdesign/core/Badge'
import { Button } from '@astryxdesign/core/Button'
import {
  type AiRequestConfig,
  type AiThemeResult
} from '../../shared/aiTypes'
import {
  ASTRYX_CATEGORIES,
  ASTRYX_COMPONENT_KIT,
  ASTRYX_PAGE_TEMPLATES,
  ASTRYX_THEMES,
  type AstryxPageTemplate
} from '../../shared/astryxCatalog'
import { parseW3cDesignTokens, type ImportedTokenSet } from '../../shared/designTokensCodec'
import {
  buildTransitionsDevAddCommand,
  ECOSYSTEM_CATEGORIES,
  ECOSYSTEM_LIBRARIES,
  isAllowedLibraryInstallCommand,
  TRANSITIONS_DEV_SLUGS,
  type EcosystemLibraryEntry
} from '../../shared/ecosystemLibraries'
import { ensureDisplayFontsLoaded } from '../../shared/fontCatalog'
import { buildKitPackFromLibrary, normalizeKitPack, type OrtheseDesignKitPack, type KitRegistryEntry } from '../../shared/kitPack'
import { normalizeCanvasDocument, type AstryxThemeId, type CanvasDocument } from '../../shared/schema'
import { createCanvasFromResearchHandoff, MAX_PROJECT_IMPORT_FILE_BYTES } from '../../shared/ortheseHandoff'
import { createCanvasFromOrtheseProject, type OrtheseDesignTokenSet } from '../../shared/ortheseProject'
import { resolveStudioComponent } from '../../shared/studioCatalog'
import { BUILTIN_UI_LIBRARY, LIBRARY_CATEGORIES } from '../../shared/uiLibraryCatalog'
import { isExternalLibraryItem } from './canvas/ExternalLibraryRenderer'
import { StudioElementRenderer } from './canvas/StudioElementRenderer'
import { KitPreviewModal } from './components/KitPreviewModal'
import type { ColorToken, LibraryComponent, Project, ScaleToken } from './workspace'

function readFileAsText(file: File): Promise<string> {
  if (typeof file.text === 'function') return file.text()
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('The selected file could not be read.'))
    reader.onerror = () => reject(reader.error ?? new Error('The selected file could not be read.'))
    reader.readAsText(file)
  })
}

type ProjectsViewProps = {
  projects: Project[]
  onCreate: () => void
  onOpen: (project: Project) => void
  onRename: (id: string, name: string) => void
  onDuplicate?: (project: Project) => void
  onImportProjectJson?: (name: string, doc: CanvasDocument, designTokens?: OrtheseDesignTokenSet) => void
  onDelete: (project: Project) => void
}

function ProjectRenameInput({
  project,
  onRename
}: {
  project: Project
  onRename: (id: string, name: string) => void
}) {
  const [draft, setDraft] = useState(project.name)

  useEffect(() => {
    setDraft(project.name)
  }, [project.name])

  function commit() {
    const nextName = draft.trim() || project.name
    setDraft(nextName)
    if (nextName !== project.name) onRename(project.id, nextName)
  }

  return (
    <label className="project-name-label">
      <span className="sr-only">Rename {project.name}</span>
      <input
        aria-label={`Rename ${project.name}`}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault()
            commit()
            event.currentTarget.blur()
          } else if (event.key === 'Escape') {
            event.preventDefault()
            setDraft(project.name)
            event.currentTarget.blur()
          }
        }}
      />
    </label>
  )
}

export function ProjectsView({ projects, onCreate, onOpen, onRename, onDuplicate, onImportProjectJson, onDelete }: ProjectsViewProps) {
  const [query, setQuery] = useState('')
  const [importError, setImportError] = useState('')
  const visibleProjects = useMemo(() => projects.filter((project) => project.name.toLowerCase().includes(query.trim().toLowerCase())), [projects, query])

  async function handleImportJson(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file || !onImportProjectJson) return
    try {
      const isHandoffFile = /\.orthese-handoff\.json$/i.test(file.name)
      const isOrtheseProjectFile = /\.orthese-project\.json$/i.test(file.name)
      if (file.size > MAX_PROJECT_IMPORT_FILE_BYTES) throw new Error('This import file is too large (maximum 25 MiB).')
      const text = await readFileAsText(file)
      const parsed: unknown = JSON.parse(text)
      const isOrtheseProject = Boolean(parsed && typeof parsed === 'object' && 'format' in parsed && parsed.format === 'orthese-project')
      if (isOrtheseProjectFile || isOrtheseProject) {
        const imported = createCanvasFromOrtheseProject(parsed)
        setImportError('')
        onImportProjectJson(imported.name, imported.document, imported.designTokens)
        return
      }
      const isOrtheseHandoff = Boolean(parsed && typeof parsed === 'object' && 'format' in parsed && parsed.format === 'orthese-handoff')
      if (isHandoffFile || isOrtheseHandoff) {
        const imported = createCanvasFromResearchHandoff(parsed)
        setImportError('')
        onImportProjectJson(imported.name, imported.document)
        return
      }
      const fallbackName = file.name.replace(/\.frontwork\.json$|\.json$/i, '') || 'Imported project'
      const normalized = normalizeCanvasDocument(parsed, fallbackName)
      setImportError('')
      onImportProjectJson(normalized.title || fallbackName, normalized)
    } catch (reason) {
      setImportError(reason instanceof Error ? reason.message : 'Could not import this file. Use a valid Gosseye project package, .frontwork.json project, or Research handoff.')
    }
  }

  return (
    <div className="page-content app-page">
      <header className="page-heading">
        <div><div className="eyebrow"><span className="eyebrow-line" /> YOUR WORK</div><h1>Projects</h1><p>Keep your designs together, clone starting points, or import portable Research and Library references.</p></div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {onImportProjectJson && (
            <label className="secondary-button" style={{ marginTop: 0, cursor: 'pointer' }}>
              Import project, Research, or Library file
              <input type="file" accept=".json,.frontwork.json,.orthese-project.json,.orthese-handoff.json" className="sr-only" onChange={(event) => void handleImportJson(event)} />
            </label>
          )}
          <button className="primary-button page-primary-button" style={{ marginTop: 0 }} onClick={onCreate}><span aria-hidden="true">＋</span> New project</button>
        </div>
      </header>
      {importError && <p className="website-preview-error" role="alert" style={{ marginBottom: 14 }}>{importError}</p>}
      <label className="page-search"><span aria-hidden="true">⌕</span><input aria-label="Search projects" placeholder="Search projects" value={query} onChange={(event) => setQuery(event.target.value)} /></label>
      {visibleProjects.length > 0 ? (
        <div className="project-grid">
          {visibleProjects.map((project) => (
            <article className="project-card" key={project.id}>
              <button className="project-preview" onClick={() => onOpen(project)} aria-label={`Preview project ${project.name}`}><span className="project-preview-frame"><i /><i /><i /></span><span className="project-preview-open">Open project ↗</span></button>
              <div className="project-card-details">
                <ProjectRenameInput project={project} onRename={onRename} />
                <div className="project-card-actions">
                  <span>Updated {new Date(project.updatedAt).toLocaleDateString()}</span>
                  <button aria-label={`Open ${project.name}`} onClick={() => onOpen(project)}>Open</button>
                  {onDuplicate && <button aria-label={`Duplicate ${project.name}`} onClick={() => onDuplicate(project)}>Duplicate</button>}
                  <button className="danger-text-button" aria-label={`Delete ${project.name}`} onClick={() => onDelete(project)}>Delete</button>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="empty-workspace"><div className="feature-illustration" aria-hidden="true"><span className="feature-illustration-inner">▤</span></div><h2>{query ? 'No matching projects' : 'Your projects start here'}</h2><p>{query ? 'Try another name or clear the search.' : 'Create a project to give your designs a home.'}</p>{!query && <button className="secondary-button" onClick={onCreate}>Create your first project</button>}</div>
      )}
    </div>
  )
}

type LibrariesViewProps = {
  components: LibraryComponent[]
  tokens: ColorToken[]
  spacingTokens?: ScaleToken[]
  radiusTokens?: ScaleToken[]
  activeAstryxTheme?: AstryxThemeId
  browserEdition?: boolean
  aiConfig?: AiRequestConfig
  onCreateComponent: (name: string) => void
  onDeleteComponent: (component: LibraryComponent) => void
  onInsertComponent: (component: LibraryComponent) => void
  onInsertTemplate?: (template: AstryxPageTemplate) => void
  onCreateToken: (name: string, value: string) => void
  onUpdateToken?: (id: string, value: string) => void
  onImportW3cTokens?: (tokens: ImportedTokenSet) => void
  onInstallKitPack?: (pack: OrtheseDesignKitPack) => void
  onApplyAiTheme?: (theme: AiThemeResult) => void
  onSelectAstryxTheme?: (themeId: AstryxThemeId) => void
  onImportAstryxThemeTokens?: (themeId: AstryxThemeId) => void
  onDeleteToken: (token: ColorToken) => void
  onOpenSettings?: () => void
}

export function LibrariesView({
  components,
  tokens,
  spacingTokens = [],
  radiusTokens = [],
  activeAstryxTheme = 'neutral',
  browserEdition = false,
  aiConfig,
  onCreateComponent,
  onDeleteComponent,
  onInsertComponent,
  onInsertTemplate,
  onCreateToken,
  onUpdateToken,
  onImportW3cTokens,
  onInstallKitPack,
  onApplyAiTheme,
  onSelectAstryxTheme,
  onImportAstryxThemeTokens,
  onDeleteToken,
  onOpenSettings
}: LibrariesViewProps) {
  const [activeTab, setActiveTab] = useState<'all' | 'ecosystem' | 'registry' | 'saved' | 'astryx' | 'uikit' | 'tokens'>('all')
  const [ecosystemCategory, setEcosystemCategory] = useState<string>('All')
  const [ecosystemQuery, setEcosystemQuery] = useState('')
  const [installingEcosystemId, setInstallingEcosystemId] = useState<string | null>(null)
  const [copiedCommandId, setCopiedCommandId] = useState<string | null>(null)
  const [selectedTransitionSlug, setSelectedTransitionSlug] = useState<string>(TRANSITIONS_DEV_SLUGS[0])
  const [savedQuery, setSavedQuery] = useState('')
  const [savedCategory, setSavedCategory] = useState('All')
  const [componentName, setComponentName] = useState('')
  const [tokenName, setTokenName] = useState('')
  const [tokenValue, setTokenValue] = useState('#6f5be8')
  const [importStatus, setImportStatus] = useState<string>('')
  const [selectedCategory, setSelectedCategory] = useState<string>('All')
  const [selectedAstryxCategory, setSelectedAstryxCategory] = useState<string>('All')
  const [themePrompt, setThemePrompt] = useState('')
  const [themeBusy, setThemeBusy] = useState(false)
  const [themeError, setThemeError] = useState('')
  const [generatedTheme, setGeneratedTheme] = useState<AiThemeResult | null>(null)
  const [registryKits, setRegistryKits] = useState<KitRegistryEntry[]>([])
  const [registryLoading, setRegistryLoading] = useState(false)
  const [registryMessage, setRegistryMessage] = useState('')
  const [installingKitId, setInstallingKitId] = useState<string | null>(null)
  const [previewingKitId, setPreviewingKitId] = useState<string | null>(null)
  const [previewPack, setPreviewPack] = useState<OrtheseDesignKitPack | null>(null)
  const [installedKitIds, setInstalledKitIds] = useState<Set<string>>(() => {
    try {
      const saved = window.localStorage.getItem('frontwork.installedKits.v1')
      return new Set(saved ? (JSON.parse(saved) as string[]) : [])
    } catch {
      return new Set()
    }
  })

  useEffect(() => {
    const kitsBridge = window.frontwork?.kits
    if (!kitsBridge) return
    let active = true
    setRegistryLoading(true)
    void kitsBridge.fetchRegistry().then((result) => {
      if (!active) return
      if (result.ok && Array.isArray(result.kits)) {
        setRegistryKits(result.kits as KitRegistryEntry[])
      } else if (result.error) {
        setRegistryMessage(result.error)
      }
    }).catch(() => undefined).finally(() => {
      if (active) setRegistryLoading(false)
    })
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (components.some((c) => Boolean(c.fontFamily))) {
      ensureDisplayFontsLoaded()
    }
  }, [components])

  const savedCategories = useMemo(() => {
    const cats = new Set<string>()
    for (const c of components) {
      cats.add(c.category || 'Custom')
    }
    return ['All', ...Array.from(cats)]
  }, [components])

  useEffect(() => {
    if (!savedCategories.includes(savedCategory)) {
      setSavedCategory('All')
    }
  }, [savedCategories, savedCategory])

  const filteredSavedComponents = useMemo(() => {
    const q = savedQuery.trim().toLowerCase()
    return components.filter((c) => {
      if (savedCategory !== 'All' && (c.category || 'Custom') !== savedCategory) return false
      if (q && !`${c.name} ${c.type} ${c.category ?? ''} ${c.text}`.toLowerCase().includes(q)) return false
      return true
    })
  }, [components, savedCategory, savedQuery])

  function markKitInstalled(kitId: string) {
    setInstalledKitIds((current) => {
      const next = new Set(current)
      next.add(kitId)
      try {
        window.localStorage.setItem('frontwork.installedKits.v1', JSON.stringify(Array.from(next)))
      } catch {
        // Ignore storage errors
      }
      return next
    })
  }

  const filteredAstryxKit = useMemo(
    () => selectedAstryxCategory === 'All'
      ? ASTRYX_COMPONENT_KIT
      : ASTRYX_COMPONENT_KIT.filter((item) => item.category === selectedAstryxCategory),
    [selectedAstryxCategory]
  )

  const filteredUiKit = useMemo(
    () => selectedCategory === 'All'
      ? BUILTIN_UI_LIBRARY
      : BUILTIN_UI_LIBRARY.filter((item) => item.category === selectedCategory),
    [selectedCategory]
  )

  function createComponent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const name = componentName.trim()
    if (!name) return
    onCreateComponent(name)
    setComponentName('')
  }

  function createToken(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const name = tokenName.trim()
    if (!name) return
    onCreateToken(name, tokenValue)
    setTokenName('')
  }

  async function handleGenerateTheme(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const prompt = themePrompt.trim()
    if (!prompt || !aiConfig) return
    const aiBridge = window.frontwork?.ai
    if (!aiBridge) {
      setThemeError('AI theme generation requires the Gosseye Design desktop app.')
      return
    }
    setThemeBusy(true)
    setThemeError('')
    try {
      const result = await aiBridge.generateTheme(aiConfig, prompt)
      if (!result.ok) {
        setThemeError(result.error)
      } else {
        setGeneratedTheme(result.data)
      }
    } catch (error) {
      setThemeError(error instanceof Error ? error.message : 'Failed to generate theme.')
    } finally {
      setThemeBusy(false)
    }
  }

  async function handleTokenFileImport(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file || !onImportW3cTokens) return
    try {
      if (file.size > 5 * 1024 * 1024) {
        throw new Error('This tokens file is too large (maximum 5 MiB).')
      }
      const text = await readFileAsText(file)
      const parsed = parseW3cDesignTokens(text)
      if (!parsed.ok) {
        setImportStatus(parsed.error)
        return
      }
      onImportW3cTokens(parsed.tokens)
      const count = parsed.tokens.colorTokens.length + parsed.tokens.spacingTokens.length + parsed.tokens.radiusTokens.length
      setImportStatus(`Imported ${count} token${count === 1 ? '' : 's'} from ${file.name}.`)
    } catch (error) {
      setImportStatus(error instanceof Error ? error.message : 'Could not import W3C tokens file.')
    }
  }

  async function handleKitFileImport(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file || !onInstallKitPack) return
    try {
      if (file.size > 5 * 1024 * 1024) {
        throw new Error('This UI kit file is too large (maximum 5 MiB).')
      }
      const text = await readFileAsText(file)
      const pack = normalizeKitPack(JSON.parse(text))
      onInstallKitPack(pack)
      markKitInstalled(pack.id)
      setImportStatus(`Installed UI kit "${pack.name}" (${pack.components.length} components, ${pack.tokens.length} color tokens).`)
    } catch (error) {
      setImportStatus(error instanceof Error ? error.message : 'Could not import .frontwork-kit.json file.')
    }
  }

  function handleExportMyKit() {
    const pack = buildKitPackFromLibrary('My Gosseye Design Kit', components, tokens)
    const blob = new Blob([JSON.stringify(pack, null, 2)], { type: 'application/json;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = window.document.createElement('a')
    link.href = url
    link.download = `${pack.id}.frontwork-kit.json`
    link.click()
    URL.revokeObjectURL(url)
    setImportStatus(`Exported ${pack.id}.frontwork-kit.json (${pack.components.length} components, ${pack.tokens.length} tokens).`)
  }

  async function handleLoadKitRegistry() {
    const kitsBridge = window.frontwork?.kits
    if (!kitsBridge) {
      setRegistryMessage('Live GitHub Kit Registry is available in the Gosseye Design desktop app (or import a .frontwork-kit.json file locally).')
      return
    }
    setRegistryLoading(true)
    setRegistryMessage('')
    try {
      const result = await kitsBridge.fetchRegistry()
      if (!result.ok) {
        setRegistryMessage(result.error ?? 'Could not load GitHub Kit Registry.')
        return
      }
      const entries = (result.kits ?? []) as KitRegistryEntry[]
      setRegistryKits(entries)
      if (entries.length === 0) setRegistryMessage('No kits found in registry yet.')
    } catch {
      setRegistryMessage('Network error while loading GitHub Kit Registry.')
    } finally {
      setRegistryLoading(false)
    }
  }

  async function handleInstallRegistryKit(entry: KitRegistryEntry) {
    const kitsBridge = window.frontwork?.kits
    if (!kitsBridge || !onInstallKitPack) return
    setInstallingKitId(entry.id)
    setRegistryMessage('')
    try {
      const result = await kitsBridge.fetchPack(entry.url)
      if (!result.ok || !result.pack) {
        setRegistryMessage(result.error ?? `Failed to download ${entry.name}.`)
        return
      }
      const pack = normalizeKitPack(result.pack)
      onInstallKitPack(pack)
      markKitInstalled(pack.id)
      setImportStatus(`Installed "${pack.name}" v${pack.version} (${pack.components.length} components, ${pack.tokens.length} tokens).`)
    } catch (error) {
      setRegistryMessage(error instanceof Error ? error.message : `Failed to install ${entry.name}.`)
    } finally {
      setInstallingKitId(null)
    }
  }

  async function handlePreviewRegistryKit(entry: KitRegistryEntry) {
    const kitsBridge = window.frontwork?.kits
    if (!kitsBridge) return
    setPreviewingKitId(entry.id)
    setRegistryMessage('')
    try {
      const result = await kitsBridge.fetchPack(entry.url)
      if (!result.ok || !result.pack) {
        setRegistryMessage(result.error ?? `Could not preview ${entry.name}.`)
        return
      }
      setPreviewPack(normalizeKitPack(result.pack))
    } catch (error) {
      setRegistryMessage(error instanceof Error ? error.message : `Could not preview ${entry.name}.`)
    } finally {
      setPreviewingKitId(null)
    }
  }

  const filteredEcosystemLibraries = useMemo(() => {
    const q = ecosystemQuery.trim().toLowerCase()
    return ECOSYSTEM_LIBRARIES.filter((entry) => {
      if (ecosystemCategory !== 'All' && entry.category !== ecosystemCategory) return false
      if (q && !`${entry.name} ${entry.tagline} ${entry.category} ${entry.reuseBadge} ${entry.installCommand}`.toLowerCase().includes(q)) {
        return false
      }
      return true
    })
  }, [ecosystemCategory, ecosystemQuery])

  async function handleCopyLibraryCommand(entry: EcosystemLibraryEntry, command = entry.installCommand) {
    try {
      await navigator.clipboard.writeText(command)
      setCopiedCommandId(entry.id)
      window.setTimeout(() => setCopiedCommandId((cur) => (cur === entry.id ? null : cur)), 1800)
    } catch {
      setImportStatus(`Install command for ${entry.name}: ${command}`)
    }
  }

  async function handleRunLibraryInstall(entry: EcosystemLibraryEntry, command = entry.installCommand) {
    const installFn = window.frontwork?.kits?.installInProject
    if (!installFn) {
      await handleCopyLibraryCommand(entry, command)
      setImportStatus(`Copied install command for ${entry.name}: ${command}`)
      return
    }
    setInstallingEcosystemId(entry.id)
    setImportStatus(`Running "${command}" in your React project…`)
    try {
      const result = await installFn(command)
      if (result.ok) {
        setImportStatus(`Installed ${entry.name} in ${result.projectName ?? 'your project'}.`)
      } else {
        setImportStatus(result.error ?? `Could not run install command for ${entry.name}.`)
      }
    } catch (error) {
      setImportStatus(error instanceof Error ? error.message : `Failed to install ${entry.name}.`)
    } finally {
      setInstallingEcosystemId(null)
    }
  }

  function handleOpenLibraryDocs(url: string) {
    const openDocs = window.frontwork?.kits?.openDocs
    if (openDocs) {
      void openDocs(url)
      return
    }
    window.open(url, '_blank', 'noopener,noreferrer')
  }

  const showEcosystem = activeTab === 'all' || activeTab === 'ecosystem'
  const showRegistry = activeTab === 'all' || activeTab === 'registry'
  const showSaved = activeTab === 'all' || activeTab === 'saved'
  const showAstryx = activeTab === 'all' || activeTab === 'astryx'
  const showUiKit = activeTab === 'all' || activeTab === 'uikit'
  const showTokens = activeTab === 'all' || activeTab === 'tokens'

  return (
    <div className="page-content app-page">
      <header className="page-heading">
        <div>
          <div className="eyebrow"><span className="eyebrow-line" /> REUSABLE DESIGN</div>
          <h1>Libraries</h1>
          <p>Reuse genuine upstream React UI libraries directly from npm, submodules &amp; shadcn registries - zero hand-remade clones.</p>
        </div>
        <div className="libraries-header-actions">
          {onInstallKitPack && (
            <label className="primary-button libraries-action-btn">
              Import kit
              <input type="file" accept=".json,.frontwork-kit.json" className="sr-only" onChange={(event) => void handleKitFileImport(event)} />
            </label>
          )}
          <button type="button" className="secondary-button libraries-action-btn" onClick={handleExportMyKit}>
            Export kit
          </button>
          {onImportW3cTokens && (
            <label className="secondary-button libraries-action-btn">
              Import W3C .tokens.json
              <input type="file" accept=".json,.tokens.json" className="sr-only" onChange={(event) => void handleTokenFileImport(event)} />
            </label>
          )}
        </div>
      </header>

      <nav className="libraries-tab-bar" role="tablist" aria-label="Library sections">
        {[
          { id: 'all', label: 'All Libraries' },
          { id: 'ecosystem', label: 'Upstream Libraries', count: ECOSYSTEM_LIBRARIES.length },
          { id: 'registry', label: 'Kit Registry', count: registryKits.length || undefined },
          { id: 'saved', label: 'My Library', count: components.length },
          { id: 'astryx', label: 'Meta Astryx' },
          { id: 'uikit', label: 'Gosseye Design UI Kit' },
          { id: 'tokens', label: browserEdition ? 'Tokens' : 'Tokens & AI', count: tokens.length }
        ].filter((tab) => !browserEdition || tab.id !== 'registry').map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            className={`libraries-tab-pill${activeTab === tab.id ? ' is-active' : ''}`}
            onClick={() => setActiveTab(tab.id as typeof activeTab)}
          >
            <span>{tab.label}</span>
            {typeof tab.count === 'number' && <span className="libraries-tab-count">{tab.count}</span>}
          </button>
        ))}
      </nav>

      {importStatus && <div className="libraries-status-banner" role="status">{importStatus}</div>}

      {showEcosystem && (
        <section className="workspace-section" aria-labelledby="ecosystem-libraries-heading">
          <div className="workspace-section-heading">
            <div>
              <h2 id="ecosystem-libraries-heading">Upstream React UI Libraries &amp; Registries</h2>
              <p>All 18 libraries reused directly via npm packages, upstream Git submodules, official shadcn registries, or agent skills.</p>
            </div>
            <label className="page-search libraries-filter-search" style={{ maxWidth: 260 }}>
              <span aria-hidden="true">⌕</span>
              <input
                aria-label="Search upstream libraries"
                placeholder={`Filter ${ECOSYSTEM_LIBRARIES.length} libraries…`}
                value={ecosystemQuery}
                onChange={(event) => setEcosystemQuery(event.target.value)}
              />
            </label>
          </div>
          <div className="category-pill-bar" role="toolbar" aria-label="Upstream library categories">
            {ECOSYSTEM_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                className="category-pill"
                aria-pressed={ecosystemCategory === cat}
                onClick={() => setEcosystemCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
          <div className="kit-registry-grid">
            {filteredEcosystemLibraries.map((entry) => {
              const linkedKit = entry.kitId ? registryKits.find((k) => k.id === entry.kitId) : undefined
              const canRunCli = isAllowedLibraryInstallCommand(entry.installCommand)
              const isInstalling = installingEcosystemId === entry.id
              return (
                <article
                  className="kit-registry-card"
                  key={entry.id}
                  style={{ '--kit-accent': entry.accent } as Record<string, string>}
                >
                  <div className="kit-registry-card-top">
                    <div className="kit-registry-title-wrap">
                      <span className="kit-registry-dot" style={{ background: entry.accent }} aria-hidden="true" />
                      <h3 className="kit-registry-title">{entry.name}</h3>
                    </div>
                    <div className="kit-registry-badges">
                      {entry.liveInCanvas && <span className="kit-featured-badge">Live in Canvas</span>}
                      <span className="kit-version-badge">{entry.reuseBadge}</span>
                    </div>
                  </div>
                  <p className="kit-registry-desc">{entry.tagline}</p>
                  {entry.attributionNote && (
                    <p className="ecosystem-attribution-note">{entry.attributionNote}</p>
                  )}
                  <div className="ecosystem-command-row">
                    <code className="ecosystem-command-code" title={entry.installCommand}>{entry.installCommand}</code>
                    <button
                      type="button"
                      className="secondary-button kit-install-btn"
                      onClick={() => void handleCopyLibraryCommand(entry)}
                    >
                      {copiedCommandId === entry.id ? 'Copied ✓' : 'Copy'}
                    </button>
                  </div>
                  {entry.id === 'transitions-dev' && (
                    <div className="ecosystem-transition-picker">
                      <select
                        aria-label="Choose a Transitions.dev recipe"
                        className="ecosystem-transition-select"
                        value={selectedTransitionSlug}
                        onChange={(event) => setSelectedTransitionSlug(event.target.value)}
                      >
                        {TRANSITIONS_DEV_SLUGS.map((slug) => (
                          <option key={slug} value={slug}>
                            {slug}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        className="secondary-button kit-install-btn"
                        disabled={isInstalling}
                        onClick={() => {
                          const cmd = buildTransitionsDevAddCommand(selectedTransitionSlug)
                          if (cmd) void handleRunLibraryInstall(entry, cmd)
                        }}
                      >
                        Add Recipe
                      </button>
                    </div>
                  )}
                  <div className="kit-registry-footer">
                    <div className="kit-registry-meta">
                      <span className="kit-meta-pill">{entry.category}</span>
                      <span className="kit-meta-pill">{entry.license}</span>
                    </div>
                    <div className="kit-registry-card-actions">
                      {linkedKit && (
                        <button
                          type="button"
                          className="secondary-button kit-install-btn"
                          disabled={previewingKitId === linkedKit.id}
                          onClick={() => void handlePreviewRegistryKit(linkedKit)}
                        >
                          {previewingKitId === linkedKit.id ? 'Loading…' : 'Preview Kit'}
                        </button>
                      )}
                      {canRunCli && (
                        <button
                          type="button"
                          className="primary-button kit-install-btn"
                          disabled={isInstalling}
                          onClick={() => void handleRunLibraryInstall(entry)}
                        >
                          {isInstalling ? 'Installing…' : browserEdition ? 'Copy Install Command' : entry.id === 'transitions-dev' ? 'Add All Free' : 'Run in Project'}
                        </button>
                      )}
                      <button
                        type="button"
                        className="secondary-button kit-install-btn"
                        onClick={() => handleOpenLibraryDocs(entry.docsUrl ?? entry.url)}
                      >
                        {entry.id === 'transitions-dev' ? 'Library ↗' : 'Docs ↗'}
                      </button>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        </section>
      )}

      {!browserEdition && onInstallKitPack && showRegistry && (
        <section className="workspace-section" aria-labelledby="kit-registry-heading">
          <div className="workspace-section-heading">
            <div>
              <h2 id="kit-registry-heading">Live UI Kit Registry</h2>
              <p>Install new UI libraries directly from GitHub anytime - no app update or reinstall required.</p>
            </div>
            <button
              type="button"
              className="secondary-button libraries-action-btn"
              disabled={registryLoading}
              onClick={() => void handleLoadKitRegistry()}
            >
              {registryLoading ? 'Loading…' : registryKits.length > 0 ? '↻ Refresh Kits' : 'Browse GitHub Kits'}
            </button>
          </div>
          {registryMessage && <p className="empty-inline" role="status">{registryMessage}</p>}
          {registryKits.length > 0 && (
            <div className="kit-registry-grid">
              {registryKits.map((entry, idx) => {
                const isInstalled = installedKitIds.has(entry.id)
                const isBusy = installingKitId === entry.id
                const isFeatured = idx === 0
                const accent = entry.accent ?? '#3b82f6'
                return (
                  <article
                    className={`kit-registry-card${isFeatured ? ' is-featured' : ''}`}
                    key={entry.id}
                    style={{ '--kit-accent': accent } as Record<string, string>}
                  >
                    <div className="kit-registry-card-top">
                      <div className="kit-registry-title-wrap">
                        <span className="kit-registry-dot" style={{ background: accent }} aria-hidden="true" />
                        <h3 className="kit-registry-title">{entry.name}</h3>
                      </div>
                      <div className="kit-registry-badges">
                        {isFeatured && <span className="kit-featured-badge">Flagship</span>}
                        <span className="kit-version-badge">v{entry.version}</span>
                      </div>
                    </div>
                    <p className="kit-registry-desc">{entry.description}</p>
                    <div className="kit-registry-footer">
                      <div className="kit-registry-meta">
                        <span className="kit-meta-pill">{entry.componentCount} components</span>
                        {entry.tokenCount ? <span className="kit-meta-pill">{entry.tokenCount} tokens</span> : null}
                        <span className="kit-meta-pill">{entry.category}</span>
                      </div>
                      <div className="kit-registry-card-actions">
                        <button
                          type="button"
                          className="secondary-button kit-install-btn"
                          disabled={previewingKitId === entry.id || isBusy}
                          onClick={() => void handlePreviewRegistryKit(entry)}
                        >
                          {previewingKitId === entry.id ? 'Loading…' : 'Preview'}
                        </button>
                        <button
                          type="button"
                          className={isInstalled ? 'secondary-button kit-install-btn' : 'primary-button kit-install-btn'}
                          disabled={isBusy}
                          onClick={() => void handleInstallRegistryKit(entry)}
                        >
                          {isBusy ? 'Installing…' : isInstalled ? 'Installed ✓' : 'Install kit'}
                        </button>
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </section>
      )}

      {!browserEdition && onApplyAiTheme && aiConfig && showTokens && (
        <section className="workspace-section ai-theme-section" aria-labelledby="ai-theme-heading">
          <div className="workspace-section-heading">
            <div>
              <h2 id="ai-theme-heading">✦ AI Theme &amp; Token Generator</h2>
              <p>Describe a brand aesthetic to generate a cohesive palette of color and radius tokens.</p>
            </div>
          </div>
          <form className="inline-create-form" onSubmit={(event) => void handleGenerateTheme(event)}>
            <label className="page-search">
              <span aria-hidden="true">✦</span>
              <input
                aria-label="AI theme prompt"
                placeholder="e.g. Warm editorial luxury with deep forest green and ivory"
                value={themePrompt}
                disabled={themeBusy}
                onChange={(event) => setThemePrompt(event.target.value)}
              />
            </label>
            <button className="primary-button" style={{ marginTop: 0 }} type="submit" disabled={themeBusy || !themePrompt.trim()}>
              {themeBusy ? 'Generating…' : 'Generate theme'}
            </button>
          </form>
          {themeError && (
            <div className="ai-prompt-error" role="alert" style={{ marginTop: 10 }}>
              <span>{themeError}</span>
              {onOpenSettings && (
                <button type="button" className="icon-text-button" onClick={onOpenSettings}>Open AI Settings</button>
              )}
            </div>
          )}
          {generatedTheme && (
            <div className="ai-theme-preview">
              <div className="ai-theme-preview-header">
                <strong>{generatedTheme.name}</strong>
                <button
                  type="button"
                  className="secondary-button"
                  style={{ marginTop: 0 }}
                  onClick={() => {
                    onApplyAiTheme(generatedTheme)
                    setImportStatus(`Applied AI theme “${generatedTheme.name}” (${generatedTheme.colorTokens.length} colors, ${generatedTheme.radiusTokens.length} radii).`)
                    setGeneratedTheme(null)
                    setThemePrompt('')
                  }}
                >
                  Apply theme tokens
                </button>
              </div>
              <div className="ai-theme-swatches">
                {generatedTheme.colorTokens.map((t) => (
                  <div className="ai-theme-swatch" key={t.name}>
                    <span className="token-swatch" style={{ backgroundColor: t.value }} />
                    <span>{t.name}</span>
                    <code>{t.value}</code>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {showAstryx && (
      <section className="workspace-section astryx-section" aria-labelledby="astryx-heading">
        <div className="workspace-section-heading">
          <div>
            <h2 id="astryx-heading">Astryx Design System (Meta · MIT)</h2>
            <p>Switch between all 7 official Astryx themes live across Gosseye Design, import their tokens, or insert @astryxdesign/core components that export cleanly to React 19.</p>
          </div>
          <Badge label="@astryxdesign/core" variant="neutral" />
        </div>

        <div className="astryx-theme-grid" role="list" aria-label="Astryx official themes">
          {ASTRYX_THEMES.map((theme) => {
            const isActive = activeAstryxTheme === theme.id
            return (
              <article
                className={`astryx-theme-card${isActive ? ' is-active' : ''}`}
                key={theme.id}
                role="listitem"
              >
                <div className="astryx-theme-swatches">
                  <span style={{ backgroundColor: theme.tokens.canvas }} title="Canvas" />
                  <span style={{ backgroundColor: theme.tokens.surface }} title="Surface" />
                  <span style={{ backgroundColor: theme.tokens.accent }} title="Accent" />
                  <span style={{ backgroundColor: theme.tokens.text }} title="Text" />
                </div>
                <div className="astryx-theme-copy">
                  <div className="astryx-theme-title-row">
                    <strong>{theme.name}</strong>
                    {isActive && <Badge label="Active" variant="neutral" />}
                  </div>
                  <p>{theme.description}</p>
                </div>
                <div className="astryx-theme-actions">
                  {onSelectAstryxTheme && (
                    <Button
                      label={isActive ? 'Using theme' : 'Use theme'}
                      variant={isActive ? 'secondary' : 'primary'}
                      size="sm"
                      onClick={() => onSelectAstryxTheme(theme.id)}
                    />
                  )}
                  {onImportAstryxThemeTokens && (
                    <button
                      type="button"
                      className="icon-text-button"
                      onClick={() => {
                        onImportAstryxThemeTokens(theme.id)
                        setImportStatus(`Imported 5 Astryx ${theme.name} color tokens.`)
                      }}
                    >
                      Import tokens
                    </button>
                  )}
                </div>
              </article>
            )
          })}
        </div>

        {onInsertTemplate && (
          <div style={{ marginTop: 22 }}>
            <h3 style={{ margin: '0 0 4px', fontSize: 14 }}>Astryx Page Templates</h3>
            <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>Drop a complete multi-component screen onto the canvas with live Astryx components and animated agents.</p>
            <div className="astryx-template-grid">
              {ASTRYX_PAGE_TEMPLATES.map((template) => (
                <article className="astryx-template-card" key={template.id}>
                  <span className="astryx-template-meta">{template.category} · {template.elements.length} layers</span>
                  <strong>{template.name}</strong>
                  <p>{template.description}</p>
                  <div style={{ marginTop: 'auto', paddingTop: 6 }}>
                    <Button
                      label="Insert template ↗"
                      variant="primary"
                      size="sm"
                      onClick={() => onInsertTemplate(template)}
                    />
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}

        <div className="category-pill-bar" role="toolbar" aria-label="Astryx component categories" style={{ marginTop: 18 }}>
          {['All', ...ASTRYX_CATEGORIES].map((category) => (
            <button
              key={category}
              type="button"
              className="category-pill"
              aria-pressed={selectedAstryxCategory === category}
              onClick={() => setSelectedAstryxCategory(category)}
            >
              {category}
            </button>
          ))}
        </div>

        <div className="library-component-grid">
          {filteredAstryxKit.map((component) => (
            <article className="library-component-card" key={component.id}>
              <div className="library-component-preview">
                {component.astryxComponent === 'Button' ? (
                  <Button
                    label={component.text}
                    variant={component.astryxVariant === 'secondary' ? 'secondary' : 'primary'}
                    size="sm"
                  />
                ) : component.astryxComponent === 'Badge' ? (
                  <Badge label={component.text} variant="neutral" />
                ) : (
                  <span
                    className={`library-sample sample-${component.type}`}
                    style={{
                      color: component.color,
                      backgroundColor: component.background,
                      width: Math.min(component.width, 210),
                      minHeight: Math.min(component.height, 64),
                      borderRadius: component.borderRadius,
                      fontSize: component.fontSize ? Math.min(component.fontSize, 15) : undefined,
                      fontWeight: component.fontWeight
                    }}
                  >
                    {component.type === 'rectangle' ? '' : component.text}
                  </span>
                )}
              </div>
              <div className="library-component-details">
                <strong>{component.name}</strong>
                <span>{component.description}</span>
                <div>
                  <button
                    className="library-add-button"
                    aria-label={`Insert ${component.name} onto canvas`}
                    onClick={() => onInsertComponent(component)}
                  >
                    Add to canvas <span aria-hidden="true">↗</span>
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
      )}

      {showSaved && (
      <section className="workspace-section" aria-labelledby="components-heading">
        <div className="workspace-section-heading">
          <div>
            <h2 id="components-heading">Saved &amp; Installed Components</h2>
            <p>Drop any installed kit component or saved layer directly onto your canvas.</p>
          </div>
          <span className="kit-version-badge">{filteredSavedComponents.length} / {components.length}</span>
        </div>
        <div className="libraries-saved-controls">
          <form className="inline-create-form" style={{ margin: 0, flex: 1 }} onSubmit={createComponent}>
            <label className="page-search"><span aria-hidden="true">＋</span><input aria-label="Component name" placeholder="Name a new component" value={componentName} onChange={(event) => setComponentName(event.target.value)} /></label>
            <button className="secondary-button libraries-action-btn" type="submit" disabled={!componentName.trim()}>Create component</button>
          </form>
          {components.length > 0 && (
            <label className="page-search libraries-filter-search">
              <span aria-hidden="true">🔍</span>
              <input
                aria-label="Search saved components"
                placeholder={`Filter ${components.length} components…`}
                value={savedQuery}
                onChange={(event) => setSavedQuery(event.target.value)}
              />
            </label>
          )}
        </div>
        {savedCategories.length > 1 && (
          <div className="category-pill-bar" role="toolbar" aria-label="Installed component categories" style={{ marginTop: 12 }}>
            {savedCategories.map((cat) => (
              <button
                key={cat}
                type="button"
                className="category-pill"
                aria-pressed={savedCategory === cat}
                onClick={() => setSavedCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
        )}
        {filteredSavedComponents.length ? <div className="library-component-grid">{filteredSavedComponents.map((component) => {
          const isStudio = Boolean(resolveStudioComponent(component)) || isExternalLibraryItem(component) || Boolean(component.astryxComponent)
          return (
          <article className="library-component-card" key={component.id}>
            <div className={`library-component-preview${isStudio ? ' has-studio-preview' : ''}`}>
              {isStudio ? (
                <StudioElementRenderer item={component} preview />
              ) : (
                <span
                  className={`library-sample sample-${component.type}`}
                  style={{
                    color: component.color,
                    backgroundColor: component.background,
                    width: Math.min(component.width, 220),
                    minHeight: Math.min(component.height, 70),
                    borderRadius: component.borderRadius,
                    fontSize: component.fontSize ? Math.min(component.fontSize, 13) : 12,
                    fontWeight: component.fontWeight,
                    fontFamily: component.fontFamily,
                    whiteSpace: 'pre-line',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    padding: component.type === 'rectangle' && component.text ? '8px 10px' : undefined,
                    lineHeight: 1.35
                  }}
                >
                  {component.text || (component.type === 'rectangle' ? component.name : '')}
                </span>
              )}
            </div>
            <div className="library-component-details">
              <strong>{component.name}</strong>
              <span>{component.category ? `${component.category} · ` : ''}{component.width} × {component.height}</span>
              <div>
                <button className="library-add-button" aria-label={`Add ${component.name} to canvas`} onClick={() => onInsertComponent(component)}>Add to canvas <span aria-hidden="true">↗</span></button>
                <button className="icon-text-button" aria-label={`Delete component ${component.name}`} onClick={() => onDeleteComponent(component)}>Remove</button>
              </div>
            </div>
          </article>
          )
        })}</div> : <p className="empty-inline">{components.length ? 'No components match that filter.' : 'No components saved yet. Install a kit above or save a selected canvas layer.'}</p>}
      </section>
      )}

      {showUiKit && (
      <section className="workspace-section" aria-labelledby="uikit-heading">
        <div className="workspace-section-heading"><div><h2 id="uikit-heading">Gosseye Design UI Kit</h2><p>Ready-to-use buttons, inputs, cards, navigation, feedback, and typography primitives.</p></div></div>
        <div className="category-pill-bar" role="toolbar" aria-label="UI kit categories">
          {['All', ...LIBRARY_CATEGORIES].map((category) => (
            <button
              key={category}
              type="button"
              className="category-pill"
              aria-pressed={selectedCategory === category}
              onClick={() => setSelectedCategory(category)}
            >
              {category}
            </button>
          ))}
        </div>
        <div className="library-component-grid">
          {filteredUiKit.map((component) => (
            <article className="library-component-card" key={component.id}>
              <div className="library-component-preview">
                <span
                  className={`library-sample sample-${component.type}`}
                  style={{
                    color: component.color,
                    backgroundColor: component.background,
                    width: Math.min(component.width, 210),
                    minHeight: Math.min(component.height, 64),
                    borderRadius: component.borderRadius,
                    fontSize: component.fontSize ? Math.min(component.fontSize, 16) : undefined,
                    fontWeight: component.fontWeight
                  }}
                >
                  {component.type === 'rectangle' ? '' : component.text}
                </span>
              </div>
              <div className="library-component-details">
                <strong>{component.name}</strong>
                <span>{component.category} · {component.width} × {component.height}</span>
                <div>
                  <button className="library-add-button" aria-label={`Insert ${component.name} from UI kit`} onClick={() => onInsertComponent(component)}>
                    Add to canvas <span aria-hidden="true">↗</span>
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
      )}

      {showTokens && (
      <section className="workspace-section" aria-labelledby="tokens-heading">
        <div className="workspace-section-heading"><div><h2 id="tokens-heading">Color tokens</h2><p>Edit a token color to update every linked layer across your designs.</p></div></div>
        <form className="inline-create-form token-create-form" onSubmit={createToken}>
          <label className="page-search"><span aria-hidden="true">＋</span><input aria-label="Token name" placeholder="Token name" value={tokenName} onChange={(event) => setTokenName(event.target.value)} /></label>
          <label className="token-color-input"><span>Color</span><input aria-label="Token value" type="color" value={tokenValue} onChange={(event) => setTokenValue(event.target.value)} /></label>
          <button className="secondary-button libraries-action-btn" type="submit" disabled={!tokenName.trim()}>Add color token</button>
        </form>
        <div className="token-grid">{tokens.map((token) => <article className="token-card" key={token.id}>
          {onUpdateToken ? (
            <input
              type="color"
              className="token-swatch-input"
              aria-label={`Edit color for ${token.name}`}
              value={token.value}
              onChange={(event) => onUpdateToken(token.id, event.target.value)}
            />
          ) : (
            <span className="token-swatch" style={{ backgroundColor: token.value }} />
          )}
          <div className="token-copy"><strong>{token.name}</strong><code>{token.value}</code></div>
          <button className="icon-text-button" aria-label={`Delete token ${token.name}`} onClick={() => onDeleteToken(token)}>Remove</button>
        </article>)}</div>
      </section>
      )}
      {showTokens && (spacingTokens.length > 0 || radiusTokens.length > 0) && (
        <section className="workspace-section" aria-labelledby="scale-tokens-heading">
          <div className="workspace-section-heading"><div><h2 id="scale-tokens-heading">Spacing &amp; Radius tokens</h2><p>Reusable scale values exported directly into Tailwind CSS variables.</p></div></div>
          <div className="token-grid">
            {spacingTokens.map((token) => (
              <article className="token-card" key={token.id}>
                <span className="token-scale-badge">↔</span>
                <div className="token-copy"><strong>{token.name}</strong><code>{token.value}px</code></div>
              </article>
            ))}
            {radiusTokens.map((token) => (
              <article className="token-card" key={token.id}>
                <span className="token-scale-badge" style={{ borderRadius: Math.min(token.value, 14) }}>▢</span>
                <div className="token-copy"><strong>{token.name}</strong><code>{token.value}px</code></div>
              </article>
            ))}
          </div>
        </section>
      )}

      {previewPack && onInstallKitPack && (
        <KitPreviewModal
          pack={previewPack}
          installed={installedKitIds.has(previewPack.id)}
          onInstall={() => {
            onInstallKitPack(previewPack)
            markKitInstalled(previewPack.id)
            setImportStatus(`Installed "${previewPack.name}" v${previewPack.version} (${previewPack.components.length} components, ${previewPack.tokens.length} tokens).`)
          }}
          onClose={() => setPreviewPack(null)}
        />
      )}
    </div>
  )
}
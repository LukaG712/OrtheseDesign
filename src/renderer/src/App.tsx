import { useEffect, useMemo, useRef, useState } from 'react'
import { Badge } from '@astryxdesign/core/Badge'
import { Theme } from '@astryxdesign/core/theme'
import { AI_PROVIDER_PRESETS, type AiProviderId, type AiRequestConfig, type AiThemeResult } from '../../shared/aiTypes'
import { ASTRYX_COMPONENT_KIT, ASTRYX_PAGE_TEMPLATES, ASTRYX_THEMES, type AstryxPageTemplate } from '../../shared/astryxCatalog'
import type { OrtheseDesignKitPack } from '../../shared/kitPack'
import type { AstryxThemeId, CanvasDocument } from '../../shared/schema'
import type { OrtheseDesignTokenSet } from '../../shared/ortheseProject'
import { BUILTIN_UI_LIBRARY } from '../../shared/uiLibraryCatalog'
import { getAstryxTheme } from './astryxThemes'
import CanvasEditor from './CanvasEditor'
import { CommandPalette, type CommandItem } from './components/CommandPalette'
import { DashboardView } from './components/DashboardView'
import { DashboardSidebar, type SidebarView } from './components/DashboardSidebar'
import { SettingsView } from './components/SettingsView'
import { LibrariesView, ProjectsView } from './WorkspaceViews'
import {
  createWorkspaceId,
  hydrateWorkspaceFromDisk,
  loadColorTokens,
  loadLibraryComponents,
  loadProjects,
  loadRadiusTokens,
  loadSpacingTokens,
  loadWorkspaceSettings,
  saveColorTokens,
  saveLibraryComponents,
  saveProjects,
  saveRadiusTokens,
  saveSpacingTokens,
  saveWorkspaceSettings,
  syncLibrariesToDisk,
  syncWorkspaceToDisk,
  type ColorToken,
  type LibraryComponent,
  type Project
} from './workspace'

type View = SidebarView

type PortableToken = { id: string; name: string; value: string | number }

function uniqueImportedTokenName(name: string, existing: PortableToken[]): string {
  let suffix = ' (Imported)'
  let candidate = `${name}${suffix}`
  let index = 2
  while (existing.some(token => token.name.toLocaleLowerCase() === candidate.toLocaleLowerCase())) {
    suffix = ` (Imported ${index})`
    candidate = `${name}${suffix}`
    index += 1
  }
  return candidate
}

function mergePortableTokenCollection<T extends PortableToken>(existing: T[], imported: T[]) {
  const merged = [...existing]
  const idMap = new Map<string, string>()
  for (const token of imported) {
    const equivalent = merged.find(item => item.name === token.name && item.value === token.value)
    if (equivalent) {
      idMap.set(token.id, equivalent.id)
      continue
    }
    const id = merged.some(item => item.id === token.id) ? createWorkspaceId('token') : token.id
    const name = merged.some(item => item.name.toLocaleLowerCase() === token.name.toLocaleLowerCase())
      ? uniqueImportedTokenName(token.name, merged)
      : token.name
    merged.push({ ...token, id, name })
    idMap.set(token.id, id)
  }
  return { tokens: merged, idMap }
}

function mergePortableDesignTokens(
  colors: ColorToken[],
  spacing: Array<{ id: string; name: string; value: number }>,
  radii: Array<{ id: string; name: string; value: number }>,
  imported: OrtheseDesignTokenSet
) {
  const colorResult = mergePortableTokenCollection(colors, imported.colorTokens)
  const spacingResult = mergePortableTokenCollection(spacing, imported.spacingTokens)
  const radiusResult = mergePortableTokenCollection(radii, imported.radiusTokens)
  return {
    colors: colorResult.tokens,
    spacing: spacingResult.tokens,
    radii: radiusResult.tokens,
    colorIds: colorResult.idMap,
    radiusIds: radiusResult.idMap
  }
}

function remapPortableTokenReferences(document: CanvasDocument, colorIds: Map<string, string>, radiusIds: Map<string, string>): CanvasDocument {
  return {
    ...document,
    pages: document.pages.map(page => ({
      ...page,
      frames: page.frames.map(frame => ({
        ...frame,
        ...(frame.backgroundTokenId && colorIds.has(frame.backgroundTokenId) ? { backgroundTokenId: colorIds.get(frame.backgroundTokenId) } : {})
      })),
      elements: page.elements.map(element => ({
        ...element,
        ...(element.colorTokenId && colorIds.has(element.colorTokenId) ? { colorTokenId: colorIds.get(element.colorTokenId) } : {}),
        ...(element.fillTokenId && colorIds.has(element.fillTokenId) ? { fillTokenId: colorIds.get(element.fillTokenId) } : {}),
        ...(element.radiusTokenId && radiusIds.has(element.radiusTokenId) ? { radiusTokenId: radiusIds.get(element.radiusTokenId) } : {})
      }))
    }))
  }
}

function App() {
  const [activeView, setActiveView] = useState<View>('Home')
  const [projects, setProjects] = useState(loadProjects)
  const [components, setComponents] = useState(loadLibraryComponents)
  const [tokens, setTokens] = useState(loadColorTokens)
  const [spacingTokens, setSpacingTokens] = useState(loadSpacingTokens)
  const [radiusTokens, setRadiusTokens] = useState(loadRadiusTokens)
  const [settings, setSettings] = useState(loadWorkspaceSettings)
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null)
  const [pendingComponent, setPendingComponent] = useState<LibraryComponent | null>(null)
  const [pendingTemplate, setPendingTemplate] = useState<AstryxPageTemplate | null>(null)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => Boolean(settings.defaultSidebarCollapsed))
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [openAiPromptSignal, setOpenAiPromptSignal] = useState(0)
  const [initialAiPrompt, setInitialAiPrompt] = useState('')

  const hydratedRef = useRef(!window.frontwork?.storage)
  const userToggledSidebarRef = useRef(false)
  const projectsRef = useRef(projects)
  projectsRef.current = projects
  const settingsRef = useRef(settings)
  settingsRef.current = settings

  function toggleSidebar() {
    userToggledSidebarRef.current = true
    setSidebarCollapsed((collapsed) => !collapsed)
  }

  const activeProject = projects.find((project) => project.id === activeProjectId)
  const activeAstryxTheme: AstryxThemeId = settings.astryxTheme ?? 'neutral'
  const activeAstryxMeta = ASTRYX_THEMES.find((t) => t.id === activeAstryxTheme) ?? ASTRYX_THEMES[0]

  const aiConfig: AiRequestConfig = useMemo(() => {
    const provider: AiProviderId = settings.assistant?.provider ?? 'openrouter'
    const preset = AI_PROVIDER_PRESETS[provider]
    return {
      provider,
      baseUrl: settings.assistant?.endpointUrl || preset.defaultBaseUrl,
      model: settings.assistant?.model || preset.defaultModel
    }
  }, [settings.assistant])

  const animateCursors = settings.assistant?.animateCursors ?? true

  useEffect(() => {
    let active = true
    void hydrateWorkspaceFromDisk()
      .then((hydrated) => {
        if (!active || !hydrated) return
        projectsRef.current = hydrated.workspace.projects
        settingsRef.current = hydrated.workspace.settings
        setProjects(hydrated.workspace.projects)
        setSettings(hydrated.workspace.settings)
        if (!userToggledSidebarRef.current) {
          setSidebarCollapsed(Boolean(hydrated.workspace.settings.defaultSidebarCollapsed))
        }
        setComponents(hydrated.libraries.components)
        setTokens(hydrated.libraries.tokens)
        if (hydrated.libraries.spacingTokens) setSpacingTokens(hydrated.libraries.spacingTokens)
        if (hydrated.libraries.radiusTokens) setRadiusTokens(hydrated.libraries.radiusTokens)
      })
      .catch(() => undefined)
      .finally(() => {
        if (active) hydratedRef.current = true
      })
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (!hydratedRef.current) return
    saveWorkspaceSettings(settings)
    syncWorkspaceToDisk(projectsRef.current, settings)
  }, [settings])

  useEffect(() => {
    document.documentElement.dataset.density = settings.uiDensity ?? 'comfortable'
  }, [settings.uiDensity])

  useEffect(() => {
    document.documentElement.dataset.theme = 'dark'
    document.documentElement.classList.add('dark')
  }, [])

  useEffect(() => {
    function handleGlobalShortcut(event: KeyboardEvent) {
      const mod = event.ctrlKey || event.metaKey
      if (mod && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setPaletteOpen((open) => !open)
        return
      }
      if (mod && event.key === '\\') {
        event.preventDefault()
        toggleSidebar()
      }
    }
    window.addEventListener('keydown', handleGlobalShortcut)
    return () => window.removeEventListener('keydown', handleGlobalShortcut)
  }, [])

  function updateProjects(next: Project[]) {
    projectsRef.current = next
    setProjects(next)
    saveProjects(next)
    if (hydratedRef.current) {
      syncWorkspaceToDisk(next, settingsRef.current)
    }
  }

  function createProject() {
    const now = Date.now()
    const project: Project = { id: createWorkspaceId('project'), name: 'Untitled project', createdAt: now, updatedAt: now }
    updateProjects([project, ...projects])
    setActiveProjectId(project.id)
    setActiveView('Canvas')
  }

  function openProject(project: Project) {
    setActiveProjectId(project.id)
    setPendingComponent(null)
    setActiveView('Canvas')
  }

  function renameProject(id: string, name: string) {
    const now = Date.now()
    setProjects((current) => {
      const next = current.map((project) =>
        project.id === id ? { ...project, name: name.trim() || project.name, updatedAt: now } : project
      )
      projectsRef.current = next
      saveProjects(next)
      if (hydratedRef.current) syncWorkspaceToDisk(next, settingsRef.current)
      return next
    })
  }

  function deleteProject(project: Project) {
    if (settings.confirmDelete && !window.confirm(`Delete “${project.name}” and its saved canvas? This cannot be undone.`)) return
    try {
      window.localStorage.removeItem(`frontwork.project.${project.id}.canvas.v1`)
      window.localStorage.removeItem(`frontwork.project.${project.id}.preview-url.v1`)
    } catch {
      // The project record can still be removed if local storage is unavailable.
    }
    void window.frontwork?.storage?.deleteProject(project.id).catch(() => undefined)
    setProjects((current) => {
      const next = current.filter((item) => item.id !== project.id)
      projectsRef.current = next
      saveProjects(next)
      if (hydratedRef.current) syncWorkspaceToDisk(next, settingsRef.current)
      return next
    })
    if (activeProjectId === project.id) setActiveProjectId(null)
  }

  async function duplicateProject(project: Project) {
    const now = Date.now()
    const newId = createWorkspaceId('project')
    const newName = `${project.name} (Copy)`
    const cloned: Project = { id: newId, name: newName, createdAt: now, updatedAt: now }
    try {
      const savedLocal = window.localStorage.getItem(`frontwork.project.${project.id}.canvas.v1`)
      if (savedLocal) {
        const parsed = JSON.parse(savedLocal) as CanvasDocument
        window.localStorage.setItem(`frontwork.project.${newId}.canvas.v1`, JSON.stringify({ ...parsed, title: newName }))
      }
      if (window.frontwork?.storage) {
        const diskDoc = await window.frontwork.storage.loadDocument(project.id, project.name)
        await window.frontwork.storage.saveDocument(newId, { ...diskDoc, title: newName })
      }
    } catch {
      // Fall back to empty canvas if copy read fails.
    }
    setProjects((current) => {
      const next = [cloned, ...current]
      projectsRef.current = next
      saveProjects(next)
      if (hydratedRef.current) syncWorkspaceToDisk(next, settingsRef.current)
      return next
    })
  }

  function importProjectJson(name: string, doc: CanvasDocument, importedTokens?: OrtheseDesignTokenSet) {
    let importedDocument = doc
    if (importedTokens) {
      const mergedTokens = mergePortableDesignTokens(tokens, spacingTokens, radiusTokens, importedTokens)
      importedDocument = remapPortableTokenReferences(doc, mergedTokens.colorIds, mergedTokens.radiusIds)
      setTokens(mergedTokens.colors)
      setSpacingTokens(mergedTokens.spacing)
      setRadiusTokens(mergedTokens.radii)
      saveColorTokens(mergedTokens.colors)
      saveSpacingTokens(mergedTokens.spacing)
      saveRadiusTokens(mergedTokens.radii)
      if (hydratedRef.current) syncLibrariesToDisk(components, mergedTokens.colors, mergedTokens.spacing, mergedTokens.radii)
    }
    const now = Date.now()
    const newId = createWorkspaceId('project')
    const imported: Project = { id: newId, name, createdAt: now, updatedAt: now }
    const titledDoc: CanvasDocument = { ...importedDocument, title: name }
    if (window.frontwork?.platform !== 'web') {
      try {
        window.localStorage.setItem(`frontwork.project.${newId}.canvas.v1`, JSON.stringify(titledDoc))
      } catch {
        // Ignore localStorage quota errors.
      }
    }
    void window.frontwork?.storage?.saveDocument(newId, titledDoc).catch(() => undefined)
    updateProjects([imported, ...projectsRef.current])
    setActiveProjectId(newId)
    setActiveView('Canvas')
  }

  function updateComponents(next: LibraryComponent[]) {
    setComponents(next)
    saveLibraryComponents(next)
    if (hydratedRef.current) {
      syncLibrariesToDisk(next, tokens, spacingTokens, radiusTokens)
    }
  }

  function createComponent(name: string) {
    const component: LibraryComponent = {
      id: createWorkspaceId('component'),
      name,
      type: 'button',
      text: name,
      width: 150,
      height: 44,
      color: '#ffffff',
      background: '#6f5be8',
      borderRadius: 8,
      fontSize: 13,
      fontWeight: '600'
    }
    updateComponents([component, ...components])
  }

  function saveComponent(component: Omit<LibraryComponent, 'id'>) {
    updateComponents([{ ...component, id: createWorkspaceId('component') }, ...components])
    setActiveView('Libraries')
  }

  function updateTokens(next: ColorToken[]) {
    setTokens(next)
    saveColorTokens(next)
    if (hydratedRef.current) {
      syncLibrariesToDisk(components, next, spacingTokens, radiusTokens)
    }
  }

  function createToken(name: string, value: string) {
    updateTokens([{ id: createWorkspaceId('token'), name, value }, ...tokens])
  }

  function updateTokenValue(id: string, value: string) {
    updateTokens(tokens.map((token) => token.id === id ? { ...token, value } : token))
  }

  function importW3cTokens(imported: { colorTokens: ColorToken[]; spacingTokens: { id: string; name: string; value: number }[]; radiusTokens: { id: string; name: string; value: number }[] }) {
    const nextColors = [...imported.colorTokens, ...tokens]
    const nextSpacing = [...imported.spacingTokens, ...spacingTokens]
    const nextRadius = [...imported.radiusTokens, ...radiusTokens]
    setTokens(nextColors)
    setSpacingTokens(nextSpacing)
    setRadiusTokens(nextRadius)
    saveColorTokens(nextColors)
    saveSpacingTokens(nextSpacing)
    saveRadiusTokens(nextRadius)
    if (hydratedRef.current) {
      syncLibrariesToDisk(components, nextColors, nextSpacing, nextRadius)
    }
  }

  function installKitPack(pack: OrtheseDesignKitPack) {
    const existingCompNames = new Set(components.map((c) => c.name.toLowerCase()))
    const addedComponents: LibraryComponent[] = pack.components
      .filter((c) => !existingCompNames.has(c.name.toLowerCase()))
      .map((c) => ({ ...c, id: createWorkspaceId('component') }))
    const existingTokenNames = new Set(tokens.map((t) => t.name.toLowerCase()))
    const addedTokens: ColorToken[] = pack.tokens
      .filter((t) => !existingTokenNames.has(t.name.toLowerCase()))
      .map((t) => ({ ...t, id: createWorkspaceId('token') }))
    const nextComponents = [...addedComponents, ...components]
    const nextTokens = [...addedTokens, ...tokens]
    setComponents(nextComponents)
    setTokens(nextTokens)
    saveLibraryComponents(nextComponents)
    saveColorTokens(nextTokens)
    if (hydratedRef.current) {
      syncLibrariesToDisk(nextComponents, nextTokens, spacingTokens, radiusTokens)
    }
  }

  function applyAiTheme(theme: AiThemeResult) {
    const newColors: ColorToken[] = theme.colorTokens.map((t) => ({
      id: createWorkspaceId('token'),
      name: `${theme.name} · ${t.name}`,
      value: t.value
    }))
    const newRadii = theme.radiusTokens.map((t) => ({
      id: createWorkspaceId('radius'),
      name: `${theme.name} · ${t.name}`,
      value: t.value
    }))
    const nextColors = [...newColors, ...tokens]
    const nextRadius = [...newRadii, ...radiusTokens]
    setTokens(nextColors)
    setRadiusTokens(nextRadius)
    saveColorTokens(nextColors)
    saveRadiusTokens(nextRadius)
    if (hydratedRef.current) {
      syncLibrariesToDisk(components, nextColors, spacingTokens, nextRadius)
    }
  }

  function selectAstryxTheme(themeId: AstryxThemeId) {
    setSettings((current) => ({ ...current, astryxTheme: themeId }))
  }

  function importAstryxThemeTokens(themeId: AstryxThemeId) {
    const meta = ASTRYX_THEMES.find((t) => t.id === themeId)
    if (!meta) return
    const importedColors: ColorToken[] = [
      { id: createWorkspaceId('token'), name: `Astryx ${meta.name} · Accent`, value: meta.tokens.accent },
      { id: createWorkspaceId('token'), name: `Astryx ${meta.name} · Surface`, value: meta.tokens.surface },
      { id: createWorkspaceId('token'), name: `Astryx ${meta.name} · Canvas`, value: meta.tokens.canvas },
      { id: createWorkspaceId('token'), name: `Astryx ${meta.name} · Text`, value: meta.tokens.text },
      { id: createWorkspaceId('token'), name: `Astryx ${meta.name} · Border`, value: meta.tokens.border }
    ]
    updateTokens([...importedColors, ...tokens])
  }

  function insertComponent(component: LibraryComponent) {
    setPendingComponent(component)
    setActiveView('Canvas')
  }

  function insertTemplate(template: AstryxPageTemplate) {
    setPendingTemplate(template)
    setActiveView('Canvas')
  }

  const commands: CommandItem[] = useMemo(() => [
    {
      id: 'ai-generate',
      label: 'Ask AI to generate canvas',
      group: 'AI',
      shortcut: 'Ctrl+J',
      keywords: 'prompt design layout agents',
      onRun: () => {
        setActiveView('Canvas')
        setOpenAiPromptSignal((n) => n + 1)
      }
    },
    {
      id: 'ai-theme',
      label: 'Generate AI theme & color tokens',
      group: 'AI',
      keywords: 'palette brand colors',
      onRun: () => setActiveView('Libraries')
    },
    {
      id: 'ai-settings',
      label: 'Configure AI Providers (OpenRouter, OpenAI, Claude)',
      group: 'AI',
      keywords: 'api key model provider',
      onRun: () => setActiveView('Settings')
    },
    {
      id: 'nav-canvas',
      label: 'Open Canvas editor',
      group: 'Navigate',
      onRun: () => setActiveView('Canvas')
    },
    {
      id: 'nav-home',
      label: 'Go to Home',
      group: 'Navigate',
      onRun: () => setActiveView('Home')
    },
    {
      id: 'nav-projects',
      label: 'Browse Projects',
      group: 'Navigate',
      onRun: () => setActiveView('Projects')
    },
    {
      id: 'nav-libraries',
      label: 'Open Libraries & Tokens',
      group: 'Navigate',
      onRun: () => setActiveView('Libraries')
    },
    {
      id: 'nav-settings',
      label: 'Open Settings',
      group: 'Navigate',
      onRun: () => setActiveView('Settings')
    },
    {
      id: 'ws-new-project',
      label: 'Create new project',
      group: 'Workspace',
      onRun: () => createProject()
    },
    {
      id: 'ws-toggle-sidebar',
      label: sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar',
      group: 'Workspace',
      shortcut: 'Ctrl+\\',
      onRun: () => setSidebarCollapsed((c) => !c)
    },
    ...ASTRYX_PAGE_TEMPLATES.map((tpl) => ({
      id: `astryx-tpl-${tpl.id}`,
      label: `Insert Template: ${tpl.name}`,
      group: `Astryx Template · ${tpl.category}`,
      keywords: `template page screen astryx ${tpl.name} ${tpl.category}`,
      onRun: () => insertTemplate(tpl)
    })),
    ...ASTRYX_THEMES.map((t) => ({
      id: `astryx-theme-${t.id}`,
      label: `Astryx Theme: ${t.name}`,
      group: 'Astryx Theme',
      keywords: `astryx meta design system theme ${t.name} ${t.id}`,
      onRun: () => selectAstryxTheme(t.id)
    })),
    ...ASTRYX_COMPONENT_KIT.map((item) => ({
      id: `astryx-${item.id}`,
      label: `Insert ${item.name}`,
      group: `Astryx · ${item.category}`,
      keywords: `astryx meta ${item.astryxComponent} ${item.category}`,
      onRun: () => insertComponent(item)
    })),
    ...BUILTIN_UI_LIBRARY.map((item) => ({
      id: `uikit-${item.id}`,
      label: `Insert ${item.name}`,
      group: `UI Kit · ${item.category}`,
      keywords: `${item.type} ${item.category} component`,
      onRun: () => insertComponent(item)
    }))
  ], [sidebarCollapsed, activeAstryxTheme, projects, components, tokens, spacingTokens, radiusTokens])

  const [isMaximized, setIsMaximized] = useState(false)
  const isMac = window.frontwork?.platform === 'darwin'
  const isBrowserEdition = window.frontwork?.platform === 'web'

  useEffect(() => {
    const wc = window.frontwork?.windowControls
    if (!wc) return
    let active = true
    void wc.isMaximized().then((max) => {
      if (active) setIsMaximized(max)
    }).catch(() => undefined)
    const unsub = wc.onMaximizedChange((max) => {
      if (active) setIsMaximized(max)
    })
    return () => {
      active = false
      unsub()
    }
  }, [])

  const workspaceInitial = settings.workspaceName.trim().slice(0, 1).toUpperCase() || 'P'

  return (
    <Theme theme={getAstryxTheme(activeAstryxTheme)} mode="dark">
      <div className={`desktop-frame${isBrowserEdition ? ' is-browser-edition' : ''}`}>
        <div
          className={`app-titlebar${isMac ? ' is-mac' : ''}${activeView === 'Home' ? ' is-dashboard-hidden' : ''}${isBrowserEdition ? ' is-browser-edition' : ''}`}
          onDoubleClick={() => void window.frontwork?.windowControls?.toggleMaximize()}
        >
          <div className="titlebar-menus">
            <button type="button" className="titlebar-menu-btn" onClick={() => setActiveView('Home')}>Gosseye Design</button>
            <button type="button" className="titlebar-menu-btn" onClick={() => setActiveView('Projects')}>Workspace</button>
            <button type="button" className="titlebar-menu-btn" onClick={toggleSidebar}>View</button>
            <button type="button" className="titlebar-menu-btn" onClick={() => setPaletteOpen(true)}>Commands</button>
          </div>
          <div className="titlebar-drag-spacer" />
          {!isMac && !isBrowserEdition && (
            <div className="titlebar-window-controls" aria-label="Window controls">
              <button
                type="button"
                className="titlebar-wc-btn"
                aria-label="Minimize window"
                onClick={() => void window.frontwork?.windowControls?.minimize()}
              >
                ─
              </button>
              <button
                type="button"
                className="titlebar-wc-btn"
                aria-label={isMaximized ? 'Restore window' : 'Maximize window'}
                onClick={() => void window.frontwork?.windowControls?.toggleMaximize()}
              >
                {isMaximized ? '❐' : '□'}
              </button>
              <button
                type="button"
                className="titlebar-wc-btn is-close"
                aria-label="Close window"
                onClick={() => void window.frontwork?.windowControls?.close()}
              >
                ×
              </button>
            </div>
          )}
        </div>

        <div className={`app-shell${sidebarCollapsed ? ' is-sidebar-collapsed' : ''}${isBrowserEdition && activeView === 'Canvas' ? ' is-editor-view' : ''}`}>
        {activeView === 'Home' ? (
          <DashboardView
            workspaceName={settings.workspaceName}
            projects={projects}
            onNavigate={setActiveView}
            onOpenProject={openProject}
            onOpenScratchpad={() => {
              setActiveProjectId(null)
              setActiveView('Canvas')
            }}
            onCreateProject={createProject}
            onOpenPalette={() => setPaletteOpen(true)}
          />
        ) : (
          <>
        <DashboardSidebar
          activeView={activeView}
          onNavigate={setActiveView}
          projects={projects}
          activeProjectId={activeProjectId}
          componentsCount={components.length}
          workspaceName={settings.workspaceName}
          activeThemeName={activeAstryxMeta.name}
          collapsed={sidebarCollapsed}
          onToggleCollapse={toggleSidebar}
          onOpenPalette={() => setPaletteOpen(true)}
          onCreateProject={createProject}
          onOpenProject={openProject}
          aiAvailable={!isBrowserEdition}
          onOpenAiAssistant={() => {
            setActiveView('Canvas')
            setOpenAiPromptSignal((n) => n + 1)
          }}
        />

        <main className="main-area">
          <header className={`topbar${isBrowserEdition ? ' is-browser-edition' : ''}`}>
            {isBrowserEdition && activeView === 'Canvas' ? (
              <nav className="browser-document-tabs" aria-label="Workspace tabs">
                <button type="button" className="browser-document-tab" role="tab" aria-selected="false" onClick={() => setActiveView('Home')}>
                  <span aria-hidden="true">▦</span> Dashboard
                </button>
                <button type="button" className="browser-document-tab is-active" role="tab" aria-selected="true" onClick={() => setActiveView('Canvas')}>
                  <span aria-hidden="true">▱</span> {activeProject?.name || 'Scratchpad'}
                </button>
              </nav>
            ) : (
              <div className="breadcrumb">
                <span>{settings.workspaceName || 'Workspace'}</span>
                <span className="breadcrumb-divider">/</span>
                {activeView}
                {activeProject && activeView === 'Canvas' && (
                  <>
                    <span className="breadcrumb-divider">/</span>
                    {activeProject.name}
                  </>
                )}
              </div>
            )}

            <button
              type="button"
              className="topbar-command-trigger"
              aria-label="Open command palette"
              onClick={() => setPaletteOpen(true)}
            >
              <span aria-hidden="true">⌕</span>
              <span>{isBrowserEdition ? 'Search commands, Astryx, UI kit…' : 'Search commands, Astryx, UI kit, AI…'}</span>
              <kbd className="command-kbd">Ctrl+K</kbd>
            </button>

            <div className="topbar-actions">
              {isBrowserEdition && (
                <span className="browser-edition-notice" role="note" title="Projects are stored in this browser. Local code access, live website preview, AI, MCP, the remote kit registry, and OS-backed key storage remain desktop features.">
                  Browser edition
                </span>
              )}
              <Badge label={`Astryx · ${activeAstryxMeta.name}`} variant="neutral" />
              <button className="avatar-button" aria-label="Open settings" onClick={() => setActiveView('Settings')}>{workspaceInitial}</button>
            </div>
          </header>

          {activeView === 'Canvas' ? (
            <CanvasEditor
              key={activeProject?.id ?? 'scratch'}
              projectId={activeProject?.id}
              projectTitle={activeProject?.name}
              insertComponent={pendingComponent}
              insertTemplate={pendingTemplate}
              colorTokens={tokens}
              spacingTokens={spacingTokens}
              radiusTokens={radiusTokens}
              astryxTheme={activeAstryxTheme}
              canvasPrefs={settings.canvas}
              exportDefaults={settings.exportDefaults}
              aiConfig={aiConfig}
              aiAvailable={!isBrowserEdition}
              browserEdition={isBrowserEdition}
              animateCursors={animateCursors}
              defaultUseAstryx={settings.assistant?.defaultUseAstryx ?? true}
              openAiPromptSignal={openAiPromptSignal}
              initialAiPrompt={initialAiPrompt}
              onConsumeInitialAiPrompt={() => setInitialAiPrompt('')}
              onComponentInserted={() => setPendingComponent(null)}
              onTemplateInserted={() => setPendingTemplate(null)}
              onTitleChange={activeProject ? (title) => renameProject(activeProject.id, title) : undefined}
              onSaveComponent={saveComponent}
              onOpenSettings={() => setActiveView('Settings')}
            />
          ) : activeView === 'Projects' ? (
            <ProjectsView
              projects={projects}
              onCreate={createProject}
              onOpen={openProject}
              onRename={renameProject}
              onDuplicate={(project) => void duplicateProject(project)}
              onImportProjectJson={importProjectJson}
              onDelete={deleteProject}
            />
          ) : activeView === 'Libraries' ? (
            <LibrariesView
              components={components}
              tokens={tokens}
              spacingTokens={spacingTokens}
              radiusTokens={radiusTokens}
              activeAstryxTheme={activeAstryxTheme}
              browserEdition={isBrowserEdition}
              aiConfig={aiConfig}
              onCreateComponent={createComponent}
              onDeleteComponent={(component) => updateComponents(components.filter((item) => item.id !== component.id))}
              onInsertComponent={insertComponent}
              onInsertTemplate={insertTemplate}
              onCreateToken={createToken}
              onUpdateToken={updateTokenValue}
              onImportW3cTokens={importW3cTokens}
              onInstallKitPack={installKitPack}
              onApplyAiTheme={isBrowserEdition ? undefined : applyAiTheme}
              onSelectAstryxTheme={selectAstryxTheme}
              onImportAstryxThemeTokens={importAstryxThemeTokens}
              onDeleteToken={(token) => updateTokens(tokens.filter((item) => item.id !== token.id))}
              onOpenSettings={() => setActiveView('Settings')}
            />
          ) : (
            <SettingsView settings={settings} onChange={setSettings} aiAvailable={!isBrowserEdition} />
          )}
        </main>
          </>
        )}

        <CommandPalette
          open={paletteOpen}
          commands={isBrowserEdition ? commands.filter((command) => command.group !== 'AI') : commands}
          onClose={() => setPaletteOpen(false)}
        />
        </div>
      </div>
    </Theme>
  )
}

export default App
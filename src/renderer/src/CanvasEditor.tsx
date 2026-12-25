import { lazy, Suspense, useEffect, useRef, useState, type CSSProperties, type FormEvent, type PointerEvent as ReactPointerEvent } from 'react'
import {
  AI_PROVIDER_PRESETS,
  type AiCritiqueResult,
  type AiCritiqueSuggestion,
  type AiRequestConfig
} from '../../shared/aiTypes'
import type { AstryxPageTemplate } from '../../shared/astryxCatalog'
import { ensureDisplayFontsLoaded } from '../../shared/fontCatalog'
import type { DevelopmentProject, DevelopmentServerStatus } from '../../shared/developmentServer'
import type { ChangeSetSummary, DevServerLogEntry, SelectedLiveElement, VisualPatchRequest } from '../../shared/liveEditing'
import {
  createDefaultDocument,
  createDefaultPage,
  defaultCanvasPreferences,
  defaultExportPreferences,
  normalizeCanvasDocument,
  resolveColorToken,
  resolveScaleToken,
  type AstryxThemeId,
  type CanvasComment,
  type CanvasDocument,
  type CanvasElement,
  type CanvasFrame,
  type CanvasPage,
  type CanvasPreferences,
  type ColorToken,
  type ExportPreferences,
  type LibraryComponent,
  type RecoverySnapshot,
  type ScaleToken,
  type ShadowSize
} from '../../shared/schema'
import {
  AGENT_PERSONAS,
  buildCanvasChoreography,
  buildCritiqueChoreography,
  type ActiveAgentCursor,
  type ChoreographyStep
} from './canvas/agentChoreography'
import { AgentCursorLayer } from './canvas/AgentCursorLayer'
import { AiPromptBar, type AiPromptOptions } from './canvas/AiPromptBar'
import { alignElements, distributeElements, type AlignMode, type DistributeAxis } from './canvas/alignment'
import { CanvasEditorToolbar } from './canvas/CanvasEditorToolbar'
import { AstryxElementRenderer } from './canvas/AstryxElementRenderer'
import { isExternalLibraryItem } from './canvas/ExternalLibraryRenderer'
import { StudioElementRenderer } from './canvas/StudioElementRenderer'
import { resolveStudioComponent } from '../../shared/studioCatalog'
import { CanvasContextMenu, type ContextMenuAction } from './canvas/CanvasContextMenu'
import { computeResizedBounds, computeSnapPosition, RESIZE_HANDLES, type Rect, type ResizeHandle, type SnapGuide } from './canvas/geometry'
import { canRedo, canUndo, createHistory, pushHistory, redoHistory, replacePresent, undoHistory, type HistoryState } from './canvas/history'
import { InspectorPanel } from './canvas/InspectorPanel'
import { LayersPanel, type Selection } from './canvas/LayersPanel'
import { LiveElementInspector } from './live/LiveElementInspector'
import { LiveWebsiteViewport } from './live/LiveWebsiteViewport'

const ExportModal = lazy(() => import('./canvas/ExportModal').then((m) => ({ default: m.ExportModal })))
const DiffReviewModal = lazy(() => import('./live/DiffReviewModal').then((m) => ({ default: m.DiffReviewModal })))

function getShadowCss(shadow?: ShadowSize): string | undefined {
  if (shadow === 'sm') return '0 1px 3px rgba(24, 20, 40, 0.14)'
  if (shadow === 'md') return '0 6px 16px rgba(24, 20, 40, 0.16)'
  if (shadow === 'lg') return '0 14px 32px rgba(24, 20, 40, 0.22)'
  return undefined
}

function getFrameContentStyle(frame: CanvasFrame): CSSProperties {
  if (frame.layoutMode === 'flex-row' || frame.layoutMode === 'flex-col') {
    return {
      display: 'flex',
      flexDirection: frame.layoutMode === 'flex-row' ? 'row' : 'column',
      gap: frame.gap ?? 16,
      padding: frame.padding ?? 24,
      alignItems: frame.alignItems ?? 'flex-start',
      justifyContent: frame.justifyContent ?? 'flex-start',
      flexWrap: 'wrap'
    }
  }
  return {}
}

type DragState =
  | ({ mode: 'move' } & Selection & { pointerX: number; pointerY: number; originX: number; originY: number; multiOrigins?: Record<string, { x: number; y: number }> })
  | ({ mode: 'resize'; handle: ResizeHandle } & Selection & { pointerX: number; pointerY: number; origin: Rect })
  | { mode: 'pan'; pointerX: number; pointerY: number; scrollLeft: number; scrollTop: number }
  | { mode: 'marquee'; frameId: string; frameRect: DOMRect; startX: number; startY: number; currentX: number; currentY: number }

type PreviewViewport = 'desktop' | 'tablet' | 'mobile'
type PreviewSource = 'design' | 'website'

const storageKey = 'frontwork.canvas.v1'
const defaultDevelopmentCommand = 'npm run dev'

function loadDevelopmentCommand(key: string, fallback = defaultDevelopmentCommand) {
  try {
    return window.localStorage.getItem(key) ?? fallback
  } catch {
    return fallback
  }
}

function getLocalWebsitePreviewUrl(value: string): string | null {
  try {
    const url = new URL(value.trim())
    const isLoopbackHost = ['localhost', '127.0.0.1', '::1', '[::1]'].includes(url.hostname)
    if ((url.protocol !== 'http:' && url.protocol !== 'https:') || !isLoopbackHost || url.username || url.password) return null
    if (url.origin === window.location.origin) return null
    return url.href
  } catch {
    return null
  }
}

function loadWebsitePreviewUrl(key: string) {
  try {
    const saved = window.localStorage.getItem(key)
    return saved ? getLocalWebsitePreviewUrl(saved) ?? '' : ''
  } catch {
    return ''
  }
}

function createId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

function loadLocalDocument(key: string, title?: string): CanvasDocument {
  try {
    const saved: unknown = JSON.parse(window.localStorage.getItem(key) ?? 'null')
    if (!saved) return createDefaultDocument(title ?? 'Untitled design')
    return normalizeCanvasDocument(saved, title)
  } catch {
    return createDefaultDocument(title ?? 'Untitled design')
  }
}

function getActivePage(document: CanvasDocument): CanvasPage {
  return document.pages.find((page) => page.id === document.activePageId) ?? document.pages[0]
}

type CanvasEditorProps = {
  projectId?: string
  projectTitle?: string
  insertComponent?: LibraryComponent | null
  insertTemplate?: AstryxPageTemplate | null
  colorTokens?: ColorToken[]
  spacingTokens?: ScaleToken[]
  radiusTokens?: ScaleToken[]
  astryxTheme?: AstryxThemeId
  canvasPrefs?: CanvasPreferences
  exportDefaults?: ExportPreferences
  aiConfig?: AiRequestConfig
  aiAvailable?: boolean
  browserEdition?: boolean
  animateCursors?: boolean
  defaultUseAstryx?: boolean
  openAiPromptSignal?: number
  initialAiPrompt?: string
  onConsumeInitialAiPrompt?: () => void
  onComponentInserted?: () => void
  onTemplateInserted?: () => void
  onTitleChange?: (title: string) => void
  onSaveComponent?: (component: Omit<LibraryComponent, 'id'>) => void
  onOpenSettings?: () => void
}

function CanvasEditor({
  projectId,
  projectTitle,
  insertComponent,
  insertTemplate,
  colorTokens,
  spacingTokens,
  radiusTokens,
  astryxTheme = 'neutral',
  canvasPrefs,
  exportDefaults,
  aiConfig,
  aiAvailable = true,
  browserEdition = false,
  animateCursors = true,
  defaultUseAstryx = true,
  openAiPromptSignal = 0,
  initialAiPrompt,
  onConsumeInitialAiPrompt,
  onComponentInserted,
  onTemplateInserted,
  onTitleChange,
  onSaveComponent,
  onOpenSettings
}: CanvasEditorProps = {}) {
  const resolvedCanvasPrefs: CanvasPreferences = { ...defaultCanvasPreferences, ...(canvasPrefs ?? {}) }
  const resolvedExportDefaults: ExportPreferences = { ...defaultExportPreferences, ...(exportDefaults ?? {}) }
  const gridSize = resolvedCanvasPrefs.gridSize

  const storageProjectId = projectId ?? 'scratch'
  const documentStorageKey = projectId ? `frontwork.project.${projectId}.canvas.v1` : storageKey
  const websitePreviewStorageKey = projectId ? `frontwork.project.${projectId}.preview-url.v1` : 'frontwork.preview.url.v1'
  const developmentCommandStorageKey = projectId ? `frontwork.project.${projectId}.development-command.v1` : 'frontwork.development-command.v1'

  const resolvedAiConfig: AiRequestConfig = aiConfig ?? {
    provider: 'openrouter',
    baseUrl: AI_PROVIDER_PRESETS.openrouter.defaultBaseUrl,
    model: AI_PROVIDER_PRESETS.openrouter.defaultModel
  }
  const providerLabel = AI_PROVIDER_PRESETS[resolvedAiConfig.provider]?.label ?? 'AI'

  const [history, setHistory] = useState<HistoryState<CanvasDocument>>(() => createHistory(loadLocalDocument(documentStorageKey, projectTitle)))
  const [selection, setSelection] = useState<Selection | null>(() => {
    const initialDoc = loadLocalDocument(documentStorageKey, projectTitle)
    const firstFrame = getActivePage(initialDoc).frames[0]
    return firstFrame ? { type: 'frame', id: firstFrame.id } : null
  })
  const [zoom, setZoom] = useState(resolvedCanvasPrefs.defaultZoom)
  const [showGrid, setShowGrid] = useState(resolvedCanvasPrefs.showGrid)
  const [snapToGrid, setSnapToGrid] = useState(resolvedCanvasPrefs.snapToGrid)
  const [drag, setDrag] = useState<DragState | null>(null)
  const [snapGuides, setSnapGuides] = useState<SnapGuide[]>([])
  const [spacePressed, setSpacePressed] = useState(false)
  const [multiSelectedIds, setMultiSelectedIds] = useState<Set<string>>(() => new Set())
  const [canvasToast, setCanvasToast] = useState<string | null>(null)
  const toastTimerRef = useRef<number | null>(null)
  const [commentMode, setCommentMode] = useState(false)
  const [activeCommentId, setActiveCommentId] = useState<string | null>(null)
  const [previewMode, setPreviewMode] = useState(false)
  const [exportOpen, setExportOpen] = useState(false)
  const [previewSource, setPreviewSource] = useState<PreviewSource>('design')
  const [previewViewport, setPreviewViewport] = useState<PreviewViewport>('desktop')
  const [websitePreviewUrl, setWebsitePreviewUrl] = useState(() => loadWebsitePreviewUrl(websitePreviewStorageKey))
  const [websitePreviewInput, setWebsitePreviewInput] = useState(websitePreviewUrl)
  const [websitePreviewError, setWebsitePreviewError] = useState('')
  const [websitePreviewReload, setWebsitePreviewReload] = useState(0)
  const [websiteCompareMode, setWebsiteCompareMode] = useState<'single' | 'split'>('single')
  const [websiteRoute, setWebsiteRoute] = useState('/')
  const [websiteRouteInput, setWebsiteRouteInput] = useState('/')
  const [liveSelectMode, setLiveSelectMode] = useState(false)
  const [selectedLiveElement, setSelectedLiveElement] = useState<SelectedLiveElement | null>(null)
  const [stagingPatch, setStagingPatch] = useState(false)
  const [liveStageError, setLiveStageError] = useState('')
  const [devLogs, setDevLogs] = useState<DevServerLogEntry[]>([])
  const [consoleOpen, setConsoleOpen] = useState(false)
  const [changeSet, setChangeSet] = useState<ChangeSetSummary>({ diffs: [], canRevert: false, externalChanges: [] })
  const [diffModalOpen, setDiffModalOpen] = useState(false)
  const [applyingDiff, setApplyingDiff] = useState(false)
  const [diffFeedback, setDiffFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null)
  const [developmentServerCommand, setDevelopmentServerCommand] = useState(() => loadDevelopmentCommand(developmentCommandStorageKey, resolvedExportDefaults.defaultDevCommand))
  const [developmentProject, setDevelopmentProject] = useState<DevelopmentProject | null>(null)
  const [developmentServerStatus, setDevelopmentServerStatus] = useState<DevelopmentServerStatus>({ state: 'idle', message: '' })
  const [choosingProject, setChoosingProject] = useState(false)
  const [startingServer, setStartingServer] = useState(false)
  const [saveStatus, setSaveStatus] = useState<'saving' | 'saved' | 'error'>('saved')
  const [recoverySnapshot, setRecoverySnapshot] = useState<RecoverySnapshot | null>(null)
  const [aiPromptOpen, setAiPromptOpen] = useState(false)
  const [aiGenerating, setAiGenerating] = useState(false)
  const [aiPromptError, setAiPromptError] = useState('')
  const [recentPrompts, setRecentPrompts] = useState<string[]>([])
  const [activeCursors, setActiveCursors] = useState<ActiveAgentCursor[]>([])
  const [hiddenDuringChoreography, setHiddenDuringChoreography] = useState<Set<string>>(() => new Set())
  const [critique, setCritique] = useState<AiCritiqueResult | null>(null)
  const [critiqueBusy, setCritiqueBusy] = useState(false)
  const [critiqueError, setCritiqueError] = useState('')
  const choreographyTimersRef = useRef<number[]>([])
  const clipboardRef = useRef<CanvasElement | null>(null)
  const pasteCountRef = useRef(0)
  const [editingElementId, setEditingElementId] = useState<string | null>(null)
  const [editingText, setEditingText] = useState('')
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; title: string; actions: ContextMenuAction[] } | null>(null)

  const viewportRef = useRef<HTMLDivElement | null>(null)
  const hydratedRef = useRef(!window.frontwork?.storage)
  const hasUserEditedRef = useRef(false)
  const consumedInsertComponentRef = useRef<LibraryComponent | null>(null)
  const consumedInsertTemplateRef = useRef<AstryxPageTemplate | null>(null)
  const dragHasMovedRef = useRef(false)
  const shortcutsRef = useRef<{ handleKeyDown: (event: KeyboardEvent) => void; clearSpace: () => void }>({
    handleKeyDown: () => undefined,
    clearSpace: () => undefined
  })

  const document = history.present
  const activePage = getActivePage(document)
  const { frames, elements } = activePage
  const documentRef = useRef(document)
  documentRef.current = document

  const selectedFrame = selection?.type === 'frame'
    ? frames.find((frame) => frame.id === selection.id)
    : frames.find((frame) => frame.id === elements.find((element) => element.id === selection?.id)?.frameId)
  const selectedElement = selection?.type === 'element' ? elements.find((element) => element.id === selection.id) : undefined
  const previewFrame = selectedFrame ?? frames[0]
  const previewWidth = previewViewport === 'mobile' ? 390 : previewViewport === 'tablet' ? 768 : previewFrame?.width ?? 1024
  const surfaceWidth = Math.max(1400, ...frames.map((frame) => frame.x + frame.width + 160))
  const surfaceHeight = Math.max(1000, ...frames.map((frame) => frame.y + frame.height + 160))

  const effectiveWebsiteUrl = (() => {
    if (!websitePreviewUrl) return ''
    if (!websiteRoute || websiteRoute === '/') return websitePreviewUrl
    try {
      const base = new URL(websitePreviewUrl)
      return new URL(websiteRoute.startsWith('/') ? websiteRoute : `/${websiteRoute}`, base.origin).href
    } catch {
      return websitePreviewUrl
    }
  })()

  useEffect(() => {
    const trimmed = websiteRouteInput.trim() || '/'
    if (trimmed === websiteRoute) return
    const timer = window.setTimeout(() => {
      setWebsiteRoute(trimmed)
      setSelectedLiveElement(null)
    }, 350)
    return () => window.clearTimeout(timer)
  }, [websiteRouteInput, websiteRoute])

  useEffect(() => () => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current)
      toastTimerRef.current = null
    }
  }, [])

  // Hydrate document and check for crash recovery snapshot from filesystem storage when running in Electron.
  useEffect(() => {
    const storageBridge = window.frontwork?.storage
    hasUserEditedRef.current = false
    if (!storageBridge) {
      hydratedRef.current = true
      return
    }
    hydratedRef.current = false
    let active = true
    void Promise.all([
      storageBridge.loadDocument(storageProjectId, projectTitle),
      storageBridge.loadRecovery(storageProjectId)
    ]).then(([diskDoc, snapshot]) => {
      if (!active) return
      setHistory(createHistory(diskDoc))
      const firstFrame = getActivePage(diskDoc).frames[0]
      setSelection(firstFrame ? { type: 'frame', id: firstFrame.id } : null)
      if (snapshot && JSON.stringify(snapshot.document) !== JSON.stringify(diskDoc)) {
        setRecoverySnapshot(snapshot)
      } else {
        setRecoverySnapshot(null)
      }
    }).catch(() => undefined).finally(() => {
      if (active) hydratedRef.current = true
    })
    return () => { active = false }
  }, [storageProjectId])

  useEffect(() => {
    const bridge = window.frontwork
    if (!bridge) return
    let mounted = true
    const receiveStatus = (status: DevelopmentServerStatus) => {
      if (!mounted) return
      setDevelopmentServerStatus(status)
      if (status.url) {
        const url = getLocalWebsitePreviewUrl(status.url)
        if (url) {
          setWebsitePreviewUrl(url)
          setWebsitePreviewInput(url)
          setWebsitePreviewError('')
          setSelectedLiveElement(null)
          try {
            window.localStorage.setItem(websitePreviewStorageKey, url)
          } catch {
            // The preview remains available for this session if local storage is unavailable.
          }
        }
      }
    }
    const unsubscribe = bridge.onDevelopmentServerStatus(receiveStatus)
    void bridge.getDevelopmentServerStatus().then(receiveStatus).catch(() => undefined)

    const unsubscribeLogs = bridge.onDevelopmentServerLogs?.((entries) => {
      if (!mounted) return
      setDevLogs((current) => [...current, ...entries].slice(-500))
    })
    void bridge.getDevelopmentServerLogs?.().then((initialLogs) => {
      if (mounted && initialLogs) setDevLogs(initialLogs)
    }).catch(() => undefined)

    const unsubscribeExternal = bridge.liveCode?.onExternalChange((paths) => {
      if (!mounted) return
      setChangeSet((current) => ({ ...current, externalChanges: paths }))
    })
    void bridge.liveCode?.getChangeSet().then((summary) => {
      if (mounted && summary) setChangeSet(summary)
    }).catch(() => undefined)

    return () => {
      mounted = false
      unsubscribe()
      unsubscribeLogs?.()
      unsubscribeExternal?.()
    }
  }, [websitePreviewStorageKey])

  // Debounced recovery + autosave to localStorage & Electron storage (gated on hydration and real edits).
  useEffect(() => {
    if (!hydratedRef.current || !hasUserEditedRef.current) return
    let effectActive = true
    setSaveStatus('saving')
    const storageBridge = window.frontwork?.storage
    const recoveryDelay = Math.min(250, Math.max(40, Math.floor(resolvedCanvasPrefs.autosaveDelayMs / 2)))
    const recoveryTimeout = storageBridge
      ? window.setTimeout(() => {
          if (!effectActive) return
          void storageBridge.saveRecovery(storageProjectId, document).catch(() => undefined)
        }, recoveryDelay)
      : undefined

    const timeout = window.setTimeout(() => {
      if (recoveryTimeout !== undefined) window.clearTimeout(recoveryTimeout)
      let localOk = true
      if (window.frontwork?.platform !== 'web') {
        try {
          window.localStorage.setItem(documentStorageKey, JSON.stringify(document))
        } catch {
          localOk = false
        }
      }
      if (storageBridge) {
        void storageBridge.saveDocument(storageProjectId, document)
          .then(() => storageBridge.clearRecovery(storageProjectId))
          .then(() => {
            if (effectActive) setSaveStatus(localOk ? 'saved' : 'error')
          })
          .catch(() => {
            if (effectActive) setSaveStatus('error')
          })
      } else {
        if (effectActive) setSaveStatus(localOk ? 'saved' : 'error')
      }
    }, resolvedCanvasPrefs.autosaveDelayMs)

    return () => {
      effectActive = false
      if (recoveryTimeout !== undefined) window.clearTimeout(recoveryTimeout)
      window.clearTimeout(timeout)
    }
  }, [document, documentStorageKey, storageProjectId, resolvedCanvasPrefs.autosaveDelayMs])

  // Flush document on unmount only when hydrated and modified.
  useEffect(() => () => {
    if (!hydratedRef.current || !hasUserEditedRef.current) return
    if (window.frontwork?.platform !== 'web') {
      try {
        window.localStorage.setItem(documentStorageKey, JSON.stringify(documentRef.current))
      } catch {
        // Local storage may be unavailable or full.
      }
    }
    const storageBridge = window.frontwork?.storage
    if (storageBridge) {
      void storageBridge.saveDocument(storageProjectId, documentRef.current).catch(() => undefined)
    }
  }, [documentStorageKey, storageProjectId])

  function commitDocument(updater: (current: CanvasDocument) => CanvasDocument) {
    hasUserEditedRef.current = true
    setHistory((current) => pushHistory(current, updater(current.present)))
  }

  function liveUpdateDocument(updater: (current: CanvasDocument) => CanvasDocument) {
    setHistory((current) => replacePresent(current, updater(current.present)))
  }

  function updateActivePage(updater: (page: CanvasPage) => CanvasPage, commit = true) {
    const fn = commit ? commitDocument : liveUpdateDocument
    fn((current) => {
      const targetPageId = getActivePage(current).id
      return {
        ...current,
        pages: current.pages.map((page) => page.id === targetPageId ? updater(page) : page)
      }
    })
  }

  function select(next: Selection | null, additive = false, ignoreGroup = false) {
    if (additive && next?.type === 'element') {
      setMultiSelectedIds((current) => {
        const updated = new Set(current)
        if (selection?.type === 'element') updated.add(selection.id)
        if (updated.has(next.id)) updated.delete(next.id)
        else updated.add(next.id)
        return updated
      })
      setSelection(next)
      return
    }
    if (next?.type === 'element') {
      const targetEl = elements.find((el) => el.id === next.id)
      if (!ignoreGroup && targetEl?.groupId) {
        const groupMembers = elements.filter((el) => el.groupId === targetEl.groupId).map((el) => el.id)
        setMultiSelectedIds(new Set(groupMembers))
      } else {
        setMultiSelectedIds(new Set([next.id]))
      }
    } else {
      setMultiSelectedIds(new Set())
    }
    setSelection(next)
  }

  function handleAlign(mode: AlignMode) {
    if (multiSelectedIds.size < 2) return
    updateActivePage((page) => ({ ...page, elements: alignElements(page.elements, multiSelectedIds, mode) }))
  }

  function handleDistribute(axis: DistributeAxis) {
    if (multiSelectedIds.size < 3) return
    updateActivePage((page) => ({ ...page, elements: distributeElements(page.elements, multiSelectedIds, axis) }))
  }

  function showToast(message: string) {
    setCanvasToast(message)
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    toastTimerRef.current = window.setTimeout(() => {
      setCanvasToast(null)
      toastTimerRef.current = null
    }, 1800)
  }

  function groupSelectedElements() {
    if (multiSelectedIds.size < 2) return
    const nextGroupId = createId('group')
    const count = multiSelectedIds.size
    updateActivePage((page) => ({
      ...page,
      elements: page.elements.map((el) => (multiSelectedIds.has(el.id) ? { ...el, groupId: nextGroupId } : el))
    }))
    showToast(`Grouped ${count} layers`)
  }

  function ungroupSelectedElements(groupIdOverride?: string) {
    const groupIdsToClear = new Set<string>()
    if (groupIdOverride) groupIdsToClear.add(groupIdOverride)
    const targetIds = new Set(multiSelectedIds)
    if (selection?.type === 'element') targetIds.add(selection.id)
    for (const el of elements) {
      if (targetIds.has(el.id) && el.groupId) groupIdsToClear.add(el.groupId)
    }
    if (groupIdsToClear.size === 0) return
    updateActivePage((page) => ({
      ...page,
      elements: page.elements.map((el) => (el.groupId && groupIdsToClear.has(el.groupId) ? { ...el, groupId: undefined } : el))
    }))
    showToast('Ungrouped layers')
  }

  function addCommentOnFrame(frameId: string, x: number, y: number) {
    const body = window.prompt('Add a canvas review comment:')?.trim()
    if (!body) return
    const comment: CanvasComment = {
      id: createId('comment'),
      frameId,
      x: Math.max(12, Math.round(x)),
      y: Math.max(12, Math.round(y)),
      author: 'Reviewer',
      body,
      createdAt: Date.now(),
      resolved: false
    }
    updateActivePage((page) => ({ ...page, comments: [...(page.comments ?? []), comment] }))
    setActiveCommentId(comment.id)
    setCommentMode(false)
  }

  function toggleResolveComment(commentId: string) {
    updateActivePage((page) => ({
      ...page,
      comments: (page.comments ?? []).map((c) => c.id === commentId ? { ...c, resolved: !c.resolved } : c)
    }))
  }

  function deleteComment(commentId: string) {
    updateActivePage((page) => ({
      ...page,
      comments: (page.comments ?? []).filter((c) => c.id !== commentId)
    }))
    if (activeCommentId === commentId) setActiveCommentId(null)
  }

  function undo() {
    hasUserEditedRef.current = true
    setHistory((current) => undoHistory(current))
  }

  function redo() {
    hasUserEditedRef.current = true
    setHistory((current) => redoHistory(current))
  }

  function addPage() {
    const pageId = createId('page')
    const newPage = createDefaultPage(pageId, `Page ${document.pages.length + 1}`)
    newPage.frames[0].id = createId('frame')
    commitDocument((current) => ({
      ...current,
      activePageId: pageId,
      pages: [...current.pages, newPage]
    }))
    select({ type: 'frame', id: newPage.frames[0].id })
  }

  function selectPage(pageId: string) {
    const target = document.pages.find((page) => page.id === pageId)
    if (!target) return
    liveUpdateDocument((current) => ({ ...current, activePageId: pageId }))
    select(target.frames[0] ? { type: 'frame', id: target.frames[0].id } : null)
  }

  function deletePage(pageId: string) {
    if (document.pages.length <= 1) return
    const remaining = document.pages.filter((page) => page.id !== pageId)
    const nextActive = pageId === document.activePageId ? remaining[0] : getActivePage(document)
    commitDocument((current) => ({
      ...current,
      activePageId: nextActive.id,
      pages: remaining
    }))
    select(nextActive.frames[0] ? { type: 'frame', id: nextActive.frames[0].id } : null)
  }

  function addFrame() {
    const x = Math.max(80, ...frames.map((frame) => frame.x + frame.width + 120))
    const presetDims = resolvedCanvasPrefs.defaultFramePreset === 'mobile'
      ? { width: 390, height: 844 }
      : resolvedCanvasPrefs.defaultFramePreset === 'tablet'
        ? { width: 768, height: 1024 }
        : { width: 760, height: 540 }
    const frame: CanvasFrame = {
      id: createId('frame'),
      name: `Frame ${frames.length + 1}`,
      x,
      y: 120,
      width: presetDims.width,
      height: presetDims.height,
      background: '#ffffff'
    }
    updateActivePage((page) => ({ ...page, frames: [...page.frames, frame] }))
    select({ type: 'frame', id: frame.id })
  }

  function addElement(type: CanvasElement['type'], extra: Partial<CanvasElement> = {}) {
    const frame = selectedFrame ?? frames[0]
    if (!frame) return
    const count = elements.filter((element) => element.frameId === frame.id).length
    const names: Record<CanvasElement['type'], string> = { text: 'Text', rectangle: 'Rectangle', button: 'Button', image: 'Image' }
    const element: CanvasElement = {
      id: createId(type),
      frameId: frame.id,
      type,
      name: extra.name ?? `${names[type]} ${count + 1}`,
      x: 64 + count * 24,
      y: 64 + count * 24,
      width: type === 'text' ? 220 : type === 'button' ? 150 : type === 'image' ? 260 : 180,
      height: type === 'text' ? 48 : type === 'button' ? 44 : type === 'image' ? 180 : 120,
      text: type === 'text' ? 'Add your text' : type === 'button' ? 'Button' : '',
      color: type === 'button' ? '#ffffff' : '#292735',
      background: type === 'button' ? '#6f5be8' : type === 'rectangle' ? '#eeeaff' : type === 'image' ? '#f0eef7' : 'transparent',
      opacity: 1,
      visible: true,
      locked: false,
      ...extra
    }
    updateActivePage((page) => ({ ...page, elements: [...page.elements, element] }))
    select({ type: 'element', id: element.id })
  }

  async function addImageElement() {
    const storageBridge = window.frontwork?.storage
    if (storageBridge) {
      try {
        const asset = await storageBridge.importImage(storageProjectId)
        if (!asset) return
        addElement('image', { name: asset.name, imageUrl: asset.url, imageFit: 'cover' })
        return
      } catch {
        // Fall through to placeholder if native picker fails.
      }
    }
    addElement('image', { imageFit: 'cover' })
  }

  useEffect(() => {
    if (!insertComponent) {
      consumedInsertComponentRef.current = null
      return
    }
    if (consumedInsertComponentRef.current === insertComponent) return
    consumedInsertComponentRef.current = insertComponent
    const frame = selectedFrame ?? frames[0]
    if (!frame) return
    const count = elements.filter((element) => element.frameId === frame.id).length
    const element: CanvasElement = {
      ...insertComponent,
      id: createId(insertComponent.type),
      componentId: insertComponent.id,
      frameId: frame.id,
      name: insertComponent.name,
      x: 64 + count * 24,
      y: 64 + count * 24,
      opacity: 1,
      visible: true,
      locked: false
    }
    updateActivePage((page) => ({ ...page, elements: [...page.elements, element] }))
    select({ type: 'element', id: element.id })
    onComponentInserted?.()
  }, [insertComponent])

  useEffect(() => {
    if (elements.some((el) => Boolean(el.fontFamily))) {
      ensureDisplayFontsLoaded()
    }
  }, [elements])

  function duplicateSelection() {
    if (!selection || selection.type !== 'element') return
    if (multiSelectedIds.size >= 2) {
      const targets = elements.filter((el) => multiSelectedIds.has(el.id))
      if (targets.length === 0) return
      const copies: CanvasElement[] = targets.map((el) => ({
        ...el,
        id: createId(el.type),
        groupId: undefined,
        name: `${el.name} copy`,
        x: el.x + 20,
        y: el.y + 20
      }))
      updateActivePage((page) => ({ ...page, elements: [...page.elements, ...copies] }))
      setMultiSelectedIds(new Set(copies.map((c) => c.id)))
      setSelection({ type: 'element', id: copies[0].id })
      showToast(`Duplicated ${copies.length} layers`)
      return
    }
    if (!selectedElement) return
    const copy: CanvasElement = {
      ...selectedElement,
      id: createId(selectedElement.type),
      groupId: undefined,
      name: `${selectedElement.name} copy`,
      x: selectedElement.x + 20,
      y: selectedElement.y + 20
    }
    updateActivePage((page) => ({ ...page, elements: [...page.elements, copy] }))
    select({ type: 'element', id: copy.id })
  }

  function deleteSelection() {
    if (!selection) return
    if (selection.type === 'element') {
      const idsToDelete = multiSelectedIds.size >= 2 ? new Set(multiSelectedIds) : new Set([selection.id])
      updateActivePage((page) => ({ ...page, elements: page.elements.filter((element) => !idsToDelete.has(element.id)) }))
      select(selectedFrame ? { type: 'frame', id: selectedFrame.id } : null)
      showToast(idsToDelete.size > 1 ? `Deleted ${idsToDelete.size} layers` : 'Deleted layer')
      return
    }
    if (frames.length <= 1) return

    const deletedFrameId = selection.id
    const remainingFrame = frames.find((frame) => frame.id !== deletedFrameId)
    if (activeCommentId && (activePage.comments ?? []).some((c) => c.id === activeCommentId && c.frameId === deletedFrameId)) {
      setActiveCommentId(null)
    }
    updateActivePage((page) => ({
      ...page,
      frames: page.frames.filter((frame) => frame.id !== deletedFrameId),
      elements: page.elements
        .filter((element) => element.frameId !== deletedFrameId)
        .map((element) => element.linkFrameId === deletedFrameId ? { ...element, linkFrameId: undefined } : element),
      comments: (page.comments ?? []).filter((comment) => comment.frameId !== deletedFrameId)
    }))
    select(remainingFrame ? { type: 'frame', id: remainingFrame.id } : null)
  }

  function moveElementOrder(id: string, direction: 'up' | 'down') {
    const target = elements.find((el) => el.id === id)
    if (!target) return
    const siblings = elements.filter((el) => el.frameId === target.frameId)
    const siblingIndex = siblings.findIndex((el) => el.id === id)
    const swapIndex = direction === 'up' ? siblingIndex + 1 : siblingIndex - 1
    if (swapIndex < 0 || swapIndex >= siblings.length) return

    const swapId = siblings[swapIndex].id
    const idxA = elements.findIndex((el) => el.id === id)
    const idxB = elements.findIndex((el) => el.id === swapId)
    const reordered = [...elements]
    ;[reordered[idxA], reordered[idxB]] = [reordered[idxB], reordered[idxA]]
    updateActivePage((page) => ({ ...page, elements: reordered }))
  }

  function zoomToFit() {
    const targetFrame = selectedFrame ?? frames[0]
    const vp = viewportRef.current
    if (!targetFrame || !vp || vp.clientWidth <= 0 || vp.clientHeight <= 0) {
      setZoom(0.8)
      return
    }
    const padX = 120
    const padY = 160
    const scaleX = (vp.clientWidth - padX) / targetFrame.width
    const scaleY = (vp.clientHeight - padY) / targetFrame.height
    const fitted = Math.min(1.5, Math.max(0.3, Math.round(Math.min(scaleX, scaleY) * 10) / 10))
    setZoom(fitted)
  }

  shortcutsRef.current = {
    handleKeyDown: (event: KeyboardEvent) => {
      const target = event.target
      const isEditingText = target instanceof HTMLElement && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))
      if (isEditingText) return
      if (exportOpen || diffModalOpen || contextMenu || editingElementId) return

      const mod = event.ctrlKey || event.metaKey
      if (aiAvailable && mod && event.key.toLowerCase() === 'j') {
        event.preventDefault()
        setPreviewMode(false)
        setAiPromptOpen((open) => !open)
        return
      }
      if (previewMode) return

      if (mod && event.key.toLowerCase() === 'z') {
        event.preventDefault()
        if (event.shiftKey) redo()
        else undo()
        return
      }
      if (mod && event.key.toLowerCase() === 'y') {
        event.preventDefault()
        redo()
        return
      }
      if (mod && event.key.toLowerCase() === 'c' && selectedElement) {
        event.preventDefault()
        clipboardRef.current = { ...selectedElement }
        pasteCountRef.current = 0
        return
      }
      if (mod && event.key.toLowerCase() === 'v' && clipboardRef.current) {
        event.preventDefault()
        const frame = selectedFrame ?? frames[0]
        if (!frame) return
        pasteCountRef.current += 1
        const offset = 24 * pasteCountRef.current
        const pasted: CanvasElement = {
          ...clipboardRef.current,
          id: createId(clipboardRef.current.type),
          frameId: frame.id,
          groupId: undefined,
          name: `${clipboardRef.current.name} copy`,
          x: clipboardRef.current.x + offset,
          y: clipboardRef.current.y + offset
        }
        updateActivePage((page) => ({ ...page, elements: [...page.elements, pasted] }))
        select({ type: 'element', id: pasted.id })
        return
      }
      if (mod && event.key.toLowerCase() === 'd') {
        event.preventDefault()
        duplicateSelection()
        return
      }
      if (mod && event.key.toLowerCase() === 'g') {
        event.preventDefault()
        if (event.shiftKey) ungroupSelectedElements()
        else groupSelectedElements()
        return
      }
      if (mod && event.key === '0') {
        event.preventDefault()
        setZoom(1)
        return
      }
      if (event.shiftKey && (event.key === '!' || event.code === 'Digit1')) {
        event.preventDefault()
        zoomToFit()
        return
      }
      if (event.key === '[' && selectedElement) {
        event.preventDefault()
        moveElementOrder(selectedElement.id, 'down')
        return
      }
      if (event.key === ']' && selectedElement) {
        event.preventDefault()
        moveElementOrder(selectedElement.id, 'up')
        return
      }
      if (event.code === 'Space') {
        event.preventDefault()
        if (!event.repeat) setSpacePressed(true)
        return
      }
      if (event.key === 'Delete' || event.key === 'Backspace') {
        event.preventDefault()
        deleteSelection()
        return
      }
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key) && selectedElement && !selectedElement.locked) {
        event.preventDefault()
        const step = event.shiftKey ? 10 : 1
        const dx = event.key === 'ArrowLeft' ? -step : event.key === 'ArrowRight' ? step : 0
        const dy = event.key === 'ArrowUp' ? -step : event.key === 'ArrowDown' ? step : 0
        if (multiSelectedIds.size >= 2) {
          updateActivePage((page) => ({
            ...page,
            elements: page.elements.map((el) =>
              multiSelectedIds.has(el.id) && !el.locked
                ? { ...el, x: Math.max(0, el.x + dx), y: Math.max(0, el.y + dy) }
                : el
            )
          }))
        } else {
          updateElement(selectedElement.id, {
            x: Math.max(0, selectedElement.x + dx),
            y: Math.max(0, selectedElement.y + dy)
          })
        }
      }
    },
    clearSpace: () => setSpacePressed(false)
  }

  // Keyboard shortcuts: Undo/Redo, Copy/Paste, Duplicate, Nudge, Layer Order, Delete, Space-pan, Zoom.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => shortcutsRef.current.handleKeyDown(event)
    const onKeyUp = (event: KeyboardEvent) => {
      if (event.code === 'Space') shortcutsRef.current.clearSpace()
    }
    const onBlur = () => shortcutsRef.current.clearSpace()

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', onBlur)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', onBlur)
    }
  }, [])

  // Native non-passive wheel listener for pinch/ctrl-wheel zoom without scroll console warnings.
  useEffect(() => {
    const vp = viewportRef.current
    if (!vp) return
    const onWheel = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) return
      event.preventDefault()
      const delta = event.deltaY < 0 ? 0.1 : -0.1
      setZoom((current) => Math.min(2, Math.max(0.3, Math.round((current + delta) * 10) / 10)))
    }
    vp.addEventListener('wheel', onWheel, { passive: false })
    return () => vp.removeEventListener('wheel', onWheel)
  }, [])

  function startMoveDrag(event: ReactPointerEvent<HTMLElement>, target: Selection, x: number, y: number) {
    if (event.button !== 0 || spacePressed || commentMode) return
    if (event.shiftKey && target.type === 'element') {
      event.preventDefault()
      event.stopPropagation()
      select(target, true)
      return
    }
    let activeDragIds: Set<string> | null = null
    if (target.type === 'element') {
      const el = elements.find((item) => item.id === target.id)
      const parentFrame = el ? frames.find((f) => f.id === el.frameId) : undefined
      const isInFlexFrame = parentFrame?.layoutMode === 'flex-row' || parentFrame?.layoutMode === 'flex-col'
      if (el?.locked || isInFlexFrame) {
        select(target, false, event.altKey)
        return
      }
      if (!event.altKey && multiSelectedIds.has(target.id) && multiSelectedIds.size >= 2) {
        activeDragIds = new Set(multiSelectedIds)
      } else if (!event.altKey && el?.groupId) {
        activeDragIds = new Set(elements.filter((item) => item.groupId === el.groupId).map((item) => item.id))
      }
    }
    event.preventDefault()
    event.stopPropagation()
    event.currentTarget.setPointerCapture?.(event.pointerId)
    if (activeDragIds && activeDragIds.size >= 2) {
      setMultiSelectedIds(activeDragIds)
      setSelection(target)
    } else {
      select(target, false, event.altKey)
    }
    const multiOrigins: Record<string, { x: number; y: number }> | undefined =
      activeDragIds && activeDragIds.size >= 2
        ? Object.fromEntries(
            elements
              .filter((item) => activeDragIds!.has(item.id) && !item.locked)
              .map((item) => [item.id, { x: item.x, y: item.y }])
          )
        : undefined
    dragHasMovedRef.current = false
    setDrag({ mode: 'move', ...target, pointerX: event.clientX, pointerY: event.clientY, originX: x, originY: y, multiOrigins })
  }

  function startResizeDrag(event: ReactPointerEvent<HTMLElement>, target: Selection, handle: ResizeHandle, origin: Rect) {
    if (event.button !== 0) return
    event.preventDefault()
    event.stopPropagation()
    event.currentTarget.setPointerCapture?.(event.pointerId)
    select(target)
    dragHasMovedRef.current = false
    setDrag({ mode: 'resize', handle, ...target, pointerX: event.clientX, pointerY: event.clientY, origin })
  }

  function startViewportPan(event: ReactPointerEvent<HTMLDivElement>) {
    if ((event.button === 1 || (event.button === 0 && spacePressed)) && viewportRef.current) {
      event.preventDefault()
      event.currentTarget.setPointerCapture?.(event.pointerId)
      setDrag({
        mode: 'pan',
        pointerX: event.clientX,
        pointerY: event.clientY,
        scrollLeft: viewportRef.current.scrollLeft,
        scrollTop: viewportRef.current.scrollTop
      })
    }
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    if (!drag) return
    if (drag.mode === 'pan') {
      if (viewportRef.current) {
        viewportRef.current.scrollLeft = drag.scrollLeft - (event.clientX - drag.pointerX)
        viewportRef.current.scrollTop = drag.scrollTop - (event.clientY - drag.pointerY)
      }
      return
    }
    if (drag.mode === 'marquee') {
      const currentX = (event.clientX - drag.frameRect.left) / zoom
      const currentY = (event.clientY - drag.frameRect.top) / zoom
      setDrag({ ...drag, currentX, currentY })
      return
    }

    const dx = (event.clientX - drag.pointerX) / zoom
    const dy = (event.clientY - drag.pointerY) / zoom
    if (dx === 0 && dy === 0) return

    if (drag.mode === 'move') {
      const shouldCommit = !dragHasMovedRef.current
      if (shouldCommit) dragHasMovedRef.current = true
      const snapVal = (v: number) => snapToGrid ? Math.round(v / gridSize) * gridSize : Math.round(v)
      const rawX = Math.max(0, snapVal(drag.originX + dx))
      const rawY = Math.max(0, snapVal(drag.originY + dy))
      if (drag.type === 'frame') {
        updateActivePage((page) => ({
          ...page,
          frames: page.frames.map((frame) => frame.id === drag.id ? { ...frame, x: rawX, y: rawY } : frame)
        }), shouldCommit)
      } else {
        const currentEl = elements.find((el) => el.id === drag.id)
        if (!currentEl) return
        const movingIds = drag.multiOrigins ? new Set(Object.keys(drag.multiOrigins)) : new Set([drag.id])
        const siblings = elements
          .filter((el) => el.frameId === currentEl.frameId && !movingIds.has(el.id) && el.visible !== false)
          .map((el) => ({ x: el.x, y: el.y, width: el.width, height: el.height }))
        const snapped = computeSnapPosition(
          { x: rawX, y: rawY, width: currentEl.width, height: currentEl.height },
          siblings
        )
        setSnapGuides(snapped.guides)
        const appliedDx = snapped.x - drag.originX
        const appliedDy = snapped.y - drag.originY
        updateActivePage((page) => ({
          ...page,
          elements: page.elements.map((element) => {
            if (drag.multiOrigins && drag.multiOrigins[element.id]) {
              const orig = drag.multiOrigins[element.id]
              return { ...element, x: Math.max(0, Math.round(orig.x + appliedDx)), y: Math.max(0, Math.round(orig.y + appliedDy)) }
            }
            return element.id === drag.id ? { ...element, x: snapped.x, y: snapped.y } : element
          })
        }), shouldCommit)
      }
      return
    }

    if (drag.mode === 'resize') {
      const shouldCommit = !dragHasMovedRef.current
      if (shouldCommit) dragHasMovedRef.current = true
      const resized = computeResizedBounds(drag.origin, drag.handle, dx, dy, {
        minWidth: drag.type === 'frame' ? 160 : 24,
        minHeight: drag.type === 'frame' ? 120 : 20,
        preserveAspect: event.shiftKey
      })
      if (drag.type === 'frame') {
        updateActivePage((page) => ({
          ...page,
          frames: page.frames.map((frame) => frame.id === drag.id ? { ...frame, ...resized } : frame)
        }), shouldCommit)
      } else {
        updateActivePage((page) => ({
          ...page,
          elements: page.elements.map((element) => element.id === drag.id ? { ...element, ...resized } : element)
        }), shouldCommit)
      }
    }
  }

  function endPointerInteraction() {
    dragHasMovedRef.current = false
    if (drag?.mode === 'marquee') {
      const minX = Math.min(drag.startX, drag.currentX)
      const maxX = Math.max(drag.startX, drag.currentX)
      const minY = Math.min(drag.startY, drag.currentY)
      const maxY = Math.max(drag.startY, drag.currentY)
      if (maxX - minX >= 4 || maxY - minY >= 4) {
        const hitIds = elements
          .filter((el) =>
            el.frameId === drag.frameId &&
            el.visible !== false &&
            el.x + el.width >= minX &&
            el.x <= maxX &&
            el.y + el.height >= minY &&
            el.y <= maxY
          )
          .map((el) => el.id)
        if (hitIds.length > 0) {
          setMultiSelectedIds(new Set(hitIds))
          setSelection({ type: 'element', id: hitIds[0] })
        }
      }
      setDrag(null)
      return
    }
    if (drag) {
      setDrag(null)
      setSnapGuides([])
    }
  }

  function updateFrame(id: string, changes: Partial<CanvasFrame>) {
    updateActivePage((page) => ({
      ...page,
      frames: page.frames.map((frame) => frame.id === id ? { ...frame, ...changes } : frame)
    }))
  }

  function updateElement(id: string, changes: Partial<CanvasElement>) {
    updateActivePage((page) => ({
      ...page,
      elements: page.elements.map((element) => element.id === id ? { ...element, ...changes } : element)
    }))
  }

  function restoreRecoverySnapshot() {
    if (!recoverySnapshot) return
    hasUserEditedRef.current = true
    setHistory(createHistory(recoverySnapshot.document))
    const firstFrame = getActivePage(recoverySnapshot.document).frames[0]
    select(firstFrame ? { type: 'frame', id: firstFrame.id } : null)
    setRecoverySnapshot(null)
    void window.frontwork?.storage?.clearRecovery(storageProjectId).catch(() => undefined)
  }

  function dismissRecoverySnapshot() {
    setRecoverySnapshot(null)
    void window.frontwork?.storage?.clearRecovery(storageProjectId).catch(() => undefined)
  }

  function loadWebsitePreview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const url = getLocalWebsitePreviewUrl(websitePreviewInput)
    if (!url) {
      setWebsitePreviewError('Use an HTTP(S) address on localhost, 127.0.0.1, or ::1 that is different from Gosseye Design.')
      return
    }
    setWebsitePreviewUrl(url)
    setWebsitePreviewInput(url)
    setWebsitePreviewError('')
    setWebsitePreviewReload(0)
    setSelectedLiveElement(null)
    try {
      window.localStorage.setItem(websitePreviewStorageKey, url)
    } catch {
      // The preview remains available for this session if local storage is unavailable.
    }
  }

  async function chooseDevelopmentProject() {
    const bridge = window.frontwork
    if (!bridge?.selectDevelopmentProject) {
      setDevelopmentServerStatus({ state: 'error', message: 'Project selection requires the Gosseye Design desktop app.' })
      return
    }
    setChoosingProject(true)
    try {
      const project = await bridge.selectDevelopmentProject()
      if (project) {
        setDevelopmentProject(project)
        if (project.hasDevScript && !developmentServerCommand.trim()) updateDevelopmentServerCommand(defaultDevelopmentCommand)
        if (!project.hasDevScript && developmentServerCommand === defaultDevelopmentCommand) updateDevelopmentServerCommand('')
        if (project.error) setDevelopmentServerStatus({ state: 'error', message: project.error })
        else setDevelopmentServerStatus({ state: 'idle', message: '' })
      }
    } catch (error) {
      setDevelopmentServerStatus({ state: 'error', message: error instanceof Error ? error.message : 'Could not open the project folder picker.' })
    } finally {
      setChoosingProject(false)
    }
  }

  function updateDevelopmentServerCommand(command: string) {
    setDevelopmentServerCommand(command)
    try {
      window.localStorage.setItem(developmentCommandStorageKey, command)
    } catch {
      // Keep the command available for this session if local storage is unavailable.
    }
  }

  async function startDevelopmentServer() {
    const command = developmentServerCommand.trim()
    if (!developmentProject || !command) return
    const bridge = window.frontwork
    if (!bridge?.startDevelopmentServer) {
      setDevelopmentServerStatus({ state: 'error', message: 'Starting a dev server requires the Gosseye Design desktop app.' })
      return
    }
    if (!window.confirm(`Run “${command}” in “${developmentProject.name}”? This command is executed by your system shell with your user permissions. Only run commands from projects you trust.`)) return
    setStartingServer(true)
    setDevelopmentServerStatus({ state: 'starting', message: `Starting ${command} in ${developmentProject.name}…` })
    try {
      const result = await bridge.startDevelopmentServer(command)
      if (!result.ok) setDevelopmentServerStatus({ state: 'error', message: result.message })
    } catch (error) {
      setDevelopmentServerStatus({ state: 'error', message: error instanceof Error ? error.message : 'Could not start the development server.' })
    } finally {
      setStartingServer(false)
    }
  }

  async function stopDevelopmentServer() {
    const bridge = window.frontwork
    if (!bridge?.stopDevelopmentServer) {
      setDevelopmentServerStatus({ state: 'error', message: 'Stopping the dev server requires the Gosseye Design desktop app.' })
      return
    }
    try {
      const result = await bridge.stopDevelopmentServer()
      setDevelopmentServerStatus({ state: result.ok ? 'stopped' : 'error', message: result.message })
    } catch (error) {
      setDevelopmentServerStatus({ state: 'error', message: error instanceof Error ? error.message : 'Could not stop the development server.' })
    }
  }

  async function handleStageLivePatch(request: VisualPatchRequest) {
    const liveCode = window.frontwork?.liveCode
    if (!liveCode) return
    setStagingPatch(true)
    setLiveStageError('')
    try {
      const result = await liveCode.stagePatch(request)
      if (!result.ok) {
        setLiveStageError(result.error)
      } else {
        setChangeSet(result.summary)
        setDiffModalOpen(true)
      }
    } catch (error) {
      setLiveStageError(error instanceof Error ? error.message : 'Failed to stage patch.')
    } finally {
      setStagingPatch(false)
    }
  }

  async function handleApplyDiffs() {
    const liveCode = window.frontwork?.liveCode
    if (!liveCode) return
    setApplyingDiff(true)
    setDiffFeedback(null)
    try {
      const result = await liveCode.applyChangeSet()
      setDiffFeedback({ type: result.ok ? 'success' : 'error', message: result.message })
      const updated = await liveCode.getChangeSet()
      setChangeSet(updated)
      if (result.ok) setWebsitePreviewReload((current) => current + 1)
    } catch (error) {
      setDiffFeedback({ type: 'error', message: error instanceof Error ? error.message : 'Failed to apply diff changes.' })
    } finally {
      setApplyingDiff(false)
    }
  }

  async function handleDiscardDiffs() {
    const liveCode = window.frontwork?.liveCode
    if (!liveCode) return
    try {
      const updated = await liveCode.discardChangeSet()
      setChangeSet(updated)
      setDiffFeedback(null)
    } catch (error) {
      setDiffFeedback({ type: 'error', message: error instanceof Error ? error.message : 'Failed to discard changeset.' })
    }
  }

  async function handleRevertLastApply() {
    const liveCode = window.frontwork?.liveCode
    if (!liveCode) return
    setApplyingDiff(true)
    try {
      const result = await liveCode.revertLastApply()
      setDiffFeedback({ type: result.ok ? 'success' : 'error', message: result.message })
      const updated = await liveCode.getChangeSet()
      setChangeSet(updated)
      if (result.ok) setWebsitePreviewReload((current) => current + 1)
    } catch (error) {
      setDiffFeedback({ type: 'error', message: error instanceof Error ? error.message : 'Failed to revert changes.' })
    } finally {
      setApplyingDiff(false)
    }
  }

  useEffect(() => {
    if (aiAvailable && openAiPromptSignal > 0) {
      setPreviewMode(false)
      setAiPromptOpen(true)
    }
  }, [aiAvailable, openAiPromptSignal])

  useEffect(() => () => {
    choreographyTimersRef.current.forEach((id) => window.clearTimeout(id))
    choreographyTimersRef.current = []
  }, [])

  function clearChoreographyTimers() {
    choreographyTimersRef.current.forEach((id) => window.clearTimeout(id))
    choreographyTimersRef.current = []
  }

  function shouldAnimateCursors(): boolean {
    if (!animateCursors) return false
    try {
      return !(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false)
    } catch {
      return true
    }
  }

  function playChoreography(steps: ChoreographyStep[], revealIds: string[] = []) {
    clearChoreographyTimers()
    if (!shouldAnimateCursors() || steps.length === 0) {
      setHiddenDuringChoreography(new Set())
      setActiveCursors([])
      return
    }

    if (revealIds.length > 0) {
      setHiddenDuringChoreography(new Set(revealIds))
    }

    const cursorMap = new Map<string, ActiveAgentCursor>()
    let maxDelay = 0

    for (const step of steps) {
      maxDelay = Math.max(maxDelay, step.delayMs)
      const timerId = window.setTimeout(() => {
        const persona = AGENT_PERSONAS[step.agentId]
        cursorMap.set(step.agentId, {
          persona,
          x: step.x,
          y: step.y,
          actionLabel: step.actionLabel,
          targetRect: step.targetRect
        })
        setActiveCursors(Array.from(cursorMap.values()))
        if (step.revealElementId) {
          setHiddenDuringChoreography((current) => {
            const next = new Set(current)
            next.delete(step.revealElementId!)
            return next
          })
        }
      }, step.delayMs)
      choreographyTimersRef.current.push(timerId)
    }

    const cleanupTimer = window.setTimeout(() => {
      setHiddenDuringChoreography(new Set())
      setActiveCursors([])
    }, maxDelay + 550)
    choreographyTimersRef.current.push(cleanupTimer)
  }

  useEffect(() => {
    if (!insertTemplate) {
      consumedInsertTemplateRef.current = null
      return
    }
    if (consumedInsertTemplateRef.current === insertTemplate) return
    consumedInsertTemplateRef.current = insertTemplate
    const x = Math.max(80, ...frames.map((frame) => frame.x + frame.width + 120))
    const frameId = createId('frame')
    const newFrame: CanvasFrame = {
      id: frameId,
      name: insertTemplate.name,
      x,
      y: 120,
      width: insertTemplate.width,
      height: insertTemplate.height,
      background: insertTemplate.background
    }
    const newElements: CanvasElement[] = insertTemplate.elements.map((el) => ({
      id: createId(el.type),
      frameId,
      type: el.type,
      name: el.name,
      x: el.x,
      y: el.y,
      width: el.width,
      height: el.height,
      text: el.text,
      color: el.color,
      background: el.background,
      fontSize: el.fontSize,
      fontWeight: el.fontWeight,
      borderRadius: el.borderRadius,
      astryxComponent: el.astryxComponent,
      astryxVariant: el.astryxVariant,
      opacity: 1,
      visible: true,
      locked: false
    }))
    updateActivePage((page) => ({
      ...page,
      frames: [...page.frames, newFrame],
      elements: [...page.elements, ...newElements]
    }))
    select({ type: 'frame', id: frameId })
    onTemplateInserted?.()
    playChoreography(buildCanvasChoreography(newFrame, newElements), newElements.map((e) => e.id))
  }, [insertTemplate])

  async function handleGenerateCanvas(prompt: string, options: AiPromptOptions = { mode: 'new-frame', useAstryx: true }) {
    const aiBridge = window.frontwork?.ai
    if (!aiBridge) {
      setAiPromptError('AI canvas generation requires the Gosseye Design desktop app.')
      return
    }
    setAiGenerating(true)
    setAiPromptError('')
    setRecentPrompts((current) => [prompt, ...current.filter((p) => p !== prompt)].slice(0, 6))
    try {
      const targetFrame = options.mode === 'refine-frame' ? (selectedFrame ?? frames[0]) : undefined
      const existingFrame = targetFrame
        ? { frame: targetFrame, elements: elements.filter((el) => el.frameId === targetFrame.id) }
        : undefined
      const result = await aiBridge.generateCanvas(resolvedAiConfig, prompt, {
        useAstryx: options.useAstryx,
        existingFrame
      })
      if (!result.ok) {
        setAiPromptError(result.error)
        return
      }
      const plan = result.data

      if (targetFrame) {
        const refinedFrame: CanvasFrame = {
          ...targetFrame,
          name: plan.frameName || targetFrame.name,
          width: plan.width,
          height: plan.height,
          background: plan.background
        }
        const refinedElements: CanvasElement[] = plan.elements.map((el) => ({
          id: createId(el.type),
          frameId: targetFrame.id,
          type: el.type,
          name: el.name,
          x: el.x,
          y: el.y,
          width: el.width,
          height: el.height,
          text: el.text,
          color: el.color,
          background: el.background,
          fontSize: el.fontSize,
          fontWeight: el.fontWeight,
          borderRadius: el.borderRadius,
          astryxComponent: el.astryxComponent,
          astryxVariant: el.astryxVariant,
          opacity: 1,
          visible: true,
          locked: false
        }))
        updateActivePage((page) => ({
          ...page,
          frames: page.frames.map((f) => f.id === targetFrame.id ? refinedFrame : f),
          elements: [...page.elements.filter((el) => el.frameId !== targetFrame.id), ...refinedElements]
        }))
        select({ type: 'frame', id: targetFrame.id })
        setAiPromptOpen(false)
        playChoreography(buildCanvasChoreography(refinedFrame, refinedElements), refinedElements.map((e) => e.id))
        return
      }

      const x = Math.max(80, ...frames.map((frame) => frame.x + frame.width + 120))
      const frameId = createId('frame')
      const newFrame: CanvasFrame = {
        id: frameId,
        name: plan.frameName,
        x,
        y: 120,
        width: plan.width,
        height: plan.height,
        background: plan.background,
        layoutMode: plan.layoutMode,
        gap: plan.gap,
        padding: plan.padding
      }
      const newElements: CanvasElement[] = plan.elements.map((el) => ({
        id: createId(el.type),
        frameId,
        type: el.type,
        name: el.name,
        x: el.x,
        y: el.y,
        width: el.width,
        height: el.height,
        text: el.text,
        color: el.color,
        background: el.background,
        fontSize: el.fontSize,
        fontWeight: el.fontWeight,
        borderRadius: el.borderRadius,
        astryxComponent: el.astryxComponent,
        astryxVariant: el.astryxVariant,
        opacity: 1,
        visible: true,
        locked: false
      }))

      // Commit generated frame + elements in a single undo step.
      updateActivePage((page) => ({
        ...page,
        frames: [...page.frames, newFrame],
        elements: [...page.elements, ...newElements]
      }))
      select({ type: 'frame', id: frameId })
      setAiPromptOpen(false)

      const steps = buildCanvasChoreography(newFrame, newElements)
      playChoreography(steps, newElements.map((e) => e.id))
    } catch (error) {
      setAiPromptError(error instanceof Error ? error.message : 'Failed to generate canvas.')
    } finally {
      setAiGenerating(false)
    }
  }

  async function handleRunCritique() {
    const targetFrame = selectedFrame ?? frames[0]
    if (!targetFrame) return
    const aiBridge = window.frontwork?.ai
    if (!aiBridge) {
      setCritiqueError('AI critique requires the Gosseye Design desktop app.')
      return
    }
    setCritiqueBusy(true)
    setCritiqueError('')
    try {
      const frameElements = elements.filter((el) => el.frameId === targetFrame.id)
      const result = await aiBridge.critiqueFrame(resolvedAiConfig, {
        frame: targetFrame,
        elements: frameElements
      })
      if (!result.ok) {
        setCritiqueError(result.error)
      } else {
        setCritique(result.data)
      }
    } catch (error) {
      setCritiqueError(error instanceof Error ? error.message : 'Failed to critique frame.')
    } finally {
      setCritiqueBusy(false)
    }
  }

  function handleApplySuggestion(suggestion: AiCritiqueSuggestion) {
    if (!suggestion.targetElementId || !suggestion.patch) return
    const target = elements.find((el) => el.id === suggestion.targetElementId)
    if (!target) return
    const parentFrame = frames.find((f) => f.id === target.frameId)
    updateElement(target.id, suggestion.patch)
    if (parentFrame) {
      playChoreography(buildCritiqueChoreography(parentFrame, [{ ...target, ...suggestion.patch }]))
    }
  }

  function handleAutoPolishAll() {
    if (!critique) return
    const patchMap = new Map<string, Partial<CanvasElement>>()
    for (const suggestion of critique.suggestions) {
      if (suggestion.targetElementId && suggestion.patch) {
        patchMap.set(suggestion.targetElementId, {
          ...(patchMap.get(suggestion.targetElementId) ?? {}),
          ...suggestion.patch
        })
      }
    }
    if (patchMap.size === 0) return

    const touched = elements
      .filter((el) => patchMap.has(el.id))
      .map((el) => ({ ...el, ...patchMap.get(el.id)! }))
    if (touched.length === 0) return

    updateActivePage((page) => ({
      ...page,
      elements: page.elements.map((el) => {
        const patch = patchMap.get(el.id)
        return patch ? { ...el, ...patch } : el
      })
    }))

    const targetFrame = selectedFrame ?? frames[0]
    if (targetFrame) {
      playChoreography(buildCritiqueChoreography(targetFrame, touched))
    }
  }

  return (
    <section className="canvas-editor" aria-label="Canvas editor">
      <CanvasEditorToolbar
        title={document.title}
        saveStatus={saveStatus}
        showGrid={showGrid}
        snapToGrid={snapToGrid}
        gridSize={gridSize}
        previewMode={previewMode}
        zoom={zoom}
        onTitleChange={(title) => {
          commitDocument((current) => ({ ...current, title }))
          onTitleChange?.(title)
        }}
        onToggleGrid={() => setShowGrid((current) => !current)}
        onToggleSnapToGrid={() => setSnapToGrid((current) => !current)}
        onExport={() => setExportOpen(true)}
        onTogglePreview={() => setPreviewMode((current) => !current)}
        onZoomOut={() => setZoom((current) => Math.max(0.3, Math.round((current - 0.1) * 10) / 10))}
        onZoomIn={() => setZoom((current) => Math.min(2, Math.round((current + 0.1) * 10) / 10))}
        onZoomToFit={zoomToFit}
      />

      {multiSelectedIds.size >= 2 && !previewMode && (
        <div className="align-toolbar" role="toolbar" aria-label="Align and distribute selected layers">
          <span>{multiSelectedIds.size} selected:</span>
          <button type="button" onClick={() => handleAlign('left')}>Align left</button>
          <button type="button" onClick={() => handleAlign('center')}>Center X</button>
          <button type="button" onClick={() => handleAlign('right')}>Align right</button>
          <button type="button" onClick={() => handleAlign('top')}>Align top</button>
          <button type="button" onClick={() => handleAlign('middle')}>Center Y</button>
          <button type="button" onClick={() => handleAlign('bottom')}>Align bottom</button>
          <button type="button" disabled={multiSelectedIds.size < 3} onClick={() => handleDistribute('horizontal')}>Distribute H</button>
          <button type="button" disabled={multiSelectedIds.size < 3} onClick={() => handleDistribute('vertical')}>Distribute V</button>
          <button type="button" onClick={groupSelectedElements} title="Group selected layers (Ctrl+G)">Group</button>
          <button
            type="button"
            disabled={!elements.some((el) => multiSelectedIds.has(el.id) && el.groupId)}
            onClick={() => ungroupSelectedElements()}
            title="Ungroup selected layers (Ctrl+Shift+G)"
          >
            Ungroup
          </button>
        </div>
      )}

      {recoverySnapshot && (
        <div className="recovery-banner" role="alert">
          <span>An unsaved recovery snapshot from {new Date(recoverySnapshot.savedAt).toLocaleTimeString()} is available.</span>
          <div className="recovery-banner-actions">
            <button onClick={restoreRecoverySnapshot}>Restore snapshot</button>
            <button onClick={dismissRecoverySnapshot}>Dismiss</button>
          </div>
        </div>
      )}

      <div className="canvas-workspace-grid">
        <LayersPanel
          pages={document.pages}
          activePageId={activePage.id}
          frames={frames}
          elements={elements}
          selection={selection}
          onSelectPage={selectPage}
          onAddPage={addPage}
          onDeletePage={deletePage}
          onSelect={select}
          onAddFrame={addFrame}
          onToggleElementVisibility={(id) => {
            const el = elements.find((item) => item.id === id)
            if (el) updateElement(id, { visible: el.visible === false })
          }}
          onToggleElementLock={(id) => {
            const el = elements.find((item) => item.id === id)
            if (el) updateElement(id, { locked: !el.locked })
          }}
          onMoveElementOrder={moveElementOrder}
        />

        <div className="canvas-stage-column">
          <div
            ref={viewportRef}
            className={`canvas-viewport${spacePressed ? ' is-panning' : ''}${showGrid ? '' : ' is-grid-hidden'}${commentMode ? ' is-commenting' : ''}`}
            onPointerDown={startViewportPan}
            onPointerMove={drag?.mode === 'pan' ? handlePointerMove : undefined}
            onPointerUp={drag?.mode === 'pan' ? endPointerInteraction : undefined}
            onPointerCancel={drag?.mode === 'pan' ? endPointerInteraction : undefined}
          >
          {previewMode ? (
            <section className={`preview-workspace${previewSource === 'website' ? ' website-preview-workspace' : ''}`} aria-label={previewSource === 'design' ? 'Live design preview' : 'Local website preview'}>
              <div className="preview-controls">
                <div className="preview-source-buttons" role="toolbar" aria-label="Preview source">
                  <button aria-pressed={previewSource === 'design'} onClick={() => setPreviewSource('design')}>Design</button>
                  {!browserEdition && <button aria-label="Website preview" aria-pressed={previewSource === 'website'} onClick={() => setPreviewSource('website')}>Website</button>}
                </div>
                {previewSource === 'design' ? <>
                  <label className="preview-page-picker">
                    <span>Page</span>
                    <select aria-label="Preview page" value={previewFrame?.id ?? ''} onChange={(event) => select({ type: 'frame', id: event.target.value })}>
                      {frames.map((frame) => <option value={frame.id} key={frame.id}>{frame.name}</option>)}
                    </select>
                  </label>
                  <div className="preview-viewport-buttons" role="toolbar" aria-label="Preview viewport size">
                    {(['desktop', 'tablet', 'mobile'] as const).map((viewport) => (
                      <button
                        key={viewport}
                        aria-label={`${viewport[0].toUpperCase()}${viewport.slice(1)} viewport`}
                        aria-pressed={previewViewport === viewport}
                        onClick={() => setPreviewViewport(viewport)}
                      >
                        {viewport[0].toUpperCase()}{viewport.slice(1)}
                      </button>
                    ))}
                  </div>
                  <span className="preview-dimensions">{previewWidth} × {previewFrame?.height ?? 540} px</span>
                </> : <div className="website-preview-controls">
                  <div className="development-server-controls">
                    <button type="button" onClick={chooseDevelopmentProject} disabled={choosingProject || developmentServerStatus.state === 'starting' || developmentServerStatus.state === 'running'}>
                      {choosingProject ? 'Opening…' : developmentProject ? 'Change project' : 'Choose project folder'}
                    </button>
                    {developmentProject && <span className="development-project-name" title={developmentProject.name}>{developmentProject.name}</span>}
                  </div>
                  <div className="development-command-controls">
                    <label className="sr-only" htmlFor="development-server-command">Development server command</label>
                    <input
                      id="development-server-command"
                      aria-label="Development server command"
                      value={developmentServerCommand}
                      onChange={(event) => updateDevelopmentServerCommand(event.target.value)}
                      placeholder={developmentProject?.hasDevScript ? 'npm run dev' : 'Enter a command'}
                      disabled={startingServer || developmentServerStatus.state === 'starting' || developmentServerStatus.state === 'running'}
                    />
                    {developmentServerStatus.state === 'starting' || developmentServerStatus.state === 'running'
                      ? <button type="button" onClick={stopDevelopmentServer}>Stop server</button>
                      : developmentProject && <button type="button" onClick={startDevelopmentServer} disabled={startingServer || !developmentServerCommand.trim()}>Start server</button>}
                  </div>
                  <form className="website-preview-form" onSubmit={loadWebsitePreview}>
                    <label>
                      <span className="sr-only">Local website URL</span>
                      <input
                        aria-label="Local website URL"
                        type="url"
                        placeholder="http://localhost:5173"
                        value={websitePreviewInput}
                        onChange={(event) => setWebsitePreviewInput(event.target.value)}
                      />
                    </label>
                    <button type="submit" disabled={!websitePreviewInput.trim()}>Load website</button>
                    {websitePreviewUrl && <button type="button" onClick={() => setWebsitePreviewReload((current) => current + 1)}>Refresh</button>}
                  </form>
                  {developmentServerStatus.message && <span className={`development-server-status${developmentServerStatus.state === 'error' ? ' is-error' : ''}`} role={developmentServerStatus.state === 'error' ? 'alert' : 'status'}>{developmentServerStatus.message}</span>}
                </div>}
              </div>
              {previewSource === 'design' ? <div className="preview-viewport">
                  {previewFrame && (() => {
                    const isFlex = previewFrame.layoutMode === 'flex-row' || previewFrame.layoutMode === 'flex-col'
                    const resolvedFrameBg = resolveColorToken(previewFrame.backgroundTokenId, previewFrame.background, colorTokens)
                    return (
                      <article
                        className="preview-page"
                        aria-label={`Live preview page: ${previewFrame.name}`}
                        style={{
                          width: previewWidth,
                          minHeight: previewFrame.height,
                          height: isFlex ? 'auto' : previewFrame.height,
                          backgroundColor: resolvedFrameBg,
                          ...getFrameContentStyle(previewFrame)
                        }}
                      >
                        {elements.filter((element) => element.frameId === previewFrame.id && element.visible !== false).map((element) => {
                          const resolvedColor = resolveColorToken(element.colorTokenId, element.color, colorTokens)
                          const resolvedFill = resolveColorToken(element.fillTokenId, element.background, colorTokens)
                          const resolvedRadius = resolveScaleToken(element.radiusTokenId, element.borderRadius, radiusTokens)
                          const layerStyle: CSSProperties = {
                            position: isFlex ? 'relative' : 'absolute',
                            left: isFlex ? undefined : element.x,
                            top: isFlex ? undefined : element.y,
                            width: element.width,
                            height: element.height,
                            maxWidth: isFlex ? '100%' : undefined,
                            color: resolvedColor,
                            opacity: element.opacity ?? 1,
                            fontSize: element.fontSize,
                            fontWeight: element.fontWeight,
                            fontFamily: element.fontFamily,
                            textAlign: element.textAlign,
                            borderRadius: resolvedRadius,
                            border: element.borderWidth ? `${element.borderWidth}px solid ${element.borderColor ?? '#3f3f46'}` : undefined,
                            boxShadow: getShadowCss(element.shadow),
                            backgroundColor: element.type === 'text' ? 'transparent' : resolvedFill,
                            backgroundImage: element.type !== 'text' && element.gradient ? element.gradient : undefined,
                            cursor: element.linkFrameId ? 'pointer' : undefined
                          }
                          const handlePrototypeClick = element.linkFrameId
                            ? () => select({ type: 'frame', id: element.linkFrameId! })
                            : undefined
                          const hoverClass = element.hoverEffect && element.hoverEffect !== 'none'
                            ? ` hover-effect-${element.hoverEffect}`
                            : ''

                          if (element.astryxComponent) {
                            return (
                              <div
                                className={`preview-layer preview-astryx${hoverClass}`}
                                key={element.id}
                                style={{ ...layerStyle, backgroundColor: 'transparent', boxShadow: undefined }}
                              >
                                <AstryxElementRenderer element={element} interactive onClick={handlePrototypeClick} />
                              </div>
                            )
                          }
                          if (resolveStudioComponent(element) || isExternalLibraryItem(element)) {
                            return (
                              <div
                                className={`preview-layer preview-studio${hoverClass}`}
                                key={element.id}
                                style={{ ...layerStyle, backgroundColor: 'transparent', boxShadow: undefined, border: undefined }}
                              >
                                <StudioElementRenderer item={element} interactive onClick={handlePrototypeClick} />
                              </div>
                            )
                          }
                          if (element.type === 'button') {
                            return <button type="button" className={`preview-layer preview-button${hoverClass}`} key={element.id} style={layerStyle} aria-label={element.text.trim() ? undefined : element.name} onClick={handlePrototypeClick}>{element.text}</button>
                          }
                          if (element.type === 'image') {
                            return (
                              <div
                                className={`preview-layer preview-image${hoverClass}`}
                                key={element.id}
                                style={layerStyle}
                                role={handlePrototypeClick ? 'link' : undefined}
                                tabIndex={handlePrototypeClick ? 0 : undefined}
                                aria-label={handlePrototypeClick ? element.name : undefined}
                                onClick={handlePrototypeClick}
                                onKeyDown={handlePrototypeClick ? (event) => {
                                  if (event.key === 'Enter') {
                                    event.preventDefault()
                                    handlePrototypeClick()
                                  }
                                } : undefined}
                              >
                                {element.imageUrl ? <img src={element.imageUrl} alt={element.name} style={{ objectFit: element.imageFit ?? 'cover' }} /> : <span>Image</span>}
                              </div>
                            )
                          }
                          return <div
                            className={`preview-layer preview-${element.type}${hoverClass}`}
                            key={element.id}
                            style={layerStyle}
                            aria-hidden={element.type === 'rectangle' && !element.linkFrameId && !element.text}
                            role={handlePrototypeClick ? 'link' : undefined}
                            tabIndex={handlePrototypeClick ? 0 : undefined}
                            aria-label={handlePrototypeClick && !element.text.trim() ? element.name : undefined}
                            onClick={handlePrototypeClick}
                            onKeyDown={handlePrototypeClick ? (event) => {
                              if (event.key === 'Enter') {
                                event.preventDefault()
                                handlePrototypeClick()
                              }
                            } : undefined}
                          >
                            {element.type === 'text' || element.type === 'rectangle' ? element.text : null}
                          </div>
                        })}
                      </article>
                    )
                  })()}
                </div> : <div className="website-preview-content">
                  {websitePreviewError && <p className="website-preview-error" role="alert">{websitePreviewError}</p>}
                  {websitePreviewUrl && (
                    <div className="live-code-bar">
                      <label className="live-route-field">
                        <span>Route</span>
                        <input
                          aria-label="Preview route"
                          value={websiteRouteInput}
                          onChange={(event) => setWebsiteRouteInput(event.target.value)}
                          onBlur={() => {
                            const nextRoute = websiteRouteInput.trim() || '/'
                            if (nextRoute !== websiteRoute) {
                              setWebsiteRoute(nextRoute)
                              setSelectedLiveElement(null)
                            }
                          }}
                          onKeyDown={(event) => {
                            if (event.key === 'Enter') {
                              event.preventDefault()
                              const nextRoute = websiteRouteInput.trim() || '/'
                              setWebsiteRoute(nextRoute)
                              setSelectedLiveElement(null)
                            }
                          }}
                          placeholder="/"
                        />
                      </label>
                      <div className="preview-viewport-buttons" role="toolbar" aria-label="Website comparison layout">
                        <button type="button" aria-pressed={websiteCompareMode === 'single'} onClick={() => setWebsiteCompareMode('single')}>Single</button>
                        <button type="button" aria-pressed={websiteCompareMode === 'split'} onClick={() => setWebsiteCompareMode('split')}>Desktop + Mobile</button>
                      </div>
                      <div className="live-code-actions">
                        <button
                          type="button"
                          className={`live-pill-button${liveSelectMode ? ' is-accent' : ''}`}
                          aria-pressed={liveSelectMode}
                          onClick={() => setLiveSelectMode((current) => !current)}
                        >
                          {liveSelectMode ? 'Selecting elements…' : 'Select element'}
                        </button>
                        <button type="button" className="live-pill-button" onClick={() => setConsoleOpen((open) => !open)}>
                          Console ({devLogs.length})
                        </button>
                        {(changeSet.diffs.length > 0 || changeSet.canRevert || changeSet.externalChanges.length > 0) && (
                          <button type="button" className="live-pill-button is-accent" onClick={() => setDiffModalOpen(true)}>
                            Review diff ({changeSet.diffs.length})
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                  {changeSet.externalChanges.length > 0 && (
                    <div className="diff-conflict-banner" role="status">
                      External file changes detected: {changeSet.externalChanges.slice(0, 3).join(', ')}
                    </div>
                  )}
                  {effectiveWebsiteUrl ? (
                    websiteCompareMode === 'split' ? (
                      <div className="website-split-grid">
                        <div className="website-split-pane">
                          <div className="website-split-label">Desktop · {websiteRoute || '/'}</div>
                          <LiveWebsiteViewport
                            reloadKey={`desktop-${effectiveWebsiteUrl}-${websitePreviewReload}`}
                            title="Local website live preview"
                            url={effectiveWebsiteUrl}
                            selectMode={liveSelectMode}
                            onElementSelected={(el) => { setSelectedLiveElement(el); setLiveStageError('') }}
                          />
                        </div>
                        <div className="website-split-pane website-split-mobile">
                          <div className="website-split-label">Mobile (390px) · {websiteRoute || '/'}</div>
                          <LiveWebsiteViewport
                            reloadKey={`mobile-${effectiveWebsiteUrl}-${websitePreviewReload}`}
                            title="Mobile website live preview"
                            url={effectiveWebsiteUrl}
                            selectMode={liveSelectMode}
                            onElementSelected={(el) => { setSelectedLiveElement(el); setLiveStageError('') }}
                          />
                        </div>
                      </div>
                    ) : (
                      <LiveWebsiteViewport
                        reloadKey={`${effectiveWebsiteUrl}-${websitePreviewReload}`}
                        title="Local website live preview"
                        url={effectiveWebsiteUrl}
                        selectMode={liveSelectMode}
                        onElementSelected={(el) => { setSelectedLiveElement(el); setLiveStageError('') }}
                      />
                    )
                  ) : <div className="website-preview-empty">
                    <h2>Preview a local website</h2>
                    <p>Start your development server, then enter its localhost address above.</p>
                  </div>}
                  {consoleOpen && (
                    <section className="dev-console-drawer" aria-label="Development server console">
                      <header className="dev-console-header">
                        <span>Server output</span>
                        <button type="button" className="layer-mini-button" onClick={() => setDevLogs([])} title="Clear logs">Clear</button>
                      </header>
                      <div className="dev-console-lines">
                        {devLogs.length === 0 ? (
                          <div className="dev-console-empty">No server output captured yet.</div>
                        ) : devLogs.map((entry, idx) => (
                          <div key={`${entry.timestamp}-${idx}`} className={`dev-console-line${entry.stream === 'stderr' ? ' is-stderr' : ''}`}>
                            {entry.line}
                          </div>
                        ))}
                      </div>
                    </section>
                  )}
                </div>}
            </section>
          ) : (
            <div className="canvas-world-shell" style={{ width: surfaceWidth * zoom, height: surfaceHeight * zoom }}>
              <div
                className="canvas-world"
                style={{ width: surfaceWidth, height: surfaceHeight, transform: `scale(${zoom})` }}
                onPointerMove={handlePointerMove}
                onPointerUp={endPointerInteraction}
                onPointerCancel={endPointerInteraction}
              >
                {frames.map((frame) => {
                  const isFrameSelected = selection?.type === 'frame' && selection.id === frame.id
                  const isFlex = frame.layoutMode === 'flex-row' || frame.layoutMode === 'flex-col'
                  const resolvedFrameBg = resolveColorToken(frame.backgroundTokenId, frame.background, colorTokens)
                  const frameElements = elements.filter((element) => element.frameId === frame.id && element.visible !== false)
                  const showGuidesForFrame = !isFlex && drag?.mode === 'move' && drag.type === 'element' && selectedFrame?.id === frame.id

                  return (
                    <article
                      className={`canvas-frame${isFrameSelected ? ' selected' : ''}`}
                      key={frame.id}
                      style={{ left: frame.x, top: frame.y, width: frame.width, height: frame.height, backgroundColor: resolvedFrameBg }}
                      aria-label={`${frame.name} frame`}
                    >
                      <header
                        className="canvas-frame-header"
                        onPointerDown={(event) => startMoveDrag(event, { type: 'frame', id: frame.id }, frame.x, frame.y)}
                      >
                        <span>{frame.name}</span><small>{frame.width} × {frame.height}{isFlex ? ' · Auto-layout' : ''}</small>
                      </header>
                      <div
                        className="canvas-frame-content"
                        style={getFrameContentStyle(frame)}
                        onPointerDown={(event) => {
                          if (commentMode) {
                            event.stopPropagation()
                            const rect = event.currentTarget.getBoundingClientRect()
                            addCommentOnFrame(frame.id, (event.clientX - rect.left) / zoom, (event.clientY - rect.top) / zoom)
                            return
                          }
                          select({ type: 'frame', id: frame.id })
                          if (event.button === 0 && !spacePressed && event.target === event.currentTarget) {
                            event.currentTarget.setPointerCapture?.(event.pointerId)
                            const rect = event.currentTarget.getBoundingClientRect()
                            const startX = (event.clientX - rect.left) / zoom
                            const startY = (event.clientY - rect.top) / zoom
                            setDrag({ mode: 'marquee', frameId: frame.id, frameRect: rect, startX, startY, currentX: startX, currentY: startY })
                          }
                        }}
                      >
                        {drag?.mode === 'marquee' && drag.frameId === frame.id && (
                          <div
                            className="canvas-marquee-box"
                            aria-hidden="true"
                            style={{
                              left: Math.min(drag.startX, drag.currentX),
                              top: Math.min(drag.startY, drag.currentY),
                              width: Math.abs(drag.currentX - drag.startX),
                              height: Math.abs(drag.currentY - drag.startY)
                            }}
                          />
                        )}
                        {frameElements.map((element) => {
                          const isElSelected = (selection?.type === 'element' && selection.id === element.id) || multiSelectedIds.has(element.id)
                          const isChoreographyHidden = hiddenDuringChoreography.has(element.id)
                          const resolvedColor = resolveColorToken(element.colorTokenId, element.color, colorTokens)
                          const resolvedFill = resolveColorToken(element.fillTokenId, element.background, colorTokens)
                          const resolvedRadius = resolveScaleToken(element.radiusTokenId, element.borderRadius, radiusTokens)
                          const isStudioElement = Boolean(resolveStudioComponent(element)) || isExternalLibraryItem(element)
                          const isCustomWidget = Boolean(element.astryxComponent) || isStudioElement
                          return (
                            <div
                              className={`canvas-object object-${element.type}${isElSelected ? ' is-selected' : ''}${element.locked ? ' is-locked' : ''}${isChoreographyHidden ? ' is-choreography-hidden' : ''}`}
                              key={element.id}
                              style={{
                                position: isFlex ? 'relative' : 'absolute',
                                left: isFlex ? undefined : element.x,
                                top: isFlex ? undefined : element.y,
                                width: element.width,
                                height: element.height,
                                color: resolvedColor,
                                opacity: isChoreographyHidden ? 0 : (element.opacity ?? 1),
                                fontSize: element.fontSize,
                                fontWeight: element.fontWeight,
                                fontFamily: element.fontFamily,
                                textAlign: element.textAlign,
                                borderRadius: resolvedRadius,
                                border: !isCustomWidget && element.borderWidth ? `${element.borderWidth}px solid ${element.borderColor ?? '#3f3f46'}` : undefined,
                                boxShadow: isCustomWidget ? undefined : getShadowCss(element.shadow),
                                backgroundColor: isCustomWidget ? 'transparent' : resolvedFill,
                                backgroundImage: !isCustomWidget && element.type !== 'text' && element.gradient ? element.gradient : undefined
                              }}
                              role="button"
                              tabIndex={0}
                              aria-label={`${element.name}, select and drag`}
                              onPointerDown={(event) => {
                                if (editingElementId === element.id) return
                                startMoveDrag(event, { type: 'element', id: element.id }, element.x, element.y)
                              }}
                              onDoubleClick={(event) => {
                                if (element.locked || element.type === 'image' || isCustomWidget) return
                                event.stopPropagation()
                                select({ type: 'element', id: element.id })
                                setEditingElementId(element.id)
                                setEditingText(element.text)
                              }}
                              onContextMenu={(event) => {
                                event.preventDefault()
                                event.stopPropagation()
                                const keepMulti = multiSelectedIds.has(element.id) && multiSelectedIds.size >= 2
                                if (!keepMulti) select({ type: 'element', id: element.id })
                                const isMultiNow = keepMulti || Boolean(element.groupId)
                                setContextMenu({
                                  x: event.clientX,
                                  y: event.clientY,
                                  title: keepMulti ? `${multiSelectedIds.size} selected layers` : element.name,
                                  actions: [
                                    { id: 'dup', label: keepMulti ? `Duplicate (${multiSelectedIds.size})` : 'Duplicate', shortcut: 'Ctrl+D', onRun: () => {
                                      if (keepMulti) {
                                        const targets = elements.filter((el) => multiSelectedIds.has(el.id))
                                        const copies = targets.map((el) => ({
                                          ...el,
                                          id: createId(el.type),
                                          groupId: undefined,
                                          name: `${el.name} copy`,
                                          x: el.x + 20,
                                          y: el.y + 20
                                        }))
                                        if (copies.length > 0) {
                                          updateActivePage((page) => ({ ...page, elements: [...page.elements, ...copies] }))
                                          setMultiSelectedIds(new Set(copies.map((c) => c.id)))
                                          setSelection({ type: 'element', id: copies[0].id })
                                          showToast(`Duplicated ${copies.length} layers`)
                                        }
                                        return
                                      }
                                      const copy: CanvasElement = { ...element, id: createId(element.type), groupId: undefined, name: `${element.name} copy`, x: element.x + 20, y: element.y + 20 }
                                      updateActivePage((page) => ({ ...page, elements: [...page.elements, copy] }))
                                      select({ type: 'element', id: copy.id })
                                      showToast(`Duplicated ${element.name}`)
                                    } },
                                    { id: 'copy', label: 'Copy', shortcut: 'Ctrl+C', onRun: () => { clipboardRef.current = { ...element }; pasteCountRef.current = 0; showToast(`Copied ${element.name}`) } },
                                    ...(keepMulti ? [{ id: 'group', label: 'Group layers', shortcut: 'Ctrl+G', onRun: groupSelectedElements }] : []),
                                    ...(isMultiNow && element.groupId ? [{ id: 'ungroup', label: 'Ungroup layers', shortcut: 'Ctrl+Shift+G', onRun: () => ungroupSelectedElements(element.groupId) }] : []),
                                    { id: 'fwd', label: 'Bring forward', shortcut: ']', onRun: () => moveElementOrder(element.id, 'up') },
                                    { id: 'back', label: 'Send backward', shortcut: '[', onRun: () => moveElementOrder(element.id, 'down') },
                                    { id: 'lock', label: element.locked ? 'Unlock layer' : 'Lock layer', onRun: () => updateElement(element.id, { locked: !element.locked }) },
                                    { id: 'hide', label: 'Hide layer', onRun: () => updateElement(element.id, { visible: false }) },
                                    ...(aiAvailable ? [{ id: 'ai', label: '✦ Ask AI to refine frame', shortcut: 'Ctrl+J', onRun: () => setAiPromptOpen(true) }] : []),
                                    ...(onSaveComponent ? [{
                                      id: 'save-lib',
                                      label: 'Save to Library',
                                      onRun: () => onSaveComponent({
                                        name: element.name,
                                        type: element.type,
                                        text: element.text,
                                        width: element.width,
                                        height: element.height,
                                        color: resolvedColor,
                                        background: resolvedFill,
                                        fontFamily: element.fontFamily,
                                        imageUrl: element.imageUrl,
                                        imageFit: element.imageFit,
                                        fontSize: element.fontSize,
                                        fontWeight: element.fontWeight,
                                        borderRadius: element.borderRadius,
                                        astryxComponent: element.astryxComponent,
                                        astryxVariant: element.astryxVariant,
                                        studioComponent: element.studioComponent,
                                        studioVariant: element.studioVariant,
                                        externalLibrary: element.externalLibrary,
                                        externalComponent: element.externalComponent,
                                        externalVariant: element.externalVariant
                                      })
                                    }] : []),
                                    { id: 'del', label: keepMulti ? `Delete ${multiSelectedIds.size} layers` : 'Delete layer', shortcut: 'Del', danger: true, onRun: () => {
                                      const idsToDelete = keepMulti ? new Set(multiSelectedIds) : new Set([element.id])
                                      updateActivePage((page) => ({ ...page, elements: page.elements.filter((item) => !idsToDelete.has(item.id)) }))
                                      select({ type: 'frame', id: frame.id })
                                      if (idsToDelete.size > 1) showToast(`Deleted ${idsToDelete.size} layers`)
                                    } }
                                  ]
                                })
                              }}
                              onKeyDown={(event) => {
                                if (editingElementId === element.id) return
                                if (event.key === 'Enter' || event.key === ' ') select({ type: 'element', id: element.id })
                              }}
                            >
                              {editingElementId === element.id ? (
                                <input
                                  aria-label={`Inline edit ${element.name}`}
                                  className="canvas-inline-editor"
                                  autoFocus
                                  value={editingText}
                                  onPointerDown={(event) => event.stopPropagation()}
                                  onChange={(event) => setEditingText(event.target.value)}
                                  onBlur={() => {
                                    updateElement(element.id, { text: editingText })
                                    setEditingElementId(null)
                                  }}
                                  onKeyDown={(event) => {
                                    if (event.key === 'Enter') {
                                      event.preventDefault()
                                      updateElement(element.id, { text: editingText })
                                      setEditingElementId(null)
                                    } else if (event.key === 'Escape') {
                                      event.preventDefault()
                                      setEditingElementId(null)
                                    }
                                  }}
                                />
                              ) : element.astryxComponent ? (
                                <AstryxElementRenderer element={element} />
                              ) : isStudioElement ? (
                                <StudioElementRenderer item={element} />
                              ) : element.type === 'image' ? (
                                element.imageUrl ? (
                                  <img
                                    className="canvas-image-content"
                                    src={element.imageUrl}
                                    alt={element.name}
                                    draggable={false}
                                    style={{ objectFit: element.imageFit ?? 'cover' }}
                                  />
                                ) : (
                                  <span className="canvas-image-placeholder">◪ Image</span>
                                )
                              ) : element.text}

                              {isElSelected && !element.locked && RESIZE_HANDLES.map((handle) => (
                                <span
                                  key={handle}
                                  className={`resize-handle handle-${handle}`}
                                  role="presentation"
                                  aria-label={`Resize ${element.name} ${handle}`}
                                  onPointerDown={(event) => startResizeDrag(event, { type: 'element', id: element.id }, handle, {
                                    x: element.x,
                                    y: element.y,
                                    width: element.width,
                                    height: element.height
                                  })}
                                />
                              ))}
                            </div>
                          )
                        })}

                        {(activePage.comments ?? []).filter((c) => c.frameId === frame.id).map((comment, idx) => (
                          <div key={comment.id} onPointerDown={(event) => event.stopPropagation()}>
                            <button
                              type="button"
                              className={`comment-pin${comment.resolved ? ' is-resolved' : ''}`}
                              style={{ left: comment.x, top: comment.y }}
                              aria-label={`Comment ${idx + 1}: ${comment.body}`}
                              onClick={() => setActiveCommentId((current) => current === comment.id ? null : comment.id)}
                            >
                              {comment.resolved ? '✓' : idx + 1}
                            </button>
                            {activeCommentId === comment.id && (
                              <div className="comment-popover" style={{ left: comment.x + 14, top: comment.y }}>
                                <strong>{comment.author}</strong>
                                <p>{comment.body}</p>
                                <div className="comment-popover-actions">
                                  <button type="button" className="icon-text-button" onClick={() => toggleResolveComment(comment.id)}>
                                    {comment.resolved ? 'Reopen' : 'Resolve'}
                                  </button>
                                  <button type="button" className="icon-text-button" onClick={() => deleteComment(comment.id)}>
                                    Delete
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        ))}

                        {showGuidesForFrame && snapGuides.map((guide, index) => (
                          <div
                            key={`${guide.orientation}-${guide.position}-${index}`}
                            className={`snap-guide snap-guide-${guide.orientation}`}
                            style={guide.orientation === 'vertical' ? { left: guide.position } : { top: guide.position }}
                          />
                        ))}
                      </div>

                      {isFrameSelected && RESIZE_HANDLES.map((handle) => (
                        <span
                          key={handle}
                          className={`resize-handle handle-${handle}`}
                          role="presentation"
                          aria-label={`Resize ${frame.name} ${handle}`}
                          onPointerDown={(event) => startResizeDrag(event, { type: 'frame', id: frame.id }, handle, {
                            x: frame.x,
                            y: frame.y,
                            width: frame.width,
                            height: frame.height
                          })}
                        />
                      ))}
                    </article>
                  )
                })}
                <AgentCursorLayer cursors={activeCursors} />
              </div>
            </div>
          )}
          </div>

          {!previewMode && (
            <div className="canvas-floating-overlay">
              {aiAvailable && (
                <AiPromptBar
                  open={aiPromptOpen}
                  busy={aiGenerating}
                  error={aiPromptError}
                  providerLabel={providerLabel}
                  activeFrameName={selectedFrame?.name}
                  initialPrompt={initialAiPrompt}
                  onConsumeInitialPrompt={onConsumeInitialAiPrompt}
                  recentPrompts={recentPrompts}
                  defaultUseAstryx={defaultUseAstryx}
                  onSubmit={(prompt, options) => void handleGenerateCanvas(prompt, options)}
                  onClose={() => setAiPromptOpen(false)}
                  onOpenSettings={onOpenSettings}
                />
              )}

              <div className="canvas-floating-dock" role="toolbar" aria-label="Add to canvas">
                <button className="dock-tool-button" onClick={addFrame} title="Add frame"><span>▣</span> Frame</button>
                <button className="dock-tool-button" onClick={() => addElement('text')} title="Add text"><span>T</span> Text</button>
                <button className="dock-tool-button" onClick={() => addElement('rectangle')} title="Add rectangle"><span>□</span> Shape</button>
                <button className="dock-tool-button" onClick={() => addElement('button')} title="Add button"><span>▰</span> Button</button>
                <button className="dock-tool-button" onClick={() => void addImageElement()} title="Add image"><span>◪</span> Image</button>
                <button
                  className="dock-tool-button"
                  aria-pressed={commentMode}
                  onClick={() => setCommentMode((current) => !current)}
                  title="Pin review comment"
                >
                  <span>💬</span> {commentMode ? 'Click frame…' : 'Comment'}
                </button>
                <span className="toolbar-divider" aria-hidden="true" />
                {aiAvailable && (
                  <>
                    <button
                      className={`dock-tool-button dock-ai-button${aiPromptOpen ? ' is-active' : ''}`}
                      aria-pressed={aiPromptOpen}
                      onClick={() => setAiPromptOpen((open) => !open)}
                      title="Ask AI to generate canvas (Ctrl+J)"
                    >
                      <span>✦</span> Ask AI
                    </button>
                    <span className="toolbar-divider" aria-hidden="true" />
                  </>
                )}
                <button className="dock-tool-button dock-icon-only" aria-label="Undo" title="Undo (Ctrl+Z)" disabled={!canUndo(history)} onClick={undo}><span>↶</span></button>
                <button className="dock-tool-button dock-icon-only" aria-label="Redo" title="Redo (Ctrl+Shift+Z)" disabled={!canRedo(history)} onClick={redo}><span>↷</span></button>
              </div>
            </div>
          )}
        </div>

        {previewMode && previewSource === 'website' && selectedLiveElement ? (
          <LiveElementInspector
            element={selectedLiveElement}
            staging={stagingPatch}
            error={liveStageError}
            aiConfig={resolvedAiConfig}
            onStagePatch={(request) => void handleStageLivePatch(request)}
            onClearSelection={() => setSelectedLiveElement(null)}
            onOpenSettings={onOpenSettings}
          />
        ) : (
          <InspectorPanel
            selectedElement={selectedElement}
            selectedFrame={selectedFrame}
            allFrames={frames}
            elements={elements}
            colorTokens={colorTokens}
            radiusTokens={radiusTokens}
            onUpdateElement={updateElement}
            onUpdateFrame={updateFrame}
            onDeleteSelection={deleteSelection}
            onDuplicateSelection={duplicateSelection}
            onSaveComponent={onSaveComponent}
            critique={critique}
            critiqueBusy={critiqueBusy}
            critiqueError={critiqueError}
            onRunCritique={aiAvailable ? () => void handleRunCritique() : undefined}
            onApplySuggestion={aiAvailable ? handleApplySuggestion : undefined}
            onAutoPolishAll={aiAvailable ? handleAutoPolishAll : undefined}
            onOpenAiPrompt={aiAvailable ? () => { setPreviewMode(false); setAiPromptOpen(true) } : undefined}
            onOpenSettings={onOpenSettings}
            aiAvailable={aiAvailable}
            onSelectElement={(id) => select({ type: 'element', id })}
          />
        )}
      </div>

      {exportOpen && previewFrame && (
        <Suspense fallback={null}>
          <ExportModal
            document={document}
            frame={previewFrame}
            elements={elements}
            colorTokens={colorTokens}
            spacingTokens={spacingTokens}
            radiusTokens={radiusTokens}
            astryxTheme={astryxTheme}
            defaultFormat={resolvedExportDefaults.defaultFormat}
            onClose={() => setExportOpen(false)}
          />
        </Suspense>
      )}

      {diffModalOpen && (
        <Suspense fallback={null}>
          <DiffReviewModal
            changeSet={changeSet}
            applying={applyingDiff}
            feedback={diffFeedback}
            onApply={() => void handleApplyDiffs()}
            onDiscard={() => void handleDiscardDiffs()}
            onRevert={() => void handleRevertLastApply()}
            onClose={() => setDiffModalOpen(false)}
          />
        </Suspense>
      )}

      {contextMenu && (
        <CanvasContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          title={contextMenu.title}
          actions={contextMenu.actions}
          onClose={() => setContextMenu(null)}
        />
      )}

      {canvasToast && (
        <div className="canvas-toast" role="status" aria-live="polite">
          {canvasToast}
        </div>
      )}
    </section>
  )
}

export default CanvasEditor
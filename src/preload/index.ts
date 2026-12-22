import { contextBridge, ipcRenderer } from 'electron'
import type { AiCanvasPlan, AiCodePatchContext, AiCritiqueResult, AiFrameSnapshot, AiKeyStatus, AiProviderId, AiRequestConfig, AiResult, AiThemeResult, AiUsageRecord } from '../shared/aiTypes'
import type { AssistantProposal } from '../shared/assistantProposals'
import type { DevelopmentProject, DevelopmentServerStatus } from '../shared/developmentServer'
import type { ApplyResult, ChangeSetSummary, DevServerLogEntry, VisualPatchRequest } from '../shared/liveEditing'
import type { CanvasDocument, LibraryData, RecoverySnapshot, WorkspaceData } from '../shared/schema'

contextBridge.exposeInMainWorld('frontwork', {
  platform: process.platform,
  selectDevelopmentProject: (): Promise<DevelopmentProject | null> => ipcRenderer.invoke('development-server:select-project'),
  startDevelopmentServer: (command: string): Promise<{ ok: boolean; message: string }> => ipcRenderer.invoke('development-server:start', command),
  stopDevelopmentServer: (): Promise<{ ok: boolean; message: string }> => ipcRenderer.invoke('development-server:stop'),
  getDevelopmentServerStatus: (): Promise<DevelopmentServerStatus> => ipcRenderer.invoke('development-server:get-status'),
  onDevelopmentServerStatus: (listener: (status: DevelopmentServerStatus) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, status: DevelopmentServerStatus) => listener(status)
    ipcRenderer.on('development-server:status', handler)
    return () => ipcRenderer.removeListener('development-server:status', handler)
  },
  getDevelopmentServerLogs: (): Promise<DevServerLogEntry[]> => ipcRenderer.invoke('development-server:get-logs'),
  onDevelopmentServerLogs: (listener: (entries: DevServerLogEntry[]) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, entries: DevServerLogEntry[]) => listener(entries)
    ipcRenderer.on('development-server:logs', handler)
    return () => ipcRenderer.removeListener('development-server:logs', handler)
  },
  ai: {
    setKey: (provider: AiProviderId, apiKey: string): Promise<{ ok: boolean; error?: string }> => ipcRenderer.invoke('ai:set-key', provider, apiKey),
    getKeyStatus: (): Promise<AiKeyStatus> => ipcRenderer.invoke('ai:get-key-status'),
    getUsage: (): Promise<AiUsageRecord[]> => ipcRenderer.invoke('ai:get-usage'),
    clearUsage: (): Promise<void> => ipcRenderer.invoke('ai:clear-usage'),
    testConnection: (config: AiRequestConfig): Promise<AiResult<{ message: string }>> => ipcRenderer.invoke('ai:test-connection', config),
    generateCanvas: (config: AiRequestConfig, prompt: string, options?: { useAstryx?: boolean; existingFrame?: AiFrameSnapshot }): Promise<AiResult<AiCanvasPlan>> => ipcRenderer.invoke('ai:generate-canvas', config, prompt, options),
    critiqueFrame: (config: AiRequestConfig, snapshot: AiFrameSnapshot): Promise<AiResult<AiCritiqueResult>> => ipcRenderer.invoke('ai:critique-frame', config, snapshot),
    generateTheme: (config: AiRequestConfig, prompt: string): Promise<AiResult<AiThemeResult>> => ipcRenderer.invoke('ai:generate-theme', config, prompt),
    proposeCodePatch: (config: AiRequestConfig, context: AiCodePatchContext): Promise<AiResult<AssistantProposal>> => ipcRenderer.invoke('ai:propose-code-patch', config, context)
  },
  windowControls: {
    minimize: (): Promise<void> => ipcRenderer.invoke('window:minimize'),
    toggleMaximize: (): Promise<boolean> => ipcRenderer.invoke('window:toggle-maximize'),
    close: (): Promise<void> => ipcRenderer.invoke('window:close'),
    isMaximized: (): Promise<boolean> => ipcRenderer.invoke('window:is-maximized'),
    onMaximizedChange: (listener: (maximized: boolean) => void) => {
      const handle = (_event: Electron.IpcRendererEvent, maximized: boolean) => listener(maximized)
      ipcRenderer.on('window:maximized-changed', handle)
      return () => ipcRenderer.removeListener('window:maximized-changed', handle)
    }
  },
  updates: {
    check: (): Promise<{ ok: boolean; currentVersion: string; latestVersion?: string; hasUpdate?: boolean; releaseUrl?: string; downloadUrl?: string; assetName?: string; error?: string }> =>
      ipcRenderer.invoke('updates:check'),
    downloadAndRestart: (downloadUrl: string, assetName: string): Promise<{ ok: boolean; error?: string }> =>
      ipcRenderer.invoke('updates:download-and-restart', downloadUrl, assetName),
    onProgress: (listener: (progress: { percent: number; status: string }) => void) => {
      const handler = (_event: Electron.IpcRendererEvent, progress: { percent: number; status: string }) => listener(progress)
      ipcRenderer.on('updates:progress', handler)
      return () => ipcRenderer.removeListener('updates:progress', handler)
    },
    openRelease: (url: string): Promise<boolean> => ipcRenderer.invoke('updates:open-release', url)
  },
  liveCode: {
    stagePatch: (request: VisualPatchRequest): Promise<{ ok: true; summary: ChangeSetSummary } | { ok: false; error: string }> =>
      ipcRenderer.invoke('live-code:stage-patch', request),
    getChangeSet: (): Promise<ChangeSetSummary> => ipcRenderer.invoke('live-code:get-changeset'),
    discardChangeSet: (): Promise<ChangeSetSummary> => ipcRenderer.invoke('live-code:discard-changeset'),
    applyChangeSet: (): Promise<ApplyResult> => ipcRenderer.invoke('live-code:apply-changeset'),
    revertLastApply: (): Promise<ApplyResult> => ipcRenderer.invoke('live-code:revert-last-apply'),
    readSnippet: (filePath: string, line: number): Promise<{ ok: true; relativePath: string; startLine: number; lines: string[] } | { ok: false; error: string }> =>
      ipcRenderer.invoke('live-code:read-snippet', filePath, line),
    onExternalChange: (listener: (paths: string[]) => void) => {
      const handler = (_event: Electron.IpcRendererEvent, paths: string[]) => listener(paths)
      ipcRenderer.on('live-code:external-change', handler)
      return () => ipcRenderer.removeListener('live-code:external-change', handler)
    }
  },
  storage: {
    hasWorkspace: (): Promise<boolean> => ipcRenderer.invoke('storage:has-workspace'),
    loadWorkspace: (): Promise<WorkspaceData> => ipcRenderer.invoke('storage:load-workspace'),
    saveWorkspace: (data: WorkspaceData): Promise<void> => ipcRenderer.invoke('storage:save-workspace', data),
    loadLibraries: (): Promise<LibraryData> => ipcRenderer.invoke('storage:load-libraries'),
    saveLibraries: (data: LibraryData): Promise<void> => ipcRenderer.invoke('storage:save-libraries', data),
    loadDocument: (projectId: string, fallbackTitle?: string): Promise<CanvasDocument> => ipcRenderer.invoke('storage:load-document', projectId, fallbackTitle),
    saveDocument: (projectId: string, document: CanvasDocument): Promise<void> => ipcRenderer.invoke('storage:save-document', projectId, document),
    deleteProject: (projectId: string): Promise<void> => ipcRenderer.invoke('storage:delete-project', projectId),
    saveRecovery: (projectId: string, document: CanvasDocument): Promise<void> => ipcRenderer.invoke('storage:save-recovery', projectId, document),
    loadRecovery: (projectId: string): Promise<RecoverySnapshot | null> => ipcRenderer.invoke('storage:load-recovery', projectId),
    clearRecovery: (projectId: string): Promise<void> => ipcRenderer.invoke('storage:clear-recovery', projectId),
    importImage: (projectId: string): Promise<{ url: string; filename: string; name: string } | null> => ipcRenderer.invoke('storage:import-image', projectId)
  },
  kits: {
    fetchRegistry: (): Promise<{ ok: boolean; kits?: unknown[]; error?: string }> => ipcRenderer.invoke('kits:fetch-registry'),
    fetchPack: (url: string): Promise<{ ok: boolean; pack?: unknown; error?: string }> => ipcRenderer.invoke('kits:fetch-pack', url),
    installInProject: (command: string): Promise<{ ok: boolean; output?: string; projectName?: string; error?: string }> =>
      ipcRenderer.invoke('kits:install-in-project', command),
    openDocs: (url: string): Promise<boolean> => ipcRenderer.invoke('kits:open-docs', url)
  },
  skills: {
    list: (): Promise<{ ok: boolean; skills: unknown[]; error?: string }> => ipcRenderer.invoke('skills:list'),
    save: (input: { name: string; description: string; body: string }): Promise<{ ok: boolean; skill?: unknown; error?: string }> =>
      ipcRenderer.invoke('skills:save', input),
    delete: (skillId: string): Promise<{ ok: boolean; error?: string }> => ipcRenderer.invoke('skills:delete', skillId)
  },
  openExternal: (url: string): Promise<boolean> => ipcRenderer.invoke('shell:open-external', url)
})
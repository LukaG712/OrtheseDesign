/// <reference types="vite/client" />
import type { AiCanvasPlan, AiCodePatchContext, AiCritiqueResult, AiFrameSnapshot, AiKeyStatus, AiProviderId, AiRequestConfig, AiResult, AiThemeResult, AiUsageRecord } from '../../shared/aiTypes'
import type { AssistantProposal } from '../../shared/assistantProposals'
import type { DevelopmentProject, DevelopmentServerStatus } from '../../shared/developmentServer'
import type { ApplyResult, ChangeSetSummary, DevServerLogEntry, VisualPatchRequest } from '../../shared/liveEditing'
import type { CanvasDocument, LibraryData, RecoverySnapshot, WorkspaceData } from '../../shared/schema'

export type OrtheseDesignAiBridge = {
  setKey: (provider: AiProviderId, apiKey: string) => Promise<{ ok: boolean; error?: string }>
  getKeyStatus: () => Promise<AiKeyStatus>
  getUsage: () => Promise<AiUsageRecord[]>
  clearUsage: () => Promise<void>
  testConnection: (config: AiRequestConfig) => Promise<AiResult<{ message: string }>>
  generateCanvas: (config: AiRequestConfig, prompt: string, options?: { useAstryx?: boolean; existingFrame?: AiFrameSnapshot }) => Promise<AiResult<AiCanvasPlan>>
  critiqueFrame: (config: AiRequestConfig, snapshot: AiFrameSnapshot) => Promise<AiResult<AiCritiqueResult>>
  generateTheme: (config: AiRequestConfig, prompt: string) => Promise<AiResult<AiThemeResult>>
  proposeCodePatch: (config: AiRequestConfig, context: AiCodePatchContext) => Promise<AiResult<AssistantProposal>>
}

export type OrtheseDesignStorageBridge = {
  hasWorkspace: () => Promise<boolean>
  loadWorkspace: () => Promise<WorkspaceData>
  saveWorkspace: (data: WorkspaceData) => Promise<void>
  loadLibraries: () => Promise<LibraryData>
  saveLibraries: (data: LibraryData) => Promise<void>
  loadDocument: (projectId: string, fallbackTitle?: string) => Promise<CanvasDocument>
  saveDocument: (projectId: string, document: CanvasDocument) => Promise<void>
  deleteProject: (projectId: string) => Promise<void>
  saveRecovery: (projectId: string, document: CanvasDocument) => Promise<void>
  loadRecovery: (projectId: string) => Promise<RecoverySnapshot | null>
  clearRecovery: (projectId: string) => Promise<void>
  importImage: (projectId: string) => Promise<{ url: string; filename: string; name: string } | null>
}

export type OrtheseDesignLiveCodeBridge = {
  stagePatch: (request: VisualPatchRequest) => Promise<{ ok: true; summary: ChangeSetSummary } | { ok: false; error: string }>
  getChangeSet: () => Promise<ChangeSetSummary>
  discardChangeSet: () => Promise<ChangeSetSummary>
  applyChangeSet: () => Promise<ApplyResult>
  revertLastApply: () => Promise<ApplyResult>
  readSnippet?: (filePath: string, line: number) => Promise<{ ok: true; relativePath: string; startLine: number; lines: string[] } | { ok: false; error: string }>
  onExternalChange: (listener: (paths: string[]) => void) => () => void
}

export type OrtheseDesignWindowControls = {
  minimize: () => Promise<void>
  toggleMaximize: () => Promise<boolean>
  close: () => Promise<void>
  isMaximized: () => Promise<boolean>
  onMaximizedChange: (listener: (maximized: boolean) => void) => () => void
}

export type OrtheseDesignUpdatesBridge = {
  check: () => Promise<{ ok: boolean; currentVersion: string; latestVersion?: string; hasUpdate?: boolean; releaseUrl?: string; downloadUrl?: string; assetName?: string; error?: string }>
  downloadAndRestart?: (downloadUrl: string, assetName: string) => Promise<{ ok: boolean; error?: string }>
  onProgress?: (listener: (progress: { percent: number; status: string }) => void) => () => void
  openRelease: (url: string) => Promise<boolean>
}

export type OrtheseDesignKitsBridge = {
  fetchRegistry: () => Promise<{ ok: boolean; kits?: unknown[]; error?: string }>
  fetchPack: (url: string) => Promise<{ ok: boolean; pack?: unknown; error?: string }>
  installInProject?: (command: string) => Promise<{ ok: boolean; output?: string; projectName?: string; error?: string }>
  openDocs?: (url: string) => Promise<boolean>
}

import type { AgentSkill } from '../../shared/skillsCatalog'

export type OrtheseDesignSkillsBridge = {
  list: () => Promise<{ ok: boolean; skills: AgentSkill[]; error?: string }>
  save: (input: { name: string; description: string; body: string }) => Promise<{ ok: boolean; skill?: AgentSkill; error?: string }>
  delete: (skillId: string) => Promise<{ ok: boolean; error?: string }>
}

declare global {
  interface Window {
    frontwork: {
      platform: string
      selectDevelopmentProject: () => Promise<DevelopmentProject | null>
      startDevelopmentServer: (command: string) => Promise<{ ok: boolean; message: string }>
      stopDevelopmentServer: () => Promise<{ ok: boolean; message: string }>
      getDevelopmentServerStatus: () => Promise<DevelopmentServerStatus>
      onDevelopmentServerStatus: (listener: (status: DevelopmentServerStatus) => void) => () => void
      getDevelopmentServerLogs?: () => Promise<DevServerLogEntry[]>
      onDevelopmentServerLogs?: (listener: (entries: DevServerLogEntry[]) => void) => () => void
      ai?: OrtheseDesignAiBridge
      windowControls?: OrtheseDesignWindowControls
      updates?: OrtheseDesignUpdatesBridge
      kits?: OrtheseDesignKitsBridge
      skills?: OrtheseDesignSkillsBridge
      liveCode?: OrtheseDesignLiveCodeBridge
      storage?: OrtheseDesignStorageBridge
      openExternal?: (url: string) => Promise<boolean>
    }
  }
}
import { app, BrowserWindow, dialog, ipcMain, nativeTheme, net, protocol, session, shell, type IpcMainInvokeEvent } from 'electron'
import { spawn, type ChildProcess } from 'node:child_process'
import { appendFileSync, existsSync, mkdirSync } from 'node:fs'
import { chmod, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { basename, dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { findLoopbackServerUrl, hasDevelopmentScript, normalizeDevelopmentCommand, type DevelopmentServerStatus } from '../shared/developmentServer'
import type { AiCodePatchContext, AiFrameSnapshot, AiProviderId, AiRequestConfig, AiUsageEvent } from '../shared/aiTypes'
import { ECOSYSTEM_LIBRARIES, parseAllowedLibraryInstallCommand } from '../shared/ecosystemLibraries'
import type { DevServerLogEntry, VisualPatchRequest } from '../shared/liveEditing'
import type { CanvasDocument, LibraryData, WorkspaceData } from '../shared/schema'
import {
  buildActiveSkillsPromptBlock,
  buildSkillMarkdown,
  parseSkillMarkdown,
  toSkillSlug,
  type AgentSkill,
  type SkillSource
} from '../shared/skillsCatalog'
import { critiqueFrameWithAi, generateCanvasWithAi, generateThemeWithAi, proposeCodePatchWithAi, testAiConnection } from './ai/aiClient'
import { SecretStore } from './ai/secretStore'
import { ChangeSetManager } from './codegen/changeSetManager'
import {
  isAllowedGitHubReleaseDownloadUrl,
  isAllowedGitHubReleaseUrl,
  isAllowedKitPackUrl,
  isAllowedVisualAuditUrl,
  isSafeDevCommand,
  isSafeProjectId,
  isTrustedLoopbackUrl,
  PRODUCTION_CSP,
  readJsonWithSizeLimit,
  REMOTE_FETCH_TIMEOUT_MS,
  tokenizeCommand
} from './security'
import { FileStorageService } from './storage'
import { downloadInstallerFast, formatSpeed } from './updater'

protocol.registerSchemesAsPrivileged([
  { scheme: 'frontwork-asset', privileges: { standard: true, secure: true, supportFetchAPI: true } }
])

const currentDirectory = dirname(fileURLToPath(import.meta.url))
const visualAuditUserDataDirectory = process.env.ORTHESE_DESIGN_VISUAL_AUDIT_USER_DATA_DIR
const legacyUserDataDirectory = visualAuditUserDataDirectory
  ? resolve(visualAuditUserDataDirectory)
  : join(app.getPath('appData'), 'frontwork')
mkdirSync(legacyUserDataDirectory, { recursive: true })
app.setName('Gosseye Design')
app.setPath('userData', legacyUserDataDirectory)

const gotSingleInstanceLock =
  process.env.ORTHESE_DESIGN_VISUAL_AUDIT === '1' || app.requestSingleInstanceLock()
if (!gotSingleInstanceLock) {
  app.quit()
} else {
  app.on('second-instance', () => {
    const existing = BrowserWindow.getAllWindows().find((win) => !win.isDestroyed())
    if (!existing) return
    if (existing.isMinimized()) existing.restore()
    existing.focus()
  })
}

const devRendererUrl =
  !app.isPackaged && isTrustedLoopbackUrl(process.env.ELECTRON_RENDERER_URL)
    ? process.env.ELECTRON_RENDERER_URL
    : null
const rendererIndexUrl = pathToFileURL(join(currentDirectory, '../renderer/index.html')).href
const rendererIndexPathname = (() => {
  const pathname = new URL(rendererIndexUrl).pathname
  return process.platform === 'win32' ? pathname.toLowerCase() : pathname
})()

function isTrustedAppUrl(rawUrl: string | undefined): boolean {
  if (!rawUrl) return false
  try {
    const parsed = new URL(rawUrl)
    if (devRendererUrl && parsed.origin === new URL(devRendererUrl).origin) {
      return true
    }
    if (parsed.protocol !== 'file:') return false
    const targetPath = process.platform === 'win32' ? parsed.pathname.toLowerCase() : parsed.pathname
    return targetPath === rendererIndexPathname
  } catch {
    return false
  }
}

function assertTrustedIpcSender(event: IpcMainInvokeEvent): void {
  const senderFrame = event.senderFrame
  if (
    event.sender.getType() !== 'window' ||
    !senderFrame ||
    senderFrame !== event.sender.mainFrame ||
    !isTrustedAppUrl(senderFrame.url)
  ) {
    throw new Error('Untrusted IPC sender.')
  }
}

function handleTrustedIpc<TArgs extends unknown[], TResult>(
  channel: string,
  handler: (event: IpcMainInvokeEvent, ...args: TArgs) => TResult | Promise<TResult>
): void {
  ipcMain.handle(channel, (event, ...args) => {
    assertTrustedIpcSender(event)
    return handler(event, ...(args as TArgs))
  })
}

const MAX_DEV_LOGS = 500
let storageService: FileStorageService | null = null
let secretStore: SecretStore | null = null
const changeSetManager = new ChangeSetManager()
let selectedProjectDirectory: string | null = null
let selectedProjectName = ''
let developmentServer: ChildProcess | null = null
let developmentServerKillTimer: ReturnType<typeof setTimeout> | null = null
let developmentServerStarting = false
let developmentServerStatus: DevelopmentServerStatus = { state: 'idle', message: '' }
let developmentServerLogs: DevServerLogEntry[] = []
const activeKitInstallProcesses = new Set<ChildProcess>()

function getStorage(): FileStorageService {
  if (!storageService) {
    storageService = new FileStorageService(join(app.getPath('userData'), 'storage'))
  }
  return storageService
}

function getSecretStore(): SecretStore {
  if (!secretStore) {
    secretStore = new SecretStore(join(app.getPath('userData'), 'storage'))
  }
  return secretStore
}

function broadcast(channel: string, payload: unknown) {
  for (const window of BrowserWindow.getAllWindows()) {
    if (!window.isDestroyed()) window.webContents.send(channel, payload)
  }
}

function updateDevelopmentServerStatus(status: DevelopmentServerStatus) {
  developmentServerStatus = status
  broadcast('development-server:status', status)
}

function appendDevelopmentLogs(stream: 'stdout' | 'stderr', chunk: Buffer | string) {
  const lines = chunk.toString().replace(/\u001b\[[0-?]*[ -/]*[@-~]/g, '').split(/\r?\n/).filter((line) => line.length > 0)
  if (lines.length === 0) return
  const now = Date.now()
  const entries: DevServerLogEntry[] = lines.map((line) => ({ timestamp: now, stream, line }))
  developmentServerLogs = [...developmentServerLogs, ...entries].slice(-MAX_DEV_LOGS)
  broadcast('development-server:logs', entries)
}

function terminateChildProcess(child: ChildProcess, escalate = false) {
  if (process.platform === 'win32' && child.pid) {
    const taskkill = spawn('taskkill', ['/pid', String(child.pid), '/T', '/F'], { windowsHide: true, stdio: 'ignore' })
    taskkill.once('error', () => {
      try {
        child.kill()
      } catch {
        // Ignore already-exited child
      }
    })
    return
  }

  if (child.pid && process.platform !== 'win32') {
    const pid = child.pid
    try {
      process.kill(-pid, 'SIGTERM')
    } catch {
      try {
        child.kill('SIGTERM')
      } catch {
        // Ignore already-exited child
      }
    }
    if (escalate) {
      if (developmentServerKillTimer) {
        clearTimeout(developmentServerKillTimer)
      }
      developmentServerKillTimer = setTimeout(() => {
        developmentServerKillTimer = null
        if (child.exitCode === null && child.signalCode === null) {
          try {
            process.kill(-pid, 'SIGKILL')
          } catch {
            try {
              child.kill('SIGKILL')
            } catch {
              // Ignore already-exited child
            }
          }
        }
      }, 2500)
      developmentServerKillTimer.unref?.()
    }
  } else {
    try {
      child.kill()
    } catch {
      // Ignore already-exited child
    }
  }
}

function stopDevelopmentServer() {
  const child = developmentServer
  if (!child) return
  developmentServer = null
  terminateChildProcess(child, true)
}

function assertSafeProjectId(projectId: unknown): string {
  if (!isSafeProjectId(projectId)) throw new Error('Invalid project identifier.')
  return projectId
}

handleTrustedIpc('storage:has-workspace', () => getStorage().hasWorkspaceFile())
handleTrustedIpc('storage:load-workspace', () => getStorage().loadWorkspace())
handleTrustedIpc('storage:save-workspace', (_event, data: WorkspaceData) => getStorage().saveWorkspace(data))
handleTrustedIpc('storage:load-libraries', () => getStorage().loadLibraries())
handleTrustedIpc('storage:save-libraries', (_event, data: LibraryData) => getStorage().saveLibraries(data))
handleTrustedIpc('storage:load-document', (_event, projectId: string, fallbackTitle?: string) => getStorage().loadDocument(assertSafeProjectId(projectId), fallbackTitle))
handleTrustedIpc('storage:save-document', (_event, projectId: string, document: CanvasDocument) => getStorage().saveDocument(assertSafeProjectId(projectId), document))
handleTrustedIpc('storage:delete-project', (_event, projectId: string) => getStorage().deleteProjectData(assertSafeProjectId(projectId)))
handleTrustedIpc('storage:save-recovery', (_event, projectId: string, document: CanvasDocument) => getStorage().saveRecoverySnapshot(assertSafeProjectId(projectId), document))
handleTrustedIpc('storage:load-recovery', (_event, projectId: string) => getStorage().loadRecoverySnapshot(assertSafeProjectId(projectId)))
handleTrustedIpc('storage:clear-recovery', (_event, projectId: string) => getStorage().clearRecoverySnapshot(assertSafeProjectId(projectId)))

handleTrustedIpc('storage:import-image', async (event, projectId: string) => {
  const safeId = assertSafeProjectId(projectId)
  const parentWindow = BrowserWindow.fromWebContents(event.sender)
  if (!parentWindow) return null
  const result = await dialog.showOpenDialog(parentWindow, {
    title: 'Choose an image',
    properties: ['openFile'],
    filters: [{ name: 'Images', extensions: ['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg'] }]
  })
  if (result.canceled || !result.filePaths[0]) return null
  return getStorage().importImageAsset(safeId, result.filePaths[0])
})

handleTrustedIpc('development-server:select-project', async (event) => {
  if (developmentServer || developmentServerStarting) return { name: selectedProjectName, hasDevScript: false, error: 'Stop the running server before selecting another project.' }
  const parentWindow = BrowserWindow.fromWebContents(event.sender)
  if (!parentWindow) return null
  const result = await dialog.showOpenDialog(parentWindow, { properties: ['openDirectory'] })
  if (result.canceled || !result.filePaths[0]) return null

  const directory = result.filePaths[0]
  const name = basename(directory)
  let hasDevScript = false
  try {
    const manifest = JSON.parse(await readFile(join(directory, 'package.json'), 'utf8')) as unknown
    hasDevScript = hasDevelopmentScript(manifest)
  } catch {
    // A custom command can run projects without a package.json.
  }
  selectedProjectDirectory = directory
  selectedProjectName = name
  changeSetManager.setProjectRoot(directory, (changedPaths) => {
    broadcast('live-code:external-change', changedPaths)
  })
  return { name, hasDevScript }
})

handleTrustedIpc('development-server:start', (_event, value: unknown) => {
  const command = normalizeDevelopmentCommand(value)
  if (!command) return { ok: false, message: 'Enter a valid, single-line development server command (up to 1000 characters).' }
  if (!isSafeDevCommand(command)) {
    return { ok: false, message: 'Blocked unsafe shell operators (;, &&, ||, |, `, $(), redirections) in development command.' }
  }
  if (developmentServer || developmentServerStarting) return { ok: false, message: 'A development server is already starting or running.' }
  if (!selectedProjectDirectory) {
    return { ok: false, message: 'Choose a project folder first.' }
  }

  const projectDirectory = selectedProjectDirectory
  const projectName = selectedProjectName
  developmentServerStarting = true
  developmentServerLogs = []

  let child: ChildProcess
  try {
    if (process.platform !== 'win32') {
      const parsed = tokenizeCommand(command)
      if (!parsed) {
        developmentServerStarting = false
        return { ok: false, message: 'Invalid development command syntax.' }
      }
      child = spawn(parsed.executable, parsed.args, {
        cwd: projectDirectory,
        detached: true,
        shell: false,
        windowsHide: true,
        stdio: ['ignore', 'pipe', 'pipe']
      })
    } else {
      child = spawn(command, {
        cwd: projectDirectory,
        detached: false,
        shell: true,
        windowsHide: true,
        stdio: ['ignore', 'pipe', 'pipe']
      })
    }
  } catch (error) {
    developmentServerStarting = false
    const message = error instanceof Error ? error.message : 'Unknown process launch error.'
    updateDevelopmentServerStatus({ state: 'error', message: `Could not start the command: ${message}` })
    return { ok: false, message: `Could not start the command: ${message}` }
  }
  developmentServer = child
  developmentServerStarting = false
  updateDevelopmentServerStatus({ state: 'starting', message: `Starting ${command} in ${projectName}…` })

  let recentOutput = ''
  const inspectOutput = (stream: 'stdout' | 'stderr') => (chunk: Buffer | string) => {
    if (developmentServer !== child) return
    appendDevelopmentLogs(stream, chunk)
    recentOutput = `${recentOutput}${chunk.toString()}`.slice(-2000)
    const url = findLoopbackServerUrl(recentOutput)
    if (url) updateDevelopmentServerStatus({ state: 'running', message: `Development server ready in ${projectName}.`, url })
  }
  child.stdout?.on('data', inspectOutput('stdout'))
  child.stderr?.on('data', inspectOutput('stderr'))
  child.once('spawn', () => {
    if (developmentServer === child) updateDevelopmentServerStatus({ state: 'running', message: `Development server command is running in ${projectName}.` })
  })
  child.once('error', (error) => {
    if (developmentServerKillTimer) {
      clearTimeout(developmentServerKillTimer)
      developmentServerKillTimer = null
    }
    if (developmentServer !== child) return
    developmentServer = null
    updateDevelopmentServerStatus({ state: 'error', message: `Could not start the command: ${error.message}` })
  })
  child.once('exit', (code, signal) => {
    if (developmentServerKillTimer) {
      clearTimeout(developmentServerKillTimer)
      developmentServerKillTimer = null
    }
    if (developmentServer !== child) return
    developmentServer = null
    const message = code === 0 ? 'Development server stopped.' : `Development server exited${signal ? ` (${signal})` : ` with code ${code ?? 'unknown'}`}.`
    updateDevelopmentServerStatus({ state: code === 0 ? 'stopped' : 'error', message })
  })

  return { ok: true, message: `Starting ${command} in ${projectName}.` }
})

handleTrustedIpc('development-server:stop', () => {
  if (!developmentServer) return { ok: false, message: 'No development server is running.' }
  stopDevelopmentServer()
  updateDevelopmentServerStatus({ state: 'stopped', message: 'Development server stopped.' })
  return { ok: true, message: 'Development server stopped.' }
})

handleTrustedIpc('development-server:get-status', () => developmentServerStatus)
handleTrustedIpc('development-server:get-logs', () => developmentServerLogs)

handleTrustedIpc('live-code:stage-patch', (_event, request: VisualPatchRequest) => changeSetManager.stagePatch(request))
handleTrustedIpc('live-code:get-changeset', () => changeSetManager.getSummary())
handleTrustedIpc('live-code:discard-changeset', () => changeSetManager.discardAll())
handleTrustedIpc('live-code:apply-changeset', () => changeSetManager.applyAll())
handleTrustedIpc('live-code:revert-last-apply', () => changeSetManager.revertLastApply())
handleTrustedIpc('live-code:read-snippet', (_event, filePath: string, line: number) => changeSetManager.readSourceSnippet(filePath, line))

const UNPACKED_SKILLS_DIR = join(process.resourcesPath, 'app.asar.unpacked', 'skills')
const BUNDLED_SKILLS_DIR =
  app.isPackaged && existsSync(UNPACKED_SKILLS_DIR)
    ? UNPACKED_SKILLS_DIR
    : join(currentDirectory, '../../skills')

function getCustomSkillsDir(): string {
  return join(app.getPath('userData'), 'skills')
}

async function scanSkillsDirectory(dirPath: string, source: SkillSource): Promise<AgentSkill[]> {
  if (!existsSync(dirPath)) return []
  const found: AgentSkill[] = []
  try {
    const entries = await readdir(dirPath, { withFileTypes: true })
    for (const entry of entries) {
      if (!entry.isDirectory()) continue
      const skillFile = join(dirPath, entry.name, 'SKILL.md')
      if (!existsSync(skillFile)) continue
      try {
        const raw = await readFile(skillFile, 'utf8')
        found.push(parseSkillMarkdown(raw, entry.name, source, skillFile))
      } catch {
        // Ignore unreadable skill file
      }
    }
  } catch {
    // Ignore unreadable directory
  }
  return found
}

async function discoverAgentSkills(): Promise<AgentSkill[]> {
  const roots: { dir: string; source: SkillSource }[] = [
    { dir: BUNDLED_SKILLS_DIR, source: 'builtin' },
    { dir: getCustomSkillsDir(), source: 'custom' },
    { dir: join(homedir(), '.junie', 'skills'), source: 'junie' }
  ]
  if (selectedProjectDirectory) {
    roots.push(
      { dir: join(selectedProjectDirectory, 'skills'), source: 'project' },
      { dir: join(selectedProjectDirectory, '.junie', 'skills'), source: 'project' },
      { dir: join(selectedProjectDirectory, '.claude', 'skills'), source: 'project' },
      { dir: join(selectedProjectDirectory, '.agents', 'skills'), source: 'project' }
    )
  }
  const seen = new Set<string>()
  const result: AgentSkill[] = []
  for (const root of roots) {
    const skills = await scanSkillsDirectory(root.dir, root.source)
    for (const skill of skills) {
      if (seen.has(skill.id)) continue
      seen.add(skill.id)
      result.push(skill)
    }
  }
  return result
}

async function enrichConfigWithActiveSkills(config: AiRequestConfig): Promise<AiRequestConfig> {
  const { skillInstructions: _si, skillLocations: _sl, ...sanitizedConfig } = config
  try {
    const [allSkills, workspace] = await Promise.all([
      discoverAgentSkills(),
      getStorage().loadWorkspace()
    ])
    const disabled = new Set(workspace.settings.assistant?.disabledSkillIds ?? [])
    const activeSkills = allSkills.filter((s) => !disabled.has(s.id))
    const skillInstructions = buildActiveSkillsPromptBlock(activeSkills)
    const skillLocations = [BUNDLED_SKILLS_DIR, getCustomSkillsDir()].filter((d) => existsSync(d))
    return {
      ...sanitizedConfig,
      ...(skillInstructions ? { skillInstructions } : {}),
      ...(skillLocations.length > 0 ? { skillLocations } : {})
    }
  } catch {
    return sanitizedConfig
  }
}

handleTrustedIpc('skills:list', async () => {
  try {
    const skills = await discoverAgentSkills()
    return { ok: true, skills }
  } catch (error) {
    return { ok: false, skills: [], error: error instanceof Error ? error.message : 'Could not load skills.' }
  }
})

handleTrustedIpc('skills:save', async (_event, input: { name?: unknown; description?: unknown; body?: unknown }) => {
  const name = typeof input?.name === 'string' ? input.name.trim() : ''
  const description = typeof input?.description === 'string' ? input.description.trim() : ''
  const body = typeof input?.body === 'string' ? input.body.trim() : ''
  if (!name || !body) {
    return { ok: false, error: 'Skill name and instructions body are required.' }
  }
  const baseSlug = toSkillSlug(name)
  if (!isSafeProjectId(baseSlug)) {
    return { ok: false, error: 'Invalid skill name.' }
  }
  try {
    let slug = baseSlug
    let suffix = 2
    while (suffix <= 50) {
      const candidateFile = join(getCustomSkillsDir(), slug, 'SKILL.md')
      if (!existsSync(candidateFile)) break
      try {
        const existingRaw = await readFile(candidateFile, 'utf8')
        const existing = parseSkillMarkdown(existingRaw, slug, 'custom', candidateFile)
        if (existing.name.trim().toLowerCase() === name.toLowerCase()) break
      } catch {
        break
      }
      slug = `${baseSlug.slice(0, 56)}-${suffix}`
      suffix += 1
    }
    if (!isSafeProjectId(slug)) {
      return { ok: false, error: 'Invalid skill name.' }
    }
    const targetDir = join(getCustomSkillsDir(), slug)
    const targetFile = join(targetDir, 'SKILL.md')
    await mkdir(targetDir, { recursive: true })
    const markdown = buildSkillMarkdown(name, description, body)
    await writeFile(targetFile, markdown, 'utf8')
    return { ok: true, skill: parseSkillMarkdown(markdown, slug, 'custom', targetFile) }
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : 'Could not save skill.' }
  }
})

handleTrustedIpc('skills:delete', async (_event, skillId: unknown) => {
  if (typeof skillId !== 'string' || !skillId.startsWith('custom:')) {
    return { ok: false, error: 'Only custom skills created in Gosseye Design can be deleted here.' }
  }
  const slug = skillId.slice('custom:'.length)
  if (!isSafeProjectId(slug)) {
    return { ok: false, error: 'Invalid skill identifier.' }
  }
  try {
    await rm(join(getCustomSkillsDir(), slug), { recursive: true, force: true })
    return { ok: true }
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : 'Could not delete skill.' }
  }
})

handleTrustedIpc('ai:set-key', (_event, provider: AiProviderId, apiKey: string) => getSecretStore().setKey(provider, apiKey))
handleTrustedIpc('ai:get-key-status', () => getSecretStore().getKeyStatus())
handleTrustedIpc('ai:get-usage', () => getStorage().loadAiUsage())
handleTrustedIpc('ai:clear-usage', () => getStorage().clearAiUsage())
const recordAiUsage = (usage: AiUsageEvent) => getStorage().recordAiUsage(usage)
handleTrustedIpc('ai:test-connection', async (_event, config: AiRequestConfig) => {
  const key = (await getSecretStore().getKey(config.provider)) ?? ''
  return testAiConnection(config, key, fetch, recordAiUsage)
})
handleTrustedIpc('ai:generate-canvas', async (_event, config: AiRequestConfig, prompt: string, options?: { useAstryx?: boolean; existingFrame?: AiFrameSnapshot }) => {
  const key = (await getSecretStore().getKey(config.provider)) ?? ''
  const enriched = await enrichConfigWithActiveSkills(config)
  return generateCanvasWithAi(enriched, key, prompt, fetch, options, recordAiUsage)
})
handleTrustedIpc('ai:critique-frame', async (_event, config: AiRequestConfig, snapshot: AiFrameSnapshot) => {
  const key = (await getSecretStore().getKey(config.provider)) ?? ''
  const enriched = await enrichConfigWithActiveSkills(config)
  return critiqueFrameWithAi(enriched, key, snapshot, fetch, recordAiUsage)
})
handleTrustedIpc('ai:generate-theme', async (_event, config: AiRequestConfig, prompt: string) => {
  const key = (await getSecretStore().getKey(config.provider)) ?? ''
  const enriched = await enrichConfigWithActiveSkills(config)
  return generateThemeWithAi(enriched, key, prompt, fetch, recordAiUsage)
})
handleTrustedIpc('ai:propose-code-patch', async (_event, config: AiRequestConfig, context: AiCodePatchContext) => {
  const key = (await getSecretStore().getKey(config.provider)) ?? ''
  const enriched = await enrichConfigWithActiveSkills(config)
  return proposeCodePatchWithAi(enriched, key, context, fetch, recordAiUsage)
})

handleTrustedIpc('window:minimize', (event) => {
  BrowserWindow.fromWebContents(event.sender)?.minimize()
})
handleTrustedIpc('window:toggle-maximize', (event) => {
  const win = BrowserWindow.fromWebContents(event.sender)
  if (!win) return false
  if (win.isMaximized()) win.unmaximize()
  else win.maximize()
  return win.isMaximized()
})
handleTrustedIpc('window:close', (event) => {
  BrowserWindow.fromWebContents(event.sender)?.close()
})
handleTrustedIpc('window:is-maximized', (event) => {
  return BrowserWindow.fromWebContents(event.sender)?.isMaximized() ?? false
})

type ParsedSemver = { core: [number, number, number]; pre: string[] }

function parseSemver(version: string): ParsedSemver {
  const withoutBuild = version.replace(/^v/i, '').split('+', 1)[0] ?? ''
  const hyphenIdx = withoutBuild.indexOf('-')
  const coreRaw = hyphenIdx === -1 ? withoutBuild : withoutBuild.slice(0, hyphenIdx)
  const preRaw = hyphenIdx === -1 ? '' : withoutBuild.slice(hyphenIdx + 1)
  const parts = coreRaw.split('.').map((n) => parseInt(n, 10) || 0)
  return {
    core: [parts[0] ?? 0, parts[1] ?? 0, parts[2] ?? 0],
    pre: preRaw ? preRaw.split('.').filter((part) => part.length > 0) : []
  }
}

function compareSemver(a: string, b: string): number {
  const pa = parseSemver(a)
  const pb = parseSemver(b)
  for (let i = 0; i < 3; i += 1) {
    if (pa.core[i] > pb.core[i]) return 1
    if (pa.core[i] < pb.core[i]) return -1
  }
  if (pa.pre.length === 0 && pb.pre.length === 0) return 0
  if (pa.pre.length === 0) return 1
  if (pb.pre.length === 0) return -1
  const len = Math.max(pa.pre.length, pb.pre.length)
  for (let i = 0; i < len; i += 1) {
    const ia = pa.pre[i]
    const ib = pb.pre[i]
    if (ia === undefined) return -1
    if (ib === undefined) return 1
    const na = /^\d+$/.test(ia) ? Number(ia) : null
    const nb = /^\d+$/.test(ib) ? Number(ib) : null
    if (na !== null && nb !== null) {
      if (na !== nb) return na > nb ? 1 : -1
    } else if (na !== null) {
      return -1
    } else if (nb !== null) {
      return 1
    } else if (ia !== ib) {
      return ia > ib ? 1 : -1
    }
  }
  return 0
}

type GitHubReleaseAsset = { name?: string; browser_download_url?: string; digest?: string }

function parseAssetSha256(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined
  const match = value.match(/^sha256:([a-f\d]{64})$/i)
  return match?.[1].toLowerCase()
}

function pickPlatformReleaseAsset(assets: GitHubReleaseAsset[]): { downloadUrl: string; assetName: string; sha256?: string } | null {
  const valid = assets.filter((a) => typeof a.name === 'string' && isAllowedGitHubReleaseDownloadUrl(a.browser_download_url))
  let match: GitHubReleaseAsset | undefined
  if (process.platform === 'win32') {
    match = valid.find((a) => a.name!.toLowerCase().endsWith('.exe'))
  } else if (process.platform === 'darwin') {
    const archTag = process.arch === 'arm64' ? 'arm64' : 'x64'
    match = valid.find((a) => a.name!.toLowerCase().includes(archTag) && a.name!.toLowerCase().endsWith('.dmg'))
      ?? valid.find((a) => a.name!.toLowerCase().endsWith('.dmg'))
  } else {
    match = valid.find((a) => a.name!.toLowerCase().endsWith('.appimage'))
  }
  if (!match?.name || !match.browser_download_url) return null
  return {
    downloadUrl: match.browser_download_url,
    assetName: match.name,
    sha256: parseAssetSha256(match.digest)
  }
}

let cachedReleaseEtag: string | null = null
let cachedReleasePayload: {
  latestVersion: string
  releaseUrl: string
  downloadUrl?: string
  assetName?: string
  sha256?: string
} | null = null
let updateDownloadInProgress = false

function launchDetachedInstaller(command: string, args: string[]): Promise<void> {
  return new Promise((resolveSpawn, rejectSpawn) => {
    const child = spawn(command, args, { detached: true, stdio: 'ignore', windowsHide: true })
    child.once('error', rejectSpawn)
    child.once('spawn', () => {
      child.unref()
      resolveSpawn()
    })
  })
}

handleTrustedIpc('updates:check', async () => {
  const currentVersion = app.getVersion()
  try {
    const headers: Record<string, string> = {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'Orthese-Design-Desktop'
    }
    if (cachedReleaseEtag && cachedReleasePayload) {
      headers['If-None-Match'] = cachedReleaseEtag
    }
    const res = await fetch('https://api.github.com/repos/LukaG712/OrtheseDesign/releases/latest', {
      headers,
      signal: AbortSignal.timeout(REMOTE_FETCH_TIMEOUT_MS)
    })
    if (res.status === 304 && cachedReleasePayload) {
      return {
        ok: true,
        currentVersion,
        latestVersion: cachedReleasePayload.latestVersion,
        releaseUrl: cachedReleasePayload.releaseUrl,
        downloadUrl: cachedReleasePayload.downloadUrl,
        assetName: cachedReleasePayload.assetName,
        hasUpdate: compareSemver(cachedReleasePayload.latestVersion, currentVersion) > 0
      }
    }
    if (!res.ok) {
      return { ok: false, currentVersion, error: `GitHub API returned ${res.status}` }
    }
    const data = (await readJsonWithSizeLimit(res)) as { tag_name?: string; html_url?: string; assets?: GitHubReleaseAsset[] }
    const latestVersion = (data.tag_name ?? currentVersion).replace(/^v/i, '')
    const releaseUrl = isAllowedGitHubReleaseUrl(data.html_url)
      ? data.html_url
      : 'https://github.com/LukaG712/OrtheseDesign/releases'
    const matchedAsset = Array.isArray(data.assets) ? pickPlatformReleaseAsset(data.assets) : null
    cachedReleaseEtag = res.headers.get('etag')
    cachedReleasePayload = {
      latestVersion,
      releaseUrl,
      downloadUrl: matchedAsset?.downloadUrl,
      assetName: matchedAsset?.assetName,
      sha256: matchedAsset?.sha256
    }
    return {
      ok: true,
      currentVersion,
      latestVersion: cachedReleasePayload.latestVersion,
      releaseUrl: cachedReleasePayload.releaseUrl,
      downloadUrl: cachedReleasePayload.downloadUrl,
      assetName: cachedReleasePayload.assetName,
      hasUpdate: compareSemver(latestVersion, currentVersion) > 0
    }
  } catch (error) {
    return { ok: false, currentVersion, error: error instanceof Error ? error.message : 'Update check failed.' }
  }
})

handleTrustedIpc('updates:download-and-restart', async (_event, downloadUrl: string, assetName: string) => {
  if (updateDownloadInProgress) {
    return { ok: false, error: 'An update download is already in progress.' }
  }
  if (!isAllowedGitHubReleaseDownloadUrl(downloadUrl) || typeof assetName !== 'string') {
    return { ok: false, error: 'Blocked untrusted update download URL.' }
  }
  const safeName = basename(assetName).replace(/[^a-zA-Z0-9._-]/g, '_')
  const expectedExt = process.platform === 'win32'
    ? '.exe'
    : process.platform === 'linux'
      ? '.appimage'
      : '.dmg'
  if (!safeName || !safeName.toLowerCase().endsWith(expectedExt)) {
    return { ok: false, error: 'Invalid or unsupported installer filename for this platform.' }
  }

  updateDownloadInProgress = true
  try {
    broadcast('updates:progress', { percent: 0, status: `Preparing fast download for ${safeName}…` })
    const updateDir = join(app.getPath('userData'), 'updates')
    const targetPath = join(updateDir, safeName)
    const expectedSha256 =
      cachedReleasePayload?.downloadUrl === downloadUrl ? cachedReleasePayload.sha256 : undefined
    const verifyBinaryKind = process.platform === 'win32' ? 'exe' : process.platform === 'linux' ? 'appimage' : 'dmg'

    const result = await downloadInstallerFast(
      downloadUrl,
      targetPath,
      ({ percent, bytesPerSec }) => {
        const speedText = formatSpeed(bytesPerSec)
        const status = speedText
          ? `Downloading ${safeName}… ${percent}% · ${speedText}`
          : `Downloading ${safeName}… ${percent}%`
        broadcast('updates:progress', { percent, status })
      },
      {
        expectedSha256,
        validateUrl: isAllowedGitHubReleaseDownloadUrl,
        verifyBinaryKind
      }
    )

    broadcast('updates:progress', {
      percent: 100,
      status: result.cached
        ? 'Using cached installer - restarting Gosseye Design…'
        : 'Restarting Gosseye Design to apply update…'
    })

    if (process.platform === 'win32') {
      await launchDetachedInstaller(targetPath, ['/S'])
    } else if (process.platform === 'linux') {
      await chmod(targetPath, 0o755)
      await launchDetachedInstaller(targetPath, [])
    } else {
      const openErr = await shell.openPath(targetPath)
      if (openErr) {
        throw new Error(openErr)
      }
    }

    setTimeout(() => app.quit(), 150)
    return { ok: true }
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : 'Background update failed.' }
  } finally {
    updateDownloadInProgress = false
  }
})

handleTrustedIpc('updates:open-release', async (_event, url: string) => {
  if (isAllowedGitHubReleaseUrl(url)) {
    await shell.openExternal(url)
    return true
  }
  return false
})

const KIT_REGISTRY_URL = 'https://raw.githubusercontent.com/LukaG712/OrtheseDesign/main/kits/registry.json'
const BUNDLED_KITS_DIR = join(currentDirectory, '../../kits')

const ALLOWED_ECOSYSTEM_ORIGINS = new Set<string>(
  ECOSYSTEM_LIBRARIES.flatMap((entry) => [entry.url, entry.repoUrl, entry.docsUrl])
    .filter((u): u is string => Boolean(u))
    .map((u) => new URL(u).origin)
)

const ALLOWED_EXTERNAL_ORIGINS = new Set<string>([
  ...ALLOWED_ECOSYSTEM_ORIGINS,
  'https://frontwork-page.vercel.app'
])

function isAllowedExternalUrl(rawUrl: unknown): rawUrl is string {
  if (typeof rawUrl !== 'string') return false
  try {
    const parsed = new URL(rawUrl)
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password) return false
    if (ALLOWED_EXTERNAL_ORIGINS.has(parsed.origin)) return true
    if (
      parsed.hostname === 'github.com' &&
      (parsed.pathname === '/LukaG712/OrtheseDesign' || parsed.pathname.startsWith('/LukaG712/OrtheseDesign/'))
    ) {
      return true
    }
    return isAllowedGitHubReleaseUrl(rawUrl)
  } catch {
    return false
  }
}

handleTrustedIpc('shell:open-external', async (_event, url: unknown) => {
  if (!isAllowedExternalUrl(url)) return false
  await shell.openExternal(url)
  return true
})

handleTrustedIpc('kits:fetch-registry', async () => {
  let localKits: Array<{ id?: string } & Record<string, unknown>> = []
  try {
    const rawLocal = await readFile(join(BUNDLED_KITS_DIR, 'registry.json'), 'utf8')
    const parsedLocal = JSON.parse(rawLocal) as { kits?: Array<{ id?: string } & Record<string, unknown>> }
    if (Array.isArray(parsedLocal.kits)) localKits = parsedLocal.kits
  } catch {
    // Fall back to remote registry if bundled kits directory is absent
  }

  try {
    const res = await fetch(KIT_REGISTRY_URL, {
      headers: { Accept: 'application/json', 'User-Agent': 'Orthese-Design-Desktop' },
      signal: AbortSignal.timeout(REMOTE_FETCH_TIMEOUT_MS)
    })
    if (res.ok) {
      const data = (await readJsonWithSizeLimit(res)) as { kits?: Array<{ id?: string } & Record<string, unknown>> }
      const remoteKits = Array.isArray(data.kits) ? data.kits : []
      if (remoteKits.length > 0) {
        const merged = [...remoteKits]
        const remoteIds = new Set(remoteKits.map((k) => k.id).filter(Boolean))
        for (const lk of localKits) {
          if (lk.id && !remoteIds.has(lk.id)) merged.push(lk)
        }
        return { ok: true, kits: merged }
      }
      if (localKits.length > 0) return { ok: true, kits: localKits }
      return { ok: true, kits: [] }
    }
    if (localKits.length > 0) return { ok: true, kits: localKits }
    return { ok: false, error: `Registry returned HTTP ${res.status}` }
  } catch (error) {
    if (localKits.length > 0) return { ok: true, kits: localKits }
    return { ok: false, error: error instanceof Error ? error.message : 'Could not fetch kit registry.' }
  }
})

handleTrustedIpc('kits:fetch-pack', async (_event, url: string) => {
  if (!isAllowedKitPackUrl(url)) {
    return { ok: false, error: 'Only verified JSON kit packs hosted on raw.githubusercontent.com/LukaG712/ are allowed.' }
  }
  const filename = basename(new URL(url).pathname)
  try {
    const res = await fetch(url, {
      headers: { Accept: 'application/json', 'User-Agent': 'Orthese-Design-Desktop' },
      signal: AbortSignal.timeout(REMOTE_FETCH_TIMEOUT_MS)
    })
    if (res.ok) {
      const pack = await readJsonWithSizeLimit(res)
      return { ok: true, pack }
    }
  } catch {
    // Fall back to bundled kit pack when offline or remote unreachable
  }

  if (/^[a-z0-9._-]+\.frontwork-kit\.json$/i.test(filename)) {
    try {
      const localPack = JSON.parse(await readFile(join(BUNDLED_KITS_DIR, filename), 'utf8')) as unknown
      return { ok: true, pack: localPack }
    } catch {
      // No bundled fallback available
    }
  }
  return { ok: false, error: 'Could not download UI kit pack.' }
})

handleTrustedIpc('kits:install-in-project', async (event, command: unknown) => {
  const parsedCommand = parseAllowedLibraryInstallCommand(command)
  if (!parsedCommand) {
    return { ok: false, error: 'Blocked: only official npm, shadcn, boardui, skills, or transitions-dev install commands are allowed.' }
  }
  let targetDir = selectedProjectDirectory
  let targetName = selectedProjectName
  if (!targetDir) {
    const window = BrowserWindow.fromWebContents(event.sender)
    const picked = window
      ? await dialog.showOpenDialog(window, { title: 'Select React + Tailwind Project Folder', properties: ['openDirectory'] })
      : await dialog.showOpenDialog({ title: 'Select React + Tailwind Project Folder', properties: ['openDirectory'] })
    if (picked.canceled || !picked.filePaths[0]) {
      return { ok: false, error: 'Installation cancelled - no project folder selected.' }
    }
    targetDir = picked.filePaths[0]
    targetName = basename(targetDir)
    selectedProjectDirectory = targetDir
    selectedProjectName = targetName
    changeSetManager.setProjectRoot(targetDir, (changedPaths) => {
      broadcast('live-code:external-change', changedPaths)
    })
  }

  return new Promise<{ ok: boolean; output?: string; projectName?: string; error?: string }>((resolvePromise) => {
    let settled = false
    const finish = (payload: { ok: boolean; output?: string; projectName?: string; error?: string }) => {
      if (settled) return
      settled = true
      clearTimeout(timeoutId)
      resolvePromise(payload)
    }

    const cleanEnv: NodeJS.ProcessEnv = { ...process.env }
    delete cleanEnv.NODE_OPTIONS
    delete cleanEnv.ELECTRON_RUN_AS_NODE

    let child: ChildProcess
    let timeoutId: ReturnType<typeof setTimeout>
    try {
      child = spawn(parsedCommand.bin, parsedCommand.args, {
        cwd: targetDir,
        env: cleanEnv,
        detached: process.platform !== 'win32',
        shell: process.platform === 'win32',
        windowsHide: true,
        stdio: ['ignore', 'pipe', 'pipe']
      })
    } catch (error) {
      resolvePromise({
        ok: false,
        projectName: targetName,
        error: error instanceof Error ? error.message : 'Could not start install command.'
      })
      return
    }
    activeKitInstallProcesses.add(child)

    let combined = ''
    const collect = (chunk: Buffer | string) => {
      combined = `${combined}${chunk.toString()}`.slice(-4000)
    }
    child.stdout?.on('data', collect)
    child.stderr?.on('data', collect)

    timeoutId = setTimeout(() => {
      activeKitInstallProcesses.delete(child)
      terminateChildProcess(child, true)
      finish({ ok: false, projectName: targetName, error: 'Install command timed out after 3 minutes.' })
    }, 180_000)

    child.once('error', (err) => {
      activeKitInstallProcesses.delete(child)
      finish({ ok: false, projectName: targetName, error: err.message })
    })
    child.once('exit', (code) => {
      activeKitInstallProcesses.delete(child)
      if (code === 0) {
        finish({ ok: true, projectName: targetName, output: combined.trim() })
      } else {
        finish({ ok: false, projectName: targetName, error: combined.trim() || `Command exited with code ${code ?? 'unknown'}.` })
      }
    })
  })
})

handleTrustedIpc('kits:open-docs', async (_event, url: unknown) => {
  if (typeof url !== 'string') return false
  try {
    const parsed = new URL(url)
    if (parsed.protocol === 'https:' && ALLOWED_ECOSYSTEM_ORIGINS.has(parsed.origin)) {
      await shell.openExternal(parsed.toString())
      return true
    }
  } catch {
    return false
  }
  return false
})

function createWindow() {
  const isMac = process.platform === 'darwin'
  const iconPath = join(currentDirectory, '../../build/icon.png')
  const window = new BrowserWindow({
    width: 1440,
    height: 960,
    minWidth: 980,
    minHeight: 680,
    title: 'Gosseye Design',
    icon: existsSync(iconPath) ? iconPath : undefined,
    backgroundColor: '#09090b',
    frame: isMac,
    titleBarStyle: isMac ? 'hiddenInset' : 'hidden',
    autoHideMenuBar: true,
    webPreferences: {
      preload: join(currentDirectory, '../preload/index.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webviewTag: true
    }
  })

  if (!isMac) {
    window.setMenuBarVisibility(false)
  }

  // Block popups and unauthorized top-level navigations away from Gosseye Design's own entry URL.
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  window.webContents.on('will-navigate', (event, targetUrl) => {
    if (!isTrustedAppUrl(targetUrl)) {
      event.preventDefault()
    }
  })

  window.on('maximize', () => {
    window.webContents.send('window:maximized-changed', true)
  })
  window.on('unmaximize', () => {
    window.webContents.send('window:maximized-changed', false)
  })

  window.webContents.on('preload-error', (_event, preloadPath, error) => {
    console.error(`[Gosseye Design] Preload error (${preloadPath}):`, error)
  })
  window.webContents.on('did-fail-load', (_event, errorCode, errorDescription, validatedURL) => {
    console.error(`[Gosseye Design] Failed to load ${validatedURL}: ${errorCode} ${errorDescription}`)
  })

  // Strictly confine embedded <webview> previews to loopback origins and our minimal previewPreload.
  window.webContents.on('will-attach-webview', (event, webPreferences, params) => {
    if (!params.src || !isTrustedLoopbackUrl(params.src)) {
      event.preventDefault()
      return
    }
    webPreferences.nodeIntegration = false
    webPreferences.contextIsolation = true
    webPreferences.sandbox = true
    webPreferences.preload = join(currentDirectory, '../preload/previewPreload.cjs')
  })

  if (devRendererUrl) {
    void window.loadURL(devRendererUrl)
  } else {
    void window.loadFile(join(currentDirectory, '../renderer/index.html'))
  }
}

if (gotSingleInstanceLock) {
  app.whenReady().then(() => {
    nativeTheme.themeSource = 'dark'
    if (process.env.ORTHESE_DESIGN_VISUAL_AUDIT === '1') {
      session.defaultSession.webRequest.onBeforeRequest((details, callback) => {
        const allowed = isAllowedVisualAuditUrl(details.url)
        if (!allowed) {
          console.error(`[Gosseye Design visual audit] Blocked non-loopback request: ${details.url}`)
          const reportPath = process.env.ORTHESE_DESIGN_VISUAL_AUDIT_BLOCKED_REQUESTS_PATH
          if (reportPath) appendFileSync(reportPath, `${details.url}\n`)
        }
        callback({ cancel: !allowed })
      })
    }

    // Harden any attached <webview> webContents against remote redirects, popups, and permission prompts.
    app.on('web-contents-created', (_event, contents) => {
      if (contents.getType() !== 'webview') return
      contents.setWindowOpenHandler(() => ({ action: 'deny' }))
      contents.on('will-navigate', (navEvent, targetUrl) => {
        if (!isTrustedLoopbackUrl(targetUrl)) {
          navEvent.preventDefault()
        }
      })
      contents.on('will-frame-navigate', (navDetails) => {
        if (!isTrustedLoopbackUrl(navDetails.url)) {
          navDetails.preventDefault()
        }
      })
      if (contents.session !== session.defaultSession) {
        contents.session.setPermissionRequestHandler((_wc, _permission, callback) => {
          callback(false)
        })
        contents.session.setPermissionCheckHandler(() => false)
        contents.session.setDevicePermissionHandler(() => false)
      }
    })

    // Deny all unnecessary OS hardware/browser permissions by default.
    session.defaultSession.setPermissionRequestHandler((_webContents, _permission, callback) => {
      callback(false)
    })
    session.defaultSession.setPermissionCheckHandler(() => false)
    session.defaultSession.setDevicePermissionHandler(() => false)

    // Enforce strict Content-Security-Policy on packaged renderer HTML in production.
    if (!devRendererUrl) {
      session.defaultSession.webRequest.onHeadersReceived((details, callback) => {
        if (details.url.startsWith('file://')) {
          callback({
            responseHeaders: {
              ...details.responseHeaders,
              'Content-Security-Policy': [PRODUCTION_CSP]
            }
          })
          return
        }
        callback({ responseHeaders: details.responseHeaders })
      })
    }

    protocol.handle('frontwork-asset', async (request) => {
      try {
        const parsed = new URL(request.url)
        const projectId = parsed.hostname
        if (!isSafeProjectId(projectId)) return new Response('Forbidden', { status: 403 })
        const filename = decodeURIComponent(parsed.pathname.replace(/^\/+/, ''))
        const filePath = getStorage().resolveAssetPath(projectId, filename)
        if (!filePath) return new Response('Not found', { status: 404 })
        const assetRes = await net.fetch(pathToFileURL(filePath).toString())
        const headers = new Headers()
        const contentType = assetRes.headers.get('content-type')
        if (contentType) headers.set('content-type', contentType)
        const contentLength = assetRes.headers.get('content-length')
        if (contentLength) headers.set('content-length', contentLength)
        headers.set('content-security-policy', "default-src 'none'; sandbox")
        headers.set('x-content-type-options', 'nosniff')
        return new Response(assetRes.body, { status: assetRes.status, headers })
      } catch {
        return new Response('Bad request', { status: 400 })
      }
    })

    createWindow()

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow()
    })
  })
}

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

app.on('before-quit', () => {
  stopDevelopmentServer()
  for (const child of activeKitInstallProcesses) {
    terminateChildProcess(child, false)
  }
  activeKitInstallProcesses.clear()
  changeSetManager.stopWatching()
})
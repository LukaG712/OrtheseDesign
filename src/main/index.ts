import { app, BrowserWindow, dialog, ipcMain, nativeTheme, net, protocol, session, shell } from 'electron'
import { spawn, type ChildProcess } from 'node:child_process'
import { appendFileSync, existsSync, mkdirSync } from 'node:fs'
import { chmod, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { basename, dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { findLoopbackServerUrl, hasDevelopmentScript, normalizeDevelopmentCommand, type DevelopmentServerStatus } from '../shared/developmentServer'
import type { AiCodePatchContext, AiFrameSnapshot, AiProviderId, AiRequestConfig } from '../shared/aiTypes'
import { ECOSYSTEM_LIBRARIES, isAllowedLibraryInstallCommand } from '../shared/ecosystemLibraries'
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
  isAllowedGitHubDownloadUrl,
  isAllowedGitHubReleaseUrl,
  isAllowedKitPackUrl,
  isAllowedVisualAuditUrl,
  isSafeDevCommand,
  isSafeProjectId,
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
app.setName('Orthese Design')
app.setPath('userData', legacyUserDataDirectory)
const MAX_DEV_LOGS = 500
let storageService: FileStorageService | null = null
let secretStore: SecretStore | null = null
const changeSetManager = new ChangeSetManager()
let selectedProjectDirectory: string | null = null
let selectedProjectName = ''
let developmentServer: ChildProcess | null = null
let developmentServerStarting = false
let developmentServerStatus: DevelopmentServerStatus = { state: 'idle', message: '' }
let developmentServerLogs: DevServerLogEntry[] = []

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

function isLoopbackUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl)
    return (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
      !parsed.username &&
      !parsed.password &&
      ['localhost', '127.0.0.1', '::1', '[::1]'].includes(parsed.hostname)
  } catch {
    return false
  }
}

function stopDevelopmentServer() {
  const child = developmentServer
  if (!child) return
  developmentServer = null

  if (process.platform === 'win32' && child.pid) {
    const taskkill = spawn('taskkill', ['/pid', String(child.pid), '/T', '/F'], { windowsHide: true, stdio: 'ignore' })
    taskkill.once('error', () => child.kill())
  } else if (child.pid && process.platform !== 'win32') {
    try {
      process.kill(-child.pid, 'SIGTERM')
    } catch {
      child.kill('SIGTERM')
    }
  } else {
    child.kill()
  }
}

function assertSafeProjectId(projectId: unknown): string {
  if (!isSafeProjectId(projectId)) throw new Error('Invalid project identifier.')
  return projectId
}

ipcMain.handle('storage:has-workspace', () => getStorage().hasWorkspaceFile())
ipcMain.handle('storage:load-workspace', () => getStorage().loadWorkspace())
ipcMain.handle('storage:save-workspace', (_event, data: WorkspaceData) => getStorage().saveWorkspace(data))
ipcMain.handle('storage:load-libraries', () => getStorage().loadLibraries())
ipcMain.handle('storage:save-libraries', (_event, data: LibraryData) => getStorage().saveLibraries(data))
ipcMain.handle('storage:load-document', (_event, projectId: string, fallbackTitle?: string) => getStorage().loadDocument(assertSafeProjectId(projectId), fallbackTitle))
ipcMain.handle('storage:save-document', (_event, projectId: string, document: CanvasDocument) => getStorage().saveDocument(assertSafeProjectId(projectId), document))
ipcMain.handle('storage:delete-project', (_event, projectId: string) => getStorage().deleteProjectData(assertSafeProjectId(projectId)))
ipcMain.handle('storage:save-recovery', (_event, projectId: string, document: CanvasDocument) => getStorage().saveRecoverySnapshot(assertSafeProjectId(projectId), document))
ipcMain.handle('storage:load-recovery', (_event, projectId: string) => getStorage().loadRecoverySnapshot(assertSafeProjectId(projectId)))
ipcMain.handle('storage:clear-recovery', (_event, projectId: string) => getStorage().clearRecoverySnapshot(assertSafeProjectId(projectId)))

ipcMain.handle('storage:import-image', async (event, projectId: string) => {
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

ipcMain.handle('development-server:select-project', async (event) => {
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

ipcMain.handle('development-server:start', (_event, value: unknown) => {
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
    if (developmentServer !== child) return
    developmentServer = null
    updateDevelopmentServerStatus({ state: 'error', message: `Could not start the command: ${error.message}` })
  })
  child.once('exit', (code, signal) => {
    if (developmentServer !== child) return
    developmentServer = null
    const message = code === 0 ? 'Development server stopped.' : `Development server exited${signal ? ` (${signal})` : ` with code ${code ?? 'unknown'}`}.`
    updateDevelopmentServerStatus({ state: code === 0 ? 'stopped' : 'error', message })
  })

  return { ok: true, message: `Starting ${command} in ${projectName}.` }
})

ipcMain.handle('development-server:stop', () => {
  if (!developmentServer) return { ok: false, message: 'No development server is running.' }
  stopDevelopmentServer()
  updateDevelopmentServerStatus({ state: 'stopped', message: 'Development server stopped.' })
  return { ok: true, message: 'Development server stopped.' }
})

ipcMain.handle('development-server:get-status', () => developmentServerStatus)
ipcMain.handle('development-server:get-logs', () => developmentServerLogs)

ipcMain.handle('live-code:stage-patch', (_event, request: VisualPatchRequest) => changeSetManager.stagePatch(request))
ipcMain.handle('live-code:get-changeset', () => changeSetManager.getSummary())
ipcMain.handle('live-code:discard-changeset', () => changeSetManager.discardAll())
ipcMain.handle('live-code:apply-changeset', () => changeSetManager.applyAll())
ipcMain.handle('live-code:revert-last-apply', () => changeSetManager.revertLastApply())
ipcMain.handle('live-code:read-snippet', (_event, filePath: string, line: number) => changeSetManager.readSourceSnippet(filePath, line))

const BUNDLED_SKILLS_DIR = join(currentDirectory, '../../skills')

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
      ...config,
      ...(skillInstructions ? { skillInstructions } : {}),
      ...(skillLocations.length > 0 ? { skillLocations } : {})
    }
  } catch {
    return config
  }
}

ipcMain.handle('skills:list', async () => {
  try {
    const skills = await discoverAgentSkills()
    return { ok: true, skills }
  } catch (error) {
    return { ok: false, skills: [], error: error instanceof Error ? error.message : 'Could not load skills.' }
  }
})

ipcMain.handle('skills:save', async (_event, input: { name?: unknown; description?: unknown; body?: unknown }) => {
  const name = typeof input?.name === 'string' ? input.name.trim() : ''
  const description = typeof input?.description === 'string' ? input.description.trim() : ''
  const body = typeof input?.body === 'string' ? input.body.trim() : ''
  if (!name || !body) {
    return { ok: false, error: 'Skill name and instructions body are required.' }
  }
  const slug = toSkillSlug(name)
  if (!isSafeProjectId(slug)) {
    return { ok: false, error: 'Invalid skill name.' }
  }
  try {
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

ipcMain.handle('skills:delete', async (_event, skillId: unknown) => {
  if (typeof skillId !== 'string' || !skillId.startsWith('custom:')) {
    return { ok: false, error: 'Only custom skills created in Orthese Design can be deleted here.' }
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

ipcMain.handle('ai:set-key', (_event, provider: AiProviderId, apiKey: string) => getSecretStore().setKey(provider, apiKey))
ipcMain.handle('ai:get-key-status', () => getSecretStore().getKeyStatus())
ipcMain.handle('ai:test-connection', async (_event, config: AiRequestConfig) => {
  const key = (await getSecretStore().getKey(config.provider)) ?? ''
  return testAiConnection(config, key)
})
ipcMain.handle('ai:generate-canvas', async (_event, config: AiRequestConfig, prompt: string, options?: { useAstryx?: boolean; existingFrame?: AiFrameSnapshot }) => {
  const key = (await getSecretStore().getKey(config.provider)) ?? ''
  const enriched = await enrichConfigWithActiveSkills(config)
  return generateCanvasWithAi(enriched, key, prompt, fetch, options)
})
ipcMain.handle('ai:critique-frame', async (_event, config: AiRequestConfig, snapshot: AiFrameSnapshot) => {
  const key = (await getSecretStore().getKey(config.provider)) ?? ''
  const enriched = await enrichConfigWithActiveSkills(config)
  return critiqueFrameWithAi(enriched, key, snapshot)
})
ipcMain.handle('ai:generate-theme', async (_event, config: AiRequestConfig, prompt: string) => {
  const key = (await getSecretStore().getKey(config.provider)) ?? ''
  const enriched = await enrichConfigWithActiveSkills(config)
  return generateThemeWithAi(enriched, key, prompt)
})
ipcMain.handle('ai:propose-code-patch', async (_event, config: AiRequestConfig, context: AiCodePatchContext) => {
  const key = (await getSecretStore().getKey(config.provider)) ?? ''
  const enriched = await enrichConfigWithActiveSkills(config)
  return proposeCodePatchWithAi(enriched, key, context)
})

ipcMain.handle('window:minimize', (event) => {
  BrowserWindow.fromWebContents(event.sender)?.minimize()
})
ipcMain.handle('window:toggle-maximize', (event) => {
  const win = BrowserWindow.fromWebContents(event.sender)
  if (!win) return false
  if (win.isMaximized()) win.unmaximize()
  else win.maximize()
  return win.isMaximized()
})
ipcMain.handle('window:close', (event) => {
  BrowserWindow.fromWebContents(event.sender)?.close()
})
ipcMain.handle('window:is-maximized', (event) => {
  return BrowserWindow.fromWebContents(event.sender)?.isMaximized() ?? false
})

function compareSemver(a: string, b: string): number {
  const pa = a.replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0)
  const pb = b.replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0)
  for (let i = 0; i < 3; i += 1) {
    if ((pa[i] ?? 0) > (pb[i] ?? 0)) return 1
    if ((pa[i] ?? 0) < (pb[i] ?? 0)) return -1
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
  const valid = assets.filter((a) => typeof a.name === 'string' && isAllowedGitHubDownloadUrl(a.browser_download_url))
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

ipcMain.handle('updates:check', async () => {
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
        ...cachedReleasePayload,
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
      ...cachedReleasePayload,
      hasUpdate: compareSemver(latestVersion, currentVersion) > 0
    }
  } catch (error) {
    return { ok: false, currentVersion, error: error instanceof Error ? error.message : 'Update check failed.' }
  }
})

ipcMain.handle('updates:download-and-restart', async (_event, downloadUrl: string, assetName: string) => {
  if (!isAllowedGitHubDownloadUrl(downloadUrl) || typeof assetName !== 'string') {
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

  try {
    broadcast('updates:progress', { percent: 0, status: `Preparing fast download for ${safeName}…` })
    const updateDir = join(app.getPath('userData'), 'updates')
    const targetPath = join(updateDir, safeName)
    const expectedSha256 = cachedReleasePayload?.downloadUrl === downloadUrl ? cachedReleasePayload.sha256 : undefined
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
      { expectedSha256, verifyBinaryKind }
    )

    broadcast('updates:progress', {
      percent: 100,
      status: result.cached
        ? 'Using cached installer — restarting Orthese Design…'
        : 'Restarting Orthese Design to apply update…'
    })

    if (process.platform === 'win32') {
      const installer = spawn(targetPath, ['/S'], { detached: true, stdio: 'ignore', windowsHide: true })
      installer.unref()
    } else if (process.platform === 'linux') {
      await chmod(targetPath, 0o755)
      const nextApp = spawn(targetPath, [], { detached: true, stdio: 'ignore' })
      nextApp.unref()
    } else {
      await shell.openPath(targetPath)
    }

    setTimeout(() => app.quit(), 150)
    return { ok: true }
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : 'Background update failed.' }
  }
})

ipcMain.handle('updates:open-release', async (_event, url: string) => {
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

ipcMain.handle('kits:fetch-registry', async () => {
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
      if (localKits.length === 0) return { ok: true, kits: remoteKits }
      const merged = [...localKits]
      const localIds = new Set(localKits.map((k) => k.id))
      for (const rk of remoteKits) {
        if (rk.id && !localIds.has(rk.id)) merged.push(rk)
      }
      return { ok: true, kits: merged }
    }
    if (localKits.length > 0) return { ok: true, kits: localKits }
    return { ok: false, error: `Registry returned HTTP ${res.status}` }
  } catch (error) {
    if (localKits.length > 0) return { ok: true, kits: localKits }
    return { ok: false, error: error instanceof Error ? error.message : 'Could not fetch kit registry.' }
  }
})

ipcMain.handle('kits:fetch-pack', async (_event, url: string) => {
  if (!isAllowedKitPackUrl(url)) {
    return { ok: false, error: 'Only verified JSON kit packs hosted on raw.githubusercontent.com/LukaG712/ are allowed.' }
  }
  const filename = basename(new URL(url).pathname)
  if (/^[a-z0-9._-]+\.frontwork-kit\.json$/i.test(filename)) {
    try {
      const localPack = JSON.parse(await readFile(join(BUNDLED_KITS_DIR, filename), 'utf8')) as unknown
      return { ok: true, pack: localPack }
    } catch {
      // Fall through to remote fetch if pack is only on GitHub
    }
  }
  try {
    const res = await fetch(url, {
      headers: { Accept: 'application/json', 'User-Agent': 'Orthese-Design-Desktop' },
      signal: AbortSignal.timeout(REMOTE_FETCH_TIMEOUT_MS)
    })
    if (!res.ok) return { ok: false, error: `Kit download returned HTTP ${res.status}` }
    const pack = await readJsonWithSizeLimit(res)
    return { ok: true, pack }
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : 'Could not download UI kit pack.' }
  }
})

ipcMain.handle('kits:install-in-project', async (event, command: unknown) => {
  if (!isAllowedLibraryInstallCommand(command)) {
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
      return { ok: false, error: 'Installation cancelled — no project folder selected.' }
    }
    targetDir = picked.filePaths[0]
    targetName = basename(targetDir)
    selectedProjectDirectory = targetDir
    selectedProjectName = targetName
  }

  return new Promise<{ ok: boolean; output?: string; projectName?: string; error?: string }>((resolvePromise) => {
    let child: ChildProcess
    try {
      if (process.platform !== 'win32') {
        const parsed = tokenizeCommand(command)
        if (!parsed) {
          resolvePromise({ ok: false, projectName: targetName, error: 'Invalid install command syntax.' })
          return
        }
        child = spawn(parsed.executable, parsed.args, {
          cwd: targetDir,
          shell: false,
          windowsHide: true,
          stdio: ['ignore', 'pipe', 'pipe']
        })
      } else {
        child = spawn(command, {
          cwd: targetDir,
          shell: true,
          windowsHide: true,
          stdio: ['ignore', 'pipe', 'pipe']
        })
      }
    } catch (error) {
      resolvePromise({ ok: false, projectName: targetName, error: error instanceof Error ? error.message : 'Could not start install command.' })
      return
    }
    let combined = ''
    const collect = (chunk: Buffer | string) => {
      combined = `${combined}${chunk.toString()}`.slice(-4000)
    }
    child.stdout?.on('data', collect)
    child.stderr?.on('data', collect)
    child.once('error', (err) => {
      resolvePromise({ ok: false, projectName: targetName, error: err.message })
    })
    child.once('exit', (code) => {
      if (code === 0) {
        resolvePromise({ ok: true, projectName: targetName, output: combined.trim() })
      } else {
        resolvePromise({ ok: false, projectName: targetName, error: combined.trim() || `Command exited with code ${code ?? 'unknown'}.` })
      }
    })
  })
})

ipcMain.handle('kits:open-docs', async (_event, url: unknown) => {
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
    title: 'Orthese Design',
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

  // Block popups and unauthorized top-level navigations away from Orthese Design's own origin.
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  window.webContents.on('will-navigate', (event, targetUrl) => {
    const devOrigin = process.env.ELECTRON_RENDERER_URL ? new URL(process.env.ELECTRON_RENDERER_URL).origin : null
    try {
      const parsed = new URL(targetUrl)
      const isAppOrigin = parsed.protocol === 'file:' || (devOrigin !== null && parsed.origin === devOrigin)
      if (!isAppOrigin) {
        event.preventDefault()
      }
    } catch {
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
    console.error(`[Orthese Design] Preload error (${preloadPath}):`, error)
  })
  window.webContents.on('did-fail-load', (_event, errorCode, errorDescription, validatedURL) => {
    console.error(`[Orthese Design] Failed to load ${validatedURL}: ${errorCode} ${errorDescription}`)
  })

  // Strictly confine embedded <webview> previews to loopback origins and our minimal previewPreload.
  window.webContents.on('will-attach-webview', (event, webPreferences, params) => {
    if (!params.src || !isLoopbackUrl(params.src)) {
      event.preventDefault()
      return
    }
    webPreferences.nodeIntegration = false
    webPreferences.contextIsolation = true
    webPreferences.sandbox = true
    webPreferences.preload = join(currentDirectory, '../preload/previewPreload.cjs')
  })

  if (process.env.ELECTRON_RENDERER_URL) {
    void window.loadURL(process.env.ELECTRON_RENDERER_URL)
  } else {
    void window.loadFile(join(currentDirectory, '../renderer/index.html'))
  }
}

app.whenReady().then(() => {
  nativeTheme.themeSource = 'dark'
  if (process.env.ORTHESE_DESIGN_VISUAL_AUDIT === '1') {
    session.defaultSession.webRequest.onBeforeRequest((details, callback) => {
      const allowed = isAllowedVisualAuditUrl(details.url)
      if (!allowed) {
        console.error(`[Orthese Design visual audit] Blocked non-loopback request: ${details.url}`)
        const reportPath = process.env.ORTHESE_DESIGN_VISUAL_AUDIT_BLOCKED_REQUESTS_PATH
        if (reportPath) appendFileSync(reportPath, `${details.url}\n`)
      }
      callback({ cancel: !allowed })
    })
  }

  // Deny all unnecessary OS hardware/browser permissions by default.
  session.defaultSession.setPermissionRequestHandler((_webContents, _permission, callback) => {
    callback(false)
  })
  session.defaultSession.setPermissionCheckHandler(() => false)
  session.defaultSession.setDevicePermissionHandler(() => false)

  // Enforce strict Content-Security-Policy on packaged renderer HTML in production.
  if (!process.env.ELECTRON_RENDERER_URL) {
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
      const upstream = await net.fetch(pathToFileURL(filePath).toString())
      const headers = new Headers(upstream.headers)
      headers.set('X-Content-Type-Options', 'nosniff')
      headers.set('Content-Security-Policy', "default-src 'none'; sandbox")
      return new Response(upstream.body, {
        status: upstream.status,
        statusText: upstream.statusText,
        headers
      })
    } catch {
      return new Response('Bad request', { status: 400 })
    }
  })

  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

app.on('before-quit', () => {
  stopDevelopmentServer()
  changeSetManager.stopWatching()
})
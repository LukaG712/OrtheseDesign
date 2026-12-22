import { randomUUID } from 'node:crypto'
import { existsSync, readdirSync } from 'node:fs'
import { access, copyFile, mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { basename, extname, join, resolve, sep } from 'node:path'
import { AI_PROVIDER_PRESETS, type AiProviderId, type AiUsageEvent, type AiUsageRecord } from '../shared/aiTypes'
import {
  normalizeCanvasDocument,
  normalizeLibraryData,
  normalizeWorkspaceData,
  SAFE_ASSET_FILENAME_PATTERN,
  SAFE_ID_PATTERN,
  type CanvasDocument,
  type LibraryData,
  type RecoverySnapshot,
  type WorkspaceData
} from '../shared/schema'

export type ImportedImageAsset = {
  url: string
  filename: string
  name: string
}

const ALLOWED_IMAGE_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif', '.svg'])
const writeQueues = new Map<string, Promise<void>>()
const AI_USAGE_MAX_AGE_MS = 364 * 24 * 60 * 60 * 1000
const AI_USAGE_MAX_RECORDS = 10_000
const AI_PROVIDER_IDS = new Set<AiProviderId>(Object.keys(AI_PROVIDER_PRESETS) as AiProviderId[])

function parseUsageCount(value: unknown): number | null {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : null
}

function isUsageDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const parsed = new Date(`${value}T00:00:00.000Z`)
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value
}

function normalizeAiUsageRecords(raw: unknown): AiUsageRecord[] {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return []
  const container = raw as Record<string, unknown>
  if (container.version !== 1 || !Array.isArray(container.records)) return []
  const records = container.records.flatMap((item): AiUsageRecord[] => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return []
    const record = item as Record<string, unknown>
    if (
      !isUsageDate(record.date) ||
      typeof record.provider !== 'string' ||
      !AI_PROVIDER_IDS.has(record.provider as AiProviderId) ||
      typeof record.model !== 'string' ||
      !record.model.trim() ||
      parseUsageCount(record.requests) === null ||
      (record.requests as number) < 1 ||
      parseUsageCount(record.inputTokens) === null ||
      parseUsageCount(record.outputTokens) === null
    ) {
      return []
    }
    return [{
      date: record.date,
      provider: record.provider as AiProviderId,
      model: record.model.trim().slice(0, 120),
      requests: record.requests as number,
      inputTokens: record.inputTokens as number,
      outputTokens: record.outputTokens as number
    }]
  })
  return records
    .sort((a, b) => b.date.localeCompare(a.date) || a.provider.localeCompare(b.provider) || a.model.localeCompare(b.model))
    .slice(0, AI_USAGE_MAX_RECORDS)
}

function usageCutoffDate(now = Date.now()): string {
  return new Date(now - AI_USAGE_MAX_AGE_MS).toISOString().slice(0, 10)
}

async function renameWithRetry(from: string, to: string): Promise<void> {
  let attempt = 0
  while (true) {
    try {
      await rename(from, to)
      return
    } catch (error) {
      const code = (error as NodeJS.ErrnoException)?.code
      if ((code === 'EPERM' || code === 'EBUSY' || code === 'EACCES') && attempt < 3) {
        attempt += 1
        await new Promise((r) => setTimeout(r, 25 * attempt))
        continue
      }
      throw error
    }
  }
}

export function isValidProjectId(projectId: string): boolean {
  return typeof projectId === 'string' && SAFE_ID_PATTERN.test(projectId)
}

export function isValidAssetFilename(filename: string): boolean {
  return (
    typeof filename === 'string' &&
    SAFE_ASSET_FILENAME_PATTERN.test(filename) &&
    filename !== '.' &&
    filename !== '..' &&
    !filename.includes('..')
  )
}

export class FileStorageService {
  private readonly baseDir: string
  private aiUsageQueue: Promise<void> = Promise.resolve()

  constructor(baseDir: string) {
    this.baseDir = resolve(baseDir)
  }

  private get workspacePath(): string {
    return join(this.baseDir, 'workspace.json')
  }

  private get librariesPath(): string {
    return join(this.baseDir, 'libraries.json')
  }

  private get aiUsagePath(): string {
    return join(this.baseDir, 'ai-usage.json')
  }

  private serializeAiUsage<T>(operation: () => Promise<T>): Promise<T> {
    const result = this.aiUsageQueue.then(operation)
    this.aiUsageQueue = result.then(() => undefined, () => undefined)
    return result
  }

  private projectDir(projectId: string): string {
    if (!isValidProjectId(projectId)) {
      throw new Error(`Invalid project id: ${projectId}`)
    }
    return join(this.baseDir, 'projects', projectId)
  }

  private documentPath(projectId: string): string {
    return join(this.projectDir(projectId), 'document.json')
  }

  private recoveryPath(projectId: string): string {
    return join(this.projectDir(projectId), 'recovery.json')
  }

  private assetsDir(projectId: string): string {
    return join(this.projectDir(projectId), 'assets')
  }

  private async writeJsonAtomic(filePath: string, data: unknown): Promise<void> {
    const key = resolve(filePath)
    const previous = writeQueues.get(key) ?? Promise.resolve()
    const run = previous.then(async () => {
      await mkdir(resolve(filePath, '..'), { recursive: true })
      const tempPath = `${filePath}.${randomUUID()}.tmp`
      try {
        await writeFile(tempPath, JSON.stringify(data, null, 2), 'utf8')
        await renameWithRetry(tempPath, filePath)
      } catch (error) {
        await rm(tempPath, { force: true }).catch(() => undefined)
        throw error
      }
    })
    const safeTail = run.catch(() => undefined).finally(() => {
      if (writeQueues.get(key) === safeTail) {
        writeQueues.delete(key)
      }
    })
    writeQueues.set(key, safeTail)
    await run
  }

  private async readJson(filePath: string): Promise<unknown | null> {
    try {
      const content = await readFile(filePath, 'utf8')
      return JSON.parse(content) as unknown
    } catch (error) {
      if ((error as NodeJS.ErrnoException)?.code === 'ENOENT') return null
      if (error instanceof SyntaxError) {
        const backupPath = `${filePath}.corrupt-${Date.now()}`
        await rename(filePath, backupPath).catch(() => copyFile(filePath, backupPath).catch(() => undefined))
        return null
      }
      throw error
    }
  }

  async hasWorkspaceFile(): Promise<boolean> {
    try {
      await access(this.workspacePath)
      return true
    } catch (error) {
      if ((error as NodeJS.ErrnoException)?.code === 'ENOENT') return false
      throw error
    }
  }

  async loadWorkspace(): Promise<WorkspaceData> {
    const raw = await this.readJson(this.workspacePath)
    return normalizeWorkspaceData(raw)
  }

  async saveWorkspace(data: WorkspaceData): Promise<void> {
    const normalized = normalizeWorkspaceData(data)
    await this.writeJsonAtomic(this.workspacePath, normalized)
  }

  async loadLibraries(): Promise<LibraryData> {
    const raw = await this.readJson(this.librariesPath)
    return normalizeLibraryData(raw)
  }

  async saveLibraries(data: LibraryData): Promise<void> {
    const normalized = normalizeLibraryData(data)
    await this.writeJsonAtomic(this.librariesPath, normalized)
  }

  async loadAiUsage(): Promise<AiUsageRecord[]> {
    return this.serializeAiUsage(async () => {
      const records = normalizeAiUsageRecords(await this.readJson(this.aiUsagePath))
      const cutoff = usageCutoffDate()
      return records.filter((record) => record.date >= cutoff)
    })
  }

  async recordAiUsage(input: AiUsageEvent): Promise<void> {
    if (
      !input ||
      !AI_PROVIDER_IDS.has(input.provider) ||
      typeof input.model !== 'string' ||
      !input.model.trim() ||
      parseUsageCount(input.inputTokens) === null ||
      parseUsageCount(input.outputTokens) === null
    ) {
      throw new Error('Invalid AI usage record.')
    }
    const date = new Date().toISOString().slice(0, 10)
    const model = input.model.trim().slice(0, 120)
    const cutoff = usageCutoffDate()

    await this.serializeAiUsage(async () => {
      const records = normalizeAiUsageRecords(await this.readJson(this.aiUsagePath))
        .filter((record) => record.date >= cutoff)
      const existing = records.find((record) =>
        record.date === date && record.provider === input.provider && record.model === model
      )
      if (existing) {
        existing.requests = Math.min(Number.MAX_SAFE_INTEGER, existing.requests + 1)
        existing.inputTokens = Math.min(Number.MAX_SAFE_INTEGER, existing.inputTokens + input.inputTokens)
        existing.outputTokens = Math.min(Number.MAX_SAFE_INTEGER, existing.outputTokens + input.outputTokens)
      } else {
        records.push({
          date,
          provider: input.provider,
          model,
          requests: 1,
          inputTokens: input.inputTokens,
          outputTokens: input.outputTokens
        })
      }
      const normalized = normalizeAiUsageRecords({ version: 1, records })
      await this.writeJsonAtomic(this.aiUsagePath, { version: 1, records: normalized })
    })
  }

  async clearAiUsage(): Promise<void> {
    await this.serializeAiUsage(() => rm(this.aiUsagePath, { force: true }))
  }

  async loadDocument(projectId: string, fallbackTitle?: string): Promise<CanvasDocument> {
    const raw = await this.readJson(this.documentPath(projectId))
    return normalizeCanvasDocument(raw, fallbackTitle)
  }

  async saveDocument(projectId: string, document: CanvasDocument): Promise<void> {
    const normalized = normalizeCanvasDocument(document)
    await this.writeJsonAtomic(this.documentPath(projectId), normalized)
  }

  async deleteProjectData(projectId: string): Promise<void> {
    const dir = this.projectDir(projectId)
    await rm(dir, { recursive: true, force: true })
  }

  async saveRecoverySnapshot(projectId: string, document: CanvasDocument): Promise<void> {
    const snapshot: RecoverySnapshot = {
      projectId,
      savedAt: Date.now(),
      document: normalizeCanvasDocument(document)
    }
    await this.writeJsonAtomic(this.recoveryPath(projectId), snapshot)
  }

  async loadRecoverySnapshot(projectId: string): Promise<RecoverySnapshot | null> {
    const raw = await this.readJson(this.recoveryPath(projectId))
    if (!raw || typeof raw !== 'object') return null
    const record = raw as Record<string, unknown>
    if (record.projectId !== projectId || typeof record.savedAt !== 'number') return null
    return {
      projectId,
      savedAt: record.savedAt,
      document: normalizeCanvasDocument(record.document)
    }
  }

  async clearRecoverySnapshot(projectId: string): Promise<void> {
    await rm(this.recoveryPath(projectId), { force: true })
  }

  async importImageAsset(projectId: string, sourceFilePath: string): Promise<ImportedImageAsset> {
    const extension = extname(sourceFilePath).toLowerCase()
    if (!ALLOWED_IMAGE_EXTENSIONS.has(extension)) {
      throw new Error(`Unsupported image format: ${extension || 'unknown'}`)
    }
    const rawBase = basename(sourceFilePath, extension)
    const safeBase = rawBase.replace(/[^a-zA-Z0-9_-]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '').slice(0, 64) || 'image'
    const filename = `${safeBase}-${Date.now()}${extension}`
    const dir = this.assetsDir(projectId)
    await mkdir(dir, { recursive: true })
    const destination = join(dir, filename)
    await copyFile(sourceFilePath, destination)
    return {
      url: `frontwork-asset://${projectId}/${filename}`,
      filename,
      name: rawBase || 'Image'
    }
  }

  resolveAssetPath(projectId: string, filename: string): string | null {
    if (!isValidProjectId(projectId) || !isValidAssetFilename(filename)) return null
    const projectsRoot = join(this.baseDir, 'projects')
    let effectiveProjectId = projectId
    if (existsSync(projectsRoot)) {
      const targetLower = projectId.toLowerCase()
      const entries = readdirSync(projectsRoot, { withFileTypes: true })
      const matched =
        entries.find((entry) => entry.isDirectory() && entry.name === projectId) ??
        entries.find(
          (entry) => entry.isDirectory() && isValidProjectId(entry.name) && entry.name.toLowerCase() === targetLower
        )
      if (matched) effectiveProjectId = matched.name
    }
    const assetsRoot = resolve(this.assetsDir(effectiveProjectId))
    const assetsRootWithSep = assetsRoot.endsWith(sep) ? assetsRoot : `${assetsRoot}${sep}`
    const resolvedPath = resolve(assetsRoot, filename)
    if (!resolvedPath.startsWith(assetsRootWithSep)) return null
    return resolvedPath
  }
}

import { copyFile, mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { basename, extname, join, resolve, sep } from 'node:path'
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

export function isValidProjectId(projectId: string): boolean {
  return SAFE_ID_PATTERN.test(projectId)
}

export function isValidAssetFilename(filename: string): boolean {
  return SAFE_ASSET_FILENAME_PATTERN.test(filename) && !filename.includes('..')
}

export class FileStorageService {
  private readonly baseDir: string

  constructor(baseDir: string) {
    this.baseDir = resolve(baseDir)
  }

  private get workspacePath(): string {
    return join(this.baseDir, 'workspace.json')
  }

  private get librariesPath(): string {
    return join(this.baseDir, 'libraries.json')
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
    await mkdir(resolve(filePath, '..'), { recursive: true })
    const tempPath = `${filePath}.${Date.now()}-${Math.random().toString(36).slice(2, 8)}.tmp`
    await writeFile(tempPath, JSON.stringify(data, null, 2), 'utf8')
    await rename(tempPath, filePath)
  }

  private async readJson(filePath: string): Promise<unknown | null> {
    try {
      const content = await readFile(filePath, 'utf8')
      return JSON.parse(content) as unknown
    } catch (error) {
      if ((error as NodeJS.ErrnoException)?.code === 'ENOENT') return null
      return null
    }
  }

  async hasWorkspaceFile(): Promise<boolean> {
    return (await this.readJson(this.workspacePath)) !== null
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
    const assetsRoot = resolve(this.assetsDir(projectId))
    const assetsRootWithSep = assetsRoot.endsWith(sep) ? assetsRoot : `${assetsRoot}${sep}`
    const resolvedPath = resolve(assetsRoot, filename)
    if (!resolvedPath.startsWith(assetsRootWithSep)) return null
    return resolvedPath
  }
}

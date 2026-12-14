import { createHash } from 'node:crypto'
import { watch, type FSWatcher } from 'node:fs'
import { readFile, realpath, rename, writeFile } from 'node:fs/promises'
import { isAbsolute, join, relative, resolve, sep } from 'node:path'
import { createTwoFilesPatch } from 'diff'
import type { ApplyResult, ChangeSetSummary, StagedFileDiff, VisualPatchRequest } from '../../shared/liveEditing'
import { patchJsxElement } from './tailwindPatcher'

type StagedEntry = {
  filePath: string
  relativePath: string
  originalHash: string
  originalContent: string
  updatedContent: string
  summaries: string[]
}

type AppliedBackup = {
  filePath: string
  relativePath: string
  previousContent: string
}

function isContainedIn(root: string, target: string): boolean {
  const rel = relative(root, target)
  return rel === '' || (rel !== '..' && !rel.startsWith(`..${sep}`) && !isAbsolute(rel))
}

function sha256(content: string): string {
  return createHash('sha256').update(content, 'utf8').digest('hex')
}

export class ChangeSetManager {
  private projectRoot: string | null = null
  private staged = new Map<string, StagedEntry>()
  private lastAppliedBackups: AppliedBackup[] = []
  private externalChanges = new Set<string>()
  private watcher: FSWatcher | null = null
  private suppressWatcherUntil = 0

  setProjectRoot(directory: string | null, onExternalChange?: (relativePaths: string[]) => void) {
    this.stopWatching()
    this.projectRoot = directory ? resolve(directory) : null
    this.staged.clear()
    this.lastAppliedBackups = []
    this.externalChanges.clear()

    if (this.projectRoot && onExternalChange) {
      this.startWatching(this.projectRoot, onExternalChange)
    }
  }

  getProjectRoot(): string | null {
    return this.projectRoot
  }

  stopWatching() {
    if (this.watcher) {
      this.watcher.close()
      this.watcher = null
    }
  }

  private startWatching(root: string, onExternalChange: (relativePaths: string[]) => void) {
    const srcDir = join(root, 'src')
    const targetDir = srcDir
    try {
      this.watcher = watch(targetDir, { recursive: true }, (_eventType, filename) => {
        if (!filename || Date.now() < this.suppressWatcherUntil) return
        const normalized = filename.toString().replace(/\\/g, '/')
        if (normalized.includes('node_modules') || normalized.includes('.git') || normalized.endsWith('.tmp')) return
        const rel = `src/${normalized}`
        this.externalChanges.add(rel)
        onExternalChange(Array.from(this.externalChanges))
      })
      this.watcher.on('error', () => {
        // Ignore watch errors on platforms/directories where recursive watch is unsupported.
      })
    } catch {
      // Directory may not have a src/ folder; external change detection still runs via SHA-256 check on apply.
    }
  }

  private async resolveSafePath(inputPath: string): Promise<{ filePath: string; relativePath: string }> {
    if (!this.projectRoot) {
      throw new Error('No local project folder is connected.')
    }
    const realRoot = await realpath(this.projectRoot)
    const candidate = isAbsolute(inputPath) ? resolve(inputPath) : resolve(realRoot, inputPath)
    if (!isContainedIn(this.projectRoot, candidate) && !isContainedIn(realRoot, candidate)) {
      throw new Error('Refused to access a file outside the selected project folder.')
    }
    const realCandidate = await realpath(candidate)
    if (!isContainedIn(realRoot, realCandidate)) {
      throw new Error('Refused to access a file outside the selected project folder.')
    }
    return {
      filePath: realCandidate,
      relativePath: relative(realRoot, realCandidate).replace(/\\/g, '/')
    }
  }

  async stagePatch(request: VisualPatchRequest): Promise<{ ok: true; summary: ChangeSetSummary } | { ok: false; error: string }> {
    let filePath: string
    let relativePath: string
    try {
      const resolved = await this.resolveSafePath(request.filePath)
      filePath = resolved.filePath
      relativePath = resolved.relativePath
    } catch (error) {
      return { ok: false, error: error instanceof Error ? error.message : 'Invalid file path.' }
    }

    const existing = this.staged.get(filePath)
    let baseContent: string
    let originalContent: string
    let originalHash: string

    if (existing) {
      baseContent = existing.updatedContent
      originalContent = existing.originalContent
      originalHash = existing.originalHash
    } else {
      try {
        originalContent = await readFile(filePath, 'utf8')
      } catch (error) {
        return { ok: false, error: `Could not read file: ${error instanceof Error ? error.message : 'read error'}` }
      }
      baseContent = originalContent
      originalHash = sha256(originalContent)
    }

    const patched = patchJsxElement(baseContent, {
      line: request.line,
      column: request.column,
      classChanges: request.classChanges,
      textContent: request.textContent
    })

    if (!patched.ok) {
      return { ok: false, error: patched.error }
    }

    this.staged.set(filePath, {
      filePath,
      relativePath,
      originalHash,
      originalContent,
      updatedContent: patched.code,
      summaries: existing ? [...existing.summaries, patched.summary] : [patched.summary]
    })

    return { ok: true, summary: this.getSummary() }
  }

  getSummary(): ChangeSetSummary {
    const diffs: StagedFileDiff[] = Array.from(this.staged.values()).map((entry) => ({
      relativePath: entry.relativePath,
      filePath: entry.filePath,
      originalHash: entry.originalHash,
      unifiedDiff: createTwoFilesPatch(
        `a/${entry.relativePath}`,
        `b/${entry.relativePath}`,
        entry.originalContent,
        entry.updatedContent,
        'current',
        'proposed'
      ),
      summary: entry.summaries.join('; ')
    }))

    return {
      diffs,
      canRevert: this.lastAppliedBackups.length > 0,
      externalChanges: Array.from(this.externalChanges)
    }
  }

  discardAll(): ChangeSetSummary {
    this.staged.clear()
    this.externalChanges.clear()
    return this.getSummary()
  }

  async applyAll(): Promise<ApplyResult> {
    if (this.staged.size === 0) {
      return { ok: false, message: 'No pending changes to apply.' }
    }

    // Verify no target file was modified externally since staging
    const conflictFiles: string[] = []
    for (const entry of this.staged.values()) {
      try {
        const currentDisk = await readFile(entry.filePath, 'utf8')
        if (sha256(currentDisk) !== entry.originalHash) {
          conflictFiles.push(entry.relativePath)
        }
      } catch {
        conflictFiles.push(entry.relativePath)
      }
    }

    if (conflictFiles.length > 0) {
      return {
        ok: false,
        message: `Refused to overwrite files modified externally: ${conflictFiles.join(', ')}. Discard and re-stage your edits.`,
        conflictFiles
      }
    }

    const backups: AppliedBackup[] = []
    const appliedFiles: string[] = []
    this.suppressWatcherUntil = Date.now() + 1000

    try {
      for (const entry of this.staged.values()) {
        backups.push({
          filePath: entry.filePath,
          relativePath: entry.relativePath,
          previousContent: entry.originalContent
        })
        const tempPath = `${entry.filePath}.${Date.now()}.frontwork.tmp`
        await writeFile(tempPath, entry.updatedContent, 'utf8')
        await rename(tempPath, entry.filePath)
        appliedFiles.push(entry.relativePath)
      }
    } catch (error) {
      return {
        ok: false,
        message: `Failed while writing files: ${error instanceof Error ? error.message : 'write error'}`
      }
    }

    this.lastAppliedBackups = backups
    this.staged.clear()
    this.externalChanges.clear()
    return {
      ok: true,
      message: `Applied changes to ${appliedFiles.length} file${appliedFiles.length === 1 ? '' : 's'}.`,
      appliedFiles
    }
  }

  async revertLastApply(): Promise<ApplyResult> {
    if (this.lastAppliedBackups.length === 0) {
      return { ok: false, message: 'Nothing to revert.' }
    }

    const revertedFiles: string[] = []
    this.suppressWatcherUntil = Date.now() + 1000

    try {
      for (const backup of this.lastAppliedBackups) {
        const tempPath = `${backup.filePath}.${Date.now()}.frontwork.tmp`
        await writeFile(tempPath, backup.previousContent, 'utf8')
        await rename(tempPath, backup.filePath)
        revertedFiles.push(backup.relativePath)
      }
    } catch (error) {
      return {
        ok: false,
        message: `Failed to revert files: ${error instanceof Error ? error.message : 'revert error'}`
      }
    }

    this.lastAppliedBackups = []
    return {
      ok: true,
      message: `Reverted ${revertedFiles.length} file${revertedFiles.length === 1 ? '' : 's'}.`,
      appliedFiles: revertedFiles
    }
  }

  async readSourceSnippet(inputPath: string, line: number, radius = 4): Promise<{ ok: true; relativePath: string; startLine: number; lines: string[] } | { ok: false; error: string }> {
    let filePath: string
    let relativePath: string
    try {
      const resolved = await this.resolveSafePath(inputPath)
      filePath = resolved.filePath
      relativePath = resolved.relativePath
    } catch (error) {
      return { ok: false, error: error instanceof Error ? error.message : 'Invalid file path.' }
    }
    try {
      const content = await readFile(filePath, 'utf8')
      const allLines = content.split(/\r?\n/)
      const startLine = Math.max(1, line - radius)
      const endLine = Math.min(allLines.length, line + radius)
      return {
        ok: true,
        relativePath,
        startLine,
        lines: allLines.slice(startLine - 1, endLine)
      }
    } catch (error) {
      return { ok: false, error: error instanceof Error ? error.message : 'Could not read source snippet.' }
    }
  }
}

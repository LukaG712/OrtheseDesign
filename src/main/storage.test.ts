// @vitest-environment node
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createDefaultDocument, defaultSettings } from '../shared/schema'
import { FileStorageService, isValidAssetFilename, isValidProjectId } from './storage'

let tempRoot = ''
let storage: FileStorageService

beforeEach(async () => {
  tempRoot = await mkdtemp(join(tmpdir(), 'frontwork-storage-test-'))
  storage = new FileStorageService(tempRoot)
})

afterEach(async () => {
  if (tempRoot) await rm(tempRoot, { recursive: true, force: true })
})

describe('FileStorageService', () => {
  it('validates project ids and asset filenames against path traversal and dot entries', () => {
    expect(isValidProjectId('project-123_abc')).toBe(true)
    expect(isValidProjectId('../escape')).toBe(false)
    expect(isValidProjectId('a/b')).toBe(false)
    expect(isValidProjectId('project.name')).toBe(false)

    expect(isValidAssetFilename('hero-banner.png')).toBe(true)
    expect(isValidAssetFilename('.')).toBe(false)
    expect(isValidAssetFilename('..')).toBe(false)
    expect(isValidAssetFilename('../secret.txt')).toBe(false)
    expect(isValidAssetFilename('dir/file.png')).toBe(false)
  })

  it('saves and loads workspace, libraries, and multi-page documents atomically', async () => {
    expect(await storage.hasWorkspaceFile()).toBe(false)

    await storage.saveWorkspace({
      version: 2,
      projects: [{ id: 'project-1', name: 'Marketing Site', createdAt: 100, updatedAt: 200 }],
      settings: { ...defaultSettings, workspaceName: 'Studio A', theme: 'dark' }
    })

    expect(await storage.hasWorkspaceFile()).toBe(true)
    const loadedWorkspace = await storage.loadWorkspace()
    expect(loadedWorkspace.projects).toHaveLength(1)
    expect(loadedWorkspace.settings.workspaceName).toBe('Studio A')
    expect(loadedWorkspace.settings.theme).toBe('dark')

    const doc = createDefaultDocument('Marketing Site')
    doc.pages[0].elements.push({
      id: 'el-1',
      frameId: doc.pages[0].frames[0].id,
      type: 'text',
      name: 'Headline',
      x: 40,
      y: 60,
      width: 300,
      height: 48,
      text: 'Welcome',
      color: '#111111',
      background: 'transparent',
      opacity: 0.9,
      visible: true,
      locked: false
    })

    await storage.saveDocument('project-1', doc)
    const loadedDoc = await storage.loadDocument('project-1')
    expect(loadedDoc.title).toBe('Marketing Site')
    expect(loadedDoc.pages[0].elements).toHaveLength(1)
    expect(loadedDoc.pages[0].elements[0]).toMatchObject({ text: 'Welcome', opacity: 0.9 })
  })

  it('serializes concurrent atomic writes without leaving temp files behind', async () => {
    await Promise.all(
      Array.from({ length: 8 }, (_, idx) =>
        storage.saveDocument('project-concurrent', createDefaultDocument(`Version ${idx}`))
      )
    )
    const loaded = await storage.loadDocument('project-concurrent')
    expect(loaded.title).toBe('Version 7')
    const files = await readdir(join(tempRoot, 'projects', 'project-concurrent'))
    expect(files).toEqual(['document.json'])
  })

  it('aggregates concurrent AI token usage locally and can clear the history', async () => {
    await Promise.all(
      Array.from({ length: 8 }, (_, idx) =>
        storage.recordAiUsage({
          provider: 'openai',
          model: 'gpt-4o-mini',
          inputTokens: 10 + idx,
          outputTokens: 3
        })
      )
    )

    const records = await storage.loadAiUsage()
    expect(records).toHaveLength(1)
    expect(records[0]).toMatchObject({
      provider: 'openai',
      model: 'gpt-4o-mini',
      requests: 8,
      inputTokens: 108,
      outputTokens: 24
    })

    await storage.clearAiUsage()
    expect(await storage.loadAiUsage()).toEqual([])
  })

  it('backs up corrupt JSON files instead of silently erasing them and detects existing workspace file even if corrupt', async () => {
    await writeFile(join(tempRoot, 'workspace.json'), '{not-valid-json', 'utf8')
    expect(await storage.hasWorkspaceFile()).toBe(true)
    const ws = await storage.loadWorkspace()
    expect(ws.projects).toEqual([])
    const rootFiles = await readdir(tempRoot)
    const backup = rootFiles.find((f) => f.startsWith('workspace.json.corrupt-'))
    expect(backup).toBeTruthy()
    expect(await readFile(join(tempRoot, backup!), 'utf8')).toBe('{not-valid-json')
  })

  it('stores, reads, and clears crash recovery snapshots', async () => {
    const doc = createDefaultDocument('Unsaved Work')
    await storage.saveRecoverySnapshot('project-2', doc)

    const snapshot = await storage.loadRecoverySnapshot('project-2')
    expect(snapshot).not.toBeNull()
    expect(snapshot?.document.title).toBe('Unsaved Work')

    await storage.clearRecoverySnapshot('project-2')
    expect(await storage.loadRecoverySnapshot('project-2')).toBeNull()
  })

  it('imports image assets safely and resolves project IDs case-insensitively inside assets root', async () => {
    const sampleImage = join(tempRoot, 'sample logo.png')
    await writeFile(sampleImage, Buffer.from([137, 80, 78, 71]))

    const imported = await storage.importImageAsset('Project-3_Mixed', sampleImage)
    expect(imported.url).toMatch(/^frontwork-asset:\/\/Project-3_Mixed\/sample-logo-\d+\.png$/)

    const resolvedExact = storage.resolveAssetPath('Project-3_Mixed', imported.filename)
    expect(resolvedExact).not.toBeNull()
    expect(resolvedExact?.endsWith(imported.filename)).toBe(true)

    const resolvedLower = storage.resolveAssetPath('project-3_mixed', imported.filename)
    expect(resolvedLower).toBe(resolvedExact)

    expect(storage.resolveAssetPath('../outside', imported.filename)).toBeNull()
    expect(storage.resolveAssetPath('Project-3_Mixed', '../document.json')).toBeNull()
    expect(storage.resolveAssetPath('Project-3_Mixed', '.')).toBeNull()
  })

  it('deletes project data cleanly', async () => {
    const doc = createDefaultDocument('Temp')
    await storage.saveDocument('project-del', doc)
    await storage.saveRecoverySnapshot('project-del', doc)
    await storage.deleteProjectData('project-del')

    expect(await storage.loadRecoverySnapshot('project-del')).toBeNull()
    const fallback = await storage.loadDocument('project-del', 'Fresh')
    expect(fallback.title).toBe('Fresh')
  })
})

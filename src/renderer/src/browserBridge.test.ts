import { beforeEach, describe, expect, it } from 'vitest'
import { createDefaultDocument } from '../../shared/schema'
import './browserBridge'

const storage = window.frontwork.storage!

describe('Design browser storage bridge', () => {
  beforeEach(() => {
    window.localStorage.clear()
    Object.defineProperty(window, 'indexedDB', { configurable: true, value: undefined })
  })

  it('saves and reloads a project document through the local browser fallback', async () => {
    const document = createDefaultDocument('Browser project')
    await storage.saveDocument('browser-project', document)

    expect(window.localStorage.getItem('orthese.design.web.storage.v1.document:browser-project')).not.toBeNull()
    await expect(storage.loadDocument('browser-project')).resolves.toMatchObject({ title: 'Browser project' })
  })

  it('stores and clears recovery snapshots for a project', async () => {
    const document = createDefaultDocument('Recoverable project')
    await storage.saveRecovery('recoverable-project', document)

    const snapshot = await storage.loadRecovery('recoverable-project')
    expect(snapshot).toMatchObject({ projectId: 'recoverable-project', document: { title: 'Recoverable project' } })
    expect(snapshot?.savedAt).toEqual(expect.any(Number))

    await storage.clearRecovery('recoverable-project')
    await expect(storage.loadRecovery('recoverable-project')).resolves.toBeNull()
  })

  it('persists workspace state and rejects unsafe project identifiers', async () => {
    const workspace = await storage.loadWorkspace()
    expect(await storage.hasWorkspace()).toBe(false)

    await storage.saveWorkspace(workspace)
    expect(await storage.hasWorkspace()).toBe(true)
    await expect(storage.loadWorkspace()).resolves.toMatchObject({ settings: workspace.settings })
    await expect(storage.loadDocument('../outside')).rejects.toThrow('project identifier is not valid')
  })
})
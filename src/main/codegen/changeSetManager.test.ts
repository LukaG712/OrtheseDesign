// @vitest-environment node
import { mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { ChangeSetManager } from './changeSetManager'

let tempRepo = ''
let outsideDir = ''
let manager: ChangeSetManager

const INITIAL_APP = `export function App() {
  return (
    <main className="p-4 bg-white">
      <h1 className="text-lg">Original Title</h1>
    </main>
  )
}
`

beforeEach(async () => {
  tempRepo = await mkdtemp(join(tmpdir(), 'frontwork-repo-'))
  outsideDir = await mkdtemp(join(tmpdir(), 'frontwork-outside-'))
  await mkdir(join(tempRepo, 'src'), { recursive: true })
  await writeFile(join(tempRepo, 'src', 'App.tsx'), INITIAL_APP, 'utf8')
  manager = new ChangeSetManager()
  manager.setProjectRoot(tempRepo)
})

afterEach(async () => {
  manager.stopWatching()
  if (tempRepo) await rm(tempRepo, { recursive: true, force: true })
  if (outsideDir) await rm(outsideDir, { recursive: true, force: true })
})

describe('ChangeSetManager', () => {
  it('stages diffs, applies atomically, and reverts cleanly to original bytes', async () => {
    const staged = await manager.stagePatch({
      filePath: 'src/App.tsx',
      line: 4,
      column: 6,
      classChanges: ['text-2xl', 'text-[#6f5be8]'],
      textContent: 'Updated Title'
    })

    expect(staged.ok).toBe(true)
    if (!staged.ok) return
    expect(staged.summary.diffs).toHaveLength(1)
    expect(staged.summary.diffs[0].unifiedDiff).toContain('-      <h1 className="text-lg">Original Title</h1>')
    expect(staged.summary.diffs[0].unifiedDiff).toContain('+      <h1 className="text-2xl text-[#6f5be8]">Updated Title</h1>')

    // Disk file must remain untouched until explicit apply
    expect(await readFile(join(tempRepo, 'src', 'App.tsx'), 'utf8')).toBe(INITIAL_APP)

    const applied = await manager.applyAll()
    expect(applied.ok).toBe(true)
    expect(await readFile(join(tempRepo, 'src', 'App.tsx'), 'utf8')).toContain('Updated Title')
    expect(manager.getSummary().canRevert).toBe(true)

    const reverted = await manager.revertLastApply()
    expect(reverted.ok).toBe(true)
    expect(await readFile(join(tempRepo, 'src', 'App.tsx'), 'utf8')).toBe(INITIAL_APP)
  })

  it('refuses to overwrite files modified externally after staging or before revert', async () => {
    const staged = await manager.stagePatch({
      filePath: 'src/App.tsx',
      line: 3,
      column: 4,
      classChanges: ['p-8']
    })
    expect(staged.ok).toBe(true)

    const externalContent = INITIAL_APP.replace('Original Title', 'Edited in VS Code')
    await writeFile(join(tempRepo, 'src', 'App.tsx'), externalContent, 'utf8')

    const applied = await manager.applyAll()
    expect(applied.ok).toBe(false)
    expect(applied.conflictFiles).toEqual(['src/App.tsx'])
    expect(await readFile(join(tempRepo, 'src', 'App.tsx'), 'utf8')).toBe(externalContent)

    // Stage fresh and apply cleanly, then simulate external edit before revert
    manager.discardAll()
    await manager.stagePatch({ filePath: 'src/App.tsx', line: 3, column: 4, classChanges: ['p-8'] })
    expect((await manager.applyAll()).ok).toBe(true)
    await writeFile(join(tempRepo, 'src', 'App.tsx'), INITIAL_APP.replace('Original Title', 'Post-apply edit'), 'utf8')
    const revertBlocked = await manager.revertLastApply()
    expect(revertBlocked.ok).toBe(false)
    expect(revertBlocked.conflictFiles).toEqual(['src/App.tsx'])
  })

  it('handles multiple staged patches on the same file bottom-up without coordinate drift', async () => {
    // Patch line 3 with multiline class addition? Even single-line on line 3 then line 4 works, plus top-first vs bottom-first!
    await manager.stagePatch({ filePath: 'src/App.tsx', line: 3, column: 4, classChanges: ['foo\nbar'] })
    const second = await manager.stagePatch({ filePath: 'src/App.tsx', line: 4, column: 6, textContent: 'Still Line 4' })
    expect(second.ok).toBe(true)
    if (!second.ok) return
    expect(second.summary.diffs[0].unifiedDiff).toContain('Still Line 4')
  })

  it('rejects paths and symlinks escaping the selected project root', async () => {
    const result = await manager.stagePatch({
      filePath: '../outside.tsx',
      line: 1,
      column: 0,
      classChanges: ['p-2']
    })
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.error).toContain('outside the selected project folder')
    }

    const secretTarget = join(outsideDir, 'secret.tsx')
    await writeFile(secretTarget, INITIAL_APP, 'utf8')
    const linkPath = join(tempRepo, 'src', 'link.tsx')
    await symlink(secretTarget, linkPath)
    const linkResult = await manager.stagePatch({
      filePath: 'src/link.tsx',
      line: 3,
      column: 4,
      classChanges: ['p-8']
    })
    expect(linkResult.ok).toBe(false)
    if (!linkResult.ok) {
      expect(linkResult.error).toContain('outside the selected project folder')
    }
  })
})

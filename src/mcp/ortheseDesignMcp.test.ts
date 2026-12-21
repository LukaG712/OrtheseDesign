// @vitest-environment node
import { mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { OrtheseDesignMcpServer } from './ortheseDesignMcp'

let tempDir = ''
let outsideDir = ''
let mcp: OrtheseDesignMcpServer

beforeEach(async () => {
  tempDir = await mkdtemp(join(tmpdir(), 'orthese-design-mcp-test-'))
  outsideDir = await mkdtemp(join(tmpdir(), 'orthese-design-mcp-out-'))
  mcp = new OrtheseDesignMcpServer(tempDir, { projectRoot: tempDir })
})

afterEach(async () => {
  if (tempDir) await rm(tempDir, { recursive: true, force: true })
  if (outsideDir) await rm(outsideDir, { recursive: true, force: true })
})

describe('OrtheseDesignMcpServer', () => {
  it('handles initialize, tools/list, and list_libraries filtering both saved and built-in components', async () => {
    const init = await mcp.handleRequest({ jsonrpc: '2.0', id: 1, method: 'initialize' })
    expect(init?.result).toMatchObject({ serverInfo: { name: 'orthese-design-mcp' } })

    const tools = await mcp.handleRequest({ jsonrpc: '2.0', id: 2, method: 'tools/list' })
    const toolNames = ((tools?.result as { tools: { name: string }[] }).tools).map((t) => t.name)
    expect(toolNames).toContain('list_projects')
    expect(toolNames).toContain('add_canvas_element')
    expect(toolNames).toContain('export_frame_code')
    expect(toolNames).toContain('patch_jsx_element')

    const libs = await mcp.handleRequest({
      jsonrpc: '2.0',
      id: 3,
      method: 'tools/call',
      params: { name: 'list_libraries', arguments: { category: 'Buttons' } }
    })
    const payload = JSON.parse(((libs?.result as { content: { text: string }[] }).content[0].text)) as {
      savedComponents: { id: string; category?: string }[]
      builtinUiKit: { id: string; category: string }[]
    }
    expect(payload.builtinUiKit.length).toBeGreaterThanOrEqual(4)
    expect(payload.builtinUiKit.every((item) => item.category === 'Buttons')).toBe(true)
    expect(payload.savedComponents.every((item) => (item.category ?? '').toLowerCase() === 'buttons')).toBe(true)
  })

  it('registers projects and adds elements, while rejecting invalid frameId and format', async () => {
    const addRes = await mcp.handleRequest({
      jsonrpc: '2.0',
      id: 10,
      method: 'tools/call',
      params: {
        name: 'add_canvas_element',
        arguments: { projectId: 'demo-proj', componentId: 'ui-btn-primary', text: 'Ship with t3code' }
      }
    })
    expect((addRes?.result as { isError?: boolean }).isError).toBeUndefined()

    const listProj = await mcp.handleRequest({
      jsonrpc: '2.0',
      id: 11,
      method: 'tools/call',
      params: { name: 'list_projects', arguments: {} }
    })
    expect((listProj?.result as { content: { text: string }[] }).content[0].text).toContain('demo-proj')

    const badFrame = await mcp.handleRequest({
      jsonrpc: '2.0',
      id: 12,
      method: 'tools/call',
      params: {
        name: 'add_canvas_element',
        arguments: { projectId: 'demo-proj', frameId: 'non-existent', type: 'button', text: 'Oops' }
      }
    })
    expect((badFrame?.result as { isError?: boolean }).isError).toBe(true)

    const badFormat = await mcp.handleRequest({
      jsonrpc: '2.0',
      id: 13,
      method: 'tools/call',
      params: {
        name: 'export_frame_code',
        arguments: { projectId: 'demo-proj', format: 'unknown-format' }
      }
    })
    expect((badFormat?.result as { isError?: boolean }).isError).toBe(true)

    const exportRes = await mcp.handleRequest({
      jsonrpc: '2.0',
      id: 14,
      method: 'tools/call',
      params: {
        name: 'export_frame_code',
        arguments: { projectId: 'demo-proj', format: 'react-tailwind' }
      }
    })
    const code = (exportRes?.result as { content: { text: string }[] }).content[0].text
    expect(code).toContain('Ship with t3code')
    expect(code).toContain('bg-[#6f5be8]')
  })

  it('enforces projectRoot confinement, extensions, and token safety in patch_jsx_element', async () => {
    const targetFile = join(tempDir, 'Hero.tsx')
    const initial = `export function Hero() {\n  return <h1 className="text-lg">Old</h1>\n}\n`
    await writeFile(targetFile, initial, 'utf8')

    // Preview only (apply defaults to false)
    const previewRes = await mcp.handleRequest({
      jsonrpc: '2.0',
      id: 20,
      method: 'tools/call',
      params: {
        name: 'patch_jsx_element',
        arguments: { filePath: targetFile, line: 2, column: 9, classChanges: ['text-3xl'], textContent: 'New' }
      }
    })
    const previewJson = JSON.parse((previewRes?.result as { content: { text: string }[] }).content[0].text) as { applied: boolean; unifiedDiff: string }
    expect(previewJson.applied).toBe(false)
    expect(previewJson.unifiedDiff).toContain('+  return <h1 className="text-3xl">New</h1>')
    expect(await readFile(targetFile, 'utf8')).toBe(initial)

    // Explicit apply
    const applyRes = await mcp.handleRequest({
      jsonrpc: '2.0',
      id: 21,
      method: 'tools/call',
      params: {
        name: 'patch_jsx_element',
        arguments: { filePath: targetFile, line: 2, column: 9, classChanges: ['text-3xl'], textContent: 'New', apply: true }
      }
    })
    const applyJson = JSON.parse((applyRes?.result as { content: { text: string }[] }).content[0].text) as { applied: boolean }
    expect(applyJson.applied).toBe(true)
    expect(await readFile(targetFile, 'utf8')).toContain('<h1 className="text-3xl">New</h1>')

    // Path outside projectRoot rejected
    const outsideRes = await mcp.handleRequest({
      jsonrpc: '2.0',
      id: 22,
      method: 'tools/call',
      params: {
        name: 'patch_jsx_element',
        arguments: { filePath: '../outside.tsx', line: 1, column: 0, classChanges: ['p-2'] }
      }
    })
    expect((outsideRes?.result as { isError?: boolean }).isError).toBe(true)

    // Unconfigured projectRoot rejected
    const unconfinedMcp = new OrtheseDesignMcpServer(tempDir, { projectRoot: null })
    const noRootRes = await unconfinedMcp.handleRequest({
      jsonrpc: '2.0',
      id: 23,
      method: 'tools/call',
      params: {
        name: 'patch_jsx_element',
        arguments: { filePath: targetFile, line: 2, column: 9, classChanges: ['text-2xl'] }
      }
    })
    expect((noRootRes?.result as { isError?: boolean }).isError).toBe(true)
  })

  it('rejects non-JS/TS files, outside-workspace targets, and symlink escapes when confined to a workspace root', async () => {
    const confinedMcp = new OrtheseDesignMcpServer(tempDir, tempDir)
    const envFile = join(tempDir, '.env')
    const outsideFile = join(outsideDir, 'Outside.tsx')
    const linkedFile = join(tempDir, 'Linked.tsx')
    const insideFile = join(tempDir, 'Inside.tsx')
    const tsxContent = `export function Box() {\n  return <div className="p-2">Hi</div>\n}\n`

    await writeFile(envFile, 'SECRET=1\n', 'utf8')
    await writeFile(outsideFile, tsxContent, 'utf8')
    await writeFile(insideFile, tsxContent, 'utf8')
    await symlink(outsideFile, linkedFile)

    const envRes = await confinedMcp.handleRequest({
      jsonrpc: '2.0',
      id: 30,
      method: 'tools/call',
      params: { name: 'patch_jsx_element', arguments: { filePath: envFile, line: 1, column: 0, classChanges: ['p-4'] } }
    })
    expect((envRes?.result as { isError?: boolean }).isError).toBe(true)

    const outsideRes = await confinedMcp.handleRequest({
      jsonrpc: '2.0',
      id: 31,
      method: 'tools/call',
      params: { name: 'patch_jsx_element', arguments: { filePath: outsideFile, line: 2, column: 9, classChanges: ['p-4'] } }
    })
    expect((outsideRes?.result as { isError?: boolean }).isError).toBe(true)

    const symlinkRes = await confinedMcp.handleRequest({
      jsonrpc: '2.0',
      id: 32,
      method: 'tools/call',
      params: { name: 'patch_jsx_element', arguments: { filePath: linkedFile, line: 2, column: 9, classChanges: ['p-4'] } }
    })
    expect((symlinkRes?.result as { isError?: boolean }).isError).toBe(true)

    const okRes = await confinedMcp.handleRequest({
      jsonrpc: '2.0',
      id: 33,
      method: 'tools/call',
      params: { name: 'patch_jsx_element', arguments: { filePath: insideFile, line: 2, column: 9, classChanges: ['p-4'], apply: true } }
    })
    expect((okRes?.result as { isError?: boolean }).isError).toBeUndefined()
    expect(await readFile(insideFile, 'utf8')).toContain('className="p-4"')
  })
})

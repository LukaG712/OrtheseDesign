import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createInterface } from 'node:readline'
import { join, resolve } from 'node:path'
import { _electron as electron } from 'playwright'
import { isAllowedVisualAuditUrl } from '../src/main/security'

type JsonRpcReply = {
  id: string | number | null
  result?: unknown
  error?: { message: string }
}

async function verifyMcpAccess(storageDirectory: string): Promise<void> {
  const server: ChildProcessWithoutNullStreams = spawn(process.execPath, [resolve(process.cwd(), 'out/main/mcp.js')], {
    cwd: process.cwd(),
    env: { ...process.env, ORTHESE_DESIGN_STORAGE_DIR: storageDirectory },
    stdio: ['pipe', 'pipe', 'pipe']
  })
  const lines = createInterface({ input: server.stdout })
  const stderr: string[] = []
  server.stderr.setEncoding('utf8')
  server.stderr.on('data', (chunk: string) => stderr.push(chunk))

  function request(id: number, method: string, params?: Record<string, unknown>): Promise<JsonRpcReply> {
    return new Promise((resolveReply, rejectReply) => {
      const onLine = (line: string) => {
        let reply: JsonRpcReply
        try {
          reply = JSON.parse(line) as JsonRpcReply
        } catch {
          clearTimeout(timeout)
          lines.off('line', onLine)
          rejectReply(new Error(`MCP server wrote invalid JSON: ${line}`))
          return
        }
        if (reply.id !== id) return
        clearTimeout(timeout)
        lines.off('line', onLine)
        if (reply.error) rejectReply(new Error(reply.error.message))
        else resolveReply(reply)
      }
      const timeout = setTimeout(() => {
        lines.off('line', onLine)
        rejectReply(new Error(`MCP ${method} request timed out.`))
      }, 5000)
      lines.on('line', onLine)
      server.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id, method, ...(params ? { params } : {}) })}\n`)
    })
  }

  try {
    const initialize = await request(1, 'initialize', {
      protocolVersion: '2024-11-05',
      capabilities: {},
      clientInfo: { name: 'orthese-design-visual-audit', version: '0.2.0' }
    })
    const negotiatedVersion = (initialize.result as { protocolVersion?: string } | undefined)?.protocolVersion
    if (negotiatedVersion !== '2024-11-05') throw new Error(`MCP negotiated an unexpected protocol version: ${negotiatedVersion ?? 'none'}`)
    server.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' })}\n`)
    const tools = await request(2, 'tools/list')
    const names = ((tools.result as { tools?: { name: string }[] } | undefined)?.tools ?? []).map((tool) => tool.name)
    if (!names.includes('list_projects') || !names.includes('get_project_canvas')) {
      throw new Error(`MCP tools are missing expected canvas access: ${names.join(', ')}`)
    }
    const projects = await request(3, 'tools/call', { name: 'list_projects', arguments: {} })
    if (!projects.result || (projects.result as { isError?: boolean }).isError) {
      throw new Error('MCP list_projects call failed.')
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    throw new Error(`Orthese Design MCP visual-audit check failed: ${message}${stderr.length ? `\n${stderr.join('')}` : ''}`)
  } finally {
    lines.close()
    if (server.exitCode === null && server.signalCode === null) {
      await new Promise<void>((resolveExit) => {
        server.once('exit', () => resolveExit())
        server.kill()
      })
    }
  }
}

/**
 * Playwright Electron visual audit.
 * Run after `npm run build` via: `npm run test:e2e`
 * (On headless Linux, run with `xvfb-run -a npm run test:e2e`.)
 */
async function runVisualAudit() {
  const artifactRoot = resolve(process.cwd(), 'e2e/artifacts')
  await mkdir(artifactRoot, { recursive: true })
  const auditDirectory = await mkdtemp(join(artifactRoot, 'visual-audit-'))
  const userDataDirectory = join(auditDirectory, 'user-data')
  const mcpStorageDirectory = join(auditDirectory, 'mcp-storage')
  const blockedRequestsReportPath = join(auditDirectory, 'blocked-requests.log')
  const browserErrors: string[] = []
  const pageErrors: string[] = []
  const failedRequests: string[] = []
  const blockedRequests: string[] = []
  const mainEntry = resolve(process.cwd(), 'out/main/index.js')
  const useNoSandbox =
    process.platform === 'linux' &&
    (process.env.CI === 'true' || process.env.ORTHESE_E2E_NO_SANDBOX === '1')
  let app: Awaited<ReturnType<typeof electron.launch>> | undefined

  try {
    await mkdir(userDataDirectory, { recursive: true })
    app = await electron.launch({
      args: useNoSandbox ? ['--no-sandbox', '--disable-gpu', mainEntry] : [mainEntry],
      env: {
        ...process.env,
        ORTHESE_DESIGN_VISUAL_AUDIT: '1',
        ORTHESE_DESIGN_VISUAL_AUDIT_BLOCKED_REQUESTS_PATH: blockedRequestsReportPath,
        ORTHESE_DESIGN_VISUAL_AUDIT_USER_DATA_DIR: userDataDirectory
      }
    })
    const window = await app.firstWindow()
    await window.route('**/*', async (route) => {
      const url = route.request().url()
      if (!isAllowedVisualAuditUrl(url)) {
        blockedRequests.push(url)
        await route.abort()
        return
      }
      await route.continue()
    })
    window.on('console', (message) => {
      if (message.type() === 'error') browserErrors.push(message.text())
    })
    window.on('pageerror', (error) => pageErrors.push(error.message))
    window.on('requestfailed', (request) => failedRequests.push(`${request.url()}: ${request.failure()?.errorText ?? 'unknown error'}`))
    await window.waitForLoadState('domcontentloaded')

    const title = await window.title()
    if (!title.includes('Orthese Design')) {
      throw new Error(`Unexpected window title: ${title}`)
    }

    async function verifyHomeViewport(label: string, width: number, height: number) {
      await window.setViewportSize({ width, height })
      await window.waitForTimeout(220)
      await window.locator('.studio-launchpad').waitFor({ state: 'visible' })
      const launchpadBounds = await window.locator('.studio-launchpad').boundingBox()
      const emblemBounds = await window.locator('.orthese-hero-emblem').boundingBox()
      const sidebarBounds = await window.locator('.bui-sidebar').boundingBox()
      const collapseBounds = await window.locator('.bui-collapse-inline').boundingBox()
      if (!launchpadBounds || !emblemBounds || !sidebarBounds || !collapseBounds) {
        throw new Error(`Home launchpad, sidebar, or brand emblem missing at ${label} width.`)
      }
      if (emblemBounds.x + emblemBounds.width > launchpadBounds.x + launchpadBounds.width + 1) {
        throw new Error(`Home brand emblem overflows launchpad at ${label} width.`)
      }
      if (collapseBounds.x + collapseBounds.width > sidebarBounds.x + sidebarBounds.width + 1) {
        throw new Error(`Sidebar collapse button overflows sidebar at ${label} width.`)
      }
      const mainOverflow = await window.evaluate(() => {
        const main = document.querySelector('.main-area')
        return main ? main.scrollWidth - main.clientWidth : 0
      })
      if (mainOverflow > 1) {
        throw new Error(`Home main area overflows horizontally at ${label} width (+${mainOverflow}px).`)
      }
      const documentWidth = await window.evaluate(() => document.documentElement.scrollWidth)
      if (documentWidth > width + 1) {
        throw new Error(`Home overflows horizontally at ${label} width (${documentWidth}px > ${width}px).`)
      }
      await window.screenshot({ path: join(auditDirectory, `home-${label}.png`), fullPage: true })
    }

    await verifyHomeViewport('wide', 1440, 960)
    await verifyHomeViewport('compact', 800, 700)
    await window.setViewportSize({ width: 1440, height: 960 })

    // Verify Research -> Design portable handoff import
    await window.getByRole('button', { name: 'Projects', exact: true }).click()
    const handoffPath = join(userDataDirectory, 'sample.orthese-handoff.json')
    const sampleHandoff = {
      format: 'orthese-handoff',
      version: 1,
      kind: 'research-capture',
      exportedAt: '2026-12-14T12:00:00.000Z',
      data: {
        url: 'https://example.com/orthese-reference',
        title: 'Orthese Audit Reference',
        description: 'Sample capture for desktop handoff verification.',
        capturedAt: '2026-12-14T11:55:00.000Z',
        savedAt: '2026-12-14T11:58:00.000Z',
        collection: 'Audit',
        sections: [{ id: 'hero', heading: 'Hero', text: 'Clean layout hierarchy and type scale.' }],
        notes: 'Check snapshot and notes frames.',
        tags: ['audit', 'handoff'],
        snapshotDataUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII='
      }
    }
    await writeFile(handoffPath, JSON.stringify(sampleHandoff, null, 2), 'utf8')
    await window.getByLabel('Import project, Research, or Library file').setInputFiles(handoffPath)
    await window.getByLabel('Design name').waitFor({ state: 'visible' })
    const importedName = await window.getByLabel('Design name').inputValue()
    if (importedName !== 'Research — Orthese Audit Reference') {
      throw new Error(`Unexpected imported Research handoff name: ${importedName}`)
    }
    await window.getByAltText('Page snapshot — Orthese Audit Reference').waitFor({ state: 'visible' })

    // Navigate to Projects, create a project, add a text layer, and verify canvas layout
    await window.getByRole('button', { name: 'Projects', exact: true }).click()
    await window.getByRole('button', { name: 'New project', exact: true }).click()
    await window.getByTitle('Add text').click()
    await window.getByRole('button', { name: 'Text 1, select and drag' }).waitFor({ state: 'visible' })
    await window.getByRole('button', { name: /Ask AI/ }).click()

    async function verifyCanvasViewport(label: string, width: number, height: number) {
      await window.setViewportSize({ width, height })
      await window.waitForTimeout(220)
      const floatingOverlay = window.locator('.canvas-floating-overlay')
      const { stageBounds, inspectorBounds } = await floatingOverlay.evaluate(overlay => {
        const stage = overlay.parentElement
        const stageRect = stage?.getBoundingClientRect()
        const inspectorRect = stage?.parentElement?.querySelector('.canvas-inspector-panel')?.getBoundingClientRect()
        return {
          stageBounds: stageRect ? { x: stageRect.x, width: stageRect.width } : null,
          inspectorBounds: inspectorRect ? { x: inspectorRect.x, width: inspectorRect.width } : null
        }
      })
      const sidebar = window.locator('.bui-sidebar')
      const sidebarBounds = await sidebar.boundingBox()
      const sidebarStyle = await sidebar.evaluate(element => ({
        width: getComputedStyle(element).width,
        flexBasis: getComputedStyle(element).flexBasis,
        compactMedia: window.matchMedia('(max-width: 850px)').matches
      }))
      if (!stageBounds) throw new Error(`Canvas stage is not visible at ${label} width.`)
      if (!inspectorBounds) throw new Error(`Canvas inspector is not visible at ${label} width.`)
      if (width <= 850 && sidebarBounds && sidebarBounds.width > 240) throw new Error(`Sidebar is too wide at ${label} width (${sidebarBounds.width}px; ${JSON.stringify(sidebarStyle)}).`)
      for (const selector of ['.canvas-floating-dock', '.ai-prompt-bar']) {
        const controlBounds = await floatingOverlay.locator(selector).boundingBox()
        if (!controlBounds || controlBounds.x < stageBounds.x || controlBounds.x + controlBounds.width > stageBounds.x + stageBounds.width) {
          throw new Error(`${selector} extends outside the canvas stage at ${label} width.`)
        }
        if (controlBounds.x + controlBounds.width > inspectorBounds.x + 1) {
          throw new Error(`${selector} overlaps the inspector at ${label} width.`)
        }
      }
      const promptBounds = await floatingOverlay.locator('.ai-prompt-bar').boundingBox()
      const starterChips = floatingOverlay.locator('.ai-starter-chips')
      if (width <= 850 && await starterChips.isVisible()) throw new Error(`AI starter suggestions should be hidden at ${label} width.`)
      for (const selector of ['.ai-prompt-header', '.ai-prompt-toggles', '.ai-prompt-form', '.ai-starter-chips']) {
        const content = floatingOverlay.locator(`.ai-prompt-bar ${selector}`)
        if (!await content.isVisible()) continue
        const contentBounds = await content.boundingBox()
        if (!promptBounds || !contentBounds || contentBounds.x < promptBounds.x - 1 || contentBounds.x + contentBounds.width > promptBounds.x + promptBounds.width + 1) {
          throw new Error(`${selector} overflows the AI prompt at ${label} width.`)
        }
      }
      const documentWidth = await window.evaluate(() => document.documentElement.scrollWidth)
      if (documentWidth > width + 1) throw new Error(`Document overflows horizontally at ${label} width (${documentWidth}px > ${width}px).`)
      await window.screenshot({ path: join(auditDirectory, `${label}.png`), fullPage: true })
    }

    await verifyCanvasViewport('wide', 1440, 960)
    await verifyCanvasViewport('compact', 800, 700)

    if (blockedRequests.length) throw new Error(`Visual audit blocked non-loopback requests: ${blockedRequests.join(', ')}`)
    if (failedRequests.length) throw new Error(`Visual audit saw failed requests: ${failedRequests.join('; ')}`)
    if (pageErrors.length) throw new Error(`Visual audit saw page errors: ${pageErrors.join('; ')}`)
    if (browserErrors.length) throw new Error(`Visual audit saw console errors: ${browserErrors.join('; ')}`)

    console.log(`Orthese Design visual audit passed. Screenshots: ${auditDirectory}`)
  } finally {
    try {
      if (app) await app.close()
    } finally {
      await rm(userDataDirectory, { recursive: true, force: true })
    }
  }

  const mainProcessBlockedRequests = await readFile(blockedRequestsReportPath, 'utf8').catch((error: NodeJS.ErrnoException) => {
    if (error.code === 'ENOENT') return ''
    throw error
  })
  if (mainProcessBlockedRequests.trim()) {
    throw new Error(`Visual audit blocked non-loopback requests during app startup: ${mainProcessBlockedRequests.trim()}`)
  }
  if (blockedRequests.length) throw new Error(`Visual audit blocked non-loopback requests: ${blockedRequests.join(', ')}`)

  try {
    await verifyMcpAccess(mcpStorageDirectory)
  } finally {
    await rm(mcpStorageDirectory, { recursive: true, force: true })
  }
}

runVisualAudit().catch((error) => {
  console.error('Orthese Design visual audit failed:', error)
  process.exit(1)
})

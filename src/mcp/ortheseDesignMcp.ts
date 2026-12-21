import { randomUUID } from 'node:crypto'
import { existsSync, realpathSync } from 'node:fs'
import { readFile, realpath, rename, rm, writeFile } from 'node:fs/promises'
import { dirname, extname, isAbsolute, join, resolve, sep } from 'node:path'
import { createTwoFilesPatch } from 'diff'
import { patchJsxElement } from '../main/codegen/tailwindPatcher'
import { FileStorageService, isValidProjectId } from '../main/storage'
import { SAFE_CLASS_TOKEN } from '../shared/assistantProposals'
import { exportW3cDesignTokens } from '../shared/designTokensCodec'
import {
  exportFrameToAstryxReact,
  exportFrameToHtmlCss,
  exportFrameToNextJs,
  exportFrameToReactTailwind,
  exportFrameToSvg,
  generateTokensCss
} from '../shared/exportReactTailwind'
import type { CanvasElement, ComponentType } from '../shared/schema'
import { BUILTIN_UI_LIBRARY } from '../shared/uiLibraryCatalog'

export type JsonRpcRequest = {
  jsonrpc: '2.0'
  id?: string | number | null
  method: string
  params?: Record<string, unknown>
}

export type JsonRpcResponse = {
  jsonrpc: '2.0'
  id: string | number | null
  result?: unknown
  error?: { code: number; message: string }
}

const MCP_PROTOCOL_VERSION = '2024-11-05'
const ALLOWED_PATCH_EXTENSIONS = new Set(['.tsx', '.jsx', '.ts', '.js'])
const VALID_ELEMENT_TYPES = new Set<ComponentType>(['text', 'rectangle', 'button', 'image'])
const VALID_EXPORT_FORMATS = new Set([
  'react-tailwind',
  'astryx-react',
  'nextjs',
  'html-css',
  'svg',
  'tokens-css',
  'w3c-tokens'
])

function resolveCanonicalPath(targetPath: string): string {
  const abs = resolve(targetPath)
  const suffix: string[] = []
  let probe = abs
  while (!existsSync(probe)) {
    const parent = dirname(probe)
    if (parent === probe) break
    suffix.unshift(probe.slice(parent.length + (parent.endsWith(sep) ? 0 : 1)))
    probe = parent
  }
  const canonicalBase = existsSync(probe) ? realpathSync(probe) : probe
  return suffix.length > 0 ? join(canonicalBase, ...suffix) : canonicalBase
}

function normalizeOsPath(p: string): string {
  return process.platform === 'win32' || process.platform === 'darwin' ? p.toLowerCase() : p
}

export const ORTHESE_DESIGN_MCP_TOOLS = [
  {
    name: 'list_projects',
    description: 'List all local Orthese Design projects with their IDs, names, and last-updated timestamps.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false }
  },
  {
    name: 'get_project_canvas',
    description: 'Read an Orthese Design project canvas document including all pages, frames, layout settings, and elements.',
    inputSchema: {
      type: 'object',
      properties: {
        projectId: { type: 'string', description: 'Project ID (or "scratch" for the default scratchpad canvas).' }
      },
      required: ['projectId']
    }
  },
  {
    name: 'list_libraries',
    description: 'List all saved and built-in Orthese Design UI library components (with categories) and color/spacing/radius design tokens.',
    inputSchema: {
      type: 'object',
      properties: {
        category: { type: 'string', description: 'Optional category filter (Buttons, Inputs, Cards, Navigation, Feedback, Typography).' }
      }
    }
  },
  {
    name: 'add_canvas_element',
    description: 'Add a UI library component (by componentId) or custom element onto an Orthese Design project canvas and save atomically.',
    inputSchema: {
      type: 'object',
      properties: {
        projectId: { type: 'string', description: 'Target project ID (or "scratch").' },
        frameId: { type: 'string', description: 'Optional frame ID (defaults to first frame on active page).' },
        componentId: { type: 'string', description: 'Optional built-in or saved library component ID to insert.' },
        type: { type: 'string', enum: ['text', 'rectangle', 'button', 'image'] },
        name: { type: 'string' },
        text: { type: 'string' },
        x: { type: 'number' },
        y: { type: 'number' },
        width: { type: 'number' },
        height: { type: 'number' },
        color: { type: 'string' },
        background: { type: 'string' }
      },
      required: ['projectId']
    }
  },
  {
    name: 'export_frame_code',
    description: 'Export an Orthese Design frame to React + Tailwind (.tsx), Astryx React (.tsx), Next.js (.tsx), HTML + CSS, SVG, CSS @theme tokens, or W3C Design Tokens JSON.',
    inputSchema: {
      type: 'object',
      properties: {
        projectId: { type: 'string', description: 'Project ID (or "scratch").' },
        frameId: { type: 'string', description: 'Optional frame ID (defaults to first frame on active page).' },
        format: {
          type: 'string',
          enum: ['react-tailwind', 'astryx-react', 'nextjs', 'html-css', 'svg', 'tokens-css', 'w3c-tokens'],
          description: 'Target code or token export format.'
        }
      },
      required: ['projectId', 'format']
    }
  },
  {
    name: 'patch_jsx_element',
    description: 'Surgically patch Tailwind classes and/or static JSX text at a (filePath, line, column) inside the configured project root. Defaults to preview-only (apply: false).',
    inputSchema: {
      type: 'object',
      properties: {
        filePath: { type: 'string', description: 'Path (relative to project root or absolute within project root) to the .tsx/.jsx/.ts/.js file to patch.' },
        line: { type: 'number', description: '1-based line number of the JSX opening tag.' },
        column: { type: 'number', description: '0-based or 1-based column number of the JSX opening tag.' },
        classChanges: { type: 'array', items: { type: 'string' }, description: 'Tailwind utility classes to merge.' },
        textContent: { type: 'string', description: 'Optional replacement static text content.' },
        apply: { type: 'boolean', description: 'Set true to write changes atomically to disk; defaults to false (diff preview only).' }
      },
      required: ['filePath', 'line', 'column']
    }
  }
]

function textResult(data: unknown, isError = false) {
  return {
    content: [{ type: 'text', text: typeof data === 'string' ? data : JSON.stringify(data, null, 2) }],
    ...(isError ? { isError: true } : {})
  }
}

export class OrtheseDesignMcpServer {
  private readonly storage: FileStorageService
  private readonly projectRoot: string | null

  constructor(storageDir: string, options?: { projectRoot?: string | null } | string) {
    this.storage = new FileStorageService(storageDir)
    const rawRoot =
      typeof options === 'string'
        ? options
        : options?.projectRoot !== undefined
          ? options.projectRoot
          : (process.env.ORTHESE_DESIGN_MCP_PROJECT_ROOT ?? process.env.ORTHESE_DESIGN_WORKSPACE_DIR ?? null)
    this.projectRoot = rawRoot && rawRoot.trim() ? resolveCanonicalPath(rawRoot.trim()) : null
  }

  private async resolveSafeSourceFile(inputPath: string): Promise<{ requestedPath: string; filePath: string }> {
    if (!this.projectRoot) {
      throw new Error('patch_jsx_element requires a configured project root (ORTHESE_DESIGN_MCP_PROJECT_ROOT or ORTHESE_DESIGN_WORKSPACE_DIR).')
    }
    const trimmed = inputPath.trim()
    if (!trimmed) throw new Error('filePath is required.')
    const requestedPath = isAbsolute(trimmed) ? resolve(trimmed) : resolve(this.projectRoot, trimmed)
    const canonicalRequested = resolveCanonicalPath(requestedPath)
    const normProjectRoot = normalizeOsPath(this.projectRoot)
    const projectRootWithSep = normProjectRoot.endsWith(sep) ? normProjectRoot : `${normProjectRoot}${sep}`
    if (!normalizeOsPath(canonicalRequested).startsWith(projectRootWithSep)) {
      throw new Error('Refused to access a file outside the configured project root.')
    }
    const ext = extname(requestedPath).toLowerCase()
    if (!ALLOWED_PATCH_EXTENSIONS.has(ext)) {
      throw new Error(`Unsupported source file extension "${ext || 'none'}". Expected .tsx, .jsx, .ts, or .js.`)
    }
    const realRoot = await realpath(this.projectRoot)
    const realTarget = await realpath(requestedPath)
    const realExt = extname(realTarget).toLowerCase()
    if (!ALLOWED_PATCH_EXTENSIONS.has(realExt)) {
      throw new Error(`Unsupported source file extension "${realExt || 'none'}". Expected .tsx, .jsx, .ts, or .js.`)
    }
    const normRoot = normalizeOsPath(realRoot)
    const rootWithSep = normRoot.endsWith(sep) ? normRoot : `${normRoot}${sep}`
    if (!normalizeOsPath(realTarget).startsWith(rootWithSep)) {
      throw new Error('Refused to access a file outside the configured project root.')
    }
    return { requestedPath, filePath: realTarget }
  }

  async handleRequest(request: JsonRpcRequest): Promise<JsonRpcResponse | null> {
    if (!request || typeof request !== 'object' || Array.isArray(request)) {
      return { jsonrpc: '2.0', id: null, error: { code: -32600, message: 'Invalid Request' } }
    }

    // JSON-RPC notifications have no id and expect no response.
    if (request.id === undefined) {
      return null
    }

    const id = request.id ?? null

    try {
      switch (request.method) {
        case 'initialize':
          return {
            jsonrpc: '2.0',
            id,
            result: {
              protocolVersion: MCP_PROTOCOL_VERSION,
              capabilities: {
                tools: {},
                resources: {}
              },
              serverInfo: {
                name: 'orthese-design-mcp',
                version: '0.4.0'
              }
            }
          }

        case 'ping':
          return { jsonrpc: '2.0', id, result: {} }

        case 'tools/list':
          return { jsonrpc: '2.0', id, result: { tools: ORTHESE_DESIGN_MCP_TOOLS } }

        case 'resources/list':
          return {
            jsonrpc: '2.0',
            id,
            result: {
              resources: [
                {
                  uri: 'frontwork://workspace',
                  name: 'Orthese Design Workspace Projects',
                  mimeType: 'application/json'
                },
                {
                  uri: 'frontwork://libraries',
                  name: 'Orthese Design UI Libraries & Design Tokens',
                  mimeType: 'application/json'
                }
              ]
            }
          }

        case 'resources/read': {
          const uri = typeof request.params?.uri === 'string' ? request.params.uri : ''
          if (uri === 'frontwork://workspace') {
            const workspace = await this.storage.loadWorkspace()
            return {
              jsonrpc: '2.0',
              id,
              result: {
                contents: [{ uri, mimeType: 'application/json', text: JSON.stringify(workspace, null, 2) }]
              }
            }
          }
          if (uri === 'frontwork://libraries') {
            const libraries = await this.storage.loadLibraries()
            return {
              jsonrpc: '2.0',
              id,
              result: {
                contents: [{
                  uri,
                  mimeType: 'application/json',
                  text: JSON.stringify({ ...libraries, builtinCatalog: BUILTIN_UI_LIBRARY }, null, 2)
                }]
              }
            }
          }
          return { jsonrpc: '2.0', id, error: { code: -32602, message: `Unknown resource URI: ${uri}` } }
        }

        case 'tools/call': {
          const name = typeof request.params?.name === 'string' ? request.params.name : ''
          const args = (request.params?.arguments ?? {}) as Record<string, unknown>
          const result = await this.callTool(name, args)
          return { jsonrpc: '2.0', id, result }
        }

        default:
          return { jsonrpc: '2.0', id, error: { code: -32601, message: `Method not found: ${request.method}` } }
      }
    } catch (error) {
      return {
        jsonrpc: '2.0',
        id,
        error: {
          code: -32603,
          message: error instanceof Error ? error.message : 'Internal server error'
        }
      }
    }
  }

  private async callTool(name: string, args: Record<string, unknown>) {
    switch (name) {
      case 'list_projects': {
        const workspace = await this.storage.loadWorkspace()
        return textResult({ workspaceName: workspace.settings.workspaceName, projects: workspace.projects })
      }

      case 'get_project_canvas': {
        const projectId = typeof args.projectId === 'string' ? args.projectId.trim() : ''
        if (!isValidProjectId(projectId)) return textResult('Valid projectId is required.', true)
        const doc = await this.storage.loadDocument(projectId)
        return textResult(doc)
      }

      case 'list_libraries': {
        const libraries = await this.storage.loadLibraries()
        const category = typeof args.category === 'string' ? args.category.trim().toLowerCase() : ''
        const savedComponents = category
          ? libraries.components.filter((item) => (item.category ?? '').toLowerCase() === category)
          : libraries.components
        const builtin = category
          ? BUILTIN_UI_LIBRARY.filter((item) => (item.category ?? '').toLowerCase() === category)
          : BUILTIN_UI_LIBRARY
        return textResult({
          savedComponents,
          builtinUiKit: builtin,
          colorTokens: libraries.tokens,
          spacingTokens: libraries.spacingTokens ?? [],
          radiusTokens: libraries.radiusTokens ?? []
        })
      }

      case 'add_canvas_element': {
        const projectId = typeof args.projectId === 'string' ? args.projectId.trim() : ''
        if (!isValidProjectId(projectId)) return textResult('Valid projectId is required.', true)

        const [doc, libraries, workspace] = await Promise.all([
          this.storage.loadDocument(projectId),
          this.storage.loadLibraries(),
          this.storage.loadWorkspace()
        ])
        const activePage = doc.pages.find((p) => p.id === doc.activePageId) ?? doc.pages[0]

        let frame = activePage.frames[0]
        if (args.frameId !== undefined) {
          if (typeof args.frameId !== 'string' || !args.frameId.trim()) {
            return textResult('frameId must be a non-empty string when provided.', true)
          }
          const matched = activePage.frames.find((f) => f.id === args.frameId)
          if (!matched) {
            return textResult(`Frame "${args.frameId}" was not found in project "${projectId}".`, true)
          }
          frame = matched
        }

        const allComponents = [...libraries.components, ...BUILTIN_UI_LIBRARY]
        const preset = typeof args.componentId === 'string'
          ? allComponents.find((c) => c.id === args.componentId)
          : undefined
        if (typeof args.componentId === 'string' && !preset) {
          return textResult(`Component "${args.componentId}" was not found in libraries.`, true)
        }

        const requestedType = args.type !== undefined ? args.type : (preset?.type ?? 'button')
        if (typeof requestedType !== 'string' || !VALID_ELEMENT_TYPES.has(requestedType as ComponentType)) {
          return textResult(`Invalid element type "${String(requestedType)}". Expected text, rectangle, button, or image.`, true)
        }
        const type = requestedType as ComponentType

        const width = args.width !== undefined ? Number(args.width) : (preset?.width ?? 160)
        const height = args.height !== undefined ? Number(args.height) : (preset?.height ?? 44)
        const x = args.x !== undefined ? Number(args.x) : 48 + activePage.elements.filter((el) => el.frameId === frame.id).length * 20
        const y = args.y !== undefined ? Number(args.y) : 48 + activePage.elements.filter((el) => el.frameId === frame.id).length * 20

        if (!Number.isFinite(width) || width <= 0 || !Number.isFinite(height) || height <= 0) {
          return textResult('Element width and height must be positive finite numbers.', true)
        }
        if (!Number.isFinite(x) || x < 0 || !Number.isFinite(y) || y < 0) {
          return textResult('Element x and y must be non-negative finite numbers.', true)
        }

        const count = activePage.elements.filter((el) => el.frameId === frame.id).length
        const newElement: CanvasElement = {
          id: `${type}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          frameId: frame.id,
          type,
          componentId: preset?.id,
          name: typeof args.name === 'string' && args.name.trim() ? args.name.trim() : preset?.name ?? `${type} ${count + 1}`,
          x: Math.round(x),
          y: Math.round(y),
          width: Math.round(width),
          height: Math.round(height),
          text: typeof args.text === 'string' ? args.text : preset?.text ?? (type === 'rectangle' ? '' : 'Label'),
          color: typeof args.color === 'string' ? args.color : preset?.color ?? '#292735',
          background: typeof args.background === 'string' ? args.background : preset?.background ?? '#6f5be8',
          imageUrl: preset?.imageUrl,
          imageFit: preset?.imageFit,
          fontSize: preset?.fontSize,
          fontWeight: preset?.fontWeight,
          fontFamily: preset?.fontFamily,
          borderRadius: preset?.borderRadius,
          astryxComponent: preset?.astryxComponent,
          astryxVariant: preset?.astryxVariant,
          studioComponent: preset?.studioComponent,
          studioVariant: preset?.studioVariant,
          externalLibrary: preset?.externalLibrary,
          externalComponent: preset?.externalComponent,
          externalVariant: preset?.externalVariant,
          opacity: 1,
          visible: true,
          locked: false
        }

        activePage.elements.push(newElement)
        await this.storage.saveDocument(projectId, doc)

        if (projectId !== 'scratch') {
          const now = Date.now()
          const existingIndex = workspace.projects.findIndex((p) => p.id === projectId)
          if (existingIndex === -1) {
            workspace.projects.unshift({
              id: projectId,
              name: doc.title || projectId,
              createdAt: now,
              updatedAt: now
            })
          } else {
            workspace.projects[existingIndex] = { ...workspace.projects[existingIndex], updatedAt: now }
          }
          await this.storage.saveWorkspace(workspace)
        }

        return textResult({ ok: true, projectId, frameId: frame.id, element: newElement })
      }

      case 'export_frame_code': {
        const projectId = typeof args.projectId === 'string' ? args.projectId.trim() : ''
        const format = typeof args.format === 'string' ? args.format : ''
        if (!isValidProjectId(projectId)) return textResult('Valid projectId is required.', true)
        if (!VALID_EXPORT_FORMATS.has(format)) {
          return textResult(`Unsupported export format "${format}".`, true)
        }

        const [doc, libraries] = await Promise.all([
          this.storage.loadDocument(projectId),
          this.storage.loadLibraries()
        ])
        const activePage = doc.pages.find((p) => p.id === doc.activePageId) ?? doc.pages[0]

        let frame = activePage.frames[0]
        if (args.frameId !== undefined) {
          if (typeof args.frameId !== 'string' || !args.frameId.trim()) {
            return textResult('frameId must be a non-empty string when provided.', true)
          }
          const matched = activePage.frames.find((f) => f.id === args.frameId)
          if (!matched) {
            return textResult(`Frame "${args.frameId}" was not found in project "${projectId}".`, true)
          }
          frame = matched
        }

        const exportOpts = { colorTokens: libraries.tokens, radiusTokens: libraries.radiusTokens }
        if (format === 'tokens-css') {
          return textResult(generateTokensCss(libraries.tokens, libraries.spacingTokens, libraries.radiusTokens))
        }
        if (format === 'w3c-tokens') {
          return textResult(exportW3cDesignTokens(libraries.tokens, libraries.spacingTokens, libraries.radiusTokens))
        }
        if (format === 'astryx-react') {
          return textResult(exportFrameToAstryxReact(frame, activePage.elements, exportOpts))
        }
        if (format === 'svg') {
          return textResult(exportFrameToSvg(frame, activePage.elements, exportOpts))
        }
        if (format === 'nextjs') {
          return textResult(exportFrameToNextJs(frame, activePage.elements, exportOpts))
        }
        if (format === 'html-css') {
          return textResult(exportFrameToHtmlCss(frame, activePage.elements, exportOpts))
        }
        return textResult(exportFrameToReactTailwind(frame, activePage.elements, exportOpts))
      }

      case 'patch_jsx_element': {
        const rawPath = typeof args.filePath === 'string' ? args.filePath : ''
        let requestedPath: string
        let filePath: string
        try {
          const resolved = await this.resolveSafeSourceFile(rawPath)
          requestedPath = resolved.requestedPath
          filePath = resolved.filePath
        } catch (error) {
          return textResult(error instanceof Error ? error.message : 'Invalid file path.', true)
        }

        const line = Number(args.line)
        const column = Number(args.column)
        const apply = Boolean(args.apply)

        if (!Number.isInteger(line) || line < 1 || !Number.isInteger(column) || column < 0) {
          return textResult('Positive integer line and non-negative integer column are required.', true)
        }

        let classChanges: string[] | undefined
        if (args.classChanges !== undefined) {
          if (
            !Array.isArray(args.classChanges) ||
            args.classChanges.length > 50 ||
            !args.classChanges.every((item) => typeof item === 'string' && SAFE_CLASS_TOKEN.test(item))
          ) {
            return textResult('classChanges must contain valid Tailwind class tokens (max 50).', true)
          }
          classChanges = args.classChanges
        }

        let textContent: string | undefined
        if (args.textContent !== undefined) {
          if (
            typeof args.textContent !== 'string' ||
            args.textContent.length > 2000 ||
            /[\0<>\{\}\u2028\u2029]/.test(args.textContent)
          ) {
            return textResult('textContent must be plain text up to 2000 characters without raw JSX syntax or control characters.', true)
          }
          textContent = args.textContent
        }

        const original = await readFile(filePath, 'utf8')
        const patched = patchJsxElement(original, { line, column, classChanges, textContent })
        if (!patched.ok) {
          return textResult(patched.error, true)
        }

        const unifiedDiff = createTwoFilesPatch(requestedPath, requestedPath, original, patched.code, 'before', 'after')
        if (apply) {
          const tmp = `${filePath}.${randomUUID()}.orthese-design.tmp`
          try {
            await writeFile(tmp, patched.code, 'utf8')
            await rename(tmp, filePath)
          } catch (error) {
            await rm(tmp, { force: true }).catch(() => undefined)
            throw error
          }
        }

        return textResult({
          applied: apply,
          summary: patched.summary,
          unifiedDiff
        })
      }

      default:
        return textResult(`Unknown tool: ${name}`, true)
    }
  }
}

import { readFile, realpath, rename, writeFile } from 'node:fs/promises'
import { extname, resolve, sep } from 'node:path'
import { createTwoFilesPatch } from 'diff'
import { patchJsxElement } from '../main/codegen/tailwindPatcher'
import { FileStorageService } from '../main/storage'
import { exportW3cDesignTokens } from '../shared/designTokensCodec'
import {
  exportFrameToHtmlCss,
  exportFrameToNextJs,
  exportFrameToReactTailwind,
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
    description: 'Export an Orthese Design frame to React + Tailwind (.tsx), Next.js (.tsx), HTML + CSS, CSS @theme tokens, or W3C Design Tokens JSON.',
    inputSchema: {
      type: 'object',
      properties: {
        projectId: { type: 'string', description: 'Project ID (or "scratch").' },
        frameId: { type: 'string', description: 'Optional frame ID (defaults to first frame on active page).' },
        format: {
          type: 'string',
          enum: ['react-tailwind', 'nextjs', 'html-css', 'tokens-css', 'w3c-tokens'],
          description: 'Target code or token export format.'
        }
      },
      required: ['projectId', 'format']
    }
  },
  {
    name: 'patch_jsx_element',
    description: 'Surgically patch Tailwind classes and/or static JSX text at a (filePath, line, column) using Orthese Design AST patching. Defaults to preview-only (apply: false).',
    inputSchema: {
      type: 'object',
      properties: {
        filePath: { type: 'string', description: 'Absolute path to the .tsx/.jsx file to patch.' },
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

const ALLOWED_PATCH_EXTENSIONS = new Set(['.tsx', '.jsx', '.ts', '.js'])

export class OrtheseDesignMcpServer {
  private readonly storage: FileStorageService
  private readonly allowedWorkspaceRoot?: string

  constructor(storageDir: string, allowedWorkspaceRoot?: string) {
    this.storage = new FileStorageService(storageDir)
    this.allowedWorkspaceRoot = allowedWorkspaceRoot?.trim() ? resolve(allowedWorkspaceRoot) : undefined
  }

  async handleRequest(request: JsonRpcRequest): Promise<JsonRpcResponse | null> {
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
        const projectId = String(args.projectId ?? '')
        if (!projectId) return textResult('projectId is required.', true)
        const doc = await this.storage.loadDocument(projectId)
        return textResult(doc)
      }

      case 'list_libraries': {
        const libraries = await this.storage.loadLibraries()
        const category = typeof args.category === 'string' ? args.category.toLowerCase() : ''
        const builtin = category
          ? BUILTIN_UI_LIBRARY.filter((item) => (item.category ?? '').toLowerCase() === category)
          : BUILTIN_UI_LIBRARY
        return textResult({
          savedComponents: libraries.components,
          builtinUiKit: builtin,
          colorTokens: libraries.tokens,
          spacingTokens: libraries.spacingTokens ?? [],
          radiusTokens: libraries.radiusTokens ?? []
        })
      }

      case 'add_canvas_element': {
        const projectId = String(args.projectId ?? '')
        if (!projectId) return textResult('projectId is required.', true)

        const doc = await this.storage.loadDocument(projectId)
        const activePage = doc.pages.find((p) => p.id === doc.activePageId) ?? doc.pages[0]
        const frame = (typeof args.frameId === 'string'
          ? activePage.frames.find((f) => f.id === args.frameId)
          : activePage.frames[0]) ?? activePage.frames[0]

        const libraries = await this.storage.loadLibraries()
        const allComponents = [...libraries.components, ...BUILTIN_UI_LIBRARY]
        const preset = typeof args.componentId === 'string'
          ? allComponents.find((c) => c.id === args.componentId)
          : undefined

        const count = activePage.elements.filter((el) => el.frameId === frame.id).length
        const type: ComponentType = preset?.type ?? (args.type as ComponentType | undefined) ?? 'button'
        const newElement: CanvasElement = {
          id: `${type}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          frameId: frame.id,
          type,
          componentId: preset?.id,
          name: typeof args.name === 'string' ? args.name : preset?.name ?? `${type} ${count + 1}`,
          x: typeof args.x === 'number' ? args.x : 48 + count * 20,
          y: typeof args.y === 'number' ? args.y : 48 + count * 20,
          width: typeof args.width === 'number' ? args.width : preset?.width ?? 160,
          height: typeof args.height === 'number' ? args.height : preset?.height ?? 44,
          text: typeof args.text === 'string' ? args.text : preset?.text ?? (type === 'rectangle' ? '' : 'Label'),
          color: typeof args.color === 'string' ? args.color : preset?.color ?? '#292735',
          background: typeof args.background === 'string' ? args.background : preset?.background ?? '#6f5be8',
          fontSize: preset?.fontSize,
          fontWeight: preset?.fontWeight,
          borderRadius: preset?.borderRadius,
          opacity: 1,
          visible: true,
          locked: false
        }

        activePage.elements.push(newElement)
        await this.storage.saveDocument(projectId, doc)
        return textResult({ ok: true, projectId, frameId: frame.id, element: newElement })
      }

      case 'export_frame_code': {
        const projectId = String(args.projectId ?? '')
        const format = String(args.format ?? 'react-tailwind')
        if (!projectId) return textResult('projectId is required.', true)

        const [doc, libraries] = await Promise.all([
          this.storage.loadDocument(projectId),
          this.storage.loadLibraries()
        ])
        const activePage = doc.pages.find((p) => p.id === doc.activePageId) ?? doc.pages[0]
        const frame = (typeof args.frameId === 'string'
          ? activePage.frames.find((f) => f.id === args.frameId)
          : activePage.frames[0]) ?? activePage.frames[0]

        const exportOpts = { colorTokens: libraries.tokens, radiusTokens: libraries.radiusTokens }
        if (format === 'tokens-css') {
          return textResult(generateTokensCss(libraries.tokens, libraries.spacingTokens, libraries.radiusTokens))
        }
        if (format === 'w3c-tokens') {
          return textResult(exportW3cDesignTokens(libraries.tokens, libraries.spacingTokens, libraries.radiusTokens))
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
        const requestedPath = typeof args.filePath === 'string' ? resolve(args.filePath) : ''
        const line = Number(args.line)
        const column = Number(args.column)
        const apply = Boolean(args.apply)
        const classChanges = Array.isArray(args.classChanges)
          ? args.classChanges.filter((item): item is string => typeof item === 'string')
          : undefined
        const textContent = typeof args.textContent === 'string' ? args.textContent : undefined

        if (!requestedPath || !Number.isInteger(line) || !Number.isInteger(column)) {
          return textResult('filePath, integer line, and integer column are required.', true)
        }
        if (!ALLOWED_PATCH_EXTENSIONS.has(extname(requestedPath).toLowerCase())) {
          return textResult('Only .tsx, .jsx, .ts, and .js files can be patched.', true)
        }

        let realTarget: string
        try {
          realTarget = await realpath(requestedPath)
        } catch (error) {
          return textResult(`Could not resolve target file: ${error instanceof Error ? error.message : 'not found'}`, true)
        }
        if (!ALLOWED_PATCH_EXTENSIONS.has(extname(realTarget).toLowerCase())) {
          return textResult('Only .tsx, .jsx, .ts, and .js files can be patched.', true)
        }
        if (this.allowedWorkspaceRoot) {
          const realRoot = await realpath(this.allowedWorkspaceRoot)
          const realRootWithSep = realRoot.endsWith(sep) ? realRoot : `${realRoot}${sep}`
          if (realTarget !== realRoot && !realTarget.startsWith(realRootWithSep)) {
            return textResult('Refused to access a file outside the configured workspace root.', true)
          }
        }

        const original = await readFile(realTarget, 'utf8')
        const patched = patchJsxElement(original, { line, column, classChanges, textContent })
        if (!patched.ok) {
          return textResult(patched.error, true)
        }

        const unifiedDiff = createTwoFilesPatch(requestedPath, requestedPath, original, patched.code, 'before', 'after')
        if (apply) {
          const tmp = `${realTarget}.${Date.now()}.orthese-design.tmp`
          await writeFile(tmp, patched.code, 'utf8')
          await rename(tmp, realTarget)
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

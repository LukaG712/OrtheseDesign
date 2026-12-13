/**
 * Generates a lightweight, dev-only Vite plugin snippet that tags JSX elements
 * with `data-fw-oid="relativePath:line:column"` for deterministic source mapping
 * in React 19 + Vite projects.
 */
export function getOrtheseDesignVitePluginSnippet(): string {
  return `// Optional: add to vite.config.ts plugins[] for exact React 19 source mapping in Orthese Design
import path from 'node:path'
import { parse } from '@babel/parser'
import MagicString from 'magic-string'

export function frontworkSourceTagPlugin() {
  return {
    name: 'frontwork-source-tag',
    apply: 'serve',
    enforce: 'pre',
    transform(code: string, id: string) {
      if (!/\\.[jt]sx$/.test(id) || id.includes('node_modules')) return null
      const rel = path.relative(process.cwd(), id).replace(/\\\\/g, '/')
      let ast: unknown
      try {
        ast = parse(code, { sourceType: 'module', plugins: ['jsx', 'typescript'] })
      } catch {
        return null
      }
      const magic = new MagicString(code)
      const visit = (node: unknown) => {
        if (!node || typeof node !== 'object') return
        if (Array.isArray(node)) {
          for (const item of node) visit(item)
          return
        }
        const rec = node as Record<string, unknown>
        if (rec.type === 'JSXOpeningElement') {
          const nameNode = rec.name as { type?: string; name?: string; end?: number | null } | undefined
          const typeParams = (rec.typeParameters ?? rec.typeArguments) as { end?: number | null } | undefined
          const attrs = Array.isArray(rec.attributes) ? rec.attributes : []
          const hasOid = attrs.some(
            (attr) =>
              attr &&
              typeof attr === 'object' &&
              (attr as { type?: string; name?: { name?: string } }).type === 'JSXAttribute' &&
              (attr as { name?: { name?: string } }).name?.name === 'data-fw-oid'
          )
          const loc = rec.loc as { start?: { line: number; column: number } } | undefined
          const insertPos = (typeParams ?? nameNode)?.end
          if (!hasOid && nameNode?.type === 'JSXIdentifier' && /^[a-z]/.test(nameNode.name ?? '') && loc?.start && insertPos != null) {
            magic.appendLeft(insertPos, \` data-fw-oid="\${rel}:\${loc.start.line}:\${loc.start.column + 1}"\`)
          }
        }
        for (const [k, v] of Object.entries(rec)) {
          if (k === 'loc' || k === 'start' || k === 'end' || k === 'extra' || k === 'tokens' || k === 'comments') continue
          if (v && typeof v === 'object') visit(v)
        }
      }
      visit(ast)
      return { code: magic.toString(), map: magic.generateMap({ hires: true }) }
    }
  }
}
`
}

/**
 * Generates a lightweight, dev-only Vite plugin snippet that tags JSX elements
 * with `data-fw-oid="relativePath:line:column"` for deterministic source mapping
 * in React 19 + Vite projects.
 */
export function getOrtheseDesignVitePluginSnippet(): string {
  return `// Optional: add to vite.config.ts plugins[] for exact React 19 source mapping in Orthese Design
import path from 'node:path'

export function frontworkSourceTagPlugin() {
  return {
    name: 'frontwork-source-tag',
    apply: 'serve',
    enforce: 'pre',
    transform(code: string, id: string) {
      if (!/\\.[jt]sx$/.test(id) || id.includes('node_modules')) return null
      const rel = path.relative(process.cwd(), id).replace(/\\\\/g, '/')
      let line = 1
      const lines = code.split('\\n').map((text) => {
        const currentLine = line++
        return text.replace(/<([a-z][a-zA-Z0-9-]*)(\\s|>)/g, (match, tag, after, offset) => {
          return \`<\${tag} data-fw-oid="\${rel}:\${currentLine}:\${offset + 1}"\${after}\`
        })
      })
      return { code: lines.join('\\n'), map: null }
    }
  }
}
`
}

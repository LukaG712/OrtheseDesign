import { resolve } from 'node:path'
import type { Plugin } from 'vite'

export function createVendorAliasPlugin(options: {
  boarduiDir: string
  beautifulUiDir: string
  appSrcDir: string
  shimsDir: string
}): Plugin {
  const { boarduiDir, beautifulUiDir, appSrcDir, shimsDir } = options

  return {
    name: 'frontwork-vendor-alias',
    enforce: 'pre',
    async resolveId(id, importer) {
      if (id === 'next/link') {
        return resolve(shimsDir, 'next-link.tsx')
      }
      if (id === 'next/image') {
        return resolve(shimsDir, 'next-image.tsx')
      }
      if (id === 'next/navigation') {
        return resolve(shimsDir, 'next-navigation.ts')
      }
      if (id.startsWith('@boardui/')) {
        const target = resolve(boarduiDir, id.slice('@boardui/'.length))
        return (await this.resolve(target, importer, { skipSelf: true })) ?? target
      }
      if (id.startsWith('@beautiful-ui/')) {
        const target = resolve(beautifulUiDir, id.slice('@beautiful-ui/'.length))
        return (await this.resolve(target, importer, { skipSelf: true })) ?? target
      }
      if (id.startsWith('@/')) {
        const normImporter = (importer ?? '').replace(/\\/g, '/')
        const lowerImporter = normImporter.toLowerCase()
        const subPath = id.slice(2)
        let baseDir = appSrcDir
        if (lowerImporter.includes('/vendor/boardui/')) {
          baseDir = boarduiDir
        } else if (lowerImporter.includes('/vendor/beautiful-ui/')) {
          baseDir = beautifulUiDir
        }
        const target = resolve(baseDir, subPath)
        return (await this.resolve(target, importer, { skipSelf: true })) ?? null
      }
      return null
    }
  }
}

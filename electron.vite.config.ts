import { resolve } from 'node:path'
import { defineConfig, externalizeDepsPlugin } from 'electron-vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { createVendorAliasPlugin } from './viteVendorPlugin'

const vendorPlugin = createVendorAliasPlugin({
  boarduiDir: resolve('vendor/boardui'),
  beautifulUiDir: resolve('vendor/beautiful-ui'),
  appSrcDir: resolve('src/renderer/src'),
  shimsDir: resolve('src/renderer/src/shims')
})

export default defineConfig({
  main: {
    plugins: [externalizeDepsPlugin()],
    build: {
      rollupOptions: {
        input: {
          index: resolve('src/main/index.ts'),
          mcp: resolve('src/mcp/server.ts')
        }
      }
    }
  },
  preload: {
    plugins: [externalizeDepsPlugin()],
    build: {
      rollupOptions: {
        input: {
          index: resolve('src/preload/index.ts'),
          previewPreload: resolve('src/preload/previewPreload.ts')
        },
        output: {
          format: 'cjs',
          entryFileNames: '[name].cjs'
        }
      }
    }
  },
  renderer: {
    resolve: {
      alias: {
        '@renderer': resolve('src/renderer/src')
      }
    },
    plugins: [vendorPlugin, tailwindcss(), react()]
  }
})
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { createVendorAliasPlugin } from './viteVendorPlugin'

const projectRoot = resolve(fileURLToPath(new URL('.', import.meta.url)))
const rendererRoot = resolve(projectRoot, 'src/renderer')

export default defineConfig({
  root: rendererRoot,
  base: './',
  resolve: {
    alias: {
      '@renderer': resolve(rendererRoot, 'src')
    }
  },
  plugins: [
    createVendorAliasPlugin({
      boarduiDir: resolve(projectRoot, 'vendor/boardui'),
      beautifulUiDir: resolve(projectRoot, 'vendor/beautiful-ui'),
      appSrcDir: resolve(rendererRoot, 'src'),
      shimsDir: resolve(rendererRoot, 'src/shims')
    }),
    tailwindcss(),
    react()
  ],
  server: { host: '127.0.0.1', port: 5180, strictPort: true },
  build: {
    outDir: resolve(projectRoot, 'web-dist'),
    emptyOutDir: true,
    rollupOptions: {
      input: {
        app: resolve(rendererRoot, 'index.html'),
        workspace: resolve(rendererRoot, 'workspace.html')
      }
    }
  }
})
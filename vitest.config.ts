import { resolve } from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'
import { createVendorAliasPlugin } from './viteVendorPlugin'

export default defineConfig({
  plugins: [
    createVendorAliasPlugin({
      boarduiDir: resolve('vendor/boardui'),
      beautifulUiDir: resolve('vendor/beautiful-ui'),
      appSrcDir: resolve('src/renderer/src'),
      shimsDir: resolve('src/renderer/src/shims')
    }),
    react()
  ],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/testSetup.ts'],
    include: ['src/**/*.test.{ts,tsx}']
  }
})
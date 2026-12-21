#!/usr/bin/env node
import { homedir } from 'node:os'
import { join } from 'node:path'
import { createInterface } from 'node:readline'
import { OrtheseDesignMcpServer, type JsonRpcRequest } from './ortheseDesignMcp'

function resolveDefaultStorageDir(): string {
  const configuredStorageDir = process.env.ORTHESE_DESIGN_STORAGE_DIR ?? process.env.FRONTWORK_STORAGE_DIR
  if (configuredStorageDir) {
    return configuredStorageDir
  }
  if (process.platform === 'win32') {
    const appData = process.env.APPDATA ?? join(homedir(), 'AppData', 'Roaming')
    return join(appData, 'frontwork', 'storage')
  }
  if (process.platform === 'darwin') {
    return join(homedir(), 'Library', 'Application Support', 'frontwork', 'storage')
  }
  const xdgConfig = process.env.XDG_CONFIG_HOME ?? join(homedir(), '.config')
  return join(xdgConfig, 'frontwork', 'storage')
}

const server = new OrtheseDesignMcpServer(
  resolveDefaultStorageDir(),
  process.env.ORTHESE_DESIGN_WORKSPACE_DIR
)
const rl = createInterface({ input: process.stdin, crlfDelay: Infinity })
let requestQueue = Promise.resolve()

rl.on('line', (line) => {
  const trimmed = line.trim()
  if (!trimmed) return
  requestQueue = requestQueue.then(async () => {
    let parsed: unknown
    try {
      parsed = JSON.parse(trimmed)
    } catch (error) {
      const parseError = {
        jsonrpc: '2.0',
        id: null,
        error: {
          code: -32700,
          message: error instanceof Error ? error.message : 'Parse error'
        }
      }
      process.stdout.write(`${JSON.stringify(parseError)}\n`)
      return
    }

    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      const invalidRequest = {
        jsonrpc: '2.0',
        id: null,
        error: {
          code: -32600,
          message: 'Invalid Request'
        }
      }
      process.stdout.write(`${JSON.stringify(invalidRequest)}\n`)
      return
    }

    const request = parsed as JsonRpcRequest
    const response = await server.handleRequest(request)
    if (response) {
      process.stdout.write(`${JSON.stringify(response)}\n`)
    }
  }).catch(() => undefined)
})

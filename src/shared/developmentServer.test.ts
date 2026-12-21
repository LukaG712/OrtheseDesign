// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { findLoopbackServerUrl, hasDevelopmentScript, normalizeDevelopmentCommand } from './developmentServer'

describe('development server helpers', () => {
  it('accepts a non-empty package dev script and rejects missing scripts', () => {
    expect(hasDevelopmentScript({ scripts: { dev: 'vite --host 127.0.0.1' } })).toBe(true)
    expect(hasDevelopmentScript({ scripts: { start: 'vite' } })).toBe(false)
    expect(hasDevelopmentScript({ scripts: { dev: '  ' } })).toBe(false)
    expect(hasDevelopmentScript(null)).toBe(false)
  })

  it('normalizes a single-line custom server command and rejects invalid input', () => {
    expect(normalizeDevelopmentCommand('  pnpm run dev -- --host 127.0.0.1  ')).toBe('pnpm run dev -- --host 127.0.0.1')
    expect(normalizeDevelopmentCommand('')).toBeUndefined()
    expect(normalizeDevelopmentCommand('npm run dev\nwhoami')).toBeUndefined()
    expect(normalizeDevelopmentCommand('x'.repeat(1001))).toBeUndefined()
    expect(normalizeDevelopmentCommand(null)).toBeUndefined()
  })

  it('detects only loopback preview addresses from server output', () => {
    expect(findLoopbackServerUrl('Local: http://localhost:5173/')).toBe('http://localhost:5173/')
    expect(findLoopbackServerUrl('ready at https://127.0.0.1:3000/app.')).toBe('https://127.0.0.1:3000/app')
    expect(findLoopbackServerUrl('\u001b]8;;https://evil.com\u0007http://localhost:4173/\u001b]8;;\u0007')).toBe('http://localhost:4173/')
    expect(findLoopbackServerUrl('http://localhost.evil.com:5173/')).toBeUndefined()
    expect(findLoopbackServerUrl('Network: http://192.168.1.5:5173/')).toBeUndefined()
  })
})
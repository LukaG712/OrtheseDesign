import { describe, expect, it } from 'vitest'
import { isSafeCanvasCodeReferencePath } from './schema'

describe('project-relative code reference paths', () => {
  it('accepts relative paths with portable separators', () => {
    expect(isSafeCanvasCodeReferencePath('src/components/Hero.tsx')).toBe(true)
    expect(isSafeCanvasCodeReferencePath('src\\components\\Hero.tsx')).toBe(true)
  })

  it('rejects absolute paths, traversal, control characters, and oversized paths', () => {
    expect(isSafeCanvasCodeReferencePath('/etc/passwd')).toBe(false)
    expect(isSafeCanvasCodeReferencePath('C:\\work\\Hero.tsx')).toBe(false)
    expect(isSafeCanvasCodeReferencePath('src/../secrets.txt')).toBe(false)
    expect(isSafeCanvasCodeReferencePath('src\\..\\secrets.txt')).toBe(false)
    expect(isSafeCanvasCodeReferencePath('src/\0file.ts')).toBe(false)
    expect(isSafeCanvasCodeReferencePath('a'.repeat(301))).toBe(false)
  })
})
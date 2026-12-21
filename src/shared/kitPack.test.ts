import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { buildKitPackFromLibrary, normalizeKitPack } from './kitPack'

describe('kitPack', () => {
  it('normalizes a valid .frontwork-kit.json pack', () => {
    const pack = normalizeKitPack({
      format: 'frontwork-kit-v1',
      id: 'obsidian-saas',
      name: 'Obsidian SaaS',
      description: 'Dark pro SaaS kit',
      version: '1.0.0',
      category: 'SaaS',
      components: [
        { name: 'Primary CTA', type: 'button', text: 'Deploy', width: 160, height: 42, color: '#fff', background: '#3b82f6' }
      ],
      tokens: [
        { name: 'Accent Blue', value: '#3b82f6' }
      ]
    })
    expect(pack.id).toBe('obsidian-saas')
    expect(pack.components).toHaveLength(1)
    expect(pack.components[0].type).toBe('button')
    expect(pack.tokens).toHaveLength(1)
  })

  it('rejects empty or invalid packs', () => {
    expect(() => normalizeKitPack(null)).toThrow(/JSON object/)
    expect(() => normalizeKitPack({ name: 'Empty', components: [], tokens: [] })).toThrow(/at least one/)
  })

  it('updates legacy Frontwork Studio display labels while preserving kit identifiers', () => {
    const pack = normalizeKitPack({
      format: 'frontwork-kit-v1',
      id: 'frontwork-studio',
      name: 'Frontwork Studio Kit',
      description: "Frontwork's official kit.",
      author: 'Frontwork',
      category: 'Frontwork Studio',
      components: [{ name: 'Card', type: 'rectangle', category: 'Frontwork Studio · Base' }],
      tokens: []
    })

    expect(pack.id).toBe('frontwork-studio')
    expect(pack.format).toBe('frontwork-kit-v1')
    expect(pack.name).toBe('Orthese Design Studio Kit')
    expect(pack.description).toBe("Orthese Design's official kit.")
    expect(pack.author).toBe('Orthese Design')
    expect(pack.category).toBe('Orthese Design Studio')
    expect(pack.components[0].category).toBe('Orthese Design Studio · Base')
  })

  it('round-trips a local library into a portable kit pack', () => {
    const exported = buildKitPackFromLibrary(
      'My Custom Kit',
      [{ id: 'c1', name: 'Card', type: 'rectangle', text: '', width: 300, height: 180, color: '#fff', background: '#16161a' }],
      [{ id: 't1', name: 'Ink', value: '#111114' }]
    )
    const parsed = normalizeKitPack(JSON.parse(JSON.stringify(exported)))
    expect(parsed.name).toBe('My Custom Kit')
    expect(parsed.components[0].name).toBe('Card')
    expect(parsed.tokens[0].value).toBe('#111114')
  })

  it('preserves pageTemplates, normalizes 6-digit hex tokens, sanitizes ids, and accepts 800/900 weights', () => {
    const pack = normalizeKitPack({
      id: '../Evil Kit!!',
      name: 'Extended Kit',
      accent: '#abc',
      components: [{ name: 'Display', type: 'text', text: 'Hero', fontWeight: '900' }],
      tokens: [{ name: 'Bad', value: 'red' }, { name: 'Short', value: '#0f8' }],
      pageTemplates: [{
        id: 'hero-1',
        name: 'Hero',
        description: 'Landing',
        category: 'Marketing',
        width: 900,
        height: 600,
        background: '#111',
        elements: [{ type: 'text', name: 'H1', x: 20, y: 20, width: 200, height: 40, text: 'Hi', color: '#fff', background: 'transparent', fontWeight: '800' }]
      }]
    })
    expect(pack.id).toBe('evil-kit')
    expect(pack.accent).toBe('#aabbcc')
    expect(pack.components[0].fontWeight).toBe('900')
    expect(pack.tokens.map((t) => t.value)).toEqual(['#3b82f6', '#00ff88'])
    expect(pack.pageTemplates).toHaveLength(1)
    expect(pack.pageTemplates?.[0].background).toBe('#111111')
  })

  it('validates every published kit pack in kits/', () => {
    const kitsDir = join(process.cwd(), 'kits')
    const files = readdirSync(kitsDir).filter((f) => f.endsWith('.frontwork-kit.json'))
    expect(files).toContain('frontwork-studio.frontwork-kit.json')
    for (const file of files) {
      const raw = JSON.parse(readFileSync(join(kitsDir, file), 'utf-8'))
      const pack = normalizeKitPack(raw)
      expect(pack.components.length).toBeGreaterThan(0)
      if (file === 'frontwork-studio.frontwork-kit.json') {
        expect(pack.components.length).toBeGreaterThanOrEqual(90)
        expect(pack.tokens.length).toBeGreaterThanOrEqual(16)
      }
    }
  })
})

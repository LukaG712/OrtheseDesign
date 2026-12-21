import { describe, expect, it } from 'vitest'
import { exportW3cDesignTokens, parseW3cDesignTokens } from './designTokensCodec'

describe('W3C Design Tokens codec', () => {
  it('round-trips Orthese Design color, spacing, and radius tokens through DTCG JSON', () => {
    const json = exportW3cDesignTokens(
      [{ id: 'c1', name: 'Brand Violet', value: '#6f5be8' }],
      [{ id: 's1', name: 'Space MD', value: 16 }],
      [{ id: 'r1', name: 'Radius LG', value: 12 }]
    )

    const imported = parseW3cDesignTokens(json)
    expect(imported.ok).toBe(true)
    if (!imported.ok) return
    expect(imported.tokens.colorTokens[0]).toMatchObject({ value: '#6f5be8' })
    expect(imported.tokens.spacingTokens[0]).toMatchObject({ value: 16 })
    expect(imported.tokens.radiusTokens[0]).toMatchObject({ value: 12 })
  })

  it('imports nested token groups with inherited $type and rem dimensions', () => {
    const sample = JSON.stringify({
      brand: {
        $type: 'color',
        primary: { $value: '#abc' }
      },
      layout: {
        $type: 'dimension',
        gap: { $value: '1.5rem' },
        cardRadius: { $value: '10px' }
      }
    })

    const imported = parseW3cDesignTokens(sample)
    expect(imported.ok).toBe(true)
    if (!imported.ok) return
    expect(imported.tokens.colorTokens[0]).toMatchObject({ name: 'brand / primary', value: '#aabbcc' })
    expect(imported.tokens.spacingTokens[0]).toMatchObject({ name: 'layout / gap', value: 24 })
    expect(imported.tokens.radiusTokens[0]).toMatchObject({ name: 'layout / cardRadius', value: 10 })
  })

  it('disambiguates colliding kebab keys, excludes unrelated dimensions from spacing, and generates unique import IDs', () => {
    const json = exportW3cDesignTokens([
      { id: '1', name: 'Brand / Primary', value: '#111111' },
      { id: '2', name: 'Brand Primary', value: '#222222' }
    ])
    const exported = JSON.parse(json) as { color: Record<string, { $value: string }> }
    expect(Object.keys(exported.color)).toEqual(['brand-primary', 'brand-primary-2'])

    const mixedDims = JSON.stringify({
      typography: { $type: 'dimension', fontSize: { $value: '18px' }, lineHeight: { $value: '28px' } },
      layout: { $type: 'dimension', paddingMd: { $value: '16px' }, cardRadius: { $value: '8px' } }
    })
    const first = parseW3cDesignTokens(mixedDims)
    const second = parseW3cDesignTokens(mixedDims)
    expect(first.ok && second.ok).toBe(true)
    if (!first.ok || !second.ok) return
    expect(first.tokens.spacingTokens).toHaveLength(1)
    expect(first.tokens.spacingTokens[0]).toMatchObject({ name: 'layout / paddingMd', value: 16 })
    expect(first.tokens.radiusTokens[0]).toMatchObject({ name: 'layout / cardRadius', value: 8 })
    expect(first.tokens.spacingTokens[0].id).not.toBe(second.tokens.spacingTokens[0].id)
  })

  it('rejects malformed or empty token files safely', () => {
    expect(parseW3cDesignTokens('{bad json').ok).toBe(false)
    expect(parseW3cDesignTokens('{}').ok).toBe(false)
  })
})

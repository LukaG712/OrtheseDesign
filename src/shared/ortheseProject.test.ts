import { describe, expect, it } from 'vitest'
import { createDefaultDocument } from './schema'
import { createCanvasFromOrtheseProject, createDesignProjectBundle } from './ortheseProject'

const exportedAt = '2026-01-01T10:10:00.000Z'

describe('portable Orthese project packages', () => {
  it('round-trips an editable Design canvas through a versioned package', () => {
    const document = createDefaultDocument('Project handoff')
    document.pages[0].frames[0].name = 'Landing page'
    const bundle = createDesignProjectBundle(document, exportedAt)

    expect(bundle).toMatchObject({ format: 'orthese-project', version: 1, name: 'Project handoff' })
    const imported = createCanvasFromOrtheseProject(bundle)
    expect(imported.name).toBe('Project handoff')
    expect(imported.document.pages[0].frames[0].name).toBe('Landing page')
  })

  it('exports and restores workspace color, spacing, and radius token collections', () => {
    const document = createDefaultDocument('Tokenized canvas')
    const tokenSet = {
      colorTokens: [{ id: 'brand', name: 'Brand', value: '#6655dd' }],
      spacingTokens: [{ id: 'space-md', name: 'Space MD', value: 16 }],
      radiusTokens: [{ id: 'radius-md', name: 'Radius MD', value: 8 }]
    }
    const bundle = createDesignProjectBundle(document, exportedAt, tokenSet)
    expect(bundle.artifacts.map(artifact => artifact.kind)).toEqual(['design-canvas', 'design-tokens'])
    expect(createCanvasFromOrtheseProject(bundle).designTokens).toEqual(tokenSet)
  })

  it('rejects duplicate or malformed token collections', () => {
    const document = createDefaultDocument('Tokenized canvas')
    const validColor = { id: 'brand', name: 'Brand', value: '#6655dd' }
    const bundle = createDesignProjectBundle(document, exportedAt, {
      colorTokens: [validColor, { ...validColor, name: 'Duplicate ID' }],
      spacingTokens: [],
      radiusTokens: []
    })
    expect(() => createCanvasFromOrtheseProject(bundle)).toThrow(/duplicate Design token identifiers/)
  })

  it('imports multiple Library references with provenance as separate editable pages', () => {
    const imported = createCanvasFromOrtheseProject({
      format: 'orthese-project',
      version: 1,
      name: 'Brand resources',
      exportedAt,
      artifacts: [
        {
          id: 'shadcn-ui',
          kind: 'library-resource',
          name: 'shadcn/ui',
          source: { application: 'library', id: 'shadcn-ui', url: 'https://ui.shadcn.com/' },
          provenance: {
            publisher: 'shadcn',
            licenseLabel: 'MIT',
            licenseUrl: 'https://github.com/shadcn-ui/ui/blob/main/LICENSE.md',
            checkedOn: '2026-01-01',
            upstreamVersion: null
          },
          data: {
            description: 'Editable React components.',
            category: 'Component Systems',
            compatibility: ['React'],
            tags: ['accessible']
          }
        },
        {
          id: 'radix-ui',
          kind: 'library-resource',
          name: 'Radix UI',
          source: { application: 'library', id: 'radix-ui', url: 'https://www.radix-ui.com/' },
          provenance: { publisher: 'WorkOS', licenseLabel: 'MIT', checkedOn: '2026-01-01' },
          data: { description: 'Accessible primitives.', category: 'Headless Primitives', compatibility: [], tags: [] }
        }
      ]
    })

    expect(imported.document.pages).toHaveLength(2)
    expect(imported.document.pages[0].elements[0].text).toContain('License: MIT')
    expect(imported.document.pages[0].elements[0].text).toContain('Upstream version: Not tracked by the catalog')
    expect(imported.document.pages[0].frames[0].handoffNote).toContain('Imported from Orthese Library')
    expect(imported.document.pages[1].frames[0].id).not.toBe(imported.document.pages[0].frames[0].id)
  })

  it('keeps prototype links valid across imported pages after namespacing', () => {
    const document = createDefaultDocument('Multi-page design')
    const firstPage = document.pages[0]
    const secondPage = {
      ...firstPage,
      id: 'page-2',
      name: 'Checkout',
      frames: [{ ...firstPage.frames[0], id: 'frame-2', name: 'Checkout' }],
      elements: [{
        id: 'button-2', frameId: 'frame-2', type: 'button' as const, name: 'Back to landing',
        x: 0, y: 0, width: 120, height: 40, text: 'Back', color: '#ffffff', background: '#000000',
        linkFrameId: firstPage.frames[0].id
      }]
    }
    document.pages = [firstPage, secondPage]
    const imported = createCanvasFromOrtheseProject(createDesignProjectBundle(document, exportedAt))
    const targetFrameId = imported.document.pages[0].frames[0].id
    expect(imported.document.pages[1].elements[0].linkFrameId).toBe(targetFrameId)
  })

  it('imports a version-1 Research capture package through the established handoff validator', () => {
    const imported = createCanvasFromOrtheseProject({
      format: 'orthese-project',
      version: 1,
      name: 'Research notes',
      exportedAt,
      artifacts: [{
        id: 'capture-1',
        kind: 'research-capture',
        name: 'Example page',
        source: { application: 'research', id: 'capture-1', url: 'https://example.com/design' },
        data: {
          url: 'https://example.com/design',
          title: 'Example page',
          description: 'A page worth studying.',
          capturedAt: '2026-01-01T10:00:00.000Z',
          savedAt: '2026-01-01T10:05:00.000Z',
          collection: 'Landing pages',
          sections: [{ id: 'hero', heading: 'Hero', text: 'Strong hierarchy.' }],
          notes: 'Study spacing.',
          tags: ['layout'],
          snapshotDataUrl: 'data:image/png;base64,AA=='
        }
      }]
    })

    expect(imported.document.pages[0].elements.some(element => element.type === 'image')).toBe(true)
    expect(imported.document.pages[0].elements.map(element => element.text).join('\n')).toContain('https://example.com/design')
  })

  it('rejects unsupported, unsafe, and oversized packages', () => {
    const base = {
      format: 'orthese-project',
      version: 1,
      name: 'Invalid package',
      exportedAt,
      artifacts: [{
        id: 'resource',
        kind: 'library-resource',
        name: 'Resource',
        source: { application: 'library', url: 'https://example.com/' },
        data: { description: 'Resource', category: 'Reference', tags: [], compatibility: [] }
      }]
    }
    expect(() => createCanvasFromOrtheseProject({ ...base, version: 2 })).toThrow(/supported/)
    expect(() => createCanvasFromOrtheseProject({ ...base, exportedAt: '2026-99-99' })).toThrow(/export date/)
    expect(() => createCanvasFromOrtheseProject({ ...base, artifacts: [{ ...base.artifacts[0], source: { application: 'library', url: 'javascript:alert(1)' } }] })).toThrow(/HTTP or HTTPS/)
    expect(() => createCanvasFromOrtheseProject({ ...base, artifacts: [{ ...base.artifacts[0], data: { description: 'Resource', category: 'Reference', tags: 'not-an-array' } }] })).toThrow(/resource tags/)
    expect(() => createCanvasFromOrtheseProject({ ...base, artifacts: new Array(101).fill(base.artifacts[0]) })).toThrow(/artifact list/)
  })
})
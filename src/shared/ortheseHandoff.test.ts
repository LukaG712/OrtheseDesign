import { describe, expect, it } from 'vitest'
import { createCanvasFromResearchHandoff } from './ortheseHandoff'

const handoff = {
  format: 'orthese-handoff',
  version: 1,
  kind: 'research-capture',
  exportedAt: '2026-01-01T10:10:00.000Z',
  data: {
    url: 'https://example.com/design',
    title: 'Example design page',
    description: 'A page worth studying.',
    capturedAt: '2026-01-01T10:00:00.000Z',
    savedAt: '2026-01-01T10:05:00.000Z',
    collection: 'Landing pages',
    sections: [{ id: 'hero', heading: 'Hero', text: 'A clear headline and call to action.' }],
    notes: 'Study the spacing.',
    tags: ['layout', 'typography'],
    snapshotDataUrl: 'data:image/png;base64,AA=='
  }
}

describe('Orthese Research handoff import', () => {
  it('creates an editable Design canvas with the snapshot, source, notes, sections, and tags', () => {
    const imported = createCanvasFromResearchHandoff(handoff)
    const page = imported.document.pages[0]
    const image = page.elements.find(element => element.type === 'image')
    const text = page.elements.filter(element => element.type === 'text').map(element => element.text).join('\n')

    expect(imported.name).toBe('Research - Example design page')
    expect(page.frames.map(frame => frame.name)).toEqual(['Page snapshot', 'Research notes'])
    expect(image?.imageUrl).toBe(handoff.data.snapshotDataUrl)
    expect(text).toContain(handoff.data.url)
    expect(text).toContain(handoff.data.notes)
    expect(text).toContain('Hero')
    expect(text).toContain('layout · typography')
  })

  it('rejects unsupported, unsafe, and malformed handoffs', () => {
    expect(() => createCanvasFromResearchHandoff({ ...handoff, version: 2 })).toThrow(/supported/)
    expect(() => createCanvasFromResearchHandoff({ ...handoff, exportedAt: 'not-a-date' })).toThrow(/invalid export date/)
    expect(() => createCanvasFromResearchHandoff({ ...handoff, data: { ...handoff.data, url: 'javascript:alert(1)' } })).toThrow(/HTTP or HTTPS/)
    expect(() => createCanvasFromResearchHandoff({ ...handoff, data: { ...handoff.data, snapshotDataUrl: 'data:text/html;base64,AA==' } })).toThrow(/snapshot is invalid/)
    expect(() => createCanvasFromResearchHandoff({ ...handoff, data: { ...handoff.data, sections: 'not an array' } })).toThrow(/section list/)
    expect(() => createCanvasFromResearchHandoff({ ...handoff, data: { ...handoff.data, sections: new Array(31).fill(null) } })).toThrow(/section list/)
  })
})
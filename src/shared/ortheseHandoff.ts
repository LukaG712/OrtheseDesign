import { createDefaultPage, type CanvasDocument, type CanvasElement, type CanvasFrame } from './schema'

export const MAX_PROJECT_IMPORT_FILE_BYTES = 25 * 1024 * 1024
const MAX_SNAPSHOT_DATA_URL_LENGTH = 22 * 1024 * 1024

type ResearchSection = { id: string; heading: string; text: string }

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function boundedString(value: unknown, label: string, maxLength: number, required = false): string {
  if (typeof value !== 'string' || value.length > maxLength || (required && !value.trim())) {
    throw new Error(`The Orthese handoff contains an invalid ${label}.`)
  }
  return value
}

function validateSection(value: unknown): ResearchSection {
  if (!isRecord(value)) throw new Error('The Orthese handoff contains an invalid section.')
  return {
    id: boundedString(value.id, 'section identifier', 120, true),
    heading: boundedString(value.heading, 'section heading', 240),
    text: boundedString(value.text, 'section text', 4000)
  }
}

function estimateTextHeight(text: string, fontSize: number): number {
  const charactersPerLine = Math.max(24, Math.floor(512 / (fontSize * 0.58)))
  const lineCount = text.split('\n').reduce((total, line) => total + Math.max(1, Math.ceil(line.length / charactersPerLine)), 0)
  return Math.max(Math.ceil(fontSize * 1.6), Math.ceil(lineCount * fontSize * 1.5))
}

export function createCanvasFromResearchHandoff(value: unknown): { name: string; document: CanvasDocument } {
  if (!isRecord(value) || value.format !== 'orthese-handoff' || value.version !== 1 || value.kind !== 'research-capture' || !isRecord(value.data)) {
    throw new Error('This is not a supported Orthese Research handoff.')
  }
  const exportedAt = boundedString(value.exportedAt, 'export date', 40, true)
  if (!Number.isFinite(Date.parse(exportedAt))) throw new Error('The Orthese handoff contains an invalid export date.')

  const data = value.data
  const title = boundedString(data.title, 'page title', 240, true).trim()
  const description = boundedString(data.description, 'page description', 500)
  const url = boundedString(data.url, 'source URL', 2048, true)
  let parsedUrl: URL
  try {
    parsedUrl = new URL(url)
  } catch {
    throw new Error('The Orthese handoff contains an invalid source URL.')
  }
  if (!['http:', 'https:'].includes(parsedUrl.protocol) || parsedUrl.username || parsedUrl.password) {
    throw new Error('The Orthese handoff source must be a public HTTP or HTTPS URL.')
  }

  const capturedAt = boundedString(data.capturedAt, 'capture date', 40, true)
  const savedAt = boundedString(data.savedAt, 'saved date', 40, true)
  if (!Number.isFinite(Date.parse(capturedAt)) || !Number.isFinite(Date.parse(savedAt))) {
    throw new Error('The Orthese handoff contains an invalid date.')
  }
  const collection = boundedString(data.collection, 'collection name', 80)
  const notes = boundedString(data.notes, 'research notes', 4000)
  const sections = Array.isArray(data.sections) ? data.sections.map(validateSection) : null
  if (!sections || sections.length > 30) throw new Error('The Orthese handoff contains an invalid section list.')
  const tags = Array.isArray(data.tags) ? data.tags : null
  if (!tags || tags.length > 20 || tags.some(tag => typeof tag !== 'string' || tag.length > 32)) {
    throw new Error('The Orthese handoff contains invalid tags.')
  }
  const snapshotDataUrl = boundedString(data.snapshotDataUrl, 'page snapshot', MAX_SNAPSHOT_DATA_URL_LENGTH, true)
  if (!/^data:image\/png;base64,[A-Za-z0-9+/]*={0,2}$/.test(snapshotDataUrl) || snapshotDataUrl.length <= 'data:image/png;base64,'.length) {
    throw new Error('The Orthese handoff page snapshot is invalid or too large.')
  }

  const name = `Research — ${title}`.slice(0, 120)
  const page = createDefaultPage('research-reference', 'Research reference')
  const snapshotFrameId = 'research-snapshot-frame'
  const notesFrameId = 'research-notes-frame'
  const snapshotFrame: CanvasFrame = {
    id: snapshotFrameId,
    name: 'Page snapshot',
    x: 80,
    y: 80,
    width: 900,
    height: 660,
    background: '#ffffff'
  }
  const snapshotElement: CanvasElement = {
    id: 'research-snapshot-image',
    frameId: snapshotFrameId,
    type: 'image',
    name: `Page snapshot — ${title}`,
    x: 20,
    y: 20,
    width: 860,
    height: 580,
    text: '',
    color: '#292735',
    background: '#f0eef7',
    imageUrl: snapshotDataUrl,
    imageFit: 'contain',
    opacity: 1,
    visible: true,
    locked: false
  }

  const noteElements: CanvasElement[] = []
  let nextY = 24
  const addNote = (elementName: string, text: string, fontSize: number, fontWeight: '400' | '500' | '600' | '700' = '400') => {
    if (!text.trim()) return
    const height = estimateTextHeight(text, fontSize)
    noteElements.push({
      id: `research-note-${noteElements.length + 1}`,
      frameId: notesFrameId,
      type: 'text',
      name: elementName,
      x: 24,
      y: nextY,
      width: 512,
      height,
      text,
      color: '#292735',
      background: 'transparent',
      fontSize,
      fontWeight,
      opacity: 1,
      visible: true,
      locked: false
    })
    nextY += height + 16
  }

  addNote('Research title', title, 24, '700')
  addNote('Source details', `Source: ${url}\nCaptured: ${capturedAt}\nCollection: ${collection}`, 11, '500')
  addNote('Page description', description, 13)
  addNote('Research notes', notes ? `My notes\n${notes}` : '', 13)
  sections.forEach(section => {
    addNote(`Section: ${section.heading}`, section.heading, 14, '600')
    addNote(`Section excerpt: ${section.heading}`, section.text, 12)
  })
  addNote('Research tags', tags.length ? `Tags: ${tags.join(' · ')}` : '', 11, '500')

  const notesFrame: CanvasFrame = {
    id: notesFrameId,
    name: 'Research notes',
    x: 1040,
    y: 80,
    width: 560,
    height: Math.max(660, nextY + 24),
    background: '#f7f5ef'
  }
  page.frames = [snapshotFrame, notesFrame]
  page.elements = [snapshotElement, ...noteElements]

  return {
    name,
    document: { version: 2, title: name, activePageId: page.id, pages: [page] }
  }
}
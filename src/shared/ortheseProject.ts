import { createCanvasFromResearchHandoff } from './ortheseHandoff'
import {
  createDefaultPage,
  isColorToken,
  isFrame,
  isScaleToken,
  normalizeCanvasDocument,
  type CanvasDocument,
  type CanvasElement,
  type CanvasPage,
  type ColorToken,
  type ScaleToken
} from './schema'

export type OrtheseProjectArtifactKind = 'design-canvas' | 'design-tokens' | 'research-capture' | 'library-resource'

export type OrtheseDesignTokenSet = {
  colorTokens: ColorToken[]
  spacingTokens: ScaleToken[]
  radiusTokens: ScaleToken[]
}

export type OrtheseProjectArtifact = {
  id: string
  kind: OrtheseProjectArtifactKind
  name: string
  source: {
    application: 'design' | 'research' | 'library'
    id?: string
    url?: string
  }
  provenance?: {
    publisher?: string
    licenseLabel?: string
    licenseUrl?: string
    licenseNote?: string
    checkedOn?: string
    upstreamVersion?: string | null
  }
  data: unknown
}

export type OrtheseProjectBundle = {
  format: 'orthese-project'
  version: 1
  name: string
  exportedAt: string
  artifacts: OrtheseProjectArtifact[]
}

export const MAX_ORTHESE_PROJECT_ARTIFACTS = 100

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function boundedString(value: unknown, label: string, maximum: number, required = false): string {
  if (typeof value !== 'string' || value.length > maximum || (required && !value.trim())) {
    throw new Error(`The Orthese project contains an invalid ${label}.`)
  }
  return value.trim()
}

function isValidUtcTimestamp(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value) &&
    Number.isFinite(Date.parse(value)) && new Date(value).toISOString() === value
}

function safeSourceUrl(value: unknown, label: string): string | undefined {
  if (value === undefined || value === null || value === '') return undefined
  const raw = boundedString(value, label, 2048, true)
  let url: URL
  try {
    url = new URL(raw)
  } catch {
    throw new Error(`The Orthese project contains an invalid ${label}.`)
  }
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) {
    throw new Error(`The Orthese project ${label} must use credential-free HTTP or HTTPS.`)
  }
  return url.href
}

function validateArtifact(value: unknown): OrtheseProjectArtifact {
  if (!isRecord(value) || !isRecord(value.source)) throw new Error('The Orthese project contains an invalid artifact.')
  if (!['design-canvas', 'design-tokens', 'research-capture', 'library-resource'].includes(String(value.kind))) {
    throw new Error('The Orthese project contains an unsupported artifact type.')
  }
  const source = value.source
  if (!['design', 'research', 'library'].includes(String(source.application))) {
    throw new Error('The Orthese project contains an unsupported source application.')
  }
  const kind = value.kind as OrtheseProjectArtifactKind
  const expectedApplication = kind === 'design-canvas' || kind === 'design-tokens' ? 'design' : kind === 'research-capture' ? 'research' : 'library'
  if (source.application !== expectedApplication) throw new Error('The Orthese project artifact and source application do not match.')

  const provenance = value.provenance
  if (provenance !== undefined && !isRecord(provenance)) throw new Error('The Orthese project contains invalid provenance data.')
  const checkedOn = provenance && provenance.checkedOn !== undefined
    ? boundedString(provenance.checkedOn, 'provenance review date', 10)
    : undefined
  if (checkedOn && (!/^\d{4}-\d{2}-\d{2}$/.test(checkedOn) || !Number.isFinite(Date.parse(`${checkedOn}T00:00:00.000Z`)) || new Date(`${checkedOn}T00:00:00.000Z`).toISOString().slice(0, 10) !== checkedOn)) {
    throw new Error('The Orthese project contains an invalid provenance review date.')
  }
  const upstreamVersion = provenance?.upstreamVersion
  if (upstreamVersion !== undefined && upstreamVersion !== null && (typeof upstreamVersion !== 'string' || upstreamVersion.length > 120)) {
    throw new Error('The Orthese project contains an invalid upstream version.')
  }

  return {
    id: boundedString(value.id, 'artifact identifier', 120, true),
    kind,
    name: boundedString(value.name, 'artifact name', 240, true),
    source: {
      application: expectedApplication,
      ...(source.id === undefined ? {} : { id: boundedString(source.id, 'source identifier', 120) }),
      ...(source.url === undefined ? {} : { url: safeSourceUrl(source.url, 'source URL') })
    },
    ...(provenance ? {
      provenance: {
        ...(provenance.publisher === undefined ? {} : { publisher: boundedString(provenance.publisher, 'publisher', 160) }),
        ...(provenance.licenseLabel === undefined ? {} : { licenseLabel: boundedString(provenance.licenseLabel, 'license label', 160) }),
        ...(provenance.licenseUrl === undefined ? {} : { licenseUrl: safeSourceUrl(provenance.licenseUrl, 'license URL') }),
        ...(provenance.licenseNote === undefined ? {} : { licenseNote: boundedString(provenance.licenseNote, 'license note', 1000) }),
        ...(checkedOn === undefined ? {} : { checkedOn }),
        ...(upstreamVersion === undefined ? {} : { upstreamVersion: upstreamVersion as string | null })
      }
    } : {}),
    data: value.data
  }
}

function namespacePage(page: CanvasPage, artifactIndex: number, pageIndex: number, frameIdMap?: Map<string, string>): CanvasPage {
  const prefix = `artifact-${artifactIndex + 1}-page-${pageIndex + 1}`
  const frameIds = frameIdMap ?? new Map(page.frames.map((frame, index) => [frame.id, `${prefix}-frame-${index + 1}`]))
  const groupIds = new Map<string, string>()
  for (const element of page.elements) {
    if (element.groupId && !groupIds.has(element.groupId)) groupIds.set(element.groupId, `${prefix}-group-${groupIds.size + 1}`)
  }
  return {
    ...page,
    id: prefix,
    frames: page.frames.map((frame, index) => ({
      ...frame,
      id: frameIds.get(frame.id) ?? `${prefix}-frame-${index + 1}`
    })),
    elements: page.elements.map((element, index) => ({
      ...element,
      id: `${prefix}-element-${index + 1}`,
      frameId: frameIds.get(element.frameId) ?? `${prefix}-frame-1`,
      ...(element.groupId ? { groupId: groupIds.get(element.groupId) } : {}),
      ...(element.linkFrameId ? { linkFrameId: frameIds.get(element.linkFrameId) ?? element.linkFrameId } : {})
    })),
    comments: page.comments?.map((comment, index) => ({
      ...comment,
      id: `${prefix}-comment-${index + 1}`,
      frameId: frameIds.get(comment.frameId) ?? `${prefix}-frame-1`
    }))
  }
}

function libraryResourcePage(artifact: OrtheseProjectArtifact, index: number): CanvasPage {
  if (!isRecord(artifact.data)) throw new Error('The Orthese project contains invalid Library resource data.')
  const data = artifact.data
  const description = boundedString(data.description, 'resource description', 2000)
  const category = boundedString(data.category, 'resource category', 120)
  const tags = data.tags === undefined ? [] : Array.isArray(data.tags) && data.tags.length <= 30
    ? data.tags.map(tag => boundedString(tag, 'resource tag', 64))
    : (() => { throw new Error('The Orthese project contains invalid resource tags.') })()
  const compatibility = data.compatibility === undefined ? [] : Array.isArray(data.compatibility) && data.compatibility.length <= 30
    ? data.compatibility.map(item => boundedString(item, 'compatibility note', 160))
    : (() => { throw new Error('The Orthese project contains invalid compatibility notes.') })()
  const source = artifact.source
  const provenance = artifact.provenance ?? {}
  const fields = [
    `Publisher: ${provenance.publisher || 'Not specified'}`,
    `Category: ${category || 'Not specified'}`,
    description,
    `Website: ${source.url || 'Not provided'}`,
    `License: ${provenance.licenseLabel || 'Not specified'}`,
    ...(provenance.licenseUrl ? [`License details: ${provenance.licenseUrl}`] : []),
    ...(provenance.checkedOn ? [`Source reviewed: ${provenance.checkedOn}`] : []),
    `Upstream version: ${provenance.upstreamVersion || 'Not tracked by the catalog'}`,
    ...(compatibility.length ? [`Compatibility: ${compatibility.join(', ')}`] : []),
    ...(tags.length ? [`Tags: ${tags.join(', ')}`] : []),
    ...(provenance.licenseNote ? [`Usage note: ${provenance.licenseNote}`] : [])
  ].filter(Boolean)
  const note = [
    `Imported from Orthese Library (${source.id ?? artifact.id}).`,
    source.url ? `Source: ${source.url}` : '',
    provenance.licenseLabel ? `License: ${provenance.licenseLabel}` : '',
    provenance.licenseUrl ? `License URL: ${provenance.licenseUrl}` : '',
    provenance.checkedOn ? `Reviewed: ${provenance.checkedOn}` : '',
    `Upstream version: ${provenance.upstreamVersion || 'not tracked'}`
  ].filter(Boolean).join('\n').slice(0, 500)
  const frameId = `library-resource-${index + 1}-frame`
  const element: CanvasElement = {
    id: `library-resource-${index + 1}-details`,
    frameId,
    type: 'text',
    name: `${artifact.name} source details`,
    x: 28,
    y: 28,
    width: 744,
    height: 480,
    text: fields.join('\n\n'),
    color: '#292735',
    background: 'transparent',
    fontSize: 15,
    fontWeight: '400',
    opacity: 1,
    visible: true,
    locked: false,
    handoffNote: note
  }
  const page = createDefaultPage(`library-resource-${index + 1}`, artifact.name)
  page.frames = [{
    id: frameId,
    name: artifact.name,
    x: 80,
    y: 80,
    width: 800,
    height: 560,
    background: '#f7f5ef',
    handoffNote: note
  }]
  page.elements = [element]
  return page
}

export function createDesignProjectBundle(
  document: CanvasDocument,
  exportedAt = new Date().toISOString(),
  designTokens?: OrtheseDesignTokenSet
): OrtheseProjectBundle {
  const tokenArtifacts = designTokens && (designTokens.colorTokens.length > 0 || designTokens.spacingTokens.length > 0 || designTokens.radiusTokens.length > 0)
    ? [{
        id: 'design-tokens',
        kind: 'design-tokens' as const,
        name: `${document.title} tokens`,
        source: { application: 'design' as const },
        data: designTokens
      }]
    : []
  return {
    format: 'orthese-project',
    version: 1,
    name: document.title,
    exportedAt,
    artifacts: [
      {
        id: 'design-canvas',
        kind: 'design-canvas',
        name: document.title,
        source: { application: 'design', id: document.activePageId },
        data: document
      },
      ...tokenArtifacts
    ]
  }
}

export function createCanvasFromOrtheseProject(value: unknown): { name: string; document: CanvasDocument; designTokens?: OrtheseDesignTokenSet } {
  if (!isRecord(value) || value.format !== 'orthese-project' || value.version !== 1) {
    throw new Error('This is not a supported Orthese project package.')
  }
  const name = boundedString(value.name, 'project name', 120, true)
  const exportedAt = boundedString(value.exportedAt, 'export date', 40, true)
  if (!isValidUtcTimestamp(exportedAt)) throw new Error('The Orthese project contains an invalid export date.')
  if (!Array.isArray(value.artifacts) || value.artifacts.length === 0 || value.artifacts.length > MAX_ORTHESE_PROJECT_ARTIFACTS) {
    throw new Error('The Orthese project contains an invalid artifact list.')
  }

  const artifacts = value.artifacts.map(validateArtifact)
  const pages: CanvasPage[] = []
  const designTokens: OrtheseDesignTokenSet = { colorTokens: [], spacingTokens: [], radiusTokens: [] }
  let hasDesignTokens = false
  for (const [index, artifact] of artifacts.entries()) {
    let document: CanvasDocument
    if (artifact.kind === 'design-tokens') {
      if (!isRecord(artifact.data)) throw new Error('The Orthese project contains invalid Design token data.')
      const { colorTokens, spacingTokens, radiusTokens } = artifact.data
      if (
        !Array.isArray(colorTokens) || colorTokens.length > 500 || !colorTokens.every(token => isColorToken(token) && token.id.trim().length > 0 && token.id.length <= 120 && token.name.trim().length > 0 && token.name.length <= 120) ||
        !Array.isArray(spacingTokens) || spacingTokens.length > 500 || !spacingTokens.every(token => isScaleToken(token) && token.id.trim().length > 0 && token.id.length <= 120 && token.name.trim().length > 0 && token.name.length <= 120 && token.value <= 10000) ||
        !Array.isArray(radiusTokens) || radiusTokens.length > 500 || !radiusTokens.every(token => isScaleToken(token) && token.id.trim().length > 0 && token.id.length <= 120 && token.name.trim().length > 0 && token.name.length <= 120 && token.value <= 10000)
      ) {
        throw new Error('The Orthese project contains invalid Design token data.')
      }
      if (
        new Set(colorTokens.map(token => token.id)).size !== colorTokens.length ||
        new Set(spacingTokens.map(token => token.id)).size !== spacingTokens.length ||
        new Set(radiusTokens.map(token => token.id)).size !== radiusTokens.length
      ) {
        throw new Error('The Orthese project contains duplicate Design token identifiers.')
      }
      designTokens.colorTokens.push(...colorTokens)
      designTokens.spacingTokens.push(...spacingTokens)
      designTokens.radiusTokens.push(...radiusTokens)
      hasDesignTokens = true
      continue
    } else if (artifact.kind === 'design-canvas') {
      if (!isRecord(artifact.data) || typeof artifact.data.title !== 'string') {
        throw new Error('The Orthese project contains invalid Design canvas data.')
      }
      const sourcePages = Array.isArray(artifact.data.pages) ? artifact.data.pages : null
      const hasPageWithFrame = sourcePages
        ? sourcePages.some(page => isRecord(page) && Array.isArray(page.frames) && page.frames.some(isFrame))
        : Array.isArray(artifact.data.frames) && artifact.data.frames.some(isFrame)
      if (!hasPageWithFrame) throw new Error('The Orthese project contains no valid Design frames.')
      document = normalizeCanvasDocument(artifact.data, artifact.name)
    } else if (artifact.kind === 'research-capture') {
      const imported = createCanvasFromResearchHandoff({
        format: 'orthese-handoff',
        version: 1,
        kind: 'research-capture',
        exportedAt,
        data: artifact.data
      })
      document = imported.document
    } else {
      pages.push(namespacePage(libraryResourcePage(artifact, index), index, 0))
      continue
    }
    const frameIds = new Map<string, string>()
    document.pages.forEach((page, pageIndex) => {
      page.frames.forEach((frame, frameIndex) => frameIds.set(frame.id, `artifact-${index + 1}-page-${pageIndex + 1}-frame-${frameIndex + 1}`))
    })
    pages.push(...document.pages.map((page, pageIndex) => namespacePage(page, index, pageIndex, frameIds)))
  }

  if (pages.length === 0) throw new Error('The Orthese project does not contain any supported pages.')
  const projectName = artifacts.length === 1 && artifacts[0].kind === 'design-canvas'
    ? normalizeCanvasDocument(artifacts[0].data, name).title
    : name
  return {
    name: projectName,
    document: {
      version: 2,
      title: projectName,
      activePageId: pages[0].id,
      pages
    },
    ...(hasDesignTokens ? { designTokens } : {})
  }
}
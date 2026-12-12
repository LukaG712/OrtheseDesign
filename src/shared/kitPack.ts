import type { AstryxPageTemplate } from './astryxCatalog'
import type { ColorToken, LibraryComponent } from './schema'

export type OrtheseDesignKitComponent = Omit<LibraryComponent, 'id'>
export type OrtheseDesignKitToken = Omit<ColorToken, 'id'>

export type OrtheseDesignKitPack = {
  format: 'frontwork-kit-v1'
  id: string
  name: string
  description: string
  author?: string
  version: string
  category: string
  accent?: string
  components: OrtheseDesignKitComponent[]
  tokens: OrtheseDesignKitToken[]
  pageTemplates?: AstryxPageTemplate[]
}

export type KitRegistryEntry = {
  id: string
  name: string
  description: string
  author?: string
  version: string
  category: string
  accent?: string
  componentCount: number
  tokenCount?: number
  url: string
}

const VALID_TYPES = new Set(['text', 'rectangle', 'button', 'image'])

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback
}

function asNumber(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback
}

function normalizeLegacyCategory(value: string): string {
  return value.startsWith('Frontwork Studio')
    ? `Orthese Design Studio${value.slice('Frontwork Studio'.length)}`
    : value
}

export function normalizeKitPack(raw: unknown): OrtheseDesignKitPack {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Invalid UI kit pack: expected a JSON object.')
  }
  const obj = raw as Record<string, unknown>
  const rawName = asString(obj.name).trim()
  const name = rawName === 'Frontwork Studio Kit' ? 'Orthese Design Studio Kit' : rawName
  if (!name) {
    throw new Error('Invalid UI kit pack: missing "name" field.')
  }
  const rawComponents = Array.isArray(obj.components) ? obj.components : []
  const rawTokens = Array.isArray(obj.tokens) ? obj.tokens : []
  if (rawComponents.length === 0 && rawTokens.length === 0) {
    throw new Error('Invalid UI kit pack: pack must include at least one component or color token.')
  }

  const category = normalizeLegacyCategory(asString(obj.category, name).trim() || name)
  const components: OrtheseDesignKitComponent[] = rawComponents
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item) => {
      const rawType = asString(item.type, 'rectangle')
      const type = (VALID_TYPES.has(rawType) ? rawType : 'rectangle') as LibraryComponent['type']
      return {
        name: asString(item.name, 'Component').trim() || 'Component',
        type,
        text: asString(item.text, ''),
        width: Math.max(24, Math.round(asNumber(item.width, 200))),
        height: Math.max(20, Math.round(asNumber(item.height, 48))),
        color: asString(item.color, '#ececf0'),
        background: asString(item.background, '#18181f'),
        fontSize: asNumber(item.fontSize, 15),
        fontWeight: ((['400', '500', '600', '700'].includes(String(item.fontWeight)) ? String(item.fontWeight) : '500') as LibraryComponent['fontWeight']),
        fontFamily: typeof item.fontFamily === 'string' && item.fontFamily.trim() ? item.fontFamily.trim() : undefined,
        borderRadius: asNumber(item.borderRadius, 10),
        category: normalizeLegacyCategory(asString(item.category, category)),
        imageUrl: typeof item.imageUrl === 'string' ? item.imageUrl : undefined,
        imageFit: item.imageFit === 'contain' || item.imageFit === 'cover' ? item.imageFit : undefined,
        astryxComponent: typeof item.astryxComponent === 'string' ? item.astryxComponent as LibraryComponent['astryxComponent'] : undefined,
        astryxVariant: typeof item.astryxVariant === 'string' ? item.astryxVariant : undefined,
        studioComponent: typeof item.studioComponent === 'string' ? item.studioComponent : undefined,
        studioVariant: typeof item.studioVariant === 'string' ? item.studioVariant : undefined,
        externalLibrary: typeof item.externalLibrary === 'string' ? item.externalLibrary : undefined,
        externalComponent: typeof item.externalComponent === 'string' ? item.externalComponent : undefined,
        externalVariant: typeof item.externalVariant === 'string' ? item.externalVariant : undefined
      }
    })

  const tokens: OrtheseDesignKitToken[] = rawTokens
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item) => ({
      name: asString(item.name, 'Color').trim() || 'Color',
      value: asString(item.value, '#3b82f6').trim() || '#3b82f6'
    }))

  const id = asString(obj.id, name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'custom-kit')

  return {
    format: 'frontwork-kit-v1',
    id,
    name,
    description: asString(obj.description, `Imported UI library pack (${components.length} components).`).replace("Frontwork's", "Orthese Design's"),
    author: obj.author === 'Frontwork' ? 'Orthese Design' : typeof obj.author === 'string' ? obj.author : undefined,
    version: asString(obj.version, '1.0.0'),
    category,
    accent: typeof obj.accent === 'string' ? obj.accent : '#3b82f6',
    components,
    tokens
  }
}

export function buildKitPackFromLibrary(
  name: string,
  components: LibraryComponent[],
  tokens: ColorToken[],
  description = 'Exported from Orthese Design local library.'
): OrtheseDesignKitPack {
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'my-kit'
  return {
    format: 'frontwork-kit-v1',
    id: slug,
    name: name.trim() || 'My Orthese Design Kit',
    description,
    version: '1.0.0',
    category: name.trim() || 'Custom',
    accent: tokens[0]?.value ?? '#3b82f6',
    components: components.map(({ id: _id, ...rest }) => rest),
    tokens: tokens.map(({ id: _id, ...rest }) => rest)
  }
}

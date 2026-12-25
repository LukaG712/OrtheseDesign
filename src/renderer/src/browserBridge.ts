import type { DevelopmentServerStatus } from '../../shared/developmentServer'
import {
  createDefaultDocument,
  normalizeCanvasDocument,
  normalizeLibraryData,
  normalizeWorkspaceData,
  SAFE_ID_PATTERN,
  type RecoverySnapshot
} from '../../shared/schema'

const DATABASE_NAME = 'orthese-design-web-v1'
const OBJECT_STORE_NAME = 'records'
const LOCAL_FALLBACK_PREFIX = 'orthese.design.web.storage.v1.'
const MAX_IMAGE_BYTES = 18 * 1024 * 1024

let databasePromise: Promise<IDBDatabase> | null = null

function openDatabase(): Promise<IDBDatabase> {
  if (!window.indexedDB) return Promise.reject(new Error('IndexedDB is unavailable.'))
  if (!databasePromise) {
    databasePromise = new Promise<IDBDatabase>((resolve, reject) => {
      const request = window.indexedDB.open(DATABASE_NAME, 1)
      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains(OBJECT_STORE_NAME)) {
          request.result.createObjectStore(OBJECT_STORE_NAME)
        }
      }
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error ?? new Error('Could not open browser storage.'))
      request.onblocked = () => reject(new Error('Browser storage is busy in another tab.'))
    }).catch((error: unknown) => {
      databasePromise = null
      throw error
    })
  }
  return databasePromise!
}

function databaseRequest<T>(
  mode: IDBTransactionMode,
  operation: (store: IDBObjectStore) => IDBRequest
): Promise<T> {
  return openDatabase().then(database => new Promise<T>((resolve, reject) => {
    const transaction = database.transaction(OBJECT_STORE_NAME, mode)
    const request = operation(transaction.objectStore(OBJECT_STORE_NAME))
    let result: unknown
    request.onsuccess = () => { result = request.result }
    request.onerror = () => reject(request.error ?? new Error('Browser storage request failed.'))
    transaction.oncomplete = () => resolve(result as T)
    transaction.onerror = () => reject(transaction.error ?? new Error('Browser storage transaction failed.'))
    transaction.onabort = () => reject(transaction.error ?? new Error('Browser storage transaction was aborted.'))
  }))
}

function readFallbackRecord<T>(key: string): T | undefined {
  try {
    const raw = window.localStorage.getItem(`${LOCAL_FALLBACK_PREFIX}${key}`)
    return raw === null ? undefined : JSON.parse(raw) as T
  } catch {
    return undefined
  }
}

async function readRecord<T>(key: string): Promise<T | undefined> {
  try {
    const stored = await databaseRequest<T | undefined>('readonly', store => store.get(key))
    if (stored !== undefined) return stored
  } catch {
    // Continue with the small localStorage fallback when IndexedDB is unavailable.
  }
  return readFallbackRecord<T>(key)
}

async function writeRecord(key: string, value: unknown): Promise<void> {
  try {
    await databaseRequest<IDBValidKey>('readwrite', store => store.put(value, key))
    try { window.localStorage.removeItem(`${LOCAL_FALLBACK_PREFIX}${key}`) } catch { /* Optional fallback cleanup. */ }
    return
  } catch {
    try {
      window.localStorage.setItem(`${LOCAL_FALLBACK_PREFIX}${key}`, JSON.stringify(value))
    } catch {
      throw new Error('This browser could not save the project. Check available site storage and try again.')
    }
  }
}

async function deleteRecord(key: string): Promise<void> {
  if (window.indexedDB) {
    try {
      await databaseRequest<undefined>('readwrite', store => store.delete(key))
    } catch (error) {
      try { window.localStorage.removeItem(`${LOCAL_FALLBACK_PREFIX}${key}`) } catch { /* Keep the original storage error. */ }
      throw error
    }
  }
  try { window.localStorage.removeItem(`${LOCAL_FALLBACK_PREFIX}${key}`) } catch { /* No fallback entry to remove. */ }
}

function assertProjectId(projectId: string): void {
  if (!SAFE_ID_PATTERN.test(projectId)) throw new Error('That project identifier is not valid.')
}

function chooseImageFile(): Promise<File | null> {
  return new Promise(resolve => {
    const input = window.document.createElement('input')
    input.type = 'file'
    input.accept = 'image/png,image/jpeg,image/webp,image/gif,image/svg+xml'
    input.addEventListener('change', () => resolve(input.files?.[0] ?? null), { once: true })
    input.addEventListener('cancel', () => resolve(null), { once: true })
    input.click()
  })
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => typeof reader.result === 'string'
      ? resolve(reader.result)
      : reject(new Error('The selected image could not be read.'))
    reader.onerror = () => reject(reader.error ?? new Error('The selected image could not be read.'))
    reader.readAsDataURL(file)
  })
}

const storage: NonNullable<Window['frontwork']['storage']> = {
  hasWorkspace: async () => (await readRecord('workspace')) !== undefined,
  loadWorkspace: async () => normalizeWorkspaceData(await readRecord('workspace')),
  saveWorkspace: async data => writeRecord('workspace', data),
  loadLibraries: async () => normalizeLibraryData(await readRecord('libraries')),
  saveLibraries: async data => writeRecord('libraries', data),
  loadDocument: async (projectId, fallbackTitle) => {
    assertProjectId(projectId)
    const record = await readRecord<unknown>(`document:${projectId}`)
    if (record !== undefined) return normalizeCanvasDocument(record, fallbackTitle)
    let legacy: unknown
    try {
      const key = projectId === 'scratch' ? 'frontwork.canvas.v1' : `frontwork.project.${projectId}.canvas.v1`
      legacy = JSON.parse(window.localStorage.getItem(key) ?? 'null')
    } catch {
      legacy = null
    }
    return normalizeCanvasDocument(legacy ?? createDefaultDocument(fallbackTitle ?? 'Untitled design'), fallbackTitle)
  },
  saveDocument: async (projectId, document) => {
    assertProjectId(projectId)
    await writeRecord(`document:${projectId}`, document)
  },
  deleteProject: async projectId => {
    assertProjectId(projectId)
    await Promise.all([deleteRecord(`document:${projectId}`), deleteRecord(`recovery:${projectId}`)])
  },
  saveRecovery: async (projectId, document) => {
    assertProjectId(projectId)
    const snapshot: RecoverySnapshot = { projectId, savedAt: Date.now(), document }
    await writeRecord(`recovery:${projectId}`, snapshot)
  },
  loadRecovery: async projectId => {
    assertProjectId(projectId)
    const snapshot = await readRecord<unknown>(`recovery:${projectId}`)
    if (!snapshot || typeof snapshot !== 'object' || Array.isArray(snapshot)) return null
    const candidate = snapshot as Partial<RecoverySnapshot>
    if (candidate.projectId !== projectId || typeof candidate.savedAt !== 'number' || !candidate.document) return null
    return { projectId, savedAt: candidate.savedAt, document: normalizeCanvasDocument(candidate.document) }
  },
  clearRecovery: async projectId => {
    assertProjectId(projectId)
    await deleteRecord(`recovery:${projectId}`)
  },
  importImage: async projectId => {
    assertProjectId(projectId)
    const file = await chooseImageFile()
    if (!file) return null
    if (!file.type.startsWith('image/')) throw new Error('Choose a supported image file.')
    if (file.size > MAX_IMAGE_BYTES) throw new Error('Images must be 18 MiB or smaller in the browser edition.')
    const extension = file.name.split('.').pop()?.toLowerCase()
    if (!['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg'].includes(extension ?? '')) {
      throw new Error('Choose a PNG, JPEG, WebP, GIF, or SVG image.')
    }
    return {
      url: await readFileAsDataUrl(file),
      filename: file.name,
      name: file.name.replace(/\.[^.]+$/, '') || file.name
    }
  }
}

function openExternal(url: string): Promise<boolean> {
  try {
    const parsed = new URL(url)
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password || parsed.port) return Promise.resolve(false)
    window.open(parsed.href, '_blank', 'noopener,noreferrer')
    return Promise.resolve(true)
  } catch {
    return Promise.resolve(false)
  }
}

if (typeof window !== 'undefined' && !window.frontwork) {
  window.frontwork = {
    platform: 'web',
    selectDevelopmentProject: async () => {
      throw new Error('Choosing local folders requires the Gosseye Design desktop app.')
    },
    startDevelopmentServer: async () => ({ ok: false, message: 'Starting local development servers requires the desktop app.' }),
    stopDevelopmentServer: async () => ({ ok: false, message: 'Stopping local development servers requires the desktop app.' }),
    getDevelopmentServerStatus: async (): Promise<DevelopmentServerStatus> => ({ state: 'idle', message: '' }),
    onDevelopmentServerStatus: () => () => undefined,
    getDevelopmentServerLogs: async () => [],
    onDevelopmentServerLogs: () => () => undefined,
    storage,
    openExternal
  }
}
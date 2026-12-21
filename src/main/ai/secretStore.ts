import { safeStorage } from 'electron'
import { randomUUID } from 'node:crypto'
import { chmod, mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import type { AiKeyStatus, AiProviderId } from '../../shared/aiTypes'

type StoredSecrets = Partial<Record<AiProviderId, string>>

const ALLOWED_PROVIDERS = new Set<AiProviderId>(['openrouter', 'openai', 'anthropic', 'junie'])

export class SecretStore {
  private readonly filePath: string
  private writeQueue: Promise<void> = Promise.resolve()

  constructor(storageDir: string) {
    this.filePath = join(storageDir, 'secrets.enc.json')
  }

  private isAllowedProvider(provider: unknown): provider is AiProviderId {
    return typeof provider === 'string' && ALLOWED_PROVIDERS.has(provider as AiProviderId)
  }

  private async readAll(): Promise<StoredSecrets> {
    try {
      const raw = JSON.parse(await readFile(this.filePath, 'utf8')) as unknown
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {}
      return raw as StoredSecrets
    } catch {
      return {}
    }
  }

  private async writeAll(secrets: StoredSecrets): Promise<void> {
    await mkdir(dirname(this.filePath), { recursive: true })
    const tmp = `${this.filePath}.${randomUUID()}.tmp`
    try {
      await writeFile(tmp, JSON.stringify(secrets, null, 2), { encoding: 'utf8', mode: 0o600 })
      await rename(tmp, this.filePath)
      if (process.platform !== 'win32') {
        await chmod(this.filePath, 0o600).catch(() => undefined)
      }
    } catch (error) {
      await rm(tmp, { force: true }).catch(() => undefined)
      throw error
    }
  }

  async setKey(provider: AiProviderId, apiKey: string): Promise<{ ok: boolean; error?: string }> {
    if (!this.isAllowedProvider(provider)) {
      return { ok: false, error: 'Unsupported AI provider.' }
    }
    if (typeof apiKey !== 'string') {
      return { ok: false, error: 'Invalid API key format.' }
    }

    let outcome: { ok: boolean; error?: string } = { ok: true }
    const task = this.writeQueue.then(async () => {
      const trimmed = apiKey.trim()
      const current = await this.readAll()

      if (!trimmed) {
        delete current[provider]
        await this.writeAll(current)
        return
      }

      if (!safeStorage.isEncryptionAvailable()) {
        outcome = { ok: false, error: 'OS credential encryption (safeStorage) is unavailable on this machine.' }
        return
      }

      const encrypted = safeStorage.encryptString(trimmed).toString('base64')
      current[provider] = encrypted
      await this.writeAll(current)
    })

    this.writeQueue = task.catch(() => undefined)
    await task
    return outcome
  }

  async getKey(provider: AiProviderId): Promise<string | null> {
    if (!this.isAllowedProvider(provider)) return null
    const current = await this.readAll()
    const encoded = current[provider]
    if (!encoded) return null
    if (!safeStorage.isEncryptionAvailable()) return null
    try {
      return safeStorage.decryptString(Buffer.from(encoded, 'base64'))
    } catch {
      return null
    }
  }

  async getKeyStatus(): Promise<AiKeyStatus> {
    if (!safeStorage.isEncryptionAvailable()) {
      return {
        openai: false,
        anthropic: false,
        openrouter: false,
        junie: false
      }
    }
    const current = await this.readAll()
    return {
      openai: Boolean(current.openai),
      anthropic: Boolean(current.anthropic),
      openrouter: Boolean(current.openrouter),
      junie: Boolean(current.junie)
    }
  }
}

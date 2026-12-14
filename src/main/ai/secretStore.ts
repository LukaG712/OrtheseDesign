import { safeStorage } from 'electron'
import { chmod, mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import type { AiKeyStatus, AiProviderId } from '../../shared/aiTypes'

type StoredSecrets = Partial<Record<AiProviderId, string>>

export class SecretStore {
  private readonly filePath: string

  constructor(storageDir: string) {
    this.filePath = join(storageDir, 'secrets.enc.json')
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
    const tmp = `${this.filePath}.${Date.now()}.tmp`
    await writeFile(tmp, JSON.stringify(secrets, null, 2), { encoding: 'utf8', mode: 0o600 })
    await rename(tmp, this.filePath)
    if (process.platform !== 'win32') {
      await chmod(this.filePath, 0o600).catch(() => undefined)
    }
  }

  async setKey(provider: AiProviderId, apiKey: string): Promise<{ ok: boolean; error?: string }> {
    const trimmed = apiKey.trim()
    const current = await this.readAll()

    if (!trimmed) {
      delete current[provider]
      await this.writeAll(current)
      return { ok: true }
    }

    if (!safeStorage.isEncryptionAvailable()) {
      return { ok: false, error: 'OS credential encryption (safeStorage) is unavailable on this machine.' }
    }

    const encrypted = safeStorage.encryptString(trimmed).toString('base64')
    current[provider] = encrypted
    await this.writeAll(current)
    return { ok: true }
  }

  async getKey(provider: AiProviderId): Promise<string | null> {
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
    const current = await this.readAll()
    return {
      openai: Boolean(current.openai),
      anthropic: Boolean(current.anthropic),
      openrouter: Boolean(current.openrouter),
      junie: Boolean(current.junie)
    }
  }
}

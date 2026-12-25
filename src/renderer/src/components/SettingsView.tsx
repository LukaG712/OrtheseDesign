import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react'
import { Badge } from '@astryxdesign/core/Badge'
import { Button } from '@astryxdesign/core/Button'
import {
  AI_PROVIDER_PRESETS,
  type AiKeyStatus,
  type AiProviderId,
  type AiUsageRecord
} from '../../../shared/aiTypes'
import { ASTRYX_THEMES } from '../../../shared/astryxCatalog'
import {
  defaultCanvasPreferences,
  defaultExportPreferences,
  defaultSettings,
  normalizeSettings,
  type AstryxThemeId,
  type CanvasPreferences,
  type ExportPreferences,
  type WorkspaceSettings
} from '../../../shared/schema'
import {
  CURATED_UPSTREAM_SKILLS,
  type AgentSkill
} from '../../../shared/skillsCatalog'

type SettingsSection = 'general' | 'canvas' | 'ai' | 'export' | 'shortcuts'

type SettingsViewProps = {
  settings: WorkspaceSettings
  onChange: (settings: WorkspaceSettings) => void
  aiAvailable?: boolean
}

const MCP_CONFIG_SNIPPET = JSON.stringify({
  mcpServers: {
    'orthese-design': {
      command: 'node',
      args: ['<path-to-orthese-design>/out/main/mcp.js']
    }
  }
}, null, 2)

const KEYBOARD_SHORTCUTS: { keys: string; action: string; scope: string }[] = [
  { keys: 'Ctrl + K', action: 'Open global Command Palette', scope: 'Global' },
  { keys: 'Ctrl + \\', action: 'Collapse or expand sidebar', scope: 'Global' },
  { keys: 'Ctrl + J', action: 'Toggle AI Canvas Generator prompt bar', scope: 'Canvas' },
  { keys: 'Ctrl + Z', action: 'Undo last canvas action', scope: 'Canvas' },
  { keys: 'Ctrl + Shift + Z', action: 'Redo canvas action', scope: 'Canvas' },
  { keys: 'Ctrl + C / Ctrl + V', action: 'Copy and paste selected layer', scope: 'Canvas' },
  { keys: 'Ctrl + D', action: 'Duplicate selected layer', scope: 'Canvas' },
  { keys: 'Shift + 1', action: 'Zoom to fit active frame', scope: 'Canvas' },
  { keys: 'Ctrl + 0', action: 'Reset canvas zoom to 100%', scope: 'Canvas' },
  { keys: '[ / ]', action: 'Send layer backward / bring forward', scope: 'Canvas' },
  { keys: 'Arrow / Shift + Arrow', action: 'Nudge selected layer by 1px / 10px', scope: 'Canvas' },
  { keys: 'Space + Drag', action: 'Pan around the canvas viewport', scope: 'Canvas' },
  { keys: 'Shift + Click / Drag Box', action: 'Multi-select layers for Align, Distribute & Group', scope: 'Canvas' },
  { keys: 'Ctrl + G / Ctrl + Shift + G', action: 'Group or ungroup selected layers', scope: 'Canvas' },
  { keys: 'Delete / Backspace', action: 'Delete selected layer or frame', scope: 'Canvas' }
]

const SECTIONS: { id: SettingsSection; label: string; icon: string }[] = [
  { id: 'general', label: 'General', icon: '⚙' },
  { id: 'canvas', label: 'Canvas & Editor', icon: '▧' },
  { id: 'ai', label: 'AI & Agents', icon: '✦' },
  { id: 'export', label: 'Export & Dev', icon: '⇪' },
  { id: 'shortcuts', label: 'Shortcuts & Data', icon: '⌘' }
]

export function SettingsView({ settings, onChange, aiAvailable = true }: SettingsViewProps) {
  const [activeSection, setActiveSection] = useState<SettingsSection>('general')
  const [shortcutQuery, setShortcutQuery] = useState('')
  const [dataMessage, setDataMessage] = useState('')

  const provider: AiProviderId = settings.assistant?.provider ?? 'openrouter'
  const preset = AI_PROVIDER_PRESETS[provider]
  const assistant = {
    enabled: settings.assistant?.enabled ?? true,
    provider,
    endpointUrl: settings.assistant?.endpointUrl ?? preset.defaultBaseUrl,
    model: settings.assistant?.model ?? preset.defaultModel,
    animateCursors: settings.assistant?.animateCursors ?? true,
    defaultUseAstryx: settings.assistant?.defaultUseAstryx ?? true,
    disabledSkillIds: settings.assistant?.disabledSkillIds ?? []
  }

  const canvas: CanvasPreferences = {
    ...defaultCanvasPreferences,
    ...(settings.canvas ?? {})
  }

  const exportDefaults: ExportPreferences = {
    ...defaultExportPreferences,
    ...(settings.exportDefaults ?? {})
  }

  const [copiedMcp, setCopiedMcp] = useState(false)
  const copiedMcpTimerRef = useRef<number | null>(null)
  const [apiKeyInput, setApiKeyInput] = useState('')
  const [keyStatus, setKeyStatus] = useState<AiKeyStatus>({ openrouter: false, openai: false, anthropic: false, junie: false })
  const [keyMessage, setKeyMessage] = useState('')
  const [testStatus, setTestStatus] = useState<{ state: 'idle' | 'testing' | 'ok' | 'error'; message: string }>({ state: 'idle', message: '' })
  const [aiUsage, setAiUsage] = useState<AiUsageRecord[]>([])
  const [aiUsageMessage, setAiUsageMessage] = useState('')
  const [aiUsageLoading, setAiUsageLoading] = useState(false)
  const [installedSkills, setInstalledSkills] = useState<AgentSkill[]>([])
  const [skillsStatus, setSkillsStatus] = useState('')
  const [newSkillName, setNewSkillName] = useState('')
  const [newSkillDesc, setNewSkillDesc] = useState('')
  const [newSkillBody, setNewSkillBody] = useState('')
  const [installingUpstreamSkillId, setInstallingUpstreamSkillId] = useState<string | null>(null)
  const [updateState, setUpdateState] = useState<{
    status: 'idle' | 'checking' | 'installing' | 'done' | 'error'
    message: string
    hasUpdate?: boolean
    latestVersion?: string
    releaseUrl?: string
    downloadUrl?: string
    assetName?: string
  }>({ status: 'idle', message: '' })

  useEffect(() => {
    let active = true
    void window.frontwork?.ai?.getKeyStatus().then((status) => {
      if (active && status) setKeyStatus(status)
    }).catch(() => undefined)
    void window.frontwork?.ai?.getUsage().then((records) => {
      if (active) setAiUsage(records)
    }).catch(() => undefined)
    void window.frontwork?.skills?.list().then((res) => {
      if (active && res.ok) setInstalledSkills(res.skills)
    }).catch(() => undefined)
    const unsubscribeProgress = window.frontwork?.updates?.onProgress?.((progress) => {
      if (!active) return
      setUpdateState((current) => ({ ...current, status: 'installing', message: progress.status }))
    })
    return () => {
      active = false
      unsubscribeProgress?.()
      if (copiedMcpTimerRef.current) {
        window.clearTimeout(copiedMcpTimerRef.current)
        copiedMcpTimerRef.current = null
      }
    }
  }, [])

  const availableSections = aiAvailable ? SECTIONS : SECTIONS.filter((section) => section.id !== 'ai')
  const availableShortcuts = aiAvailable
    ? KEYBOARD_SHORTCUTS
    : KEYBOARD_SHORTCUTS.filter((shortcut) => shortcut.action !== 'Toggle AI Canvas Generator prompt bar')

  const filteredShortcuts = useMemo(() => {
    const q = shortcutQuery.trim().toLowerCase()
    if (!q) return availableShortcuts
    return availableShortcuts.filter((s) =>
      `${s.keys} ${s.action} ${s.scope}`.toLowerCase().includes(q)
    )
  }, [availableShortcuts, shortcutQuery])

  const aiUsageTotals = useMemo(() => aiUsage.reduce((totals, record) => ({
    requests: totals.requests + record.requests,
    inputTokens: totals.inputTokens + record.inputTokens,
    outputTokens: totals.outputTokens + record.outputTokens
  }), { requests: 0, inputTokens: 0, outputTokens: 0 }), [aiUsage])

  function updateAssistant(patch: Partial<typeof assistant>) {
    onChange({
      ...settings,
      assistant: { ...assistant, ...patch }
    })
  }

  function updateCanvas(patch: Partial<CanvasPreferences>) {
    onChange({
      ...settings,
      canvas: { ...canvas, ...patch }
    })
  }

  function updateExportDefaults(patch: Partial<ExportPreferences>) {
    onChange({
      ...settings,
      exportDefaults: { ...exportDefaults, ...patch }
    })
  }

  function handleProviderChange(nextProvider: AiProviderId) {
    const nextPreset = AI_PROVIDER_PRESETS[nextProvider]
    setApiKeyInput('')
    setKeyMessage('')
    setTestStatus({ state: 'idle', message: '' })
    updateAssistant({
      provider: nextProvider,
      endpointUrl: nextPreset.defaultBaseUrl,
      model: nextPreset.defaultModel
    })
  }

  async function handleSaveKey() {
    const aiBridge = window.frontwork?.ai
    if (!aiBridge) {
      setKeyMessage('OS-encrypted key storage is available in the desktop app.')
      return
    }
    try {
      const result = await aiBridge.setKey(provider, apiKeyInput.trim())
      if (result.ok) {
        setApiKeyInput('')
        setKeyMessage(apiKeyInput.trim() ? `Saved ${preset.label} API key in OS keychain.` : `Cleared ${preset.label} API key.`)
        const status = await aiBridge.getKeyStatus()
        setKeyStatus(status)
      } else {
        setKeyMessage(result.error ?? 'Could not save API key.')
      }
    } catch (error) {
      setKeyMessage(error instanceof Error ? error.message : 'Could not save API key.')
    }
  }

  async function handleClearKey() {
    const aiBridge = window.frontwork?.ai
    if (!aiBridge) return
    try {
      const result = await aiBridge.setKey(provider, '')
      if (result.ok) {
        setKeyMessage(`Cleared ${preset.label} API key.`)
        const status = await aiBridge.getKeyStatus()
        setKeyStatus(status)
      } else {
        setKeyMessage(result.error ?? 'Could not clear API key.')
      }
    } catch (error) {
      setKeyMessage(error instanceof Error ? error.message : 'Could not clear API key.')
    }
  }

  async function handleTestConnection() {
    const aiBridge = window.frontwork?.ai
    if (!aiBridge) {
      setTestStatus({ state: 'error', message: 'Connection test requires the desktop app.' })
      return
    }
    setTestStatus({ state: 'testing', message: `Testing ${preset.label}…` })
    try {
      const result = await aiBridge.testConnection({
        provider,
        baseUrl: assistant.endpointUrl,
        model: assistant.model
      })
      if (result.ok) {
        setTestStatus({ state: 'ok', message: result.data.message })
        void handleRefreshAiUsage()
      } else {
        setTestStatus({ state: 'error', message: result.error })
      }
    } catch (error) {
      setTestStatus({ state: 'error', message: error instanceof Error ? error.message : 'Connection test failed.' })
    }
  }

  async function handleRefreshAiUsage() {
    const aiBridge = window.frontwork?.ai
    if (!aiBridge) {
      setAiUsageMessage('AI usage tracking is available in the desktop app.')
      return
    }
    setAiUsageLoading(true)
    try {
      const records = await aiBridge.getUsage()
      setAiUsage(records)
      setAiUsageMessage(`Updated ${records.length} usage record${records.length === 1 ? '' : 's'}.`)
    } catch (error) {
      setAiUsageMessage(error instanceof Error ? error.message : 'Could not load AI usage.')
    } finally {
      setAiUsageLoading(false)
    }
  }

  async function handleClearAiUsage() {
    const aiBridge = window.frontwork?.ai
    if (!aiBridge) return
    setAiUsageLoading(true)
    try {
      await aiBridge.clearUsage()
      setAiUsage([])
      setAiUsageMessage('Cleared local AI usage history.')
    } catch (error) {
      setAiUsageMessage(error instanceof Error ? error.message : 'Could not clear AI usage.')
    } finally {
      setAiUsageLoading(false)
    }
  }

  async function handleRefreshSkills() {
    const skillsBridge = window.frontwork?.skills
    if (!skillsBridge) {
      setSkillsStatus('Skill scanning runs in the Gosseye Design desktop app.')
      return
    }
    try {
      const res = await skillsBridge.list()
      if (res.ok) {
        setInstalledSkills(res.skills)
        setSkillsStatus(`Loaded ${res.skills.length} skill${res.skills.length === 1 ? '' : 's'}.`)
      } else {
        setSkillsStatus(res.error ?? 'Could not scan skills.')
      }
    } catch (error) {
      setSkillsStatus(error instanceof Error ? error.message : 'Could not scan skills.')
    }
  }

  function handleToggleSkill(skillId: string, enabled: boolean) {
    const current = new Set(assistant.disabledSkillIds)
    if (enabled) current.delete(skillId)
    else current.add(skillId)
    updateAssistant({ disabledSkillIds: Array.from(current) })
  }

  async function handleSaveCustomSkill() {
    const skillsBridge = window.frontwork?.skills
    if (!skillsBridge) {
      setSkillsStatus('Saving custom SKILL.md files requires the Gosseye Design desktop app.')
      return
    }
    try {
      const res = await skillsBridge.save({
        name: newSkillName.trim(),
        description: newSkillDesc.trim(),
        body: newSkillBody.trim()
      })
      if (res.ok) {
        setNewSkillName('')
        setNewSkillDesc('')
        setNewSkillBody('')
        setSkillsStatus(`Saved custom skill "${res.skill?.name ?? 'skill'}".`)
        await handleRefreshSkills()
      } else {
        setSkillsStatus(res.error ?? 'Could not save custom skill.')
      }
    } catch (error) {
      setSkillsStatus(error instanceof Error ? error.message : 'Could not save custom skill.')
    }
  }

  async function handleDeleteCustomSkill(skill: AgentSkill) {
    const skillsBridge = window.frontwork?.skills
    if (!skillsBridge) return
    try {
      const res = await skillsBridge.delete(skill.id)
      if (res.ok) {
        setSkillsStatus(`Deleted custom skill "${skill.name}".`)
        await handleRefreshSkills()
      } else {
        setSkillsStatus(res.error ?? 'Could not delete skill.')
      }
    } catch (error) {
      setSkillsStatus(error instanceof Error ? error.message : 'Could not delete skill.')
    }
  }

  async function handleInstallUpstreamSkill(id: string, name: string, command: string) {
    const installFn = window.frontwork?.kits?.installInProject
    if (!installFn) {
      try {
        await navigator.clipboard.writeText(command)
        setSkillsStatus(`Copied install command for ${name}: ${command}`)
      } catch {
        setSkillsStatus(`Run in your terminal: ${command}`)
      }
      return
    }
    setInstallingUpstreamSkillId(id)
    setSkillsStatus(`Installing ${name} skill…`)
    try {
      const res = await installFn(command)
      if (res.ok) {
        setSkillsStatus(`Installed ${name} skill in ${res.projectName ?? 'project'}.`)
        await handleRefreshSkills()
      } else {
        setSkillsStatus(res.error ?? `Failed to install ${name} skill.`)
      }
    } catch (error) {
      setSkillsStatus(error instanceof Error ? error.message : `Failed to install ${name} skill.`)
    } finally {
      setInstallingUpstreamSkillId(null)
    }
  }

  async function copyMcpConfig() {
    try {
      await navigator.clipboard.writeText(MCP_CONFIG_SNIPPET)
      setCopiedMcp(true)
      if (copiedMcpTimerRef.current) window.clearTimeout(copiedMcpTimerRef.current)
      copiedMcpTimerRef.current = window.setTimeout(() => {
        setCopiedMcp(false)
        copiedMcpTimerRef.current = null
      }, 1800)
    } catch {
      // Clipboard may be unavailable.
    }
  }

  function handleExportSettings() {
    const json = JSON.stringify(settings, null, 2)
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = window.document.createElement('a')
    link.href = url
    link.download = 'orthese-design-settings.json'
    link.click()
    URL.revokeObjectURL(url)
    setDataMessage('Exported orthese-design-settings.json (API keys are excluded for security).')
  }

  async function handleImportSettings(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    try {
      const text = await file.text()
      const parsed: unknown = JSON.parse(text)
      const normalized = normalizeSettings(parsed)
      onChange(normalized)
      setDataMessage(`Imported settings from ${file.name}.`)
    } catch {
      setDataMessage('Could not import settings: invalid JSON file.')
    }
  }

  function handleResetDefaults() {
    if (!window.confirm('Reset all Gosseye Design settings to their default values? (Your saved projects and OS-keychain API keys will not be deleted.)')) return
    onChange({ ...defaultSettings })
    setDataMessage('Settings reset to defaults.')
  }

  async function handleCheckForUpdates() {
    const updatesBridge = window.frontwork?.updates
    if (!updatesBridge) {
      setUpdateState({ status: 'error', message: 'Update checks are available in the desktop app.' })
      return
    }
    setUpdateState({ status: 'checking', message: 'Checking GitHub Releases…' })
    try {
      const result = await updatesBridge.check()
      if (!result.ok) {
        setUpdateState({ status: 'error', message: result.error ?? 'Could not check for updates.' })
        return
      }
      if (result.hasUpdate && result.latestVersion) {
        setUpdateState({
          status: 'done',
          hasUpdate: true,
          latestVersion: result.latestVersion,
          releaseUrl: result.releaseUrl,
          downloadUrl: result.downloadUrl,
          assetName: result.assetName,
          message: `Update available: v${result.latestVersion} (you have v${result.currentVersion}).`
        })
      } else {
        setUpdateState({
          status: 'done',
          hasUpdate: false,
          latestVersion: result.latestVersion,
          releaseUrl: result.releaseUrl,
          message: `You're up to date on Gosseye Design v${result.currentVersion}.`
        })
      }
    } catch {
      setUpdateState({ status: 'error', message: 'Network error while checking for updates.' })
    }
  }

  async function handleUpdateAndRestart() {
    const updatesBridge = window.frontwork?.updates
    if (!updatesBridge?.downloadAndRestart || !updateState.downloadUrl || !updateState.assetName) {
      if (updateState.releaseUrl) {
        void updatesBridge?.openRelease(updateState.releaseUrl).catch(() => undefined)
      }
      return
    }
    setUpdateState((current) => ({ ...current, status: 'installing', message: `Downloading v${current.latestVersion} in the background…` }))
    try {
      const result = await updatesBridge.downloadAndRestart(updateState.downloadUrl, updateState.assetName)
      if (!result.ok) {
        setUpdateState((current) => ({ ...current, status: 'error', message: result.error ?? 'Background update failed.' }))
      }
    } catch (error) {
      setUpdateState((current) => ({ ...current, status: 'error', message: error instanceof Error ? error.message : 'Background update failed.' }))
    }
  }

  return (
    <div className="page-content app-page">
      <header className="page-heading">
        <div>
          <div className="eyebrow"><span className="eyebrow-line" /> PREFERENCES</div>
          <h1>Settings</h1>
          <p>Configure your workspace, canvas ergonomics, Meta Astryx theme, AI providers, and developer defaults.</p>
        </div>
      </header>

      <div className="settings-shell">
        <nav className="settings-nav" role="tablist" aria-label="Settings sections">
          {availableSections.map((section) => (
            <button
              key={section.id}
              type="button"
              role="tab"
              aria-selected={activeSection === section.id}
              className={`settings-nav-item${activeSection === section.id ? ' is-active' : ''}`}
              onClick={() => setActiveSection(section.id)}
            >
              <span aria-hidden="true">{section.icon}</span>
              <span>{section.label}</span>
            </button>
          ))}
        </nav>

        <section className="settings-card" aria-label="Workspace preferences">
          {activeSection === 'general' && (
            <>
              <div className="settings-group">
                <div>
                  <h2>Workspace</h2>
                  <p>This name appears in the navigation sidebar and breadcrumbs.</p>
                </div>
                <label className="settings-field">
                  <span>Workspace name</span>
                  <input
                    value={settings.workspaceName}
                    aria-label="Workspace name"
                    maxLength={60}
                    onChange={(event) => onChange({ ...settings, workspaceName: event.target.value })}
                  />
                </label>
              </div>

              <div className="settings-group">
                <div>
                  <h2>Appearance</h2>
                  <p>Obsidian dark studio appearance, UI density, and Meta&apos;s 7 official Astryx design system themes.</p>
                </div>
                <div style={{ display: 'grid', gap: 10 }}>
                  <label className="settings-field">
                    <span>Astryx design system theme</span>
                    <select
                      aria-label="Astryx design system theme"
                      value={settings.astryxTheme ?? 'neutral'}
                      onChange={(event) => onChange({ ...settings, astryxTheme: event.target.value as AstryxThemeId })}
                    >
                      {ASTRYX_THEMES.map((t) => (
                        <option key={t.id} value={t.id}>{t.name} - {t.packageName}</option>
                      ))}
                    </select>
                  </label>
                  <label className="settings-field">
                    <span>Interface density</span>
                    <select
                      aria-label="Interface density"
                      value={settings.uiDensity ?? 'comfortable'}
                      onChange={(event) => onChange({ ...settings, uiDensity: event.target.value as 'comfortable' | 'compact' })}
                    >
                      <option value="comfortable">Comfortable (Default)</option>
                      <option value="compact">Compact (Pro Studio)</option>
                    </select>
                  </label>
                  <div className="astryx-live-preview-strip">
                    <Button label="Primary" variant="primary" size="sm" />
                    <Button label="Secondary" variant="secondary" size="sm" />
                    <Badge label={`Theme: ${settings.astryxTheme ?? 'neutral'}`} variant="neutral" />
                  </div>
                </div>
              </div>

              <div className="settings-group">
                <div>
                  <h2>Sidebar &amp; Safety</h2>
                  <p>Control default sidebar state and confirmation dialogs.</p>
                </div>
                <div style={{ display: 'grid', gap: 10 }}>
                  <label className="settings-checkbox">
                    <input
                      type="checkbox"
                      checked={Boolean(settings.defaultSidebarCollapsed)}
                      aria-label="Start with sidebar collapsed"
                      onChange={(event) => onChange({ ...settings, defaultSidebarCollapsed: event.target.checked })}
                    />
                    <span>Start with sidebar collapsed (icon rail)</span>
                  </label>
                  <label className="settings-checkbox">
                    <input
                      type="checkbox"
                      checked={settings.confirmDelete}
                      aria-label="Confirm before deleting projects"
                      onChange={(event) => onChange({ ...settings, confirmDelete: event.target.checked })}
                    />
                    <span>Confirm before deleting projects</span>
                  </label>
                </div>
              </div>

              <div className="settings-group">
                <div>
                  <h2>Software Updates</h2>
                  <p>Check GitHub Releases for newer Gosseye Design desktop installers.</p>
                </div>
                <div style={{ display: 'grid', gap: 8 }}>
                  <div className="settings-key-row">
                    <button
                      type="button"
                      className="secondary-button"
                      style={{ marginTop: 0 }}
                      disabled={updateState.status === 'checking' || updateState.status === 'installing'}
                      onClick={() => void handleCheckForUpdates()}
                    >
                      {updateState.status === 'checking' ? 'Checking…' : 'Check for updates'}
                    </button>
                    {updateState.hasUpdate && updateState.downloadUrl && updateState.assetName && (
                      <button
                        type="button"
                        className="primary-button"
                        style={{ marginTop: 0, height: 32 }}
                        disabled={updateState.status === 'installing'}
                        onClick={() => void handleUpdateAndRestart()}
                      >
                        {updateState.status === 'installing' ? 'Updating…' : `Update & Restart (v${updateState.latestVersion})`}
                      </button>
                    )}
                    {updateState.releaseUrl && updateState.hasUpdate && (
                      <button
                        type="button"
                        className={updateState.downloadUrl ? 'secondary-button' : 'primary-button'}
                        style={{ marginTop: 0, height: 32 }}
                        onClick={() => void window.frontwork?.updates?.openRelease(updateState.releaseUrl!)}
                      >
                        {updateState.downloadUrl ? 'Release notes ↗' : `Download v${updateState.latestVersion} ↗`}
                      </button>
                    )}
                  </div>
                  {updateState.message && (
                    <span className={`settings-inline-note${updateState.status === 'error' ? ' is-error' : ''}`} role="status">
                      {updateState.message}
                    </span>
                  )}
                </div>
              </div>

              <div className="settings-group">
                <div>
                  <h2>Security &amp; Sandbox</h2>
                  <p>Active desktop isolation and local-first privacy protections enforced by Gosseye Design.</p>
                </div>
                <div className="security-badge-grid" role="list" aria-label="Active security protections">
                  <span className="security-pill" role="listitem">✓ Context Isolation &amp; Sandbox</span>
                  <span className="security-pill" role="listitem">✓ Strict Production CSP</span>
                  <span className="security-pill" role="listitem">✓ OS Keychain API Vault</span>
                  <span className="security-pill" role="listitem">✓ Navigation &amp; Popup Guard</span>
                  <span className="security-pill" role="listitem">✓ Shell Injection Blocker</span>
                  <span className="security-pill" role="listitem">✓ Zero Telemetry (Local-First)</span>
                </div>
              </div>
            </>
          )}

          {activeSection === 'canvas' && (
            <>
              <div className="settings-group">
                <div>
                  <h2>Grid &amp; Snapping</h2>
                  <p>Set default canvas dot grid visibility and snap-to-grid granularity.</p>
                </div>
                <div style={{ display: 'grid', gap: 10 }}>
                  <label className="settings-checkbox">
                    <input
                      type="checkbox"
                      checked={canvas.showGrid}
                      aria-label="Show canvas dot grid by default"
                      onChange={(event) => updateCanvas({ showGrid: event.target.checked })}
                    />
                    <span>Show canvas dot grid by default</span>
                  </label>
                  <label className="settings-checkbox">
                    <input
                      type="checkbox"
                      checked={canvas.snapToGrid}
                      aria-label="Snap layers to grid by default"
                      onChange={(event) => updateCanvas({ snapToGrid: event.target.checked })}
                    />
                    <span>Snap layers to grid by default</span>
                  </label>
                  <label className="settings-field">
                    <span>Grid snap step</span>
                    <select
                      aria-label="Grid snap step"
                      value={String(canvas.gridSize)}
                      onChange={(event) => updateCanvas({ gridSize: Number(event.target.value) as 4 | 8 | 16 })}
                    >
                      <option value="4">4px (Fine)</option>
                      <option value="8">8px (Standard)</option>
                      <option value="16">16px (Coarse)</option>
                    </select>
                  </label>
                </div>
              </div>

              <div className="settings-group">
                <div>
                  <h2>Viewport &amp; New Frames</h2>
                  <p>Choose your initial canvas zoom and default size for newly created frames.</p>
                </div>
                <div style={{ display: 'grid', gap: 10 }}>
                  <label className="settings-field">
                    <span>Default zoom level</span>
                    <select
                      aria-label="Default zoom level"
                      value={String(canvas.defaultZoom)}
                      onChange={(event) => updateCanvas({ defaultZoom: Number(event.target.value) })}
                    >
                      <option value="0.5">50%</option>
                      <option value="0.8">80% (Default)</option>
                      <option value="1">100%</option>
                    </select>
                  </label>
                  <label className="settings-field">
                    <span>Default new frame preset</span>
                    <select
                      aria-label="Default new frame preset"
                      value={canvas.defaultFramePreset}
                      onChange={(event) => updateCanvas({ defaultFramePreset: event.target.value as CanvasPreferences['defaultFramePreset'] })}
                    >
                      <option value="desktop">Desktop (760 × 540)</option>
                      <option value="tablet">Tablet (768 × 1024)</option>
                      <option value="mobile">Mobile (390 × 844)</option>
                    </select>
                  </label>
                </div>
              </div>

              <div className="settings-group">
                <div>
                  <h2>Autosave</h2>
                  <p>How quickly Gosseye Design writes canvas edits to local atomic storage after you stop editing.</p>
                </div>
                <label className="settings-field">
                  <span>Autosave debounce</span>
                  <select
                    aria-label="Autosave debounce"
                    value={String(canvas.autosaveDelayMs)}
                    onChange={(event) => updateCanvas({ autosaveDelayMs: Number(event.target.value) })}
                  >
                    <option value="350">Fast (350ms)</option>
                    <option value="1000">Balanced (1 second)</option>
                    <option value="2500">Relaxed (2.5 seconds)</option>
                  </select>
                </label>
              </div>
            </>
          )}

          {activeSection === 'ai' && (
            <>
              <div className="settings-group">
                <div>
                  <h2>AI Providers (BYOK &amp; Local CLI)</h2>
                  <p>Connect OpenRouter, OpenAI, Anthropic Claude, or JetBrains Junie CLI (Junie Lite) for AI canvas generation, critique &amp; auto-polish, theme tokens, and diff-gated live code edits. Keys are encrypted via your OS keychain and never stored in project files.</p>
                </div>
                <div style={{ display: 'grid', gap: 12 }}>
                  <label className="settings-field">
                    <span>Provider</span>
                    <select
                      aria-label="AI provider"
                      value={provider}
                      onChange={(event) => handleProviderChange(event.target.value as AiProviderId)}
                    >
                      <option value="openrouter">OpenRouter (100+ models)</option>
                      <option value="openai">OpenAI</option>
                      <option value="anthropic">Anthropic Claude</option>
                      <option value="junie">Junie CLI / Junie Lite (JetBrains)</option>
                    </select>
                  </label>

                  <label className="settings-field">
                    <span>{provider === 'junie' ? 'Model (leave "auto" for Junie Lite)' : 'Model'}</span>
                    <input
                      aria-label="AI model"
                      placeholder={preset.defaultModel}
                      value={assistant.model}
                      onChange={(event) => updateAssistant({ model: event.target.value })}
                    />
                  </label>

                  <label className="settings-field">
                    <span>{provider === 'junie' ? 'Junie CLI Binary' : 'Base URL'}</span>
                    <input
                      aria-label="AI base URL"
                      placeholder={preset.defaultBaseUrl}
                      value={assistant.endpointUrl}
                      onChange={(event) => updateAssistant({ endpointUrl: event.target.value })}
                    />
                  </label>

                  <div className="settings-field">
                    <span>
                      {provider === 'junie' ? 'Junie API Key (optional for Junie Lite)' : 'API Key'}{' '}
                      {keyStatus[provider]
                        ? <em className="key-saved-badge">Saved in OS keychain</em>
                        : <em className="key-missing-badge">{provider === 'junie' ? 'Using JetBrains Account (Junie Lite)' : 'Not set'}</em>}
                    </span>
                    <div className="settings-key-row">
                      <input
                        aria-label="AI API key"
                        type="password"
                        placeholder={keyStatus[provider] ? '•••••••••••• (enter new key to replace)' : preset.placeholderKey}
                        value={apiKeyInput}
                        onChange={(event) => setApiKeyInput(event.target.value)}
                      />
                      <button type="button" className="secondary-button" style={{ marginTop: 0 }} disabled={!apiKeyInput.trim()} onClick={() => void handleSaveKey()}>
                        Save key
                      </button>
                      {keyStatus[provider] && (
                        <button type="button" className="icon-text-button" onClick={() => void handleClearKey()}>
                          Clear
                        </button>
                      )}
                    </div>
                    {provider === 'junie' && (
                      <span className="settings-inline-note">
                        Junie Lite uses your JetBrains Account sign-in (leave API key blank &amp; model as <code>auto</code>). Install via <code>npm install -g @jetbrains/junie-cli</code> or <code>curl -fsSL https://junie.jetbrains.com/install.sh | bash</code>, then run <code>junie</code> once to sign in. Gosseye Design MCP is also available with the legacy <code>orthese-design</code> server ID in <code>~/.junie/mcp/mcp.json</code>.
                      </span>
                    )}
                    {keyMessage && <span className="settings-inline-note" role="status">{keyMessage}</span>}
                  </div>

                  <div className="settings-key-row">
                    <button
                      type="button"
                      className="secondary-button"
                      style={{ marginTop: 0 }}
                      disabled={testStatus.state === 'testing'}
                      onClick={() => void handleTestConnection()}
                    >
                      {testStatus.state === 'testing' ? 'Testing…' : 'Test connection'}
                    </button>
                    {testStatus.message && (
                      <span className={`settings-inline-note${testStatus.state === 'error' ? ' is-error' : ''}`} role="status">
                        {testStatus.message}
                      </span>
                    )}
                  </div>

                  <label className="settings-checkbox">
                    <input
                      type="checkbox"
                      checked={assistant.animateCursors}
                      aria-label="Animate multiplayer AI agent cursors"
                      onChange={(event) => updateAssistant({ animateCursors: event.target.checked })}
                    />
                    <span>Animate multiplayer AI agent cursors while generating</span>
                  </label>

                  <label className="settings-checkbox">
                    <input
                      type="checkbox"
                      checked={assistant.defaultUseAstryx}
                      aria-label="Default AI generation to Astryx UI components"
                      onChange={(event) => updateAssistant({ defaultUseAstryx: event.target.checked })}
                    />
                    <span>Default AI Canvas Generator to Meta Astryx UI components</span>
                  </label>
                </div>
              </div>

              <div className="settings-group">
                <div>
                  <h2>AI Token Usage</h2>
                  <p>
                    Usage is collected only when a provider reports token counts. Junie CLI and providers that omit usage are not included; records stay on this device and are retained for up to one year.
                  </p>
                </div>
                <div style={{ display: 'grid', gap: 10 }}>
                  <div className="settings-key-row">
                    <span className="settings-inline-note">
                      {new Intl.NumberFormat().format(aiUsageTotals.requests)} requests · {new Intl.NumberFormat().format(aiUsageTotals.inputTokens)} input + {new Intl.NumberFormat().format(aiUsageTotals.outputTokens)} output tokens
                    </span>
                    <button
                      type="button"
                      className="secondary-button"
                      style={{ marginTop: 0 }}
                      disabled={aiUsageLoading}
                      onClick={() => void handleRefreshAiUsage()}
                    >
                      {aiUsageLoading ? 'Updating…' : 'Refresh usage'}
                    </button>
                    <button
                      type="button"
                      className="secondary-button"
                      style={{ marginTop: 0 }}
                      disabled={aiUsageLoading || aiUsage.length === 0}
                      onClick={() => void handleClearAiUsage()}
                    >
                      Clear history
                    </button>
                  </div>
                  {aiUsageMessage && <span className="settings-inline-note" role="status">{aiUsageMessage}</span>}
                  {aiUsage.length > 0 ? (
                    <div style={{ display: 'grid', gap: 8 }} role="list" aria-label="AI token usage by day">
                      {aiUsage.map((record) => (
                        <div
                          key={`${record.date}-${record.provider}-${record.model}`}
                          role="listitem"
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 10,
                            padding: '10px 12px',
                            borderRadius: 10,
                            border: '1px solid rgba(255,255,255,0.08)',
                            background: 'rgba(255,255,255,0.02)'
                          }}
                        >
                          <span style={{ display: 'grid', gap: 2 }}>
                            <strong>{AI_PROVIDER_PRESETS[record.provider].label} · {record.model}</strong>
                            <span style={{ fontSize: 12, opacity: 0.72 }}>
                              {new Date(`${record.date}T00:00:00.000Z`).toLocaleDateString()} · {record.requests} request{record.requests === 1 ? '' : 's'}
                            </span>
                          </span>
                          <span style={{ textAlign: 'right', fontSize: 12, whiteSpace: 'nowrap' }}>
                            {new Intl.NumberFormat().format(record.inputTokens)} in · {new Intl.NumberFormat().format(record.outputTokens)} out
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <span className="settings-inline-note">No provider-reported token usage recorded yet.</span>
                  )}
                </div>
              </div>

              <div className="settings-group">
                <div>
                  <h2>Agent Skills (SKILL.md)</h2>
                  <p>
                    Active skills are automatically injected into AI canvas generation, critique, themes, live code edits, and Junie CLI (<code>--skill-location</code>). Discovers skills in Gosseye Design, <code>~/.junie/skills</code>, and your project&apos;s <code>skills/</code>, <code>.junie/skills/</code>, or <code>.claude/skills/</code> folders.
                  </p>
                </div>
                <div style={{ display: 'grid', gap: 12 }}>
                  <div className="settings-key-row">
                    <button type="button" className="secondary-button" style={{ marginTop: 0 }} onClick={() => void handleRefreshSkills()}>
                      ↻ Scan Skills
                    </button>
                    {skillsStatus && <span className="settings-inline-note" role="status">{skillsStatus}</span>}
                  </div>

                  {installedSkills.length > 0 ? (
                    <div style={{ display: 'grid', gap: 8 }} role="list" aria-label="Discovered agent skills">
                      {installedSkills.map((skill) => {
                        const enabled = !assistant.disabledSkillIds.includes(skill.id)
                        return (
                          <div
                            key={skill.id}
                            role="listitem"
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: 10,
                              padding: '10px 12px',
                              borderRadius: 10,
                              border: '1px solid rgba(255,255,255,0.08)',
                              background: 'rgba(255,255,255,0.02)'
                            }}
                          >
                            <label className="settings-checkbox" style={{ flex: 1, alignItems: 'flex-start' }}>
                              <input
                                type="checkbox"
                                checked={enabled}
                                aria-label={`Enable skill ${skill.name}`}
                                onChange={(event) => handleToggleSkill(skill.id, event.target.checked)}
                              />
                              <span style={{ display: 'grid', gap: 2 }}>
                                <strong>{skill.name}</strong>
                                <span style={{ fontSize: 12, opacity: 0.72 }}>{skill.description}</span>
                              </span>
                            </label>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                              <Badge label={skill.source} variant="neutral" />
                              {skill.source === 'custom' && (
                                <button
                                  type="button"
                                  className="icon-text-button"
                                  onClick={() => void handleDeleteCustomSkill(skill)}
                                >
                                  Delete
                                </button>
                              )}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  ) : (
                    <span className="settings-inline-note">
                      Built-in, project, and <code>~/.junie/skills</code> entries appear here in the desktop app. Create a custom skill or install an upstream skill below.
                    </span>
                  )}

                  <div style={{ display: 'grid', gap: 8, paddingTop: 6, borderTop: '1px solid rgba(255,255,255,0.08)' }}>
                    <strong style={{ fontSize: 13 }}>Create Custom Skill (SKILL.md)</strong>
                    <input
                      aria-label="Custom skill name"
                      placeholder="Skill name (e.g. Brand Motion Rules)"
                      value={newSkillName}
                      onChange={(event) => setNewSkillName(event.target.value)}
                    />
                    <input
                      aria-label="Custom skill description"
                      placeholder="Short description"
                      value={newSkillDesc}
                      onChange={(event) => setNewSkillDesc(event.target.value)}
                    />
                    <textarea
                      aria-label="Custom skill instructions"
                      rows={3}
                      placeholder="Markdown instructions for the AI agent (e.g. Always use 8px spacing, high-contrast typography, and BoardUI components)…"
                      value={newSkillBody}
                      onChange={(event) => setNewSkillBody(event.target.value)}
                      style={{
                        width: '100%',
                        padding: '8px 10px',
                        borderRadius: 8,
                        border: '1px solid rgba(255,255,255,0.12)',
                        background: 'transparent',
                        color: 'inherit',
                        fontFamily: 'inherit',
                        fontSize: 12.5,
                        resize: 'vertical'
                      }}
                    />
                    <div>
                      <button
                        type="button"
                        className="secondary-button"
                        style={{ marginTop: 0 }}
                        disabled={!newSkillName.trim() || !newSkillBody.trim()}
                        onClick={() => void handleSaveCustomSkill()}
                      >
                        Save SKILL.md
                      </button>
                    </div>
                  </div>

                  <div style={{ display: 'grid', gap: 8, paddingTop: 6, borderTop: '1px solid rgba(255,255,255,0.08)' }}>
                    <strong style={{ fontSize: 13 }}>Install Upstream Agent Skills</strong>
                    {CURATED_UPSTREAM_SKILLS.map((item) => (
                      <div
                        key={item.id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 10,
                          padding: '8px 10px',
                          borderRadius: 8,
                          border: '1px solid rgba(255,255,255,0.08)'
                        }}
                      >
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontSize: 12.5, fontWeight: 600 }}>{item.name}</div>
                          <div style={{ fontSize: 11.5, opacity: 0.72 }}>{item.description}</div>
                          <code style={{ fontSize: 11, opacity: 0.65 }}>{item.installCommand}</code>
                        </div>
                        <button
                          type="button"
                          className="secondary-button"
                          style={{ marginTop: 0, flexShrink: 0 }}
                          disabled={installingUpstreamSkillId === item.id}
                          onClick={() => void handleInstallUpstreamSkill(item.id, item.name, item.installCommand)}
                        >
                          {installingUpstreamSkillId === item.id ? 'Installing…' : 'Install'}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}

          {activeSection === 'export' && (
            <>
              <div className="settings-group">
                <div>
                  <h2>Code Export Defaults</h2>
                  <p>Pick the default tab opened in the Export modal and your preferred local dev command.</p>
                </div>
                <div style={{ display: 'grid', gap: 10 }}>
                  <label className="settings-field">
                    <span>Default export format</span>
                    <select
                      aria-label="Default export format"
                      value={exportDefaults.defaultFormat}
                      onChange={(event) => updateExportDefaults({ defaultFormat: event.target.value as ExportPreferences['defaultFormat'] })}
                    >
                      <option value="react-tailwind">React + Tailwind</option>
                      <option value="astryx-react">Astryx React (@astryxdesign/core)</option>
                      <option value="nextjs">Next.js App Router</option>
                      <option value="html-css">Standalone HTML + CSS</option>
                    </select>
                  </label>
                  <label className="settings-field">
                    <span>Default development server command</span>
                    <input
                      aria-label="Default development server command"
                      placeholder="npm run dev"
                      value={exportDefaults.defaultDevCommand}
                      onChange={(event) => updateExportDefaults({ defaultDevCommand: event.target.value })}
                    />
                  </label>
                </div>
              </div>

              <div className="settings-group">
                <div>
                  <h2>MCP Server (t3code &amp; coding agents)</h2>
                  <p>Connect Gosseye Design directly to t3code or any MCP client to read projects, insert UI Kit components, export React + Tailwind code, and preview JSX diffs locally.</p>
                </div>
                <div style={{ display: 'grid', gap: 8 }}>
                  <pre className="mcp-config-block"><code>{MCP_CONFIG_SNIPPET}</code></pre>
                  <button type="button" className="secondary-button" style={{ marginTop: 0, justifySelf: 'start' }} onClick={() => void copyMcpConfig()}>
                    {copiedMcp ? 'Copied MCP config!' : 'Copy MCP config for t3code'}
                  </button>
                </div>
              </div>
            </>
          )}

          {activeSection === 'shortcuts' && (
            <>
              <div className="settings-group">
                <div>
                  <h2>Keyboard Shortcuts</h2>
                  <p>Quick reference for studio navigation, canvas editing, and AI workflows.</p>
                </div>
                <div style={{ display: 'grid', gap: 10 }}>
                  <input
                    aria-label="Filter keyboard shortcuts"
                    className="settings-shortcut-search"
                    placeholder="Filter shortcuts (e.g. zoom, AI, paste)…"
                    value={shortcutQuery}
                    onChange={(event) => setShortcutQuery(event.target.value)}
                  />
                  <div className="shortcut-table" role="list" aria-label="Keyboard shortcuts">
                    {filteredShortcuts.map((item) => (
                      <div className="shortcut-row" role="listitem" key={item.keys}>
                        <span>{item.action}</span>
                        <kbd className="command-kbd">{item.keys}</kbd>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="settings-group">
                <div>
                  <h2>Backup &amp; Reset</h2>
                  <p>Export or import your workspace preferences as JSON (API keys stay safely in your OS keychain and are never exported).</p>
                </div>
                <div style={{ display: 'grid', gap: 10 }}>
                  <div className="settings-key-row" style={{ flexWrap: 'wrap' }}>
                    <button type="button" className="secondary-button" style={{ marginTop: 0 }} onClick={handleExportSettings}>
                      Export settings JSON
                    </button>
                    <label className="secondary-button" style={{ marginTop: 0, cursor: 'pointer' }}>
                      Import settings JSON
                      <input type="file" accept=".json" className="sr-only" onChange={(event) => void handleImportSettings(event)} />
                    </label>
                    <button type="button" className="danger-text-button" onClick={handleResetDefaults}>
                      Reset to defaults
                    </button>
                  </div>
                  {dataMessage && <span className="settings-inline-note" role="status">{dataMessage}</span>}
                </div>
              </div>
            </>
          )}

          <div className="settings-local-note"><span className="status-dot" /> Preferences and design documents stay on this device.</div>
        </section>
      </div>
    </div>
  )
}

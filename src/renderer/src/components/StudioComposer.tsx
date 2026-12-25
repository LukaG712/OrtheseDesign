import { useState, type KeyboardEvent } from 'react'

export type StudioComposerProps = {
  providerLabel: string
  modelLabel: string
  activeAstryxName: string
  useAstryx: boolean
  onToggleUseAstryx: () => void
  onSubmitPrompt: (prompt: string, useAstryx: boolean) => void
  onOpenSettings: () => void
}

const QUICK_PROMPTS = [
  { label: 'SaaS Dashboard', prompt: 'Design a dark obsidian SaaS analytics dashboard with KPI stat cards, revenue area chart, and recent activity table.' },
  { label: 'Agent Chat', prompt: 'Design a modern AI agent workspace with sidebar threads, reasoning trace panel, and a two-row prompt composer.' },
  { label: 'Pricing Page', prompt: 'Design a clean 3-tier SaaS pricing section with highlighted Pro plan, feature checklist, and primary CTA buttons.' },
  { label: 'Poster Hero', prompt: 'Design a bold streetwear poster hero landing section with display typography, acid-lime accent badge, and launch CTA.' }
]

export function StudioComposer({
  providerLabel,
  modelLabel,
  activeAstryxName,
  useAstryx,
  onToggleUseAstryx,
  onSubmitPrompt,
  onOpenSettings
}: StudioComposerProps) {
  const [prompt, setPrompt] = useState('')

  function handleSubmit() {
    onSubmitPrompt(prompt.trim(), useAstryx)
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      handleSubmit()
    }
  }

  return (
    <div className="studio-composer" role="region" aria-label="Gosseye Design Studio Prompt Composer">
      <div className="studio-composer-input-wrap">
        <textarea
          aria-label="Describe a screen or component for AI agents to build"
          className="studio-composer-textarea"
          rows={2}
          placeholder="Describe a screen, dashboard, or component for AI agents to build…"
          value={prompt}
          onChange={(event) => setPrompt(event.target.value)}
          onKeyDown={handleKeyDown}
        />
      </div>

      <div className="studio-composer-chips" aria-label="Quick start prompts">
        {QUICK_PROMPTS.map((item) => (
          <button
            key={item.label}
            type="button"
            className="studio-composer-chip"
            onClick={() => setPrompt(item.prompt)}
          >
            ✦ {item.label}
          </button>
        ))}
      </div>

      <div className="studio-composer-controls">
        <div className="studio-composer-pills">
          <button
            type="button"
            className="studio-control-pill"
            title="Configure AI provider & model in Settings"
            onClick={onOpenSettings}
          >
            <span className="studio-pill-accent" aria-hidden="true">✦</span>
            <span>{providerLabel}</span>
            <span className="studio-pill-muted">· {modelLabel}</span>
          </button>
          <button
            type="button"
            className={`studio-control-pill${useAstryx ? ' is-on' : ''}`}
            aria-pressed={useAstryx}
            title="Generate with real @astryxdesign/core components"
            onClick={onToggleUseAstryx}
          >
            <span>Astryx {activeAstryxName}: {useAstryx ? 'On' : 'Off'}</span>
          </button>
          <button
            type="button"
            className="studio-control-pill is-safe"
            title="Context isolation, strict CSP, OS-keychain encryption & navigation guard active"
            onClick={onOpenSettings}
          >
            <span aria-hidden="true">🛡</span>
            <span>Sandbox: Strict</span>
          </button>
        </div>

        <div className="studio-composer-submit-group">
          <span className="studio-composer-hint">Enter ↵</span>
          <button
            type="button"
            className="studio-composer-send"
            aria-label="Launch AI canvas composer"
            onClick={handleSubmit}
          >
            ↑
          </button>
        </div>
      </div>
    </div>
  )
}

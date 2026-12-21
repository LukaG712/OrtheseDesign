import { useEffect, useRef, useState, type FormEvent } from 'react'

export type AiPromptOptions = {
  mode: 'new-frame' | 'refine-frame'
  useAstryx: boolean
}

type AiPromptBarProps = {
  open: boolean
  busy: boolean
  error?: string
  providerLabel: string
  activeFrameName?: string
  recentPrompts?: string[]
  defaultUseAstryx?: boolean
  initialPrompt?: string
  onConsumeInitialPrompt?: () => void
  onSubmit: (prompt: string, options: AiPromptOptions) => void
  onClose: () => void
  onOpenSettings?: () => void
}

const STARTER_PROMPTS = [
  'Modern SaaS hero section with CTA',
  '3-tier pricing card layout',
  'Clean sign-in modal card',
  'Analytics KPI summary header'
]

export function AiPromptBar({
  open,
  busy,
  error,
  providerLabel,
  activeFrameName,
  recentPrompts = [],
  defaultUseAstryx = true,
  initialPrompt,
  onConsumeInitialPrompt,
  onSubmit,
  onClose,
  onOpenSettings
}: AiPromptBarProps) {
  const [prompt, setPrompt] = useState(initialPrompt ?? '')
  const [mode, setMode] = useState<'new-frame' | 'refine-frame'>('new-frame')
  const [useAstryx, setUseAstryx] = useState(defaultUseAstryx)
  const inputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    setUseAstryx(defaultUseAstryx)
  }, [defaultUseAstryx])

  useEffect(() => {
    if (!activeFrameName && mode === 'refine-frame') {
      setMode('new-frame')
    }
  }, [activeFrameName, mode])

  useEffect(() => {
    if (open && initialPrompt) {
      setPrompt(initialPrompt)
      onConsumeInitialPrompt?.()
    }
  }, [open, initialPrompt, onConsumeInitialPrompt])

  useEffect(() => {
    if (!open) return
    const timerId = window.setTimeout(() => inputRef.current?.focus(), 0)
    return () => window.clearTimeout(timerId)
  }, [open])

  if (!open) return null

  function submitPrompt(text: string) {
    const trimmed = text.trim()
    if (!trimmed || busy) return
    onSubmit(trimmed, { mode: activeFrameName ? mode : 'new-frame', useAstryx })
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    submitPrompt(prompt)
  }

  return (
    <section className="ai-prompt-bar" aria-label="AI canvas generator">
      <div className="ai-prompt-header">
        <span className="ai-prompt-badge">✦ Ask AI · {providerLabel}</span>
        <div className="ai-prompt-toggles">
          <div className="ai-mode-pills" role="group" aria-label="Generation target">
            <button
              type="button"
              className={`ai-mode-pill${mode === 'new-frame' ? ' is-active' : ''}`}
              onClick={() => setMode('new-frame')}
            >
              New frame
            </button>
            <button
              type="button"
              className={`ai-mode-pill${mode === 'refine-frame' ? ' is-active' : ''}`}
              disabled={!activeFrameName}
              onClick={() => setMode('refine-frame')}
              title={activeFrameName ? `Refine “${activeFrameName}” in place` : 'Select a frame to refine'}
            >
              Refine {activeFrameName ? `“${activeFrameName}”` : 'frame'}
            </button>
          </div>
          <label className="ai-astryx-toggle">
            <input
              type="checkbox"
              checked={useAstryx}
              onChange={(event) => setUseAstryx(event.target.checked)}
            />
            <span>Astryx UI</span>
          </label>
          <button type="button" className="ai-prompt-close" aria-label="Close AI prompt" onClick={onClose}>×</button>
        </div>
      </div>

      <form className="ai-prompt-form" onSubmit={handleSubmit}>
        <input
          ref={inputRef}
          aria-label="AI canvas prompt"
          placeholder={mode === 'refine-frame' && activeFrameName
            ? `Describe how to improve “${activeFrameName}”…`
            : 'Describe a UI section or screen to generate onto the canvas…'}
          value={prompt}
          disabled={busy}
          onChange={(event) => setPrompt(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              event.preventDefault()
              onClose()
            }
          }}
        />
        <button type="submit" className="ai-prompt-submit" disabled={busy || !prompt.trim()}>
          {busy ? 'Agents building…' : mode === 'refine-frame' ? 'Refine' : 'Generate'}
        </button>
      </form>

      <div className="ai-starter-chips">
        <div className="ai-starter-chips-list">
          {(recentPrompts.length > 0 ? recentPrompts.slice(0, 3) : STARTER_PROMPTS).map((chip) => (
            <button
              key={chip}
              type="button"
              className="ai-starter-chip"
              disabled={busy}
              onClick={() => {
                setPrompt(chip)
                submitPrompt(chip)
              }}
            >
              {recentPrompts.length > 0 ? `↺ ${chip}` : chip}
            </button>
          ))}
        </div>
        <span className="ai-prompt-hint" aria-hidden="true">↵ Run · Esc Close</span>
      </div>

      {error && (
        <div className="ai-prompt-error" role="alert">
          <span>{error}</span>
          {onOpenSettings && (
            <button type="button" className="icon-text-button" onClick={onOpenSettings}>
              Open AI Settings
            </button>
          )}
        </div>
      )}
    </section>
  )
}

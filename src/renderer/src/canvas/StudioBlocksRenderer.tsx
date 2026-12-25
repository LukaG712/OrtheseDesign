import { useState, type ReactNode } from 'react'
import type { StudioBlockKind } from '../../../shared/studioCatalog'
import {
  IconCheck,
  IconCheckCircleFill,
  IconChevronDown,
  IconChevronRight,
  IconClose,
  IconFileCode,
  IconFolder,
  IconGoogle,
  IconHome,
  IconMail,
  IconPlus,
  IconSearch,
  IconShieldStar,
  IconSparkle
} from './studioIcons'

export function renderStudioBlock(
  kind: StudioBlockKind,
  interactive: boolean,
  onClick?: () => void
): ReactNode {
  switch (kind) {
    case 'agent-builder':
      return <BlockAgentBuilder interactive={interactive} onClick={onClick} />
    case 'context-quota':
      return <BlockContextQuota />
    case 'agent-progress':
      return <BlockAgentProgress />
    case 'reasoning-trace':
      return <BlockReasoningTrace interactive={interactive} />
    case 'auth-card':
      return <BlockAuthCard interactive={interactive} onClick={onClick} />
    case 'schedule-board':
      return <BlockScheduleBoard />
    case 'prompt-composer':
      return <BlockPromptComposer interactive={interactive} onClick={onClick} />
    case 'attachment-tray':
      return <BlockAttachmentTray />
    case 'agent-status-strip':
      return <BlockAgentStatusStrip />
    case 'composer-controls':
      return <BlockComposerControls interactive={interactive} />
    case 'data-grid':
      return <BlockDataGrid />
    case 'table-toolbar':
      return <BlockTableToolbar />
    case 'notification-center':
      return <BlockNotificationCenter />
    case 'setup-stepper':
      return <BlockSetupStepper interactive={interactive} />
    case 'preferences-dialog':
      return <BlockPreferencesDialog interactive={interactive} onClick={onClick} />
    case 'nav-rail':
      return <BlockNavRail interactive={interactive} />
    case 'kpi-strip':
      return <BlockKpiStrip />
    case 'execution-checklist':
      return <BlockExecutionChecklist />
    case 'research-sources':
      return <BlockResearchSources />
  }
}

/** 1. Agent Builder Card */
function BlockAgentBuilder({ interactive, onClick }: { interactive: boolean; onClick?: () => void }) {
  return (
    <div className="sk-card" style={{ width: '100%', padding: 14, borderRadius: 14, display: 'flex', flexDirection: 'column', gap: 11 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
          <span style={{ width: 30, height: 30, borderRadius: 9, background: 'var(--sk-btn-primary-bg)', boxShadow: 'var(--sk-btn-primary-shadow)', display: 'grid', placeItems: 'center', color: '#fff' }}>
            <IconSparkle size={15} />
          </span>
          <div>
            <div style={{ fontSize: 13.5, fontWeight: 600 }}>Configure Studio Agent</div>
            <div style={{ fontSize: 11.5, color: 'var(--sk-text-2)' }}>Role, model &amp; workspace tools</div>
          </div>
        </div>
        <span className="sk-chip sk-chip-lime" style={{ fontSize: 11 }}>Safe Mode</span>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
        <div className="sk-input-shell" style={{ height: 32, justifyContent: 'space-between', fontSize: 12 }}>
          <span>UI Architect</span>
          <IconChevronDown size={13} color="var(--sk-text-2)" />
        </div>
        <div className="sk-input-shell" style={{ height: 32, justifyContent: 'space-between', fontSize: 12 }}>
          <span>Claude 3.7</span>
          <IconChevronDown size={13} color="var(--sk-text-2)" />
        </div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 2 }}>
        <div style={{ display: 'flex', gap: 5 }}>
          <span className="sk-chip sk-chip-blue" style={{ fontSize: 11 }}>Canvas</span>
          <span className="sk-chip sk-chip-purple" style={{ fontSize: 11 }}>Tokens</span>
          <span className="sk-chip sk-chip-neutral" style={{ fontSize: 11 }}>Git</span>
        </div>
        <button type="button" className="sk-btn sk-btn-primary sk-btn-sm" onClick={interactive ? onClick : undefined}>
          Save Agent
        </button>
      </div>
    </div>
  )
}

/** 2. Context & Quota Card */
function BlockContextQuota() {
  return (
    <div className="sk-card" style={{ width: '100%', padding: 14, borderRadius: 14, display: 'flex', flexDirection: 'column', gap: 11 }}>
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 5 }}>
          <span style={{ fontWeight: 600 }}>Context Budget</span>
          <span style={{ color: 'var(--sk-text-2)', fontVariantNumeric: 'tabular-nums' }}>640k / 1M · 64%</span>
        </div>
        <div style={{ height: 6, borderRadius: 999, background: 'var(--sk-surface-3)', overflow: 'hidden' }}>
          <div style={{ width: '64%', height: '100%', borderRadius: 999, background: 'linear-gradient(90deg, #3392ff, #2b7fff)' }} />
        </div>
      </div>
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 5 }}>
          <span style={{ fontWeight: 500, color: 'var(--sk-text-2)' }}>Session Window</span>
          <span style={{ color: 'var(--sk-text-3)', fontVariantNumeric: 'tabular-nums' }}>32% · Resets in 3h 15m</span>
        </div>
        <div style={{ height: 6, borderRadius: 999, background: 'var(--sk-surface-3)', overflow: 'hidden' }}>
          <div style={{ width: '32%', height: '100%', borderRadius: 999, background: '#10b981' }} />
        </div>
      </div>
    </div>
  )
}

/** 3. Agent Run Progress */
function BlockAgentProgress() {
  return (
    <div className="sk-card" style={{ width: '100%', padding: 13, borderRadius: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <svg className="sk-spinner-svg" width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true" style={{ flexShrink: 0 }}>
          <circle cx="12" cy="12" r="9" stroke="var(--sk-surface-3)" strokeWidth="2.8" />
          <path d="M12 3a9 9 0 0 1 9 9" stroke="#3392ff" strokeWidth="2.8" strokeLinecap="round" />
        </svg>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, fontWeight: 600 }}>
            <span>Applying Visual Diff</span>
            <span style={{ color: 'var(--sk-accent-400)', fontVariantNumeric: 'tabular-nums' }}>68%</span>
          </div>
          <div style={{ fontSize: 11.5, color: 'var(--sk-text-2)', marginTop: 1 }}>
            Updating CanvasEditor.tsx → Verifying tests
          </div>
        </div>
      </div>
      <div style={{ height: 6, borderRadius: 999, background: 'var(--sk-surface-3)', overflow: 'hidden' }}>
        <div style={{ width: '68%', height: '100%', borderRadius: 999, background: 'linear-gradient(90deg, #3392ff, #6366f1)' }} />
      </div>
    </div>
  )
}

/** 4. Reasoning Trace Card */
function BlockReasoningTrace({ interactive }: { interactive: boolean }) {
  const [open, setOpen] = useState(true)
  const steps = [
    { text: 'Inspecting layout hierarchy', done: true },
    { text: 'Matching obsidian surface tokens', done: true },
    { text: 'Validating contrast ratios (AA+)', done: false }
  ]
  return (
    <div className="sk-card" style={{ width: '100%', padding: 13, borderRadius: 14, display: 'flex', flexDirection: 'column', gap: 9 }}>
      <button
        type="button"
        onClick={interactive ? () => setOpen((o) => !o) : undefined}
        style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'transparent', border: 0, padding: 0, color: 'var(--sk-text)', cursor: interactive ? 'pointer' : 'default' }}
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: 12.5, fontWeight: 600 }}>
          <IconSparkle size={14} color="#a855f7" />
          <span>Reasoning</span>
          <span style={{ fontSize: 11.5, fontWeight: 500, color: 'var(--sk-text-3)', fontVariantNumeric: 'tabular-nums' }}>1.8s</span>
        </span>
        <IconChevronDown size={14} color="var(--sk-text-2)" style={{ transform: open ? 'rotate(180deg)' : undefined }} />
      </button>
      {open && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, paddingLeft: 6, borderLeft: '1.5px solid var(--sk-border)' }}>
          {steps.map((s) => (
            <div key={s.text} style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 12, color: s.done ? 'var(--sk-text-2)' : 'var(--sk-text)' }}>
              <span style={{ width: 6, height: 6, borderRadius: 999, background: s.done ? '#10b981' : '#3392ff', flexShrink: 0 }} />
              <span>{s.text}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

/** 5. Sign-In Auth Card (BoardUI AuthCard) */
function BlockAuthCard({ interactive, onClick }: { interactive: boolean; onClick?: () => void }) {
  return (
    <div className="sk-card" style={{ width: '100%', padding: 18, borderRadius: 18, boxShadow: 'var(--sk-shadow-lg)', display: 'flex', flexDirection: 'column', gap: 11 }}>
      <div style={{ textAlign: 'center' }}>
        <div style={{ width: 32, height: 32, margin: '0 auto 8px', borderRadius: 9, background: 'var(--sk-btn-primary-bg)', boxShadow: 'var(--sk-btn-primary-shadow)', display: 'grid', placeItems: 'center', color: '#fff' }}>
          <IconShieldStar size={17} color="#ffffff" />
        </div>
        <div style={{ fontSize: 15, fontWeight: 600 }}>Sign in to Gosseye Design</div>
        <div style={{ fontSize: 12, color: 'var(--sk-text-2)', marginTop: 2 }}>Continue where your team left off.</div>
      </div>
      <button type="button" className="sk-btn sk-btn-secondary sk-btn-sm" style={{ width: '100%', height: 34 }}>
        <IconGoogle size={15} />
        <span>Continue with Google</span>
      </button>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={{ flex: 1, height: 1, background: 'var(--sk-border-subtle)' }} />
        <span style={{ fontSize: 11, color: 'var(--sk-text-3)' }}>or</span>
        <span style={{ flex: 1, height: 1, background: 'var(--sk-border-subtle)' }} />
      </div>
      <div className="sk-input-shell" style={{ height: 34, fontSize: 12.5 }}>
        <IconMail size={14} color="var(--sk-text-3)" />
        <span style={{ color: 'var(--sk-text-2)' }}>you@company.com</span>
      </div>
      <button type="button" className="sk-btn sk-btn-primary" style={{ width: '100%', height: 36 }} onClick={interactive ? onClick : undefined}>
        Continue with Email
      </button>
    </div>
  )
}

/** 6. Team Schedule Board */
function BlockScheduleBoard() {
  const days = ['Mon 7', 'Tue 8', 'Wed 9', 'Thu 10', 'Fri 11']
  const events = [
    { day: 0, title: 'Design Review', time: '10:00', bg: 'var(--sk-blue-bg)', color: 'var(--sk-blue-text)' },
    { day: 1, title: 'Kit v1.2 Ship', time: '14:00', bg: 'var(--sk-purple-bg)', color: 'var(--sk-purple-text)' },
    { day: 2, title: 'Token Sync', time: '11:30', bg: 'var(--sk-cyan-bg)', color: 'var(--sk-cyan-text)' },
    { day: 3, title: 'QA Sign-off', time: '16:00', bg: 'var(--sk-lime-bg)', color: 'var(--sk-lime-text)' },
    { day: 4, title: 'Release Cut', time: '15:00', bg: 'var(--sk-yellow-bg)', color: 'var(--sk-yellow-text)' }
  ]
  return (
    <div className="sk-card" style={{ width: '100%', borderRadius: 14, overflow: 'hidden' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px', borderBottom: '1px solid var(--sk-border-subtle)' }}>
        <span style={{ fontSize: 13.5, fontWeight: 600 }}>December 2026 · Release Calendar</span>
        <span className="sk-chip sk-chip-blue" style={{ fontSize: 11 }}>Week 49</span>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)' }}>
        {days.map((d, i) => {
          const ev = events[i]
          return (
            <div key={d} style={{ padding: 8, borderLeft: i > 0 ? '1px solid var(--sk-border-subtle)' : undefined, minHeight: 150, display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ fontSize: 11, fontWeight: 600, color: i === 1 ? 'var(--sk-accent-400)' : 'var(--sk-text-2)' }}>{d}</div>
              <div style={{ marginTop: i * 14, padding: '6px 7px', borderRadius: 7, background: ev.bg, color: ev.color, fontSize: 11, fontWeight: 600, lineHeight: 1.3 }}>
                <div>{ev.title}</div>
                <div style={{ opacity: 0.8, fontSize: 10, fontVariantNumeric: 'tabular-nums' }}>{ev.time}</div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

/** 7. Prompt Composer Bar */
function BlockPromptComposer({ interactive, onClick }: { interactive: boolean; onClick?: () => void }) {
  return (
    <div className="sk-card" style={{ width: '100%', padding: 12, borderRadius: 16, boxShadow: 'var(--sk-shadow-sm)', display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ fontSize: 13, color: 'var(--sk-text-2)', padding: '2px 4px' }}>
        Describe a frame, dashboard, or refine selection…
      </div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ width: 28, height: 28, borderRadius: 8, background: 'var(--sk-surface-3)', display: 'grid', placeItems: 'center', color: 'var(--sk-text-2)' }}>
            <IconPlus size={14} />
          </span>
          <span className="sk-chip sk-chip-neutral" style={{ height: 26, borderRadius: 8, fontSize: 11.5 }}>Claude 3.7</span>
          <span className="sk-chip sk-chip-blue" style={{ height: 26, borderRadius: 8, fontSize: 11.5 }}>Studio Kit</span>
        </div>
        <button type="button" className="sk-btn sk-btn-primary sk-btn-sm" onClick={interactive ? onClick : undefined}>
          <IconSparkle size={13} />
          Generate
        </button>
      </div>
    </div>
  )
}

/** 8. Attachment Tray */
function BlockAttachmentTray() {
  const files = [
    { name: 'wireframe.png', meta: '1.2 MB', pct: 100, color: '#10b981' },
    { name: 'tokens.json', meta: '24 KB', pct: 100, color: '#3392ff' },
    { name: 'spec.md', meta: '72%', pct: 72, color: '#a855f7' }
  ]
  return (
    <div style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 8 }}>
      {files.map((f) => (
        <div key={f.name} className="sk-card" style={{ flex: 1, padding: '7px 10px', borderRadius: 10, display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
          <span style={{ width: 26, height: 26, borderRadius: 7, background: 'var(--sk-surface-3)', display: 'grid', placeItems: 'center', color: f.color, flexShrink: 0 }}>
            <IconFileCode size={14} />
          </span>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ fontSize: 12, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{f.name}</div>
            <div style={{ fontSize: 10.5, color: 'var(--sk-text-3)' }}>{f.meta}</div>
          </div>
          <IconClose size={12} color="var(--sk-text-3)" />
        </div>
      ))}
    </div>
  )
}

/** 9. Agent Status Strip */
function BlockAgentStatusStrip() {
  return (
    <div className="sk-card" style={{ width: '100%', padding: '9px 13px', borderRadius: 999, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={{ width: 8, height: 8, borderRadius: 999, background: '#22c55e', boxShadow: '0 0 0 3px rgba(34,197,94,0.22)' }} />
        <span style={{ fontSize: 12.5, fontWeight: 600 }}>Studio Agent</span>
        <span className="sk-kbd">main</span>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <span className="sk-chip sk-chip-blue" style={{ fontSize: 11 }}>Live Edit</span>
        <span style={{ fontSize: 12, fontWeight: 600, fontVariantNumeric: 'tabular-nums', color: 'var(--sk-text-2)' }}>68%</span>
      </div>
    </div>
  )
}

/** 10. Composer Controls Panel */
function BlockComposerControls({ interactive }: { interactive: boolean }) {
  const [mode, setMode] = useState('Auto')
  return (
    <div className="sk-card" style={{ width: '100%', padding: 12, borderRadius: 14, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
      <div style={{ display: 'inline-flex', padding: 3, borderRadius: 9, background: 'var(--sk-segmented-track)', gap: 2 }}>
        {['Auto', 'Ask', 'Plan'].map((m) => (
          <button
            key={m}
            type="button"
            onClick={interactive ? () => setMode(m) : undefined}
            style={{
              height: 26,
              padding: '0 10px',
              borderRadius: 6,
              border: 0,
              background: mode === m ? 'var(--sk-segmented-thumb)' : 'transparent',
              color: mode === m ? 'var(--sk-text)' : 'var(--sk-text-2)',
              fontSize: 12,
              fontWeight: mode === m ? 600 : 500,
              cursor: interactive ? 'pointer' : 'default'
            }}
          >
            {m}
          </button>
        ))}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
        <span className="sk-chip sk-chip-purple" style={{ fontSize: 11.5 }}>Studio UI: On</span>
        <span className="sk-chip sk-chip-lime" style={{ fontSize: 11.5 }}>Sandbox: Safe</span>
      </div>
    </div>
  )
}

/** 11. Analytics Data Grid */
function BlockDataGrid() {
  const rows = [
    { id: '#201', org: 'Northstar AI', mrr: '$6,400', status: 'Active', tone: 'lime' as const },
    { id: '#202', org: 'Vektor Labs', mrr: '$4,250', status: 'Active', tone: 'lime' as const },
    { id: '#203', org: 'Kite Systems', mrr: '$2,100', status: 'Trial', tone: 'blue' as const }
  ]
  return (
    <div className="sk-card" style={{ width: '100%', borderRadius: 12, overflow: 'hidden' }}>
      <div style={{ display: 'grid', gridTemplateColumns: '64px 1.3fr 90px 84px', padding: '8px 12px', background: 'var(--sk-surface-2)', borderBottom: '1px solid var(--sk-border-subtle)', fontSize: 11, fontWeight: 600, color: 'var(--sk-text-2)' }}>
        <span>ID</span>
        <span>Organization</span>
        <span>MRR</span>
        <span style={{ textAlign: 'right' }}>Status</span>
      </div>
      {rows.map((r, idx) => (
        <div key={r.id} style={{ display: 'grid', gridTemplateColumns: '64px 1.3fr 90px 84px', alignItems: 'center', padding: '8px 12px', borderTop: idx > 0 ? '1px solid var(--sk-border-subtle)' : undefined, fontSize: 12.5 }}>
          <span style={{ fontFamily: 'var(--sk-font-mono)', fontSize: 11.5, color: 'var(--sk-text-3)' }}>{r.id}</span>
          <span style={{ fontWeight: 500 }}>{r.org}</span>
          <span style={{ fontVariantNumeric: 'tabular-nums', fontWeight: 600 }}>{r.mrr}</span>
          <span style={{ textAlign: 'right' }}>
            <span className={`sk-chip sk-chip-${r.tone}`} style={{ fontSize: 11 }}>{r.status}</span>
          </span>
        </div>
      ))}
    </div>
  )
}

/** 12. Table Action Toolbar */
function BlockTableToolbar() {
  return (
    <div className="sk-card" style={{ width: '100%', padding: '8px 12px', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={{ fontSize: 13.5, fontWeight: 600 }}>Invoices</span>
        <span className="sk-chip sk-chip-neutral" style={{ fontSize: 11 }}>2,410</span>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
        <div className="sk-input-shell" style={{ height: 30, width: 150, fontSize: 12, padding: '0 9px' }}>
          <IconSearch size={13} color="var(--sk-text-3)" />
          <span style={{ color: 'var(--sk-text-3)' }}>Search…</span>
        </div>
        <span className="sk-btn sk-btn-secondary sk-btn-sm">Filter</span>
        <span className="sk-btn sk-btn-primary sk-btn-sm">Export CSV</span>
      </div>
    </div>
  )
}

/** 13. Inbox Notification Panel */
function BlockNotificationCenter() {
  const items = [
    { initials: 'ML', bg: '#6366f1', title: 'Marcus commented on Dashboard v2', time: '2m ago', unread: true },
    { initials: 'SR', bg: '#10b981', title: 'Sofia approved Kit v1.2 tokens', time: '14m ago', unread: true },
    { initials: 'FW', bg: '#3392ff', title: 'Production build succeeded', time: '1h ago', unread: false }
  ]
  return (
    <div className="sk-card" style={{ width: '100%', borderRadius: 14, overflow: 'hidden', boxShadow: 'var(--sk-shadow-dropdown)' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 13px', borderBottom: '1px solid var(--sk-border-subtle)' }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: 13, fontWeight: 600 }}>
          Notifications
          <span className="sk-chip sk-chip-blue" style={{ fontSize: 10.5, padding: '1px 6px' }}>2</span>
        </span>
        <span style={{ fontSize: 11.5, color: 'var(--sk-accent-400)', fontWeight: 500 }}>Mark all read</span>
      </div>
      {items.map((n, i) => (
        <div key={n.title} style={{ display: 'flex', alignItems: 'center', gap: 9, padding: '9px 13px', borderTop: i > 0 ? '1px solid var(--sk-border-subtle)' : undefined }}>
          <span style={{ width: 26, height: 26, borderRadius: 999, background: n.bg, color: '#fff', fontSize: 10.5, fontWeight: 600, display: 'grid', placeItems: 'center', flexShrink: 0 }}>
            {n.initials}
          </span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 12, fontWeight: n.unread ? 600 : 400, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{n.title}</div>
            <div style={{ fontSize: 10.5, color: 'var(--sk-text-3)' }}>{n.time}</div>
          </div>
          {n.unread && <span style={{ width: 7, height: 7, borderRadius: 999, background: '#3392ff', flexShrink: 0 }} />}
        </div>
      ))}
    </div>
  )
}

/** 14. Setup Stepper Card */
function BlockSetupStepper({ interactive }: { interactive: boolean }) {
  const [tpl, setTpl] = useState('Analytics Hub')
  return (
    <div className="sk-card" style={{ width: '100%', padding: 14, borderRadius: 16, display: 'flex', flexDirection: 'column', gap: 11 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ fontSize: 13.5, fontWeight: 600 }}>Workspace Setup</span>
        <span style={{ fontSize: 11.5, color: 'var(--sk-text-2)' }}>Step 2 of 3</span>
      </div>
      <div style={{ display: 'flex', gap: 5 }}>
        <span style={{ flex: 1, height: 4, borderRadius: 999, background: '#3392ff' }} />
        <span style={{ flex: 1, height: 4, borderRadius: 999, background: '#3392ff' }} />
        <span style={{ flex: 1, height: 4, borderRadius: 999, background: 'var(--sk-surface-3)' }} />
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 7 }}>
        {['Analytics Hub', 'Agent Studio', 'Docs Portal'].map((name) => {
          const active = tpl === name
          return (
            <button
              key={name}
              type="button"
              onClick={interactive ? () => setTpl(name) : undefined}
              style={{
                padding: '9px 8px',
                borderRadius: 10,
                border: active ? '1.5px solid #3392ff' : '1px solid var(--sk-border)',
                background: active ? 'var(--sk-accent-soft)' : 'var(--sk-surface-2)',
                color: active ? 'var(--sk-accent-soft-text)' : 'var(--sk-text)',
                fontSize: 11.5,
                fontWeight: 600,
                cursor: interactive ? 'pointer' : 'default'
              }}
            >
              {name}
            </button>
          )
        })}
      </div>
    </div>
  )
}

/** 15. Preferences Dialog */
function BlockPreferencesDialog({ interactive, onClick }: { interactive: boolean; onClick?: () => void }) {
  const [tab, setTab] = useState('General')
  return (
    <div className="sk-card" style={{ width: '100%', height: '100%', minHeight: 200, borderRadius: 16, overflow: 'hidden', display: 'flex', boxShadow: 'var(--sk-shadow-lg)' }}>
      <div style={{ width: 138, padding: 10, background: 'var(--sk-surface-2)', borderRight: '1px solid var(--sk-border-subtle)', display: 'flex', flexDirection: 'column', gap: 3 }}>
        <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--sk-text-3)', padding: '4px 8px' }}>PREFERENCES</div>
        {['General', 'Canvas', 'AI Providers', 'Export', 'Shortcuts'].map((item) => (
          <button
            key={item}
            type="button"
            onClick={interactive ? () => setTab(item) : undefined}
            style={{
              textAlign: 'left',
              padding: '6px 9px',
              borderRadius: 7,
              border: 0,
              background: tab === item ? 'var(--sk-surface-3)' : 'transparent',
              color: tab === item ? 'var(--sk-text)' : 'var(--sk-text-2)',
              fontSize: 12,
              fontWeight: tab === item ? 600 : 500,
              cursor: interactive ? 'pointer' : 'default'
            }}
          >
            {item}
          </button>
        ))}
      </div>
      <div style={{ flex: 1, padding: 14, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 10 }}>
        <div>
          <div style={{ fontSize: 14, fontWeight: 600 }}>{tab} Settings</div>
          <div style={{ fontSize: 11.5, color: 'var(--sk-text-2)', marginTop: 2 }}>Configure local workspace defaults and sync.</div>
          <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div className="sk-input-shell" style={{ height: 32, fontSize: 12 }}>Gosseye Design Studio</div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 12 }}>
              <span>Snap elements to 8px grid</span>
              <span style={{ width: 32, height: 18, borderRadius: 999, background: 'var(--sk-checkbox-bg)', position: 'relative' }}>
                <span style={{ position: 'absolute', top: 2, right: 2, width: 14, height: 14, borderRadius: 999, background: '#fff' }} />
              </span>
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 7 }}>
          <span className="sk-btn sk-btn-secondary sk-btn-sm">Cancel</span>
          <button type="button" className="sk-btn sk-btn-primary sk-btn-sm" onClick={interactive ? onClick : undefined}>Save</button>
        </div>
      </div>
    </div>
  )
}

/** 16. Obsidian Navigation Rail (BoardUI DashboardSidebar) */
function BlockNavRail({ interactive }: { interactive: boolean }) {
  const [active, setActive] = useState('Canvas')
  const items = [
    { id: 'Home', icon: <IconHome size={14} /> },
    { id: 'Canvas', icon: <IconSparkle size={14} /> },
    { id: 'Projects', icon: <IconFolder size={14} /> },
    { id: 'Libraries', icon: <IconFileCode size={14} /> }
  ]
  return (
    <div className="sk-card" style={{ width: '100%', height: '100%', minHeight: 230, padding: 10, borderRadius: 16, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 10 }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '4px 6px' }}>
          <span style={{ width: 24, height: 24, borderRadius: 7, background: 'var(--sk-btn-primary-bg)', display: 'grid', placeItems: 'center', color: '#fff', fontSize: 11, fontWeight: 700 }}>O</span>
          <span style={{ fontSize: 13, fontWeight: 600 }}>Gosseye Design</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
          {items.map((it) => {
            const isSel = active === it.id
            return (
              <button
                key={it.id}
                type="button"
                onClick={interactive ? () => setActive(it.id) : undefined}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '7px 9px',
                  borderRadius: 9,
                  border: 0,
                  background: isSel ? 'var(--sk-btn-primary-bg)' : 'transparent',
                  boxShadow: isSel ? 'var(--sk-btn-primary-shadow)' : 'none',
                  color: isSel ? '#ffffff' : 'var(--sk-text-2)',
                  fontSize: 12.5,
                  fontWeight: isSel ? 600 : 500,
                  cursor: interactive ? 'pointer' : 'default'
                }}
              >
                {it.icon}
                <span>{it.id}</span>
              </button>
            )
          })}
        </div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 6px 2px', borderTop: '1px solid var(--sk-border-subtle)' }}>
        <span style={{ width: 24, height: 24, borderRadius: 999, background: '#6366f1', color: '#fff', fontSize: 10, fontWeight: 600, display: 'grid', placeItems: 'center' }}>EV</span>
        <div style={{ fontSize: 11.5, fontWeight: 500 }}>Elena Vance</div>
      </div>
    </div>
  )
}

/** 17. KPI Metric Strip (BoardUI StatCards) */
function BlockKpiStrip() {
  const stats = [
    { label: 'Monthly Revenue', value: '$184,200', delta: '+22.1%', tone: 'lime' as const },
    { label: 'Active Teams', value: '3,420', delta: '+14.8%', tone: 'lime' as const },
    { label: 'Retention', value: '98.4%', delta: '+1.2%', tone: 'blue' as const }
  ]
  return (
    <div style={{ width: '100%', display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
      {stats.map((s) => (
        <div key={s.label} className="sk-card" style={{ padding: 12, borderRadius: 12, display: 'flex', flexDirection: 'column', gap: 6 }}>
          <span style={{ fontSize: 11.5, color: 'var(--sk-text-2)', fontWeight: 500 }}>{s.label}</span>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 6 }}>
            <span style={{ fontSize: 18, fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>{s.value}</span>
            <span className={`sk-chip sk-chip-${s.tone}`} style={{ fontSize: 10.5, padding: '1px 6px' }}>{s.delta}</span>
          </div>
        </div>
      ))}
    </div>
  )
}

/** 18. Live Execution Checklist */
function BlockExecutionChecklist() {
  const rows = [
    { label: 'Parsed 48 source files', state: 'done' as const },
    { label: 'Staged 3 Tailwind diffs', state: 'done' as const },
    { label: 'Running verification suite', state: 'active' as const }
  ]
  return (
    <div className="sk-card" style={{ width: '100%', padding: 13, borderRadius: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
      {rows.map((r) => (
        <div key={r.label} style={{ display: 'flex', alignItems: 'center', gap: 9, fontSize: 12.5 }}>
          {r.state === 'done' ? (
            <IconCheckCircleFill size={16} color="#22c55e" />
          ) : (
            <svg className="sk-spinner-svg" width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <circle cx="12" cy="12" r="9" stroke="var(--sk-surface-3)" strokeWidth="3" />
              <path d="M12 3a9 9 0 0 1 9 9" stroke="#3392ff" strokeWidth="3" strokeLinecap="round" />
            </svg>
          )}
          <span style={{ color: r.state === 'done' ? 'var(--sk-text-2)' : 'var(--sk-text)', fontWeight: r.state === 'active' ? 600 : 400 }}>{r.label}</span>
        </div>
      ))}
    </div>
  )
}

/** 19. Research Sources Card */
function BlockResearchSources() {
  const sources = [
    { domain: 'react.dev', path: '/reference', tag: 'Docs' },
    { domain: 'tailwindcss.com', path: '/docs', tag: 'CSS' },
    { domain: 'boardui.com', path: '/components', tag: 'UI' }
  ]
  return (
    <div className="sk-card" style={{ width: '100%', padding: 13, borderRadius: 14, display: 'flex', flexDirection: 'column', gap: 9 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12.5, fontWeight: 600 }}>
          <IconSearch size={13} color="#3392ff" />
          Checked 3 sources
        </span>
        <span className="sk-chip sk-chip-lime" style={{ fontSize: 10.5, padding: '1px 6px' }}>
          <IconCheck size={10} /> Verified
        </span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
        {sources.map((s) => (
          <div key={s.domain} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '5px 8px', borderRadius: 8, background: 'var(--sk-surface-2)', fontSize: 12 }}>
            <span style={{ fontWeight: 500 }}>
              {s.domain}<span style={{ color: 'var(--sk-text-3)' }}>{s.path}</span>
            </span>
            <IconChevronRight size={13} color="var(--sk-text-3)" />
          </div>
        ))}
      </div>
    </div>
  )
}

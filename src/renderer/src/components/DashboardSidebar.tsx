import { useState, type ReactNode } from 'react'
import mascotFace from '../assets/mascot-face.png'
import type { Project } from '../workspace'

export type SidebarView = 'Home' | 'Canvas' | 'Projects' | 'Libraries' | 'Settings'
export type SidebarTabKey = 'home' | 'studio' | 'workspace'

export interface DashboardSidebarProps {
  activeView: SidebarView
  onNavigate: (view: SidebarView) => void
  projects: Project[]
  activeProjectId: string | null
  componentsCount: number
  workspaceName: string
  activeThemeName: string
  collapsed: boolean
  onToggleCollapse: () => void
  onOpenPalette: () => void
  onCreateProject: () => void
  onOpenProject: (project: Project) => void
  onOpenAiAssistant: () => void
}

const SITE_URL = 'https://frontwork-page.vercel.app/'
const REPO_URL = 'https://github.com/LukaG712/OrtheseDesign'

function formatRelativeAge(ts: number): string {
  const mins = Math.max(0, Math.floor((Date.now() - ts) / 60000))
  if (mins < 1) return 'now'
  if (mins < 60) return `${mins}m`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h`
  return `${Math.floor(hrs / 24)}d`
}

function IconHome() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 10.5 12 3l9 7.5" />
      <path d="M5.5 9.5V20a1 1 0 0 0 1 1h4v-6h3v6h4a1 1 0 0 0 1-1V9.5" />
    </svg>
  )
}

function IconSparkle() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z" />
      <path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15z" />
    </svg>
  )
}

function IconWorkspace() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="3" width="8" height="8" rx="2" />
      <rect x="13" y="3" width="8" height="8" rx="2" />
      <rect x="3" y="13" width="8" height="8" rx="2" />
      <rect x="13" y="13" width="8" height="8" rx="2" />
    </svg>
  )
}

function IconCanvas() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="4" width="18" height="16" rx="2.5" />
      <path d="M9 4v16" />
      <path d="M9 12h12" />
    </svg>
  )
}

function IconFolder() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z" />
    </svg>
  )
}

function IconLayers() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3 3 8l9 5 9-5-9-5z" />
      <path d="M3 13l9 5 9-5" />
      <path d="M3 17.5l9 5 9-5" />
    </svg>
  )
}

function IconSearch() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  )
}

function IconSettings() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.01a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.01a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
  )
}

function IconGlobe() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18" />
      <path d="M12 3a13.5 13.5 0 0 1 0 18 13.5 13.5 0 0 1 0-18z" />
    </svg>
  )
}

function IconPlus() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" aria-hidden="true">
      <path d="M12 5v14M5 12h14" />
    </svg>
  )
}

function IconCollapse({ collapsed }: { collapsed: boolean }) {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="4" width="18" height="16" rx="2.5" />
      <path d="M9 4v16" />
      {collapsed ? <path d="m13 9 3 3-3 3" /> : <path d="m15 9-3 3 3 3" />}
    </svg>
  )
}

function IconChevronDown({ open }: { open: boolean }) {
  return (
    <svg
      width="13"
      height="13"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={{ transform: open ? 'rotate(0deg)' : 'rotate(-90deg)', transition: 'transform 140ms ease' }}
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  )
}

function openExternal(url: string) {
  if (window.frontwork?.openExternal) {
    void window.frontwork.openExternal(url).catch(() => undefined)
    return
  }
  window.open(url, '_blank', 'noopener,noreferrer')
}

export function DashboardSidebar({
  activeView,
  onNavigate,
  projects,
  activeProjectId,
  componentsCount,
  workspaceName,
  activeThemeName,
  collapsed,
  onToggleCollapse,
  onOpenPalette,
  onCreateProject,
  onOpenProject,
  onOpenAiAssistant
}: DashboardSidebarProps) {
  const [activeTab, setActiveTab] = useState<SidebarTabKey>('home')
  const [projectsTreeOpen, setProjectsTreeOpen] = useState(true)

  const displayWorkspace = workspaceName.trim() || 'Orthese Design Studio'

  const tabs: { key: SidebarTabKey; label: string; icon: ReactNode }[] = [
    { key: 'home', label: 'Home', icon: <IconHome /> },
    { key: 'studio', label: 'Studio', icon: <IconSparkle /> },
    { key: 'workspace', label: 'Team', icon: <IconWorkspace /> }
  ]

  const primaryNav: { view: SidebarView; label: string; icon: ReactNode; badge?: number }[] = [
    { view: 'Home', label: 'Home', icon: <IconHome /> },
    { view: 'Canvas', label: 'Canvas', icon: <IconCanvas /> },
    { view: 'Projects', label: 'Projects', icon: <IconFolder />, badge: projects.length },
    { view: 'Libraries', label: 'Libraries', icon: <IconLayers />, badge: componentsCount }
  ]

  if (collapsed) {
    return (
      <aside className="bui-sidebar is-collapsed" aria-label="Sidebar navigation">
        <div className="bui-collapsed-top">
          <button
            type="button"
            className="bui-avatar-btn"
            onClick={() => onNavigate('Home')}
            aria-label="Orthese Design home"
            title="Orthese Design"
          >
            <img src={mascotFace} alt="" aria-hidden="true" className="bui-mascot-avatar" />
          </button>
          <button
            type="button"
            className="bui-icon-btn"
            onClick={onToggleCollapse}
            aria-label="Expand sidebar"
            title="Expand sidebar (Ctrl+\)"
          >
            <IconCollapse collapsed />
          </button>
        </div>

        <nav className="bui-nav-list" aria-label="Main navigation">
          {primaryNav.map((item) => (
            <button
              key={item.view}
              type="button"
              className={`bui-nav-row is-icon-only${activeView === item.view ? ' is-active' : ''}`}
              aria-label={item.label}
              title={item.label}
              aria-current={activeView === item.view ? 'page' : undefined}
              onClick={() => onNavigate(item.view)}
            >
              <span className="bui-nav-icon">{item.icon}</span>
            </button>
          ))}
        </nav>

        <div className="bui-footer-collapsed">
          <button
            type="button"
            className="bui-nav-row is-icon-only"
            aria-label="Quick Search"
            title="Quick Search (Ctrl+K)"
            onClick={onOpenPalette}
          >
            <span className="bui-nav-icon"><IconSearch /></span>
          </button>
          <button
            type="button"
            className={`bui-nav-row is-icon-only${activeView === 'Settings' ? ' is-active' : ''}`}
            aria-label="Settings"
            title="Settings"
            aria-current={activeView === 'Settings' ? 'page' : undefined}
            onClick={() => onNavigate('Settings')}
          >
            <span className="bui-nav-icon"><IconSettings /></span>
          </button>
        </div>
      </aside>
    )
  }

  return (
    <aside className="bui-sidebar" aria-label="Sidebar navigation">
      {/* BoardUI Top Segmented Tab Row */}
      <div className="bui-tab-row" role="tablist" aria-label="Sidebar sections">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.key
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              title={tab.label}
              className={`bui-tab-btn${isActive ? ' is-active' : ''}`}
              onClick={() => setActiveTab(tab.key)}
            >
              <span className="bui-tab-icon">{tab.icon}</span>
              {isActive && <span className="bui-tab-label">{tab.label}</span>}
            </button>
          )
        })}
        <button
          type="button"
          className="bui-collapse-inline"
          aria-label="Collapse sidebar"
          title="Collapse sidebar (Ctrl+\)"
          onClick={onToggleCollapse}
        >
          <IconCollapse collapsed={false} />
        </button>
      </div>

      {/* Tab-Specific Header: Home = user/brand + quick search; Team = workspace header; Studio = none */}
      {activeTab === 'home' && (
        <div className="bui-header-block">
          <button
            type="button"
            className="bui-profile-row"
            onClick={() => onNavigate('Home')}
            aria-label="Orthese Design home"
          >
            <span className="bui-avatar-ring">
              <img src={mascotFace} alt="" aria-hidden="true" className="bui-mascot-avatar" />
            </span>
            <span className="bui-profile-meta">
              <span className="bui-profile-name">Orthese Design</span>
              <span className="bui-profile-sub">{displayWorkspace}</span>
            </span>
          </button>

          <button
            type="button"
            className="bui-quick-search"
            onClick={onOpenPalette}
            aria-label="Quick Search"
          >
            <span className="bui-quick-search-left">
              <IconSearch />
              <span>Quick Search</span>
            </span>
            <kbd className="bui-kbd">⌘K</kbd>
          </button>
        </div>
      )}

      {activeTab === 'workspace' && (
        <div className="bui-header-block">
          <div className="bui-team-header-card">
            <span className="bui-avatar-ring">
              <img src={mascotFace} alt="" aria-hidden="true" className="bui-mascot-avatar" />
            </span>
            <span className="bui-profile-meta">
              <span className="bui-profile-name">{displayWorkspace}</span>
              <span className="bui-profile-sub">Theme · {activeThemeName}</span>
            </span>
          </div>
        </div>
      )}

      {/* Scrollable Body */}
      <div className="bui-scroll-body">
        {activeTab === 'home' && (
          <>
            <nav className="bui-nav-list" aria-label="Main navigation">
              {primaryNav.map((item) => (
                <button
                  key={item.view}
                  type="button"
                  className={`bui-nav-row${activeView === item.view ? ' is-active' : ''}`}
                  aria-label={item.label}
                  aria-current={activeView === item.view ? 'page' : undefined}
                  onClick={() => onNavigate(item.view)}
                >
                  <span className="bui-nav-left">
                    <span className="bui-nav-icon">{item.icon}</span>
                    <span className="bui-nav-text">{item.label}</span>
                  </span>
                  {typeof item.badge === 'number' && item.badge > 0 && (
                    <span className="bui-counter" aria-hidden="true">{item.badge}</span>
                  )}
                </button>
              ))}
            </nav>

            <div className="bui-section">
              <div className="bui-section-header">
                <button
                  type="button"
                  className="bui-section-toggle"
                  onClick={() => setProjectsTreeOpen((open) => !open)}
                >
                  <IconChevronDown open={projectsTreeOpen} />
                  <span>Recent projects</span>
                </button>
                <button
                  type="button"
                  className="bui-mini-add"
                  aria-label="Create new project from sidebar"
                  title="New Canvas Project"
                  onClick={onCreateProject}
                >
                  <IconPlus />
                </button>
              </div>
              {projectsTreeOpen && (
                projects.length > 0 ? (
                  <div className="bui-tree-list">
                    {projects.slice(0, 5).map((project) => (
                      <button
                        key={project.id}
                        type="button"
                        className={`bui-tree-item${activeProjectId === project.id && activeView === 'Canvas' ? ' is-active' : ''}`}
                        onClick={() => onOpenProject(project)}
                        title={project.name}
                      >
                        <span className="bui-tree-dot" aria-hidden="true" />
                        <span className="bui-tree-name">{project.name}</span>
                        <span className="bui-time-chip">{formatRelativeAge(project.updatedAt)}</span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="bui-empty-note">No projects yet</p>
                )
              )}
            </div>
          </>
        )}

        {activeTab === 'studio' && (
          <>
            <div className="bui-nav-list">
              <button type="button" className="bui-nav-row" onClick={onCreateProject}>
                <span className="bui-nav-left">
                  <span className="bui-nav-icon"><IconPlus /></span>
                  <span className="bui-nav-text">New canvas</span>
                </span>
              </button>
              <button type="button" className="bui-nav-row" onClick={onOpenAiAssistant}>
                <span className="bui-nav-left">
                  <span className="bui-nav-icon"><IconSparkle /></span>
                  <span className="bui-nav-text">AI Assistant</span>
                </span>
              </button>
              <button type="button" className="bui-nav-row" onClick={() => onNavigate('Libraries')}>
                <span className="bui-nav-left">
                  <span className="bui-nav-icon"><IconLayers /></span>
                  <span className="bui-nav-text">Customize kits</span>
                </span>
                <span className="bui-counter" aria-hidden="true">{componentsCount}</span>
              </button>
            </div>

            <div className="bui-section">
              <div className="bui-section-header">
                <span className="bui-section-title">Projects</span>
                <button
                  type="button"
                  className="bui-mini-add"
                  aria-label="Add project"
                  title="New project"
                  onClick={onCreateProject}
                >
                  <IconPlus />
                </button>
              </div>
              {projects.length > 0 ? (
                <div className="bui-tree-list">
                  {projects.map((project) => (
                    <button
                      key={project.id}
                      type="button"
                      className={`bui-tree-item${activeProjectId === project.id && activeView === 'Canvas' ? ' is-active' : ''}`}
                      onClick={() => onOpenProject(project)}
                      title={project.name}
                    >
                      <span className="bui-tree-dot" aria-hidden="true" />
                      <span className="bui-tree-name">{project.name}</span>
                      <span className="bui-time-chip">{formatRelativeAge(project.updatedAt)}</span>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="bui-empty-note">Start a canvas to see it here</p>
              )}
            </div>
          </>
        )}

        {activeTab === 'workspace' && (
          <div className="bui-nav-list">
            <button
              type="button"
              className={`bui-nav-row${activeView === 'Projects' ? ' is-active' : ''}`}
              onClick={() => onNavigate('Projects')}
            >
              <span className="bui-nav-left">
                <span className="bui-nav-icon"><IconFolder /></span>
                <span className="bui-nav-text">All projects</span>
              </span>
              <span className="bui-counter" aria-hidden="true">{projects.length}</span>
            </button>
            <button
              type="button"
              className={`bui-nav-row${activeView === 'Libraries' ? ' is-active' : ''}`}
              onClick={() => onNavigate('Libraries')}
            >
              <span className="bui-nav-left">
                <span className="bui-nav-icon"><IconLayers /></span>
                <span className="bui-nav-text">Design systems</span>
              </span>
              <span className="bui-counter" aria-hidden="true">{componentsCount}</span>
            </button>
            <button type="button" className="bui-nav-row" onClick={onOpenPalette}>
              <span className="bui-nav-left">
                <span className="bui-nav-icon"><IconSearch /></span>
                <span className="bui-nav-text">Command palette</span>
              </span>
              <kbd className="bui-kbd">⌘K</kbd>
            </button>
            <button type="button" className="bui-nav-row" onClick={() => openExternal(SITE_URL)}>
              <span className="bui-nav-left">
                <span className="bui-nav-icon"><IconGlobe /></span>
                <span className="bui-nav-text">Live UI Kits site</span>
              </span>
            </button>
            <button type="button" className="bui-nav-row" onClick={() => openExternal(REPO_URL)}>
              <span className="bui-nav-left">
                <span className="bui-nav-icon"><IconWorkspace /></span>
                <span className="bui-nav-text">GitHub repository</span>
              </span>
            </button>
          </div>
        )}
      </div>

      {/* Bottom Workspace Card (shown on Home & Studio tabs, omitted on Team tab per BoardUI spec) */}
      {activeTab !== 'workspace' && (
        <div className="bui-bottom-card">
          <span className="bui-avatar-ring is-sm">
            <img src={mascotFace} alt="" aria-hidden="true" className="bui-mascot-avatar" />
          </span>
          <div className="bui-bottom-card-meta">
            <span className="bui-bottom-card-title">{displayWorkspace}</span>
            <span className="bui-bottom-card-sub">frontwork-page.vercel.app</span>
          </div>
        </div>
      )}

      {/* BoardUI Footer Actions */}
      <div className="bui-footer-links">
        <button
          type="button"
          className="bui-footer-btn"
          onClick={() => openExternal(SITE_URL)}
        >
          <IconGlobe />
          <span>Website</span>
        </button>
        <button
          type="button"
          className={`bui-footer-btn${activeView === 'Settings' ? ' is-active' : ''}`}
          aria-label="Settings"
          aria-current={activeView === 'Settings' ? 'page' : undefined}
          onClick={() => onNavigate('Settings')}
        >
          <IconSettings />
          <span>Settings</span>
        </button>
      </div>
    </aside>
  )
}

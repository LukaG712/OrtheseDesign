import { useState } from 'react'
import {
  Archive,
  ChevronDown,
  Clock3,
  File,
  GraduationCap,
  Grid2X2,
  LayoutGrid,
  List,
  Menu,
  PenLine,
  Plus,
  Search,
  Settings,
  UsersRound
} from 'lucide-react'
import type { Project } from '../workspace'
import type { SidebarView } from './DashboardSidebar'
import { OrtheseBrandMark } from './OrtheseBrandMark'

type DashboardViewProps = {
  workspaceName: string
  projects: Project[]
  onNavigate: (view: SidebarView) => void
  onOpenProject: (project: Project) => void
  onOpenScratchpad: () => void
  onCreateProject: () => void
  onOpenPalette: () => void
}

function formatEditedAge(timestamp: number) {
  const days = Math.max(0, Math.floor((Date.now() - timestamp) / 86_400_000))
  if (days === 0) return 'Edited today'
  if (days === 1) return 'Edited yesterday'
  return `Edited ${days} days ago`
}

function WelcomePreview() {
  return (
    <div className="pd-welcome-preview" aria-hidden="true">
      <div className="pd-preview-sheet pd-preview-sheet-one">
        <i /><i /><i /><b /><i /><i /><em />
      </div>
      <div className="pd-preview-sheet pd-preview-sheet-two">
        <i /><b /><i /><i /><em /><i />
      </div>
      <div className="pd-preview-sheet pd-preview-sheet-three">
        <i /><i /><b /><em /><i /><i />
      </div>
      <div className="pd-preview-sheet pd-preview-sheet-four">
        <i /><b /><i /><em /><i />
      </div>
      <div className="pd-preview-sheet pd-preview-sheet-five">
        <i /><i /><em /><b /><i /><i />
      </div>
    </div>
  )
}

export function DashboardView({
  workspaceName,
  projects,
  onNavigate,
  onOpenProject,
  onOpenScratchpad,
  onCreateProject,
  onOpenPalette
}: DashboardViewProps) {
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')
  const [selectedId, setSelectedId] = useState('scratchpad')

  return (
    <div className={`paper-dashboard${sidebarOpen ? '' : ' is-sidebar-collapsed'}`}>
      <div className="pd-content">
        <header className="pd-topbar">
          <div className="pd-tabs">
            <button
              className="pd-menu-button"
              type="button"
              aria-label={sidebarOpen ? 'Collapse navigation' : 'Expand navigation'}
              aria-expanded={sidebarOpen}
              onClick={() => setSidebarOpen((open) => !open)}
            >
              <Menu size={18} strokeWidth={1.7} />
            </button>
            <button className="pd-tab is-active" type="button" aria-current="page" onClick={() => onNavigate('Home')}>
              <Grid2X2 size={17} strokeWidth={1.7} />
              <span>Dashboard</span>
            </button>
            <button className="pd-scratchpad-tab" type="button" onClick={onOpenScratchpad}>
              <File size={17} strokeWidth={1.6} />
              <span>Scratchpad</span>
            </button>
            <button className="pd-new-tab" type="button" aria-label="New tab" title="New file" onClick={onCreateProject}>
              <Plus size={19} strokeWidth={1.6} />
            </button>
          </div>
        </header>

        <div className="pd-layout">
          <aside className="pd-sidebar" aria-label="Dashboard navigation">
            <button className="pd-profile" type="button" onClick={() => onNavigate('Settings')}>
              <span className="pd-profile-avatar"><OrtheseBrandMark size={22} /></span>
              <span className="pd-profile-name">{workspaceName || 'Personal workspace'}</span>
              <ChevronDown size={14} strokeWidth={1.7} />
            </button>

            <button className="pd-search" type="button" onClick={onOpenPalette}>
              <Search size={16} strokeWidth={1.8} />
              <span>Search</span>
              <kbd>Ctrl+K</kbd>
            </button>

            <nav className="pd-nav-group" aria-label="Personal navigation">
              <button className="pd-nav-item is-current" type="button" aria-current="page" onClick={() => onNavigate('Home')}>
                <Clock3 size={17} strokeWidth={1.7} /><span>Recents</span>
              </button>
              <button className="pd-nav-item" type="button" onClick={() => onNavigate('Libraries')}>
                <GraduationCap size={17} strokeWidth={1.7} /><span>Learn</span>
              </button>
            </nav>

            <div className="pd-workspace-nav">
              <div className="pd-team-label">
                <UsersRound size={18} strokeWidth={1.7} />
                <span>{workspaceName || 'My workspace'}</span>
                <span className="pd-plan-badge">Free</span>
              </div>
              <nav className="pd-nav-group" aria-label="Workspace navigation">
                <button className="pd-nav-item" type="button" onClick={() => onNavigate('Projects')}>
                  <Grid2X2 size={17} strokeWidth={1.7} /><span>Files</span>
                </button>
                <button className="pd-nav-item is-unavailable" type="button" disabled title="Archive is not available yet">
                  <Archive size={17} strokeWidth={1.7} /><span>Archive</span>
                </button>
                <button className="pd-nav-item" type="button" onClick={() => onNavigate('Settings')}>
                  <Settings size={17} strokeWidth={1.7} /><span>Settings</span>
                </button>
              </nav>
            </div>

            <section className="pd-workspace-card" aria-label="Local workspace information">
              <strong>Work stays yours</strong>
              <p>Your files are saved in this browser. Export a project to back it up.</p>
              <button type="button" onClick={() => onNavigate('Settings')}>
                <Settings size={15} strokeWidth={1.7} /> Workspace settings
              </button>
            </section>

            <div className="pd-sidebar-footer">
              <button type="button" onClick={() => onNavigate('Libraries')}>What’s new</button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => {
                  const url = 'https://github.com/LukaG712/OrtheseDesign/issues'
                  if (window.frontwork?.openExternal) {
                    void window.frontwork.openExternal(url).catch(() => undefined)
                  } else {
                    window.open(url, '_blank', 'noopener,noreferrer')
                  }
                }}
              >
                Feedback
              </button>
            </div>
          </aside>

          <main className="pd-main">
            <div className="pd-main-heading">
              <h1>Recents</h1>
              <div className="pd-main-actions">
                <div className="pd-view-toggle" role="group" aria-label="Recent files view">
                  <button
                    className={viewMode === 'grid' ? 'is-selected' : ''}
                    type="button"
                    aria-label="Grid view"
                    aria-pressed={viewMode === 'grid'}
                    onClick={() => setViewMode('grid')}
                  >
                    <LayoutGrid size={17} strokeWidth={1.7} />
                  </button>
                  <button
                    className={viewMode === 'list' ? 'is-selected' : ''}
                    type="button"
                    aria-label="List view"
                    aria-pressed={viewMode === 'list'}
                    onClick={() => setViewMode('list')}
                  >
                    <List size={17} strokeWidth={1.7} />
                  </button>
                </div>
                <button className="pd-create-button" type="button" onClick={onCreateProject}>
                  <Plus size={16} strokeWidth={1.8} /><span>New file</span>
                </button>
              </div>
            </div>

            <div className={`pd-card-grid${viewMode === 'list' ? ' is-list' : ''}`}>
              <button
                className={`pd-file-card${selectedId === 'scratchpad' ? ' is-selected' : ''}`}
                type="button"
                aria-pressed={selectedId === 'scratchpad'}
                onClick={() => {
                  setSelectedId('scratchpad')
                  onOpenScratchpad()
                }}
              >
                <span className="pd-card-heading">
                  <span className="pd-card-title-group">
                    <span className="pd-card-title">Scratchpad <PenLine size={15} strokeWidth={1.7} /></span>
                    <span className="pd-card-subtitle">Your permanent draft</span>
                  </span>
                  <span className="pd-card-avatar"><OrtheseBrandMark size={22} /></span>
                </span>
                <span className="pd-card-preview pd-scratchpad-preview" aria-hidden="true" />
              </button>

              {projects.map((project) => (
                <button
                  className={`pd-file-card${selectedId === project.id ? ' is-selected' : ''}`}
                  key={project.id}
                  type="button"
                  aria-pressed={selectedId === project.id}
                  onClick={() => {
                    setSelectedId(project.id)
                    onOpenProject(project)
                  }}
                >
                  <span className="pd-card-heading">
                    <span className="pd-card-title-group">
                      <span className="pd-card-title">{project.name}</span>
                      <span className="pd-card-subtitle">{formatEditedAge(project.updatedAt)}</span>
                    </span>
                    <span className="pd-card-avatar"><OrtheseBrandMark size={22} /></span>
                  </span>
                  <span className="pd-card-preview pd-scratchpad-preview pd-project-preview" aria-hidden="true">
                    <span className="pd-project-page"><i /><i /><b /><em /></span>
                  </span>
                </button>
              ))}

              <button
                className={`pd-file-card${selectedId === 'welcome' ? ' is-selected' : ''}`}
                type="button"
                aria-pressed={selectedId === 'welcome'}
                onClick={() => {
                  setSelectedId('welcome')
                  onNavigate('Libraries')
                }}
              >
                <span className="pd-card-heading">
                  <span className="pd-card-title-group">
                    <span className="pd-card-title">Welcome to Orthese</span>
                    <span className="pd-card-subtitle">Explore your design workspace</span>
                  </span>
                  <span className="pd-card-avatar"><OrtheseBrandMark size={22} /></span>
                </span>
                <span className="pd-card-preview pd-welcome-card-preview"><WelcomePreview /></span>
              </button>
            </div>
          </main>
        </div>
      </div>
    </div>
  )
}
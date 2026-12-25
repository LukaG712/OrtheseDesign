import type { SidebarView } from './DashboardSidebar'
import { OrtheseEmptyEmblem, OrtheseHeroEmblem } from './OrtheseBrandMark'
import { StudioComposer } from './StudioComposer'
import type { Project } from '../workspace'

type HomeViewProps = {
  onNavigate: (view: SidebarView) => void
  projects: Project[]
  onOpenProject: (project: Project) => void
  aiAvailable?: boolean
  onStartAi: (prompt?: string, useAstryx?: boolean) => void
  providerLabel: string
  modelLabel: string
  activeAstryxName: string
  useAstryx: boolean
  onToggleUseAstryx: () => void
}

export function HomeView({
  onNavigate,
  projects,
  onOpenProject,
  aiAvailable = true,
  onStartAi,
  providerLabel,
  modelLabel,
  activeAstryxName,
  useAstryx,
  onToggleUseAstryx
}: HomeViewProps) {
  return (
    <div className="page-content home-content">
      <section className="welcome-card studio-launchpad">
        <div className="welcome-copy">
          <div className="launchpad-hero-row">
            <div>
              <div className="eyebrow"><span className="eyebrow-line" /> GOSSEYE DESIGN · YOUR STUDIO</div>
              <h1>Make interfaces<br />your way.</h1>
              <p>{aiAvailable ? 'Start by hand, bring a real project into your workspace, and use AI only when it helps. Your design decisions stay yours.' : 'Start by hand, organize projects, and explore design materials. Your work stays in this browser profile.'}</p>
            </div>
            <OrtheseHeroEmblem />
          </div>
        </div>
      </section>

      <section className="section-block">
        <div className="section-heading">
          <div>
            <div className="eyebrow muted-eyebrow">CHOOSE YOUR WORKFLOW</div>
            <h2>Start with the way you want to work</h2>
          </div>
          {aiAvailable && <span className="section-note">Manual design comes first. AI is optional.</span>}
        </div>
        <div className="start-grid">
          <button className="start-card start-card-primary" onClick={() => onNavigate('Canvas')}>
            <span className="start-icon canvas-icon">▧</span>
            <span className="start-card-copy"><strong>Start with a blank canvas</strong><small>Shape an idea by hand, from the first move</small></span>
            <span className="card-arrow">↗</span>
          </button>
          <button className="start-card" onClick={() => onNavigate('Projects')}>
            <span className="start-icon project-icon">▤</span>
            <span className="start-card-copy"><strong>Open a project</strong><small>Continue or organize your design work</small></span>
            <span className="card-arrow">↗</span>
          </button>
          <button className="start-card" onClick={() => onNavigate('Libraries')}>
            <span className="start-icon library-icon">◫</span>
            <span className="start-card-copy"><strong>Explore design materials</strong><small>Browse kits, themes, components and tokens</small></span>
            <span className="card-arrow">↗</span>
          </button>
        </div>
      </section>

      {aiAvailable && <section className="optional-ai-section" aria-label="Optional AI assistance">
        <div className="section-heading">
          <div>
            <div className="eyebrow muted-eyebrow">WHEN IT HELPS</div>
            <h2>Bring AI into your process</h2>
            <p className="optional-ai-description">Start with a prompt or a quick direction, then keep shaping the result manually.</p>
          </div>
        </div>
        <StudioComposer
          providerLabel={providerLabel}
          modelLabel={modelLabel}
          activeAstryxName={activeAstryxName}
          useAstryx={useAstryx}
          onToggleUseAstryx={onToggleUseAstryx}
          onSubmitPrompt={(promptText, astryxFlag) => onStartAi(promptText, astryxFlag)}
          onOpenSettings={() => onNavigate('Settings')}
        />
      </section>}

      <section className="recent-section">
        <div className="section-heading recent-heading">
          <div>
            <div className="eyebrow muted-eyebrow">PICK UP WHERE YOU LEFT OFF</div>
            <h2>Recent work</h2>
          </div>
        </div>
        {projects.length ? (
          <div className="recent-project-grid">
            {projects.slice(0, 3).map((project) => <button className="recent-project-card" key={project.id} onClick={() => onOpenProject(project)}>
              <span className="recent-project-thumb" aria-hidden="true">▤</span><span><strong>{project.name}</strong><small>Updated {new Date(project.updatedAt).toLocaleDateString()}</small></span><span className="card-arrow" aria-hidden="true">↗</span>
            </button>)}
            <button className="text-button recent-all-button" onClick={() => onNavigate('Projects')}>All projects <span aria-hidden="true">→</span></button>
          </div>
        ) : (
          <div className="empty-recent">
            <OrtheseEmptyEmblem />
            <div><strong>Your next project starts here</strong><p>Create a project or canvas to wake up your workspace.</p></div>
            <button className="text-button" onClick={() => onNavigate('Projects')}>Create a project <span aria-hidden="true">→</span></button>
          </div>
        )}
      </section>
    </div>
  )
}
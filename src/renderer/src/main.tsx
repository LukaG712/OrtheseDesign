import './browserBridge'
import React from 'react'
import ReactDOM from 'react-dom/client'
import '@astryxdesign/core/astryx.css'
import '@astryxdesign/theme-neutral/theme.css'
import '@astryxdesign/theme-matcha/theme.css'
import '@astryxdesign/theme-butter/theme.css'
import '@astryxdesign/theme-chocolate/theme.css'
import '@astryxdesign/theme-stone/theme.css'
import '@astryxdesign/theme-gothic/theme.css'
import '@astryxdesign/theme-y2k/theme.css'
import './styles/tailwind-upstream.css'
import App from './App'
import './styles.css'
import './styles/studioKit.css'

if (typeof document !== 'undefined') {
  const enforceDark = () => {
    if (document.documentElement.getAttribute('data-theme') !== 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark')
    }
    if (!document.documentElement.classList.contains('dark')) {
      document.documentElement.classList.add('dark')
    }
  }
  enforceDark()
  new MutationObserver(enforceDark).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme', 'class']
  })
}

type ErrorBoundaryState = { error: Error | null }

class ErrorBoundary extends React.Component<{ children: React.ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error }
  }

  render() {
    if (this.state.error) {
      return (
        <div style={{ padding: 32, minHeight: '100vh', fontFamily: 'system-ui, sans-serif', color: '#ececf0', background: '#09090b' }}>
          <h1 style={{ margin: '0 0 8px', fontSize: 20 }}>Gosseye Design encountered a render error</h1>
          <p style={{ margin: '0 0 12px', color: '#a1a1aa', fontSize: 13 }}>{this.state.error.message}</p>
          <pre style={{ padding: 12, borderRadius: 8, background: '#16161b', color: '#ececf0', border: '1px solid rgba(255, 255, 255, 0.1)', overflow: 'auto', fontSize: 12 }}>
            {this.state.error.stack}
          </pre>
        </div>
      )
    }
    return this.props.children
  }
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>
)
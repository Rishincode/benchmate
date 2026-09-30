import { Component, type ErrorInfo, type ReactNode } from 'react'

interface State {
  error: Error | null
}

/** Last line of defence: never show a blank page. */
export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Benchmate crashed:', error, info.componentStack)
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <div style={{ minHeight: '100dvh', display: 'grid', placeItems: 'center', padding: 24 }}>
        <div className="card card--raised" style={{ maxWidth: 460, padding: 28 }}>
          <div className="eyebrow">Something broke</div>
          <h1 style={{ fontSize: 'var(--fs-xl)', margin: '8px 0 10px' }}>That wasn’t supposed to happen.</h1>
          <p className="soft" style={{ marginBottom: 18 }}>
            Your data is saved in this browser and is safe. Reloading usually fixes it. If it keeps happening, export a backup
            from Settings first.
          </p>
          <pre className="mono muted" style={{ fontSize: 12, whiteSpace: 'pre-wrap', marginBottom: 18 }}>
            {this.state.error.message}
          </pre>
          <button type="button" className="btn btn--primary" onClick={() => window.location.reload()}>
            Reload
          </button>
        </div>
      </div>
    )
  }
}

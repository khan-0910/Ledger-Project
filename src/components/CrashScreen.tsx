import React from 'react'

/**
 * Last line of defence: if anything below throws while rendering, show what
 * happened and a way out instead of a blank navy page. Saved data is never
 * touched from here.
 */
export class CrashScreen extends React.Component<{ children: React.ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null }

  static getDerivedStateFromError(error: Error) {
    return { error }
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('Ledger crashed:', error, info.componentStack)
  }

  render() {
    const { error } = this.state
    if (!error) return this.props.children
    const home = import.meta.env.BASE_URL
    return (
      <div className="crash" role="alert">
        <h1>Something broke on this page</h1>
        <p>Your saved data is safe. Reloading usually fixes it.</p>
        <div className="crash-actions">
          <button type="button" onClick={() => location.reload()}>Reload</button>
          <a href={home}>Go to the homepage</a>
        </div>
        <details>
          <summary>What went wrong</summary>
          <pre>{error.name}: {error.message}</pre>
        </details>
      </div>
    )
  }
}

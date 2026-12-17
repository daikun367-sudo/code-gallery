import { Component, type ReactNode } from 'react'
import { ErrorBox } from './ui'

function reloadLatest() {
  const url = new URL(location.href)
  url.searchParams.set('v', String(Date.now()))
  location.replace(url)
}

export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <main className="mx-auto max-w-lg px-4 py-20">
        <ErrorBox message="画面を表示できませんでした。読みこみ直してください。" onRetry={reloadLatest} />
      </main>
    )
  }
}

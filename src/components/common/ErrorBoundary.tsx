import { Component, type ErrorInfo, type ReactNode } from 'react'

interface ErrorBoundaryProps {
  children: ReactNode
}

interface ErrorBoundaryState {
  error: Error | null
}

/** 统一捕获渲染期异常，避免整站白屏。 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('[STUDY ROOM] 页面渲染失败', error, info.componentStack)
  }

  render(): ReactNode {
    const { error } = this.state
    if (!error) return this.props.children

    return (
      <div className="flex min-h-dvh items-center justify-center bg-paper p-6">
        <div className="w-full max-w-md rounded-2xl border border-line bg-card p-6 shadow-sm">
          <h1 className="text-lg font-semibold text-ink">页面暂时无法加载</h1>
          <p className="mt-2 text-sm text-muted">发生了一个渲染错误，可以重试或刷新页面。</p>
          <pre className="mt-4 overflow-auto rounded-lg bg-surface p-3 text-xs text-ink">{error.message}</pre>
          <button
            type="button"
            onClick={() => this.setState({ error: null })}
            className="mt-4 rounded-lg bg-ink px-4 py-2 text-sm font-medium text-paper hover:opacity-80"
          >
            重试
          </button>
        </div>
      </div>
    )
  }
}

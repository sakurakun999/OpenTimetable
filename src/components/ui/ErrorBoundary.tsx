import { Component, ReactNode, ErrorInfo } from 'react'
import { AlertTriangle, RotateCcw, Home } from 'lucide-react'

interface Props {
  children: ReactNode
}

interface State {
  hasError: boolean
  error: Error | null
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error in ErrorBoundary:', error, errorInfo)
  }

  handleReload = () => {
    window.location.reload()
  }

  handleGoHome = () => {
    window.location.href = '/'
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-dvh flex items-center justify-center p-4 bg-background text-foreground">
          <div className="w-full max-w-md p-6 sm:p-8 rounded-2xl border border-destructive/20 bg-card/80 glass shadow-xl text-center space-y-5 animate-fade-in">
            <div className="inline-flex p-3 rounded-2xl bg-destructive/10 text-destructive mb-1">
              <AlertTriangle className="w-8 h-8" />
            </div>

            <div className="space-y-2">
              <h1 className="text-xl font-bold tracking-tight">予期せぬエラーが発生しました</h1>
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                画面の表示中に問題が発生しました。ページを再読み込みするか、ホーム画面に戻ってお試しください。
              </p>
            </div>

            {this.state.error && (
              <div className="text-left bg-muted/40 border border-border/60 rounded-xl p-3 text-xs font-mono text-muted-foreground break-all max-h-32 overflow-y-auto">
                {this.state.error.message}
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
              <button
                type="button"
                onClick={this.handleReload}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground font-bold text-sm shadow-xs hover:opacity-90 transition-opacity cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <RotateCcw className="w-4 h-4" />
                <span>再読み込み</span>
              </button>

              <button
                type="button"
                onClick={this.handleGoHome}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-secondary border border-border text-foreground font-semibold text-sm hover:bg-secondary/80 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <Home className="w-4 h-4" />
                <span>ホームへ戻る</span>
              </button>
            </div>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}

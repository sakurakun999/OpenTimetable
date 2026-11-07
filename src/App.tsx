import { lazy, Suspense } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { ToastProvider } from './components/ui/Toast'
import { ErrorBoundary } from './components/ui/ErrorBoundary'

// 画面コンポーネントを動的にロード
const ViewScreen = lazy(() => import('./components/ViewScreen').then(m => ({ default: m.ViewScreen })))
const AdminScreen = lazy(() => import('./components/AdminScreen').then(m => ({ default: m.AdminScreen })))
const ApiDocsScreen = lazy(() => import('./components/ApiDocsScreen').then(m => ({ default: m.ApiDocsScreen })))
const ChangelogScreen = lazy(() => import('./components/ChangelogScreen').then(m => ({ default: m.ChangelogScreen })))
const NotFoundScreen = lazy(() => import('./components/NotFoundScreen').then(m => ({ default: m.NotFoundScreen })))

// 極限までシンプルなローディング表示
function LoadingScreen() {
  return (
    <div 
      className="flex min-h-dvh w-full items-center justify-center bg-background text-muted-foreground select-none" 
      role="status" 
      aria-live="polite"
    >
      <span className="text-sm font-medium tracking-wider text-muted-foreground/80 animate-pulse">
        読み込み中…
      </span>
    </div>
  )
}

function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <BrowserRouter>
          <Suspense fallback={<LoadingScreen />}>
            <Routes>
              <Route path="/" element={<ViewScreen />} />
              <Route path="/admin" element={<AdminScreen />} />
              <Route path="/docs" element={<ApiDocsScreen />} />
              <Route path="/changelog" element={<ChangelogScreen />} />
              <Route path="*" element={<NotFoundScreen />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </ToastProvider>
    </ErrorBoundary>
  )
}

export default App

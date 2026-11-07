import React from 'react'
import { Mail, KeyRound, Loader2, ArrowLeft, ShieldAlert } from 'lucide-react'

interface AdminLoginFormProps {
  email: string
  setEmail: (email: string) => void
  password: string
  setPassword: (password: string) => void
  loginSubmitting: boolean
  handleLogin: (e: React.FormEvent) => void
  onBack: () => void
}

export function AdminLoginForm({
  email,
  setEmail,
  password,
  setPassword,
  loginSubmitting,
  handleLogin,
  onBack
}: AdminLoginFormProps) {
  return (
    <div className="min-h-dvh bg-background text-foreground flex items-center justify-center p-4 pt-safe pb-safe transition-colors duration-200">
      {/* Top Warning Stripe */}
      <div className="absolute top-0 left-0 right-0 h-1.5 bg-rose-600" />
      
      <div className="w-full max-w-md rounded-2xl border border-rose-500/20 bg-card/60 glass p-8 shadow-2xl relative overflow-hidden">
        {/* Back button */}
        <button 
          type="button"
          onClick={onBack} 
          className="absolute top-4 left-4 flex items-center gap-1.5 text-muted-foreground hover:text-foreground text-sm font-bold transition-colors p-1.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
        >
          <ArrowLeft className="size-4" />
          <span>閲覧画面へ</span>
        </button>

        <div className="text-center mt-4 mb-8">
          <div className="relative inline-block mb-3">
            <img 
              src="/favicon.svg" 
              alt="OpenTimetable アプリアイコン" 
              width="64" 
              height="64" 
              className="size-16 rounded-2xl shadow-md mx-auto object-contain"
            />
            <div className="absolute -bottom-1 -right-1 p-1 rounded-full bg-rose-500 text-white shadow-xs">
              <ShieldAlert className="size-3.5" />
            </div>
          </div>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight text-foreground text-balance">管理者ポータル</h1>
          <p className="text-xs text-rose-600 dark:text-rose-400 font-bold tracking-wider mt-1">
            管理者専用セキュアアクセス
          </p>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label htmlFor="admin-email" className="block text-sm font-bold text-foreground mb-1.5">
              管理者メールアドレス
            </label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-3.5 size-4 text-muted-foreground" />
              <input
                id="admin-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@example.com"
                autoComplete="email"
                spellCheck={false}
                autoCapitalize="none"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-secondary/50 border border-border text-foreground placeholder-muted-foreground text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 transition-all"
                required
              />
            </div>
          </div>

          <div>
            <label htmlFor="admin-password" className="block text-sm font-bold text-foreground mb-1.5">
              パスワード
            </label>
            <div className="relative">
              <KeyRound className="absolute left-3.5 top-3.5 size-4 text-muted-foreground" />
              <input
                id="admin-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                autoComplete="current-password"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-secondary/50 border border-border text-foreground placeholder-muted-foreground text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 transition-all"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loginSubmitting}
            className="w-full mt-6 py-3 rounded-xl bg-rose-600 text-white font-bold text-base hover:bg-rose-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2 shadow-md shadow-rose-950/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-2 cursor-pointer"
          >
            {loginSubmitting ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                <span>認証中…</span>
              </>
            ) : (
              <span>管理者ログイン</span>
            )}
          </button>
        </form>
      </div>
    </div>
  )
}


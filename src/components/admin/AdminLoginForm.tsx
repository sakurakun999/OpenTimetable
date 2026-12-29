import React from 'react';
import { Mail, KeyRound, Loader2, ArrowLeft, ShieldAlert, AlertCircle, Info } from 'lucide-react';
import { SITE_CONFIG } from '../../config/site';

interface AdminLoginFormProps {
  email: string;
  setEmail: (email: string) => void;
  password: string;
  setPassword: (password: string) => void;
  loginError?: string | null;
  loginSubmitting: boolean;
  isConfigured: boolean;
  handleLogin: (e: React.FormEvent) => void;
  onBack: () => void;
}

export function AdminLoginForm({
  email,
  setEmail,
  password,
  setPassword,
  loginError,
  loginSubmitting,
  isConfigured,
  handleLogin,
  onBack,
}: AdminLoginFormProps) {
  const errorId = 'admin-login-error';

  return (
    <main className="min-h-dvh bg-background text-foreground flex items-center justify-center p-4 pt-safe pb-safe transition-colors duration-200 relative">
      <div aria-hidden="true" className="absolute top-0 left-0 right-0 h-1.5 bg-rose-600" />

      <div className="w-full max-w-md rounded-2xl border border-rose-500/25 bg-card/90 p-6 sm:p-8 shadow-2xl relative overflow-hidden">
        <div className="mb-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground text-sm font-bold transition-colors px-2 py-2 min-h-[40px] -ml-2 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            <span>閲覧画面へ</span>
          </button>
        </div>

        <div className="text-center mb-7">
          <div className="relative inline-block mb-3">
            <img
              src="/favicon.svg"
              alt=""
              aria-hidden="true"
              width="64"
              height="64"
              className="size-16 rounded-2xl shadow-md mx-auto object-contain"
            />
            <div className="absolute -bottom-1 -right-1 p-1 rounded-full bg-rose-500 text-white shadow-sm">
              <ShieldAlert className="size-3.5" aria-hidden="true" />
            </div>
          </div>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight text-foreground text-balance">
            {SITE_CONFIG.siteName} 管理画面
          </h1>
          <p className="text-xs text-rose-600 dark:text-rose-400 font-bold tracking-wider mt-1">
            管理者ログイン
          </p>
        </div>

        {!isConfigured && (
          <div
            role="status"
            className="mb-4 p-3.5 rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-200 text-xs sm:text-sm leading-relaxed flex items-start gap-2.5"
          >
            <Info className="size-4 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-bold">デモモードで動作中</p>
              <p className="mt-1 opacity-90">
                時間割を編集するには <code className="font-mono">.env.local</code> に{' '}
                <code className="font-mono">VITE_SUPABASE_URL</code> と{' '}
                <code className="font-mono">VITE_SUPABASE_ANON_KEY</code> を設定してください。
              </p>
            </div>
          </div>
        )}

        {loginError && (
          <div
            id={errorId}
            role="alert"
            className="mb-4 p-3 rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-200 text-xs sm:text-sm font-medium flex items-start gap-2"
          >
            <AlertCircle
              className="size-4 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400"
              aria-hidden="true"
            />
            <span>{loginError}</span>
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label htmlFor="admin-email" className="block text-sm font-bold text-foreground mb-1.5">
              管理者メールアドレス
            </label>
            <div className="relative">
              <Mail
                className="absolute left-3.5 top-3.5 size-4 text-muted-foreground"
                aria-hidden="true"
              />
              <input
                id="admin-email"
                name="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@example.com"
                autoComplete="email"
                spellCheck={false}
                autoCapitalize="none"
                disabled={loginSubmitting || !isConfigured}
                aria-invalid={Boolean(loginError)}
                aria-describedby={loginError ? errorId : undefined}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-secondary/50 border border-border text-foreground placeholder-muted-foreground text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 disabled:opacity-60 transition-all"
                required
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="block text-sm font-bold text-foreground mb-1.5"
            >
              パスワード
            </label>
            <div className="relative">
              <KeyRound
                className="absolute left-3.5 top-3.5 size-4 text-muted-foreground"
                aria-hidden="true"
              />
              <input
                id="admin-password"
                name="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                autoComplete="current-password"
                disabled={loginSubmitting || !isConfigured}
                aria-invalid={Boolean(loginError)}
                aria-describedby={loginError ? errorId : undefined}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-secondary/50 border border-border text-foreground placeholder-muted-foreground text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 disabled:opacity-60 transition-all"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loginSubmitting || !isConfigured}
            aria-busy={loginSubmitting}
            className="w-full mt-6 py-3 min-h-[44px] rounded-xl bg-rose-600 text-white font-bold text-base hover:bg-rose-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2 shadow-md shadow-rose-950/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-2 cursor-pointer"
          >
            {loginSubmitting ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                <span>認証中…</span>
              </>
            ) : (
              <span>管理者ログイン</span>
            )}
          </button>
        </form>
      </div>
    </main>
  );
}

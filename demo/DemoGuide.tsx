import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CalendarDays,
  Clock,
  Database,
  Download,
  ExternalLink,
  FileCode2,
  Globe,
  Moon,
  ShieldCheck,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import { useDarkMode } from '../src/hooks/useDarkMode';
import { safeStorageSet } from '../src/lib/storage';
import { SITE_CONFIG } from '../src/config/site';
import { setDemoTimePreset, type DemoTimePreset } from './demoStore';

const GITHUB_URL = 'https://github.com/sakurakun999/OpenTimetable';

interface ScenarioCardProps {
  badge: string;
  title: string;
  description: string;
  ctaLabel: string;
  onSelect: () => void;
}

function ScenarioCard({ badge, title, description, ctaLabel, onSelect }: ScenarioCardProps) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className="group text-left rounded-2xl border border-border bg-card hover:bg-secondary/50 p-5 transition-colors flex flex-col justify-between gap-4 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
    >
      <div>
        <span className="inline-block text-xs font-bold px-2 py-0.5 rounded-md bg-primary/10 text-primary border border-primary/20 mb-2.5">
          {badge}
        </span>
        <h3 className="text-base font-black text-foreground tracking-tight mb-1.5">{title}</h3>
        <p className="text-sm text-muted-foreground leading-relaxed">{description}</p>
      </div>
      <span className="inline-flex items-center gap-1.5 text-sm font-bold text-primary group-hover:translate-x-0.5 transition-transform">
        <span>{ctaLabel}</span>
        <ArrowRight className="size-4" aria-hidden="true" />
      </span>
    </button>
  );
}

export function DemoGuide() {
  const navigate = useNavigate();
  const { isDark, toggleDarkMode } = useDarkMode();

  const openViewScenario = (preset: DemoTimePreset, mode: 'week' | 'day', week: 'current' | 'next') => {
    setDemoTimePreset(preset);
    safeStorageSet('opentimetable-view-mode', mode);
    safeStorageSet('opentimetable-selected-week', week);
    navigate('/');
  };

  return (
    <div className="min-h-full bg-background text-foreground">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-10">
        {/* ヒーロー */}
        <section className="rounded-2xl border border-border bg-card p-6 sm:p-8 flex flex-col gap-5">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <img
                src="./favicon.svg"
                alt=""
                width="44"
                height="44"
                className="size-11 object-contain shrink-0"
              />
              <div>
                <p className="text-xs font-bold text-primary tracking-wider uppercase">
                  Interactive Demo
                </p>
                <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-foreground">
                  {SITE_CONFIG.siteName}
                </h1>
              </div>
            </div>

            <button
              type="button"
              onClick={toggleDarkMode}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-secondary border border-border text-xs font-bold text-foreground hover:bg-secondary/80 transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <Moon className="size-3.5" aria-hidden="true" />
              <span>{isDark ? 'ライト表示' : 'ダーク表示'}</span>
            </button>
          </div>

          <p className="text-sm sm:text-base text-muted-foreground leading-relaxed max-w-3xl">
            学校・教育機関・グループ向けのオープンソース時間割アプリです。このサイトでは、実際の閲覧画面と管理画面をブラウザ上だけで試せます。編集した内容はブラウザの
            <code className="mx-1 px-1.5 py-0.5 rounded bg-secondary text-foreground text-xs font-mono">
              localStorage
            </code>
            に一時保存され、いつでも初期状態に戻せます。
          </p>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => openViewScenario('tue-2', 'week', 'current')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-bold hover:opacity-90 transition-opacity cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <CalendarDays className="size-4" aria-hidden="true" />
              <span>閲覧画面を見る</span>
            </button>
            <Link
              to="/admin"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-secondary border border-border text-foreground text-sm font-bold hover:bg-secondary/80 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <ShieldCheck className="size-4" aria-hidden="true" />
              <span>管理画面で編集を試す</span>
            </Link>
            <a
              href={GITHUB_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-border text-foreground text-sm font-bold hover:bg-secondary/60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <span>ソースコード (GitHub)</span>
              <ExternalLink className="size-4 text-muted-foreground" aria-hidden="true" />
            </a>
          </div>
        </section>

        {/* シナリオ体験 */}
        <section className="space-y-4">
          <div>
            <h2 className="text-lg sm:text-xl font-black tracking-tight text-foreground">
              利用シーンを体験
            </h2>
            <p className="text-sm text-muted-foreground mt-1">
              時間帯や画面を切り替えて、実際の運用中の見え方を確認できます。
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            <ScenarioCard
              badge="授業中"
              title="残り時間と進捗バーを表示"
              description="火曜 10:15 の「今日」ビューを開きます。進行中の授業・進捗率・次の授業までの案内をひと目で確認できます。"
              ctaLabel="今日ビューで開く"
              onSelect={() => openViewScenario('tue-2', 'day', 'current')}
            />
            <ScenarioCard
              badge="週末自動シフト"
              title="放課後の翌週自動切替"
              description="金曜 17:00 に時刻を進めます。土曜授業を含む翌週時間割へ自動切替し、6列表示へ伸びる挙動を確認できます。"
              ctaLabel="放課後で開く"
              onSelect={() => openViewScenario('fri-after', 'week', 'current')}
            />
            <ScenarioCard
              badge="管理コンソール"
              title="授業変更・特別時程・一括編集"
              description="コマをクリックして編集したり、曜日見出しから短縮45分などの特別時程を設定できます。変更は閲覧画面へ即反映されます。"
              ctaLabel="管理画面を開く"
              onSelect={() => navigate('/admin')}
            />
          </div>
        </section>

        {/* 主な機能 */}
        <section className="space-y-4">
          <h2 className="text-lg sm:text-xl font-black tracking-tight text-foreground">
            主な機能
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              {
                icon: Clock,
                title: 'リアルタイム進行と特別時程',
                body: '通常50分だけでなく、短縮45分・40分や時限別カスタム時程・昼休み分数変更・祝日自動空きコマ化に対応しています。',
              },
              {
                icon: Smartphone,
                title: 'スマホ最適化とオフライン PWA',
                body: '閲覧画面は左右スワイプ対応の日別表示、管理画面はスマホ向け日別編集モードを備え、Service Worker でオフライン閲覧も可能です。',
              },
              {
                icon: Sparkles,
                title: '複数選択と翌週ロールオーバー',
                body: 'マウス・タッチドラッグで複数コマを一括変更・削除。今週→翌週の複製や翌週→今週の自動反映で運用負担を減らせます。',
              },
              {
                icon: Download,
                title: 'JSON バックアップと 1 ファイル設定',
                body: '時間割データの JSON 書き出し・読み込みに対応。サイト名・時程・教科カラーは src/config/site.ts に集約されています。',
              },
            ].map(({ icon: Icon, title, body }) => (
              <div
                key={title}
                className="rounded-2xl border border-border bg-card p-4 sm:p-5 flex items-start gap-3.5"
              >
                <div className="size-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                  <Icon className="size-4" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-foreground">{title}</h3>
                  <p className="text-xs sm:text-sm text-muted-foreground mt-1 leading-relaxed">
                    {body}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* セルフホスト構成 & 導入手順 */}
        <section className="space-y-4">
          <h2 className="text-lg sm:text-xl font-black tracking-tight text-foreground">
            セルフホスト導入の流れ
          </h2>
          <p className="text-sm text-muted-foreground">
            本番環境は Cloudflare Workers と Supabase の無料枠のみで運用できます。
          </p>

          <div className="rounded-2xl border border-border bg-card p-5 grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-xl border border-border bg-secondary/40 p-4 flex flex-col gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-primary">
                <FileCode2 className="size-4" aria-hidden="true" />
                <span>STEP 1</span>
              </div>
              <h3 className="text-sm font-black text-foreground">設定ファイルを編集</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                <code className="font-mono text-foreground">src/config/site.ts</code>{' '}
                にサイト名、1限開始時刻、授業分数、祝日設定、教科カラーを記入します。
              </p>
            </div>

            <div className="rounded-xl border border-border bg-secondary/40 p-4 flex flex-col gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-primary">
                <Database className="size-4" aria-hidden="true" />
                <span>STEP 2</span>
              </div>
              <h3 className="text-sm font-black text-foreground">Supabase を用意</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                同梱の統合マイグレーション SQL を実行し、Email 認証で管理者アカウントを作成します（RLS で書き込みを管理者限定に保護）。
              </p>
            </div>

            <div className="rounded-xl border border-border bg-secondary/40 p-4 flex flex-col gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-primary">
                <Globe className="size-4" aria-hidden="true" />
                <span>STEP 3</span>
              </div>
              <h3 className="text-sm font-black text-foreground">Cloudflare Workers へ公開</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Secrets に URL と Anon Key を登録し、
                <code className="font-mono text-foreground">npm run deploy</code> で公開します。
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-secondary/40 p-4 text-xs sm:text-sm text-muted-foreground flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span>
              本番構成: ブラウザ ⇔ Cloudflare Workers (<code className="font-mono text-foreground">GET /api/lessons</code> エッジキャッシュ) ⇔ Supabase PostgreSQL / Auth
            </span>
            <a
              href={`${GITHUB_URL}#readme`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-bold text-primary hover:underline shrink-0"
            >
              <span>README を読む</span>
              <ExternalLink className="size-3.5" aria-hidden="true" />
            </a>
          </div>
        </section>

        <footer className="pt-2 pb-4 border-t border-border flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <span>OpenTimetable Demo（GitHub Pages 静的モックアップ）</span>
          <span>License: AGPL-3.0</span>
        </footer>
      </div>
    </div>
  );
}

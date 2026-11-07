import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Moon,
  Search,
  Sparkles,
  Sun,
  Tag,
  X
} from 'lucide-react';
import {
  CHANGELOG_DATA,
  CATEGORY_CONFIG,
  UPDATE_LEVELS,
  ChangelogCategory,
  ChangelogRelease
} from '../data/changelog';
import { useDarkMode } from '../hooks/useDarkMode';

export function ChangelogScreen() {
  const { isDark, toggleDarkMode } = useDarkMode();
  const [selectedCategory, setSelectedCategory] = useState<ChangelogCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const allReleases = CHANGELOG_DATA;

  // フィルタリング処理
  const filteredReleases = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return allReleases.map((release) => {
      // 1. カテゴリによるフィルタ
      const categoryMatchedChanges =
        selectedCategory === 'all'
          ? release.changes
          : release.changes.filter((c) => c.category === selectedCategory);

      if (categoryMatchedChanges.length === 0 && selectedCategory !== 'all') {
        return null;
      }

      // 2. 検索クエリによるフィルタ
      if (!query) {
        return {
          ...release,
          changes: categoryMatchedChanges
        };
      }

      const releaseMatchesMeta =
        release.version.toLowerCase().includes(query) ||
        release.editionName.toLowerCase().includes(query) ||
        (release.codename ? release.codename.toLowerCase().includes(query) : false) ||
        (release.codenameJp ? release.codenameJp.includes(query) : false) ||
        release.title.toLowerCase().includes(query) ||
        release.summary.toLowerCase().includes(query) ||
        release.date.includes(query);

      const matchedChanges = categoryMatchedChanges.filter((change) => {
        const textMatch = change.text.toLowerCase().includes(query);
        const detailsMatch = change.details?.some((d) => d.toLowerCase().includes(query));
        const categoryMatch = CATEGORY_CONFIG[change.category].label.toLowerCase().includes(query);
        return textMatch || detailsMatch || categoryMatch;
      });

      if (releaseMatchesMeta || matchedChanges.length > 0) {
        return {
          ...release,
          // メタデータ一致時は該当カテゴリの全項目、項目一致時は絞り込んだ項目を表示
          changes: matchedChanges.length > 0 ? matchedChanges : categoryMatchedChanges
        };
      }

      return null;
    }).filter((r): r is ChangelogRelease => r !== null);
  }, [allReleases, selectedCategory, searchQuery]);

  // 全カテゴリ一覧（ボタン用）
  const categories: Array<{ id: ChangelogCategory | 'all'; label: string }> = [
    { id: 'all', label: 'すべて' },
    { id: 'feature', label: CATEGORY_CONFIG.feature.label },
    { id: 'design', label: CATEGORY_CONFIG.design.label },
    { id: 'performance', label: CATEGORY_CONFIG.performance.label },
    { id: 'fix', label: CATEGORY_CONFIG.fix.label },
    { id: 'policy', label: CATEGORY_CONFIG.policy.label },
    { id: 'api', label: CATEGORY_CONFIG.api.label }
  ];

  return (
    <div className="min-h-dvh bg-background text-foreground transition-colors duration-200 flex flex-col">
      {/* Header */}
      <header className="border-b border-border bg-card/70 backdrop-blur sticky top-0 z-40 pt-safe">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3 sm:gap-4">
            <Link
              to="/"
              className="p-2 hover:bg-secondary rounded-lg transition-colors flex items-center justify-center text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              aria-label="時間割画面に戻る"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div className="flex items-center gap-2.5">
              <img 
                src="/favicon.svg" 
                alt="OpenTimetable ロゴ" 
                width="28" 
                height="28" 
                className="w-7 h-7 object-contain"
              />
              <div>
                <span className="font-semibold text-base sm:text-lg block leading-tight">
                  更新履歴
                </span>
                <span className="text-xs text-muted-foreground block">
                  OpenTimetable Release Notes
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <div className="hidden sm:flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-300 font-bold tabular-nums">
              <Sparkles className="size-3" />
              <span>最新: {CHANGELOG_DATA[0].version}</span>
            </div>

            <button
              type="button"
              onClick={toggleDarkMode}
              className="p-2 hover:bg-secondary rounded-lg transition-colors text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
              aria-label={isDark ? 'ライトモードに切り替え' : 'ダークモードに切り替え'}
            >
              {isDark ? <Sun className="size-5 text-amber-400" /> : <Moon className="size-5 text-blue-600" />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-5xl mx-auto px-4 py-8 w-full">
        {/* Hero Section */}
        <section className="mb-8 space-y-3">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary/80 border border-border text-xs font-bold text-muted-foreground">
            <Tag className="size-3.5" />
            <span>バージョン履歴・機能改善レポート</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-foreground text-balance">
            OpenTimetable の更新履歴
          </h1>
          <p className="text-sm text-muted-foreground leading-relaxed max-w-2xl text-pretty">
            OpenTimetable は、快適な時間割閲覧と直感的な操作性を追求し、機能追加やデザイン刷新、パフォーマンス改善を継続的に行っています。
          </p>
          
          {/* バージョン規則ガイド (x.y.z & 元素コードネーム) */}
          <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-muted-foreground">
            <span className="font-bold text-foreground">バージョン規則 (x.y.z):</span>
            <span className="px-2 py-0.5 rounded bg-rose-500/10 text-rose-700 dark:text-rose-300 font-bold border border-rose-500/20" title={UPDATE_LEVELS.major.description}>
              x: {UPDATE_LEVELS.major.shortName} (大型刷新)
            </span>
            <span className="px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 font-bold border border-indigo-500/20" title={UPDATE_LEVELS.feature.description}>
              y: {UPDATE_LEVELS.feature.shortName} (機能追加)
            </span>
            <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-bold border border-emerald-500/20" title={UPDATE_LEVELS.quality.description}>
              z: {UPDATE_LEVELS.quality.shortName} (改善・修正)
            </span>
            <span className="text-xs text-muted-foreground/80 pl-1 border-l border-border hidden sm:inline">
              ※メジャーリリースには周期表の元素番号順（Hydrogen, Helium…）を由来とするコードネームを付与
            </span>
          </div>
        </section>

        {/* Filters & Search Toolbar */}
        <section className="mb-8 p-4 rounded-2xl bg-card border border-border space-y-4 shadow-sm">
          {/* Search Input */}
          <div className="relative">
            <Search className="size-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              aria-label="更新履歴のキーワード検索"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="変更内容やキーワードを検索（例: ウィジェット、CSS Grid、進捗バー）…"
              spellCheck={false}
              autoComplete="off"
              className="w-full bg-background border border-border rounded-xl pl-10 pr-10 py-2.5 text-base placeholder:text-muted-foreground/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-muted-foreground hover:text-foreground rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
                aria-label="検索キーワードをクリア"
              >
                <X className="size-4" />
              </button>
            )}
          </div>

          {/* Category Chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-sm">
            <span className="text-muted-foreground font-bold shrink-0 mr-1 hidden sm:inline text-xs">
              カテゴリ:
            </span>
            {categories.map((cat) => {
              const isSelected = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`px-3 py-1.5 rounded-lg font-bold text-xs sm:text-sm whitespace-nowrap transition-all border cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                    isSelected
                      ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                      : 'bg-background hover:bg-secondary text-muted-foreground hover:text-foreground border-border'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>
        </section>

        {/* Timeline List */}
        <section className="relative">
          {filteredReleases.length === 0 ? (
            <div className="text-center py-16 px-4 border border-dashed border-border rounded-2xl bg-card/40">
              <p className="text-sm font-medium text-muted-foreground">
                条件に一致する更新履歴が見つかりませんでした。
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('all');
                  setSearchQuery('');
                }}
                className="mt-4 px-4 py-2 rounded-lg bg-secondary hover:bg-secondary/80 text-foreground text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
              >
                フィルターをリセット
              </button>
            </div>
          ) : (
            <div className="space-y-8 sm:space-y-10 relative before:absolute before:inset-0 before:left-4 sm:before:left-6 before:w-0.5 before:bg-border/60 before:z-0">
              {filteredReleases.map((release) => {
                return (
                  <article
                    key={release.version}
                    className="relative pl-10 sm:pl-16 group"
                  >
                    {/* Timeline Node Icon */}
                    <div
                      className={`absolute left-2 sm:left-4 top-1 -translate-x-1/2 size-5 rounded-full flex items-center justify-center border-2 z-10 transition-transform group-hover:scale-110 ${
                        release.isLatest
                          ? 'bg-primary border-background text-primary-foreground shadow-md shadow-primary/30 ring-4 ring-primary/20'
                          : 'bg-card border-border text-muted-foreground'
                      }`}
                    >
                      <div
                        className={`size-1.5 rounded-full ${
                          release.isLatest ? 'bg-primary-foreground' : 'bg-muted-foreground'
                        }`}
                      />
                    </div>

                    {/* Release Card */}
                    <div
                      className={`rounded-2xl border bg-card p-5 sm:p-6 transition-all shadow-sm hover:shadow-md ${
                        release.isLatest
                          ? 'border-primary/40 bg-gradient-to-b from-card to-card/90 ring-1 ring-primary/20'
                          : 'border-border'
                      }`}
                    >
                      {/* Release Card Header */}
                      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-3 mb-4">
                        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                          <span className="text-base sm:text-lg font-bold font-mono text-foreground tabular-nums">
                            {release.version}
                          </span>
                          <span className={`text-xs font-bold px-2.5 py-0.5 rounded-md border ${
                            release.updateLevel === 'major'
                              ? 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/30'
                              : release.updateLevel === 'feature'
                              ? 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-500/30'
                              : release.updateLevel === 'quality'
                              ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                              : 'bg-secondary text-secondary-foreground border-border'
                          }`}>
                            {release.editionName}
                          </span>
                          {release.codename && (
                            <span className="text-xs font-bold px-2.5 py-0.5 rounded-md bg-gradient-to-r from-rose-500/15 via-orange-500/10 to-amber-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30 flex items-center gap-1 font-mono">
                              <span className="text-xs opacity-75">#{release.atomicNumber}</span>
                              <span className="tracking-tight">{release.codename}</span>
                              <span className="text-xs font-sans opacity-90">({release.codenameJp})</span>
                            </span>
                          )}
                          {release.isLatest && (
                            <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                              <Sparkles className="size-3" />
                              Latest
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1 text-xs text-muted-foreground font-mono tabular-nums">
                          <Calendar className="size-3.5" />
                          <time dateTime={release.date}>{release.date}</time>
                        </div>
                      </header>

                      {/* Release Title & Summary */}
                      <div className="space-y-1.5 mb-5">
                        <h2 className="text-base sm:text-lg font-bold text-foreground tracking-tight text-balance">
                          {release.title}
                        </h2>
                        <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed text-pretty">
                          {release.summary}
                        </p>
                      </div>

                      {/* Changes List */}
                      <div className="space-y-3.5">
                        {release.changes.map((change, idx) => {
                          const conf = CATEGORY_CONFIG[change.category];
                          return (
                            <div
                              key={idx}
                              className="rounded-xl p-3.5 sm:p-4 bg-secondary/30 border border-border/50 space-y-2"
                            >
                              <div className="flex items-start gap-2.5">
                                <span
                                  className={`text-xs font-semibold px-2 py-0.5 rounded border shrink-0 mt-0.5 ${conf.bgClass} ${conf.textClass} ${conf.borderClass}`}
                                >
                                  {conf.label}
                                </span>
                                <p className="text-xs sm:text-sm font-semibold text-foreground leading-snug">
                                  {change.text}
                                </p>
                              </div>

                              {change.details && change.details.length > 0 && (
                                <ul className="space-y-1 pl-6 sm:pl-7 text-xs text-muted-foreground list-disc marker:text-muted-foreground/50">
                                  {change.details.map((detail, dIdx) => (
                                    <li key={dIdx} className="leading-relaxed">
                                      {detail}
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}


        </section>

        {/* Bottom CTA / Quick Links */}
        <section className="mt-12 p-6 rounded-2xl bg-secondary/40 border border-border flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="space-y-1 text-center sm:text-left">
            <h3 className="text-sm font-bold text-foreground">
              時間割の閲覧やAPI利用はこちら
            </h3>
            <p className="text-xs text-muted-foreground">
              直感的な時間割グリッドの確認や、外部連携用のAPIドキュメントをご利用いただけます。
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <Link
              to="/"
              className="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>時間割を見る</span>
            </Link>
            <Link
              to="/docs"
              className="px-4 py-2 rounded-xl bg-card border border-border text-foreground text-xs font-semibold hover:bg-secondary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              API仕様書
            </Link>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="mt-12 border-t border-border/40 bg-card/30 text-xs text-muted-foreground py-6 px-4 pb-safe">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4">
            <Link
              to="/"
              className="hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary rounded"
            >
              時間割
            </Link>
            <Link
              to="/docs"
              className="hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary rounded"
            >
              APIドキュメント
            </Link>
            <Link
              to="/changelog"
              className="text-foreground font-semibold hover:underline transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary rounded"
            >
              更新履歴
            </Link>
            <Link
              to="/admin"
              className="hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary rounded"
            >
              管理者ポータル
            </Link>
          </div>
          <div className="text-xs text-muted-foreground/80 select-none">
            &copy; 2026{' '}
            <a
              href="https://skrk999.com"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:underline hover:text-foreground font-bold transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary rounded"
            >
              sakurakun999 &middot; skrk999.com
            </a>{' '}
            / OpenTimetable. (オープンソース)
          </div>
        </div>
      </footer>
    </div>
  );
}


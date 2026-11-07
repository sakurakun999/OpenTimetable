import { DayOfWeek, Lesson, DAYS_LIST, DAYS_OF_WEEK_JP, WeekType, SyncAuditLog, getScheduleInfoForDay, getPeriodsForDay, getLastPeriodNumForDay } from '../../types/database'
import { PERIODS } from '../../lib/dateUtils'
import { getLessonColorClass } from '../../lib/utils'
import { ShieldAlert, RotateCcw, ArrowLeft, LogOut, Check, ArrowRightLeft, Copy, Key, Calendar, ShieldCheck, Lock, Activity, AlertTriangle, RefreshCw } from 'lucide-react'
import { SmartLessonName } from '../ui/SmartLessonName'
import { useState, useEffect } from 'react'
import { supabase } from '../../lib/supabase'

interface AdminTimetableEditorProps {
  lessons: Lesson[]
  lessonsLoading: boolean
  adminWeek: WeekType
  setAdminWeek: (val: WeekType) => void
  hasDataForNextWeek: boolean
  handleRolloverWeek: () => void
  handleCopyCurrentToNext: () => void
  isSelectMode: boolean
  setIsSelectMode: (val: boolean) => void
  selectedCellKeys: string[]
  setSelectedCellKeys: React.Dispatch<React.SetStateAction<string[]>>
  setBulkEditMode: (val: boolean) => void
  setLessonNameInput: (val: string) => void
  setIsModalOpen: (val: boolean) => void
  handleBulkDelete: () => void
  handleDayHeaderClick: (day: DayOfWeek) => void
  handleCellClick: (day: DayOfWeek, period: number, currentLesson?: Lesson) => void
  handleReset: () => void
  onLogout: () => void
  onGoBack: () => void
  toast: (message: string, type: 'success' | 'error' | 'info') => void
}

export function AdminTimetableEditor({
  lessons,
  lessonsLoading,
  adminWeek,
  setAdminWeek,
  hasDataForNextWeek,
  handleRolloverWeek,
  handleCopyCurrentToNext,
  isSelectMode,
  setIsSelectMode,
  selectedCellKeys,
  setSelectedCellKeys,
  setBulkEditMode,
  setLessonNameInput,
  setIsModalOpen,
  handleBulkDelete,
  handleDayHeaderClick,
  handleCellClick,
  handleReset,
  onLogout,
  onGoBack,
  toast
}: AdminTimetableEditorProps) {
  const [showApiKey, setShowApiKey] = useState(false)
  const [auditLogs, setAuditLogs] = useState<SyncAuditLog[]>([])
  const [loadingLogs, setLoadingLogs] = useState(false)
  const endpointUrl = typeof window !== 'undefined' ? `${window.location.origin}/api/schedule` : '/api/schedule'
  const apiKeyPlaceholder = '環境変数 ADMIN_API_KEY で設定したキー'

  const fetchAuditLogs = async () => {
    try {
      setLoadingLogs(true)
      const { data, error } = await supabase
        .from('sync_audit_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(6)
      if (error) throw error
      setAuditLogs((data as SyncAuditLog[]) || [])
    } catch (err) {
      console.error('Failed to fetch audit logs:', err)
    } finally {
      setLoadingLogs(false)
    }
  }

  useEffect(() => {
    if (showApiKey) {
      fetchAuditLogs()
    }
  }, [showApiKey])

  const handleCopyKey = () => {
    navigator.clipboard.writeText(apiKeyPlaceholder)
    toast('APIキーをクリップボードにコピーしました', 'success')
  }
  const findLesson = (day: DayOfWeek, period: number): Lesson | undefined => {
    return lessons.find(l => l.day_of_week === day && l.period === period)
  }

  return (
    <div className="min-h-dvh bg-background text-foreground flex flex-col transition-colors duration-200">
      {/* Visual Admin Warning Banner (Redesigned) */}
      <aside 
        aria-label="管理者警告通知"
        className="w-full border-b border-rose-500/20 bg-rose-500/10 dark:bg-rose-950/30 backdrop-blur-md pt-safe shadow-xs"
      >
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2 sm:py-2.5 flex items-center justify-between gap-3 text-xs sm:text-sm">
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
            <span className="relative flex size-2.5 shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75" />
              <span className="relative inline-flex rounded-full size-2.5 bg-rose-600 dark:bg-rose-500" />
            </span>
            <span className="px-2 py-0.5 rounded-full text-xs font-black tracking-wide bg-rose-500/20 text-rose-800 dark:text-rose-200 border border-rose-500/30 shrink-0 select-none">
              管理者モード
            </span>
            <span className="font-bold text-foreground/90 truncate">
              変更内容はリアルタイムで公開時間割へ同期反映されます
            </span>
          </div>
          <div className="hidden sm:flex items-center gap-1.5 shrink-0 text-xs font-bold font-mono text-rose-700 dark:text-rose-300 bg-rose-500/10 px-2 py-0.5 rounded-md border border-rose-500/20 select-none">
            <ShieldAlert className="size-3.5" />
            <span>LIVE SYNC</span>
          </div>
        </div>
      </aside>

      <div className="flex-1 flex flex-col p-3.5 sm:p-4 md:p-8 pb-safe max-w-7xl mx-auto w-full">
        {/* Header */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <div className="flex items-center gap-2.5">
              <img 
                src="/favicon.svg" 
                alt="OpenTimetable ロゴ" 
                width="28" 
                height="28" 
                className="w-7 h-7 object-contain"
              />
              <h1 className="text-xl md:text-2xl font-black tracking-tight text-foreground">
                OpenTimetable コントロールパネル
              </h1>
            </div>
            <p className="text-xs md:text-sm text-rose-600 dark:text-rose-400 font-bold tracking-wider mt-1">
              時間割マスターデータ管理 · 即時同期
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 justify-end sm:justify-start self-end sm:self-auto">
            {/* 複数選択モード切替ボタン */}
            <button
              type="button"
              onClick={() => {
                setIsSelectMode(!isSelectMode)
                setSelectedCellKeys([])
              }}
              aria-pressed={isSelectMode}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-sm transition-all font-bold whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 cursor-pointer ${
                isSelectMode
                  ? 'bg-amber-600 border-amber-500 text-white hover:bg-amber-500'
                  : 'bg-secondary border-border text-foreground hover:bg-secondary/80'
              }`}
            >
              <span>{isSelectMode ? '選択モード解除' : '複数選択モード'}</span>
            </button>

            {/* 初期化リセットボタン */}
            <button
              type="button"
              onClick={handleReset}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-600/15 border border-amber-500/30 text-amber-700 dark:text-amber-300 hover:bg-amber-600/30 text-sm transition-all font-bold whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 cursor-pointer"
              title="時間割を初期状態に戻す"
            >
              <RotateCcw className="size-4" />
              <span>初期リセット</span>
            </button>

            <button
              type="button"
              onClick={onGoBack}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-secondary border border-border text-muted-foreground hover:text-foreground text-sm transition-all font-bold whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
            >
              <ArrowLeft className="size-4" />
              <span>閲覧画面へ</span>
            </button>
            
            <button
              type="button"
              onClick={onLogout}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-600/15 border border-rose-500/30 text-rose-700 dark:text-rose-300 hover:bg-rose-600/30 text-sm transition-all font-bold whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 cursor-pointer"
            >
              <LogOut className="size-4" />
              <span>ログアウト</span>
            </button>
          </div>
        </header>

        {/* 週切り替え ＆ 外部連携コントロールバー */}
        <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-3 p-3 rounded-2xl bg-secondary/50 border border-border">
          {/* 左: 週選択タブ */}
          <div className="flex items-center gap-1.5 p-1 rounded-xl bg-background border border-border self-start">
            <button
              type="button"
              onClick={() => {
                setAdminWeek('current')
                setSelectedCellKeys([])
              }}
              aria-pressed={adminWeek === 'current'}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                adminWeek === 'current'
                  ? 'bg-primary text-primary-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <Calendar className="size-4" />
              <span>今週の時間割を編集</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setAdminWeek('next')
                setSelectedCellKeys([])
              }}
              aria-pressed={adminWeek === 'next'}
              className={`relative flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                adminWeek === 'next'
                  ? 'bg-primary text-primary-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <Calendar className="size-4" />
              <span>翌週の時間割を編集</span>
              {hasDataForNextWeek && (
                <span className="inline-block size-2 rounded-full bg-emerald-500 ring-2 ring-background" title="翌週データ登録あり" />
              )}
            </button>
          </div>

          {/* 右: アクション群 */}
          <div className="flex flex-wrap items-center gap-2">
            {adminWeek === 'next' && (
              <>
                <button
                  type="button"
                  onClick={handleRolloverWeek}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600/15 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-600/25 text-sm transition-all font-bold cursor-pointer"
                  title="翌週の時間割を今週の時間割へ反映（昇格）します"
                >
                  <ArrowRightLeft className="size-4" />
                  <span>翌週を今週へ反映</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopyCurrentToNext}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-secondary border border-border text-foreground hover:bg-secondary/80 text-sm transition-all font-bold cursor-pointer"
                  title="今週の時間割を翌週へ複製してベースを作成します"
                >
                  <Copy className="size-4" />
                  <span>今週を翌週へ複製</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => setShowApiKey(!showApiKey)}
              aria-expanded={showApiKey}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-sm transition-all font-bold cursor-pointer ${
                showApiKey
                  ? 'bg-primary/10 border-primary/30 text-primary'
                  : 'bg-secondary border-border text-muted-foreground hover:text-foreground'
              }`}
            >
              <Key className="size-4" />
              <span>Excel連携・APIキー</span>
            </button>
          </div>
        </div>

        {/* Excel連携ガイド ＆ 鉄壁セキュリティパネル（アコーディオン） */}
        {showApiKey && (
          <div className="mb-6 p-4 sm:p-5 rounded-2xl bg-secondary/30 border border-primary/20 animate-fade-in shadow-xs text-xs sm:text-sm flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="size-5 text-emerald-600 dark:text-emerald-400" />
                <h3 className="font-black text-foreground text-sm sm:text-base">
                  Excelマクロ一括連携 ＆ 鉄壁セキュリティ設定
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-bold border border-emerald-500/30 flex items-center gap-1.5">
                  <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span>暗号学的保護稼働中</span>
                </span>
              </div>
            </div>

            <p className="text-muted-foreground leading-relaxed">
              学校用時間割Excelマクロからボタン1つでこのサイト（今週または翌週）へ安全に即時同期できます。
              不正アクセス・総当たり攻撃・盗聴再送を暗号学的に完全防御する多層セキュリティが常時作動しています。
            </p>

            {/* 接続情報 */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="p-3 rounded-xl bg-background border border-border">
                <span className="text-xs font-bold text-muted-foreground block mb-1">API エンドポイント (POST)</span>
                <code className="text-xs font-mono font-bold text-foreground select-all break-all">
                  {endpointUrl}
                </code>
              </div>
              <div className="p-3 rounded-xl bg-background border border-border flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <span className="text-xs font-bold text-muted-foreground block mb-1">認証 API キー</span>
                  <code className="text-xs font-mono font-bold text-foreground select-all truncate block">
                    {apiKeyPlaceholder}
                  </code>
                </div>
                <button
                  type="button"
                  onClick={handleCopyKey}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-primary text-primary-foreground font-bold text-xs shrink-0 hover:bg-primary/90 transition-colors cursor-pointer"
                >
                  <Copy className="size-3.5" />
                  <span>コピー</span>
                </button>
              </div>
            </div>

            {/* 鉄壁セキュリティ保護仕様 (4つの防御柱) */}
            <div className="p-3.5 rounded-xl bg-background/60 border border-border/80">
              <h4 className="font-bold text-foreground text-xs sm:text-sm mb-2.5 flex items-center gap-1.5">
                <Lock className="size-4 text-primary" />
                <span>実装済みエンタープライズ級セキュリティ保護機構</span>
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
                <div className="p-2.5 rounded-lg bg-secondary/50 border border-border/60">
                  <span className="font-bold text-foreground block mb-1">① SHA-256 暗号照合</span>
                  <p className="text-muted-foreground leading-normal">
                    DB内にはハッシュ値のみ保管（平文非保持）。Web Cryptoによる一定時間比較でタイミング攻撃を数学的に遮断。
                  </p>
                </div>
                <div className="p-2.5 rounded-lg bg-secondary/50 border border-border/60">
                  <span className="font-bold text-foreground block mb-1">② リプレイ攻撃完全防止</span>
                  <p className="text-muted-foreground leading-normal">
                    リクエスト毎にUNIXタイムスタンプを強制検証。300秒（5分）以上乖離した盗聴パケットの再送を問答無用で破棄。
                  </p>
                </div>
                <div className="p-2.5 rounded-lg bg-secondary/50 border border-border/60">
                  <span className="font-bold text-foreground block mb-1">③ ブルートフォース自動遮断</span>
                  <p className="text-muted-foreground leading-normal">
                    認証失敗が連続3回検知されたIPを即時15分間完全ロックアウト。総当たり推測攻撃を物理的に無力化。
                  </p>
                </div>
                <div className="p-2.5 rounded-lg bg-secondary/50 border border-border/60">
                  <span className="font-bold text-foreground block mb-1">④ 多層防御＆サニタイズ</span>
                  <p className="text-muted-foreground leading-normal">
                    32KBペイロード上限、最大35コマ厳格制限、HTML/XSSタグ完全除去、PostgREST RLSによる厳格保護。
                  </p>
                </div>
              </div>
            </div>

            {/* リアルタイムアクセス監査ログ (Audit Trail) */}
            <div className="p-3.5 rounded-xl bg-background/60 border border-border/80">
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-1.5">
                  <Activity className="size-4 text-primary" />
                  <span className="font-bold text-foreground text-xs sm:text-sm">同期アクセス監査ログ (直近の接続履歴)</span>
                </div>
                <button
                  type="button"
                  onClick={fetchAuditLogs}
                  disabled={loadingLogs}
                  className="inline-flex items-center gap-1 text-xs text-primary font-bold hover:underline cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className={`size-3 ${loadingLogs ? 'animate-spin' : ''}`} />
                  <span>更新</span>
                </button>
              </div>

              {auditLogs.length === 0 ? (
                <p className="text-xs text-muted-foreground py-2 text-center">
                  {loadingLogs ? '監査ログを取得中…' : '記録された同期ログはありません'}
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-border text-muted-foreground font-bold">
                        <th className="py-1.5 px-2">ステータス</th>
                        <th className="py-1.5 px-2">対象週</th>
                        <th className="py-1.5 px-2">コマ数</th>
                        <th className="py-1.5 px-2">接続元 IP</th>
                        <th className="py-1.5 px-2">日時 (JST)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/50 font-mono">
                      {auditLogs.map(log => (
                        <tr key={log.id} className="hover:bg-secondary/30 transition-colors">
                          <td className="py-1.5 px-2">
                            {log.status === 'success' ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-bold font-sans">
                                <span className="size-1.5 rounded-full bg-emerald-500" />
                                <span>成功</span>
                              </span>
                            ) : log.status === 'blocked' ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-purple-500/15 text-purple-700 dark:text-purple-300 font-bold font-sans">
                                <AlertTriangle className="size-3" />
                                <span>遮断 (IPブロック)</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-700 dark:text-rose-300 font-bold font-sans">
                                <span>失敗 (認証拒否)</span>
                              </span>
                            )}
                          </td>
                          <td className="py-1.5 px-2 font-sans font-medium text-foreground">
                            {log.week_type === 'next' ? '翌週' : log.week_type === 'current' ? '今週' : '-'}
                          </td>
                          <td className="py-1.5 px-2 text-foreground">
                            {log.lessons_count} コマ
                          </td>
                          <td className="py-1.5 px-2 text-muted-foreground truncate max-w-[120px]">
                            {log.client_ip || 'unknown'}
                          </td>
                          <td className="py-1.5 px-2 text-muted-foreground whitespace-nowrap">
                            {new Date(log.created_at).toLocaleString('ja-JP')}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Main Grid */}
        <main className="flex-1 flex flex-col justify-center">
          {lessonsLoading ? (
            <div className="flex items-center justify-center py-28 text-muted-foreground select-none" role="status" aria-live="polite">
              <span className="text-sm font-medium tracking-wider text-muted-foreground/80 animate-pulse">読み込み中…</span>
            </div>
          ) : (
            <>
              {/* 複数選択モードのツールバー */}
              {isSelectMode && (
                <div className="mb-4 p-3 md:p-3.5 rounded-xl border border-amber-500/25 bg-amber-500/[0.07] dark:bg-amber-400/[0.05] flex flex-wrap items-center justify-between gap-3 animate-fade-in shadow-xs backdrop-blur-sm">
                  <div className="flex items-center gap-2.5">
                    <span className="size-2 rounded-full bg-amber-500 animate-pulse" />
                    <p className="text-sm font-bold text-foreground">
                      複数選択: <span className="font-mono tabular-nums text-sm font-black px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-700 dark:text-amber-300">{selectedCellKeys.length}</span> 個選択中
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (selectedCellKeys.length === 0) {
                          toast('コマを選択してください', 'error')
                          return
                        }
                        setBulkEditMode(true)
                        setLessonNameInput('')
                        setIsModalOpen(true)
                      }}
                      disabled={selectedCellKeys.length === 0}
                      className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 cursor-pointer"
                    >
                      選択コマを一括編集
                    </button>
                    <button
                      type="button"
                      onClick={handleBulkDelete}
                      disabled={selectedCellKeys.length === 0}
                      className="px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold text-sm disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 cursor-pointer"
                    >
                      選択コマを一括削除
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedCellKeys([])}
                      className="px-3 py-1.5 rounded-lg bg-secondary hover:bg-secondary/80 text-muted-foreground hover:text-foreground text-sm transition-all font-semibold border border-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
                    >
                      クリア
                    </button>
                  </div>
                </div>
              )}

              <div 
                role="table"
                aria-label="管理者時間割エディタ"
                className="w-full overflow-x-auto rounded-2xl border border-rose-500/20 bg-card/40 glass shadow-md touch-pan-x"
              >
                <div className="min-w-[750px]">
                  {/* Grid Header (曜日の横軸) */}
                  <div role="row" className="grid grid-cols-[80px_repeat(5,1fr)] border-b border-border bg-secondary/30 text-center font-bold text-xs md:text-sm text-foreground py-2">
                    <div role="columnheader" className="text-rose-600 dark:text-rose-400 font-bold tracking-wider flex items-center justify-center">時限</div>
                    {DAYS_LIST.map((day) => {
                      const scheduleInfo = getScheduleInfoForDay(day, lessons)
                      const badgeLabel = scheduleInfo.badgeLabel
                      return (
                        <div key={day} role="columnheader" className="w-full h-full flex items-center justify-center">
                          <button 
                            type="button"
                            onClick={() => handleDayHeaderClick(day)}
                            className="text-foreground hover:text-rose-500 hover:bg-rose-500/5 rounded py-1 px-1 transition-all flex items-center justify-center gap-0.5 font-bold w-full h-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                            title="曜日ごとの授業時間を設定"
                          >
                            <span>{DAYS_OF_WEEK_JP[day]}</span>
                            {badgeLabel && (
                              <span className="text-xs text-rose-600/80 dark:text-rose-400/80 font-bold tabular-nums">
                                ({badgeLabel})
                              </span>
                            )}
                          </button>
                        </div>
                      )
                    })}
                  </div>

                  {/* Grid Body */}
                  <div className="divide-y divide-border/60">
                    {PERIODS.map((p: { num: number; start: string; end: string }) => (
                      <div key={p.num} role="row" className="grid grid-cols-[80px_repeat(5,1fr)] items-stretch min-h-[64px] md:min-h-[75px]">
                        {/* 時限ラベル */}
                        <div role="rowheader" className="flex flex-col justify-center items-center text-center border-r border-border/60 bg-secondary/10 py-2">
                          <span className="text-xl font-bold font-mono tabular-nums text-foreground">
                            {p.num}
                          </span>
                          <span className="text-xs text-muted-foreground font-mono tabular-nums mt-1 font-semibold">{p.start}</span>
                          <span className="text-xs text-muted-foreground font-mono tabular-nums font-semibold">{p.end}</span>
                        </div>

                        {/* 各曜日のコマ */}
                        {DAYS_LIST.map((day) => {
                          const lesson = findLesson(day, p.num)
                          const colorClass = lesson ? getLessonColorClass(lesson.lesson_name) : ''
                          const isSelected = selectedCellKeys.includes(`${day}-${p.num}`)
                          const hoverClass = isSelectMode 
                            ? 'hover:bg-amber-500/[0.05] dark:hover:bg-amber-400/[0.08]' 
                            : 'hover:bg-rose-500/10 dark:hover:bg-rose-950/20'
                          const selectionStyle = isSelected 
                            ? 'bg-amber-500/[0.07] dark:bg-amber-400/[0.1] shadow-[inset_0_0_0_2px_rgba(245,158,11,0.55)] dark:shadow-[inset_0_0_0_2px_rgba(251,191,36,0.65)] z-10' 
                            : ''

                           const dayJp = DAYS_OF_WEEK_JP[day]
                           const actionJp = isSelectMode ? (isSelected ? '選択解除' : '選択') : (lesson ? '編集' : '追加')
                           const lessonNameJp = lesson ? lesson.lesson_name : '空き'
                           const ariaLabel = `${dayJp}曜日${p.num}限: ${lessonNameJp} (${actionJp}するにはクリック)`

                           const dayPeriods = getPeriodsForDay(day, lessons)
                           const currentPeriodInfo = dayPeriods.find(dp => dp.num === p.num)
                           const scheduleInfo = getScheduleInfoForDay(day, lessons)
                           const isNonStandard = scheduleInfo.type !== 'standard'

                           return (
                            <button
                              key={`${day}-${p.num}`}
                              type="button"
                              role="cell"
                              onClick={() => handleCellClick(day, p.num, lesson)}
                              aria-label={ariaLabel}
                              aria-pressed={isSelectMode ? isSelected : undefined}
                              className={`p-2.5 sm:p-3 flex flex-col justify-center items-center text-center transition-all border-r last:border-r-0 border-border/40 text-center w-full h-full relative group focus-visible:outline-none focus-visible:z-20 ${
                                isSelectMode ? 'focus-visible:shadow-[inset_0_0_0_2px_rgba(245,158,11,0.7)]' : 'focus-visible:shadow-[inset_0_0_0_2px_rgba(244,63,94,0.7)]'
                              } ${hoverClass} ${selectionStyle} ${
                                lesson ? colorClass : 'bg-transparent'
                              }`}
                            >
                              {isSelected && (
                                <div className="absolute top-1.5 right-1.5 size-5 rounded-full bg-amber-500 text-white flex items-center justify-center shadow-xs ring-2 ring-white dark:ring-zinc-900 z-20 animate-zoom-in">
                                  <Check className="size-3 text-white stroke-[3]" />
                                </div>
                              )}
                              {isNonStandard && currentPeriodInfo && p.num <= getLastPeriodNumForDay(day, lessons) && (
                                <span className="text-xs font-mono tabular-nums opacity-85 leading-none mb-1 font-semibold select-none tracking-tight">
                                  {currentPeriodInfo.start}-{currentPeriodInfo.end}
                                </span>
                              )}
                              {lesson ? (
                                <div className="flex flex-col items-center justify-center w-full">
                                  <SmartLessonName
                                    name={lesson.lesson_name}
                                    context="admin"
                                    className={`transition-colors ${
                                      isSelectMode ? 'group-hover:text-amber-500' : 'group-hover:text-rose-500'
                                    }`}
                                    containerClassName="my-0"
                                  />
                                  <span className="text-xs font-mono text-muted-foreground/80 dark:text-muted-foreground mt-1.5 block opacity-0 group-hover:opacity-100 transition-opacity font-medium">
                                    {isSelectMode ? (isSelected ? '選択解除' : '選択') : '編集'}
                                  </span>
                                </div>
                              ) : (
                                <span className={`text-xs font-medium select-none transition-colors ${
                                  isSelectMode
                                    ? (isSelected ? 'text-amber-500 font-bold' : 'text-zinc-300 dark:text-zinc-800 group-hover:text-amber-500/60')
                                    : 'text-zinc-300 dark:text-zinc-800 group-hover:text-rose-500/60'
                                  }`}>
                                    {isSelectMode ? (isSelected ? '選択中' : '+ 選択') : '+ 追加'}
                                </span>
                              )}
                            </button>
                          )
                        })}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}
        </main>
      </div>

      {/* Footer */}
      <footer className="mt-8 text-center text-xs text-muted-foreground select-none max-w-7xl mx-auto w-full border-t border-border/20 pt-4 pb-4">
        &copy; 2026 <a href="https://skrk999.com" target="_blank" rel="noopener noreferrer" className="hover:underline hover:text-foreground font-bold transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary rounded">sakurakun999 &middot; skrk999.com</a> / OpenTimetable. 管理者ダッシュボード
      </footer>
    </div>
  )
}


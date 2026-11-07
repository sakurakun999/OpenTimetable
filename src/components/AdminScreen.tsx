import React, { useState, useMemo } from 'react'
import { useAuth } from '../hooks/useAuth'
import { useLessons } from '../hooks/useLessons'
import { DayOfWeek, Lesson, WeekType } from '../types/database'
import { useToast } from '../hooks/useToast'
import { supabase } from '../lib/supabase'
import { useNavigate } from 'react-router-dom'

// サブコンポーネントのインポート
import { AdminLoginForm } from './admin/AdminLoginForm'
import { AdminTimetableEditor } from './admin/AdminTimetableEditor'
import { CellEditModal } from './admin/CellEditModal'
import { DayScheduleModal } from './admin/DayScheduleModal'
import { ConfirmDialog } from './ui/ConfirmDialog'

const getErrorMessage = (error: unknown, fallback: string) => {
  return error instanceof Error ? error.message : fallback
}

export function AdminScreen() {
  const { user, loading: authLoading, logout } = useAuth()
  const { 
    lessons, 
    nextLessons, 
    hasDataForNextWeek, 
    loading: lessonsLoading, 
    saveLesson, 
    deleteLesson, 
    saveLessonsBatch, 
    deleteLessonsBatch, 
    resetToDefaultLessons, 
    rolloverNextToCurrent,
    copyCurrentToNextWeek,
    refetch 
  } = useLessons()
  const { toast } = useToast()
  const navigate = useNavigate()

  // 編集対象の週 ('current' | 'next')
  const [adminWeek, setAdminWeek] = useState<WeekType>('current')

  // 現在編集対象の週のレッスン
  const activeLessons = useMemo(() => {
    return adminWeek === 'current' ? lessons : nextLessons
  }, [adminWeek, lessons, nextLessons])

  // Seed default lessons if database is empty when admin logs in
  React.useEffect(() => {
    if (user) {
      refetch(true)
    }
  }, [user, refetch])

  // ログインフォーム状態
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loginSubmitting, setLoginSubmitting] = useState(false)

  // 編集モーダル状態
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [selectedCell, setSelectedCell] = useState<{ day: DayOfWeek; period: number } | null>(null)
  const [lessonNameInput, setLessonNameInput] = useState('')
  const [saveSubmitting, setSaveSubmitting] = useState(false)
  const inputRef = React.useRef<HTMLInputElement>(null)

  // 曜日ごとの授業時間設定状態
  const [selectedDayForDuration, setSelectedDayForDuration] = useState<DayOfWeek | null>(null)

  // 確認ダイアログ状態
  const [confirmConfig, setConfirmConfig] = useState<{
    isOpen: boolean
    title: string
    message: string
    confirmLabel?: string
    variant?: 'danger' | 'warning' | 'primary'
    onConfirm: () => void
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {}
  })

  // モーダル閉じるハンドラのメモ化
  const handleCloseCellModal = React.useCallback(() => {
    setIsModalOpen(false)
    setBulkEditMode(false)
  }, [])

  const handleCloseDurationModal = React.useCallback(() => {
    setSelectedDayForDuration(null)
  }, [])

  const handleCancelConfirm = React.useCallback(() => {
    setConfirmConfig(prev => ({ ...prev, isOpen: false }))
  }, [])

  // 複数選択モード状態
  const [isSelectMode, setIsSelectMode] = useState(false)
  const [selectedCellKeys, setSelectedCellKeys] = useState<string[]>([])
  const [bulkEditMode, setBulkEditMode] = useState(false)

  // ログイン処理
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email.trim() || !password.trim()) {
      toast('メールアドレスとパスワードを入力してください', 'error')
      return
    }

    try {
      setLoginSubmitting(true)
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password
      })
      if (error) throw error
      toast('ログインしました', 'success')
    } catch (err: unknown) {
      console.error('Login error:', err)
      toast(getErrorMessage(err, 'ログインに失敗しました'), 'error')
    } finally {
      setLoginSubmitting(false)
    }
  }

  const toggleCellSelection = (day: DayOfWeek, period: number) => {
    const key = `${day}-${period}`
    setSelectedCellKeys(prev => 
      prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key]
    )
  }

  // コマ（セル）クリック時の処理
  const handleCellClick = (day: DayOfWeek, period: number, currentLesson?: Lesson) => {
    if (isSelectMode) {
      toggleCellSelection(day, period)
    } else {
      setBulkEditMode(false)
      setSelectedCell({ day, period })
      setLessonNameInput(currentLesson ? currentLesson.lesson_name : '')
      setIsModalOpen(true)
    }
  }

  // 曜日ヘッダークリック時の処理 (時間割設定用)
  const handleDayHeaderClick = (day: DayOfWeek) => {
    setSelectedDayForDuration(day)
  }

  // 授業の保存
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (bulkEditMode) {
      if (selectedCellKeys.length === 0) return
      try {
        setSaveSubmitting(true)
        const cells = selectedCellKeys.map(key => {
          const [day, periodStr] = key.split('-')
          return { day_of_week: day as DayOfWeek, period: parseInt(periodStr, 10) }
        })
        await saveLessonsBatch(cells, lessonNameInput, adminWeek)
        toast('選択したすべての授業スケジュールを更新しました', 'success')
        setIsModalOpen(false)
        setBulkEditMode(false)
        setSelectedCellKeys([])
        setIsSelectMode(false)
      } catch (err: unknown) {
        toast(getErrorMessage(err, '一括保存に失敗しました'), 'error')
      } finally {
        setSaveSubmitting(false)
      }
    } else {
      if (!selectedCell) return
      try {
        setSaveSubmitting(true)
        await saveLesson(selectedCell.day, selectedCell.period, lessonNameInput, adminWeek)
        toast('授業スケジュールを更新しました', 'success')
        setIsModalOpen(false)
      } catch (err: unknown) {
        toast(getErrorMessage(err, '保存に失敗しました'), 'error')
      } finally {
        setSaveSubmitting(false)
      }
    }
  }

  // 授業の削除
  const handleDelete = async () => {
    if (!selectedCell) return

    try {
      setSaveSubmitting(true)
      await deleteLesson(selectedCell.day, selectedCell.period, adminWeek)
      toast('授業スケジュールを削除しました', 'success')
      setIsModalOpen(false)
    } catch (err: unknown) {
      toast(getErrorMessage(err, '削除に失敗しました'), 'error')
    } finally {
      setSaveSubmitting(false)
    }
  }

  // 授業の一括削除
  const handleBulkDelete = () => {
    if (selectedCellKeys.length === 0) return
    setConfirmConfig({
      isOpen: true,
      title: '授業の一括削除',
      message: `選択した ${selectedCellKeys.length} 個のコマの授業をすべて削除しますか？この操作は取り消せません。`,
      confirmLabel: '一括削除する',
      variant: 'danger',
      onConfirm: async () => {
        setConfirmConfig(prev => ({ ...prev, isOpen: false }))
        try {
          setSaveSubmitting(true)
          const cells = selectedCellKeys.map(key => {
            const [day, periodStr] = key.split('-')
            return { day_of_week: day as DayOfWeek, period: parseInt(periodStr, 10) }
          })
          await deleteLessonsBatch(cells, adminWeek)
          toast('選択したすべての授業スケジュールを削除しました', 'success')
          setSelectedCellKeys([])
          setIsSelectMode(false)
        } catch (err: unknown) {
          toast(getErrorMessage(err, '一括削除に失敗しました'), 'error')
        } finally {
          setSaveSubmitting(false)
        }
      }
    })
  }

  // 翌週を今週へ反映（昇格）
  const handleRolloverWeek = () => {
    setConfirmConfig({
      isOpen: true,
      title: '翌週の時間割を今週へ反映',
      message: '翌週の時間割データを今週の時間割へ反映（昇格）します。現在の今週データは上書きされ、翌週データはクリアされます。よろしいですか？',
      confirmLabel: '反映する',
      variant: 'primary',
      onConfirm: async () => {
        setConfirmConfig(prev => ({ ...prev, isOpen: false }))
        try {
          setSaveSubmitting(true)
          await rolloverNextToCurrent()
          toast('翌週の時間割を今週へ正常に反映しました', 'success')
          setAdminWeek('current')
        } catch (err: unknown) {
          toast(getErrorMessage(err, '週の切り替えに失敗しました'), 'error')
        } finally {
          setSaveSubmitting(false)
        }
      }
    })
  }

  // 今週を翌週へ複製
  const handleCopyCurrentToNext = () => {
    setConfirmConfig({
      isOpen: true,
      title: '今週の時間割を翌週へ複製',
      message: '現在の今週の時間割を、翌週の時間割枠へコピーします。既存の翌週データは上書きされます。よろしいですか？',
      confirmLabel: '複製する',
      variant: 'primary',
      onConfirm: async () => {
        setConfirmConfig(prev => ({ ...prev, isOpen: false }))
        try {
          setSaveSubmitting(true)
          await copyCurrentToNextWeek()
          toast('今週の時間割を翌週へ正常にコピーしました', 'success')
        } catch (err: unknown) {
          toast(getErrorMessage(err, '翌週へのコピーに失敗しました'), 'error')
        } finally {
          setSaveSubmitting(false)
        }
      }
    })
  }

  // 初期化リセット処理
  const handleReset = () => {
    setConfirmConfig({
      isOpen: true,
      title: `${adminWeek === 'next' ? '翌週' : '今週'}時間割データの初期化リセット`,
      message: `【警告】${adminWeek === 'next' ? '翌週' : '今週'}のすべての時間割データを初期状態（デフォルトデータ）に戻しますか？この操作は取り消せません。`,
      confirmLabel: 'リセットを実行',
      variant: 'danger',
      onConfirm: async () => {
        setConfirmConfig(prev => ({ ...prev, isOpen: false }))
        try {
          setSaveSubmitting(true)
          await resetToDefaultLessons(adminWeek)
          toast(`${adminWeek === 'next' ? '翌週' : '今週'}の時間割データをリセットしました`, 'success')
          setSelectedCellKeys([])
          setIsSelectMode(false)
        } catch (err: unknown) {
          toast(getErrorMessage(err, 'リセットに失敗しました'), 'error')
        } finally {
          setSaveSubmitting(false)
        }
      }
    })
  }

  // 認証のローディング中
  if (authLoading) {
    return (
      <div className="min-h-dvh bg-background flex items-center justify-center text-muted-foreground select-none" role="status" aria-live="polite">
        <span className="text-sm font-medium tracking-wider text-muted-foreground/80 animate-pulse">読み込み中…</span>
      </div>
    )
  }

  // ① 未ログイン時のログイン画面
  if (!user) {
    return (
      <AdminLoginForm
        email={email}
        setEmail={setEmail}
        password={password}
        setPassword={setPassword}
        loginSubmitting={loginSubmitting}
        handleLogin={handleLogin}
        onBack={() => navigate('/')}
      />
    )
  }

  // ② ログイン済みの管理者ダッシュボード
  return (
    <>
      <AdminTimetableEditor
        lessons={activeLessons}
        lessonsLoading={lessonsLoading}
        adminWeek={adminWeek}
        setAdminWeek={setAdminWeek}
        hasDataForNextWeek={hasDataForNextWeek}
        handleRolloverWeek={handleRolloverWeek}
        handleCopyCurrentToNext={handleCopyCurrentToNext}
        isSelectMode={isSelectMode}
        setIsSelectMode={setIsSelectMode}
        selectedCellKeys={selectedCellKeys}
        setSelectedCellKeys={setSelectedCellKeys}
        setBulkEditMode={setBulkEditMode}
        setLessonNameInput={setLessonNameInput}
        setIsModalOpen={setIsModalOpen}
        handleBulkDelete={handleBulkDelete}
        handleDayHeaderClick={handleDayHeaderClick}
        handleCellClick={handleCellClick}
        handleReset={handleReset}
        onLogout={logout}
        onGoBack={() => navigate('/')}
        toast={toast}
      />

      {/* 編集ダイアログ */}
      <CellEditModal
        isOpen={isModalOpen}
        onClose={handleCloseCellModal}
        bulkEditMode={bulkEditMode}
        selectedCell={selectedCell}
        selectedCellKeys={selectedCellKeys}
        lessonNameInput={lessonNameInput}
        setLessonNameInput={setLessonNameInput}
        saveSubmitting={saveSubmitting}
        handleSave={handleSave}
        handleDelete={handleDelete}
        inputRef={inputRef}
        lessons={activeLessons}
      />

      {/* 曜日別授業時間設定ダイアログ */}
      <DayScheduleModal
        selectedDay={selectedDayForDuration}
        onClose={handleCloseDurationModal}
        lessons={activeLessons}
        saveLesson={(day, period, name) => saveLesson(day, period, name, adminWeek)}
        deleteLesson={(day, period) => deleteLesson(day, period, adminWeek)}
        onSuccess={() => refetch(true, true)}
      />

      {/* 非同期確認ダイアログ */}
      <ConfirmDialog
        isOpen={confirmConfig.isOpen}
        title={confirmConfig.title}
        message={confirmConfig.message}
        confirmLabel={confirmConfig.confirmLabel}
        variant={confirmConfig.variant}
        onConfirm={confirmConfig.onConfirm}
        onCancel={handleCancelConfirm}
      />
    </>
  )
}

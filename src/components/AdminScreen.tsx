import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { useAuth } from '../hooks/useAuth';
import { useDarkMode } from '../hooks/useDarkMode';
import { useLessons } from '../hooks/useLessons';
import { DayOfWeek, Lesson, WeekType } from '../types/database';
import { useToast } from '../hooks/useToast';
import { supabase } from '../lib/supabase';
import { useNavigate } from 'react-router-dom';
import { getDefaultWeekType, getJSTDateString, hasUnpromotedPastNextLessons } from '../lib/dateUtils';
import { SITE_CONFIG } from '../config/site';
import { AdminLoginForm } from './admin/AdminLoginForm';
import { AdminTimetableEditor } from './admin/AdminTimetableEditor';
import { CellEditModal } from './admin/CellEditModal';
import { DayScheduleModal } from './admin/DayScheduleModal';
import { ConfirmDialog } from './ui/ConfirmDialog';

const getErrorMessage = (error: unknown, fallback: string) => {
  return error instanceof Error ? error.message : fallback;
};

export function AdminScreen() {
  const { user, loading: authLoading, logout, isConfigured } = useAuth();
  const { isDark, toggleDarkMode } = useDarkMode();
  const {
    lessons,
    nextLessons,
    allLessons,
    hasDataForNextWeek,
    loading: lessonsLoading,
    saveLesson,
    deleteLesson,
    saveLessonsBatch,
    deleteLessonsBatch,
    resetToDefaultLessons,
    rolloverNextToCurrent,
    copyCurrentToNextWeek,
    importLessonsData,
    refetch,
  } = useLessons();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [adminWeek, setAdminWeek] = useState<WeekType>(() => getDefaultWeekType());

  const activeLessons = useMemo(() => {
    return adminWeek === 'current' ? lessons : nextLessons;
  }, [adminWeek, lessons, nextLessons]);

  const autoRolloverExecutedRef = useRef(false);
  useEffect(() => {
    if (!user) {
      autoRolloverExecutedRef.current = false;
      return;
    }
    if (autoRolloverExecutedRef.current) return;
    autoRolloverExecutedRef.current = true;

    const initAdmin = async () => {
      const latestAll = await refetch(true, true);
      const latestNext = latestAll.filter((l) => l.week_type === 'next');
      const hasNext = latestNext.some(
        (l) =>
          l.period >= 1 &&
          l.period <= SITE_CONFIG.schedule.maxPeriods &&
          Boolean(l.lesson_name?.trim()),
      );
      if (hasNext && hasUnpromotedPastNextLessons(latestNext)) {
        try {
          await rolloverNextToCurrent();
          toast('週の切り替わりに伴い、翌週の時間割を今週へ自動反映しました', 'info');
          setAdminWeek('current');
        } catch (err: unknown) {
          console.warn('Auto rollover notice:', err);
        }
      }
    };

    void initAdmin();
  }, [user, refetch, rolloverNextToCurrent, toast]);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loginSubmitting, setLoginSubmitting] = useState(false);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedCell, setSelectedCell] = useState<{ day: DayOfWeek; period: number } | null>(null);
  const [lessonNameInput, setLessonNameInput] = useState('');
  const [saveSubmitting, setSaveSubmitting] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [selectedDayForDuration, setSelectedDayForDuration] = useState<DayOfWeek | null>(null);

  const [confirmConfig, setConfirmConfig] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    confirmLabel?: string;
    variant?: 'danger' | 'warning' | 'primary';
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {},
  });

  const [isSelectMode, setIsSelectMode] = useState(false);
  const [selectedCellKeys, setSelectedCellKeys] = useState<string[]>([]);
  const [bulkEditMode, setBulkEditMode] = useState(false);

  const handleCloseCellModal = useCallback(() => {
    setIsModalOpen(false);
    setBulkEditMode(false);
  }, []);

  const handleCloseDurationModal = useCallback(() => {
    setSelectedDayForDuration(null);
  }, []);

  const handleCancelConfirm = useCallback(() => {
    setConfirmConfig((prev) => ({ ...prev, isOpen: false }));
  }, []);

  const mapAuthErrorMessage = (err: unknown): string => {
    const raw = getErrorMessage(err, 'ログインに失敗しました');
    const lower = raw.toLowerCase();
    if (lower.includes('invalid login credentials')) {
      return 'メールアドレスまたはパスワードが正しくありません。';
    }
    if (lower.includes('too many requests') || lower.includes('rate limit')) {
      return '試行回数が上限に達しました。しばらく時間をおいてから再度お試しください。';
    }
    if (lower.includes('network') || lower.includes('fetch')) {
      return '通信エラーが発生しました。ネットワーク接続を確認してください。';
    }
    return raw;
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loginSubmitting || !isConfigured) return;
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password.trim()) {
      const msg = 'メールアドレスとパスワードを入力してください。';
      setLoginError(msg);
      toast(msg, 'error');
      return;
    }

    try {
      setLoginError(null);
      setLoginSubmitting(true);
      const { error } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password,
      });
      if (error) throw error;
      setPassword('');
      setLoginError(null);
      toast('ログインしました', 'success');
    } catch (err: unknown) {
      console.error('Login error:', err);
      const msg = mapAuthErrorMessage(err);
      setLoginError(msg);
      toast(msg, 'error');
    } finally {
      setLoginSubmitting(false);
    }
  };

  const handleLogout = useCallback(async () => {
    setPassword('');
    setLoginError(null);
    setIsModalOpen(false);
    setSelectedCell(null);
    setLessonNameInput('');
    setSelectedDayForDuration(null);
    setIsSelectMode(false);
    setSelectedCellKeys([]);
    setBulkEditMode(false);
    setConfirmConfig((prev) => ({ ...prev, isOpen: false }));
    await logout();
  }, [logout]);

  const toggleCellSelection = (day: DayOfWeek, period: number) => {
    const key = `${day}-${period}`;
    setSelectedCellKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
    );
  };

  const handleCellClick = (day: DayOfWeek, period: number, currentLesson?: Lesson) => {
    if (isSelectMode) {
      toggleCellSelection(day, period);
    } else {
      setBulkEditMode(false);
      setSelectedCell({ day, period });
      setLessonNameInput(currentLesson ? currentLesson.lesson_name : '');
      setIsModalOpen(true);
    }
  };

  const handleDayHeaderClick = (day: DayOfWeek) => {
    setSelectedDayForDuration(day);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saveSubmitting) return;

    const trimmedName = lessonNameInput.trim();
    if (!trimmedName) {
      toast('授業名を入力してください（空きコマにする場合は削除ボタンを使用してください）', 'error');
      return;
    }

    if (bulkEditMode) {
      if (selectedCellKeys.length === 0) return;
      try {
        setSaveSubmitting(true);
        const cells = selectedCellKeys.map((key) => {
          const [day, periodStr] = key.split('-');
          return { day_of_week: day as DayOfWeek, period: parseInt(periodStr, 10) };
        });
        await saveLessonsBatch(cells, trimmedName, adminWeek);
        toast(
          `${adminWeek === 'next' ? '翌週' : '今週'}の選択した授業スケジュールを更新しました`,
          'success',
        );
        setIsModalOpen(false);
        setBulkEditMode(false);
        setSelectedCellKeys([]);
        setIsSelectMode(false);
      } catch (err: unknown) {
        toast(getErrorMessage(err, '一括保存に失敗しました'), 'error');
      } finally {
        setSaveSubmitting(false);
      }
    } else {
      if (!selectedCell) return;
      try {
        setSaveSubmitting(true);
        await saveLesson(selectedCell.day, selectedCell.period, trimmedName, adminWeek);
        toast('授業スケジュールを更新しました', 'success');
        setIsModalOpen(false);
      } catch (err: unknown) {
        toast(getErrorMessage(err, '保存に失敗しました'), 'error');
      } finally {
        setSaveSubmitting(false);
      }
    }
  };

  const handleDelete = async () => {
    if (!selectedCell || saveSubmitting) return;

    try {
      setSaveSubmitting(true);
      await deleteLesson(selectedCell.day, selectedCell.period, adminWeek);
      toast('授業スケジュールを削除しました', 'success');
      setIsModalOpen(false);
    } catch (err: unknown) {
      toast(getErrorMessage(err, '削除に失敗しました'), 'error');
    } finally {
      setSaveSubmitting(false);
    }
  };

  const handleBulkDelete = () => {
    if (selectedCellKeys.length === 0 || saveSubmitting) return;
    const weekLabel = adminWeek === 'next' ? '翌週' : '今週';
    setConfirmConfig({
      isOpen: true,
      title: `${weekLabel}の授業を一括削除`,
      message: `${weekLabel}で選択した ${selectedCellKeys.length} 個のコマの授業をすべて削除しますか？この操作は取り消せません。`,
      confirmLabel: '一括削除する',
      variant: 'danger',
      onConfirm: async () => {
        setConfirmConfig((prev) => ({ ...prev, isOpen: false }));
        try {
          setSaveSubmitting(true);
          const cells = selectedCellKeys.map((key) => {
            const [day, periodStr] = key.split('-');
            return { day_of_week: day as DayOfWeek, period: parseInt(periodStr, 10) };
          });
          await deleteLessonsBatch(cells, adminWeek);
          toast(`${weekLabel}の選択した授業スケジュールを削除しました`, 'success');
          setSelectedCellKeys([]);
          setIsSelectMode(false);
        } catch (err: unknown) {
          toast(getErrorMessage(err, '一括削除に失敗しました'), 'error');
        } finally {
          setSaveSubmitting(false);
        }
      },
    });
  };

  const handleRolloverWeek = () => {
    if (saveSubmitting) return;
    setConfirmConfig({
      isOpen: true,
      title: '翌週の時間割を今週へ反映',
      message:
        '翌週の時間割データを今週の時間割へ反映（昇格）します。現在の今週データは上書きされ、翌週データはクリアされます。よろしいですか？',
      confirmLabel: '反映する',
      variant: 'warning',
      onConfirm: async () => {
        setConfirmConfig((prev) => ({ ...prev, isOpen: false }));
        try {
          setSaveSubmitting(true);
          await rolloverNextToCurrent();
          toast('翌週の時間割を今週へ反映しました', 'success');
          setAdminWeek('current');
        } catch (err: unknown) {
          toast(getErrorMessage(err, '週の切り替えに失敗しました'), 'error');
        } finally {
          setSaveSubmitting(false);
        }
      },
    });
  };

  const handleCopyCurrentToNext = () => {
    if (saveSubmitting) return;
    setConfirmConfig({
      isOpen: true,
      title: '今週の時間割を翌週へ複製',
      message:
        '現在の今週の時間割を、翌週の時間割枠へコピーします。既存の翌週データは上書きされます。よろしいですか？',
      confirmLabel: '複製する',
      variant: 'warning',
      onConfirm: async () => {
        setConfirmConfig((prev) => ({ ...prev, isOpen: false }));
        try {
          setSaveSubmitting(true);
          await copyCurrentToNextWeek();
          toast('今週の時間割を翌週へ複製しました', 'success');
          setAdminWeek('next');
        } catch (err: unknown) {
          toast(getErrorMessage(err, '翌週への複製に失敗しました'), 'error');
        } finally {
          setSaveSubmitting(false);
        }
      },
    });
  };

  const handleReset = () => {
    if (saveSubmitting) return;
    const weekLabel = adminWeek === 'next' ? '翌週' : '今週';
    setConfirmConfig({
      isOpen: true,
      title: `${weekLabel}の時間割を初期リセット`,
      message: `${weekLabel}の時間割と特別時程をすべて標準サンプル時間割へリセットします。よろしいですか？`,
      confirmLabel: 'リセットする',
      variant: 'danger',
      onConfirm: async () => {
        setConfirmConfig((prev) => ({ ...prev, isOpen: false }));
        try {
          setSaveSubmitting(true);
          await resetToDefaultLessons(adminWeek);
          toast(`${weekLabel}の時間割を初期状態にリセットしました`, 'success');
        } catch (err: unknown) {
          toast(getErrorMessage(err, 'リセットに失敗しました'), 'error');
        } finally {
          setSaveSubmitting(false);
        }
      },
    });
  };

  const handleExportJson = useCallback(() => {
    const payload = {
      version: '2.0.0',
      exported_at: new Date().toISOString(),
      lessons: allLessons.map((l) => ({
        week_type: l.week_type || 'current',
        day_of_week: l.day_of_week,
        period: l.period,
        lesson_name: l.lesson_name,
      })),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `timetable-${getJSTDateString(new Date())}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast('時間割データを JSON で書き出しました', 'success');
  }, [allLessons, toast]);

  const handleImportJsonClick = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleImportFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (file.size > 512 * 1024) {
      toast('ファイルサイズが大きすぎます（上限 512KB）', 'error');
      return;
    }

    try {
      const text = await file.text();
      const parsed: unknown = JSON.parse(text);
      const rawList = Array.isArray(parsed)
        ? parsed
        : parsed && typeof parsed === 'object' && Array.isArray((parsed as { lessons?: unknown }).lessons)
          ? (parsed as { lessons: unknown[] }).lessons
          : null;

      if (!rawList) {
        throw new Error('JSON 形式が不正です（lessons 配列が必要です）。');
      }

      const validEntries = rawList.filter(
        (
          item,
        ): item is {
          week_type?: WeekType;
          day_of_week: DayOfWeek;
          period: number;
          lesson_name: string;
        } =>
          item !== null &&
          typeof item === 'object' &&
          typeof (item as Lesson).day_of_week === 'string' &&
          typeof (item as Lesson).period === 'number' &&
          typeof (item as Lesson).lesson_name === 'string',
      );

      if (validEntries.length === 0) {
        throw new Error('有効な授業データが見つかりませんでした。');
      }

      setConfirmConfig({
        isOpen: true,
        title: 'JSON から時間割を復元',
        message: `${validEntries.length} 件のデータを読み込みます。含まれる週（今週・翌週）の既存データは上書きされます。よろしいですか？`,
        confirmLabel: '読み込む',
        variant: 'warning',
        onConfirm: async () => {
          setConfirmConfig((prev) => ({ ...prev, isOpen: false }));
          try {
            setSaveSubmitting(true);
            const res = await importLessonsData(validEntries);
            toast(
              `JSON を反映しました（今週 ${res.currentCount}件 / 翌週 ${res.nextCount}件）`,
              'success',
            );
          } catch (err: unknown) {
            toast(getErrorMessage(err, 'JSON インポートに失敗しました'), 'error');
          } finally {
            setSaveSubmitting(false);
          }
        },
      });
    } catch (err: unknown) {
      toast(getErrorMessage(err, 'JSON ファイルの解析に失敗しました'), 'error');
    }
  };

  if (authLoading) {
    return (
      <div
        className="min-h-dvh bg-background text-foreground flex items-center justify-center p-6"
        role="status"
        aria-live="polite"
      >
        <div className="flex flex-col items-center gap-3">
          <div className="size-8 border-2 border-rose-500/30 border-t-rose-500 rounded-full animate-spin" />
          <p className="text-sm font-medium text-muted-foreground">認証状態を確認中…</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <AdminLoginForm
        email={email}
        setEmail={setEmail}
        password={password}
        setPassword={setPassword}
        loginError={loginError}
        loginSubmitting={loginSubmitting}
        isConfigured={isConfigured}
        handleLogin={handleLogin}
        onBack={() => navigate('/')}
      />
    );
  }

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={handleImportFileChange}
        aria-hidden="true"
      />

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
        onExportJson={handleExportJson}
        onImportJsonClick={handleImportJsonClick}
        onLogout={handleLogout}
        onGoBack={() => navigate('/')}
        isDark={isDark}
        toggleDarkMode={toggleDarkMode}
        toast={toast}
      />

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

      <DayScheduleModal
        selectedDay={selectedDayForDuration}
        onClose={handleCloseDurationModal}
        lessons={activeLessons}
        saveLesson={(day, period, name) => saveLesson(day, period, name, adminWeek)}
        deleteLesson={(day, period) => deleteLesson(day, period, adminWeek)}
      />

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
  );
}

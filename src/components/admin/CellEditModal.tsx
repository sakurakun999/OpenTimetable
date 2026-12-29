import React, { useMemo } from 'react';
import { Dialog } from '../ui/Dialog';
import { Trash2, Loader2, Save } from 'lucide-react';
import { DayOfWeek, Lesson, DAYS_OF_WEEK_JP, DEFAULT_LESSONS } from '../../types/database';

interface CellEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  bulkEditMode: boolean;
  selectedCell: { day: DayOfWeek; period: number } | null;
  selectedCellKeys: string[];
  lessonNameInput: string;
  setLessonNameInput: (val: string) => void;
  saveSubmitting: boolean;
  handleSave: (e: React.FormEvent) => void;
  handleDelete: () => void;
  inputRef: React.RefObject<HTMLTextAreaElement | null>;
  lessons: Lesson[];
}

export function CellEditModal({
  isOpen,
  onClose,
  bulkEditMode,
  selectedCell,
  selectedCellKeys,
  lessonNameInput,
  setLessonNameInput,
  saveSubmitting,
  handleSave,
  handleDelete,
  inputRef,
  lessons,
}: CellEditModalProps) {
  const [confirmingKey, setConfirmingKey] = React.useState<string | null>(null);
  const isKeyboardNavRef = React.useRef(false);

  const currentCellKey = selectedCell ? `${selectedCell.day}-${selectedCell.period}` : null;
  const isConfirmingDelete = isOpen && currentCellKey !== null && confirmingKey === currentCellKey;

  // 現在登録済みの科目と標準サンプル科目から自動で候補リストを構築（学校固有リストのハードコード廃止）
  const subjectOptions = useMemo(() => {
    const set = new Set<string>();
    for (const l of lessons) {
      if (l.period >= 1 && l.lesson_name.trim()) {
        set.add(l.lesson_name.trim());
      }
    }
    for (const d of DEFAULT_LESSONS) {
      if (d.lesson_name.trim()) {
        set.add(d.lesson_name.trim());
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'ja'));
  }, [lessons]);

  const findLesson = (day: DayOfWeek, period: number): Lesson | undefined => {
    return lessons.find((l) => l.day_of_week === day && l.period === period);
  };

  const modalTitle = bulkEditMode
    ? `選択した ${selectedCellKeys.length} 個のコマの一括授業設定`
    : selectedCell
      ? `${DAYS_OF_WEEK_JP[selectedCell.day]} ${selectedCell.period}限 の授業設定`
      : '授業設定';

  const showDeleteBtn =
    !bulkEditMode && selectedCell && findLesson(selectedCell.day, selectedCell.period);

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title={modalTitle}
      initialFocusRef={inputRef}
      maxWidth="lg"
      closable={!saveSubmitting}
    >
      <form onSubmit={handleSave} className="space-y-4">
        <div className="space-y-4">
          {subjectOptions.length > 0 && (
            <div>
              <label
                htmlFor="default-subject-select"
                className="block text-sm font-bold text-foreground mb-1.5"
              >
                登録済み・標準科目から選択
              </label>
              <select
                id="default-subject-select"
                onKeyDown={(e) => {
                  if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                    isKeyboardNavRef.current = true;
                  }
                }}
                onKeyUp={() => {
                  setTimeout(() => {
                    isKeyboardNavRef.current = false;
                  }, 150);
                }}
                onWheel={(e) => {
                  (e.target as HTMLElement).blur();
                }}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val) {
                    setLessonNameInput(val);
                    if (!isKeyboardNavRef.current) {
                      setTimeout(() => {
                        inputRef.current?.focus();
                      }, 50);
                    }
                  }
                }}
                value={subjectOptions.includes(lessonNameInput) ? lessonNameInput : ''}
                className="w-full px-4 py-2.5 rounded-xl bg-secondary/60 border border-border text-foreground text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 transition-all cursor-pointer"
                disabled={saveSubmitting}
              >
                <option value="">-- 科目を選択 (または下で自由入力) --</option>
                {subjectOptions.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt.replace('\n', ' / ')}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="lesson-input-field" className="block text-sm font-bold text-foreground">
                授業名 (自由入力)
              </label>
              <span className="text-xs text-muted-foreground font-mono">
                {lessonNameInput.length}/60
              </span>
            </div>
            <textarea
              id="lesson-input-field"
              ref={inputRef}
              rows={2}
              value={lessonNameInput}
              maxLength={60}
              onChange={(e) => {
                setLessonNameInput(e.target.value);
                if (isConfirmingDelete) setConfirmingKey(null);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  if (lessonNameInput.trim() && !saveSubmitting) {
                    e.currentTarget.form?.requestSubmit();
                  }
                }
              }}
              placeholder="例: 数学I"
              autoComplete="off"
              spellCheck={false}
              className="w-full px-4 py-2.5 rounded-xl bg-secondary/60 border border-border text-foreground placeholder-muted-foreground/60 text-base leading-snug focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 transition-all resize-none"
              required
              disabled={saveSubmitting}
            />
            <p className="text-xs text-muted-foreground mt-1">
              Enter で保存、Shift + Enter で複数行（選択科目の併記など）を入力できます。
            </p>
          </div>
        </div>

        <div className="flex gap-2 sm:gap-2.5 mt-6">
          {showDeleteBtn && (
            <button
              type="button"
              onClick={() => {
                if (isConfirmingDelete) {
                  setConfirmingKey(null);
                  handleDelete();
                } else {
                  setConfirmingKey(currentCellKey);
                }
              }}
              disabled={saveSubmitting}
              className={`flex items-center justify-center gap-1.5 px-3 sm:px-4 min-h-[42px] py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 cursor-pointer ${
                isConfirmingDelete
                  ? 'bg-rose-600 text-white shadow-sm animate-zoom-in'
                  : 'bg-rose-600/10 border border-rose-500/20 text-rose-700 dark:text-rose-300 hover:bg-rose-600/20'
              }`}
            >
              <Trash2 className="size-4 shrink-0" />
              <span>{isConfirmingDelete ? '本当に削除？' : '削除'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            disabled={saveSubmitting}
            className="flex-1 min-h-[42px] py-2 px-3 rounded-xl bg-secondary hover:bg-secondary/80 text-muted-foreground hover:text-foreground text-xs sm:text-sm font-bold whitespace-nowrap transition-colors border border-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
          >
            キャンセル
          </button>

          <button
            type="submit"
            disabled={saveSubmitting}
            className="flex-1 min-h-[42px] py-2 px-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs sm:text-sm font-bold whitespace-nowrap transition-colors flex items-center justify-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 cursor-pointer"
          >
            {saveSubmitting ? (
              <Loader2 className="size-4 animate-spin shrink-0" />
            ) : (
              <Save className="size-4 shrink-0" />
            )}
            <span>保存</span>
          </button>
        </div>
      </form>
    </Dialog>
  );
}

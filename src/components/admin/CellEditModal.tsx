import React from 'react'
import { Dialog } from '../ui/Dialog'
import { Trash2, Loader2, Save } from 'lucide-react'
import { DayOfWeek, Lesson, DAYS_OF_WEEK_JP } from '../../types/database'
interface SubjectCategory {
  category: string
  options: string[]
}

const SUBJECT_CATEGORIES: SubjectCategory[] = [
  {
    category: '国語',
    options: ['現代国語', '言語文化', '論理国語', '古典探究']
  },
  {
    category: '数学',
    options: ['数学I', '数学A', '数学II', '数学B', '数学III']
  },
  {
    category: '英語',
    options: ['コミュニケーション英語', '英語表現', '論理・表現']
  },
  {
    category: '理科',
    options: [
      '物理基礎',
      '化学基礎',
      '生物基礎',
      '化学基礎\n生物基礎'
    ]
  },
  {
    category: '社会',
    options: [
      '地理総合',
      '歴史総合',
      '公共',
      '日本史\n世界史'
    ]
  },
  {
    category: 'その他',
    options: [
      '情報I',
      '保健体育',
      '美術I',
      '音楽I',
      '総合的な探究',
      'LHR',
      '自習・補習'
    ]
  }
]

export const ALL_SUBJECT_OPTIONS = Array.from(
  new Set(SUBJECT_CATEGORIES.flatMap(c => c.options))
)

interface CellEditModalProps {
  isOpen: boolean
  onClose: () => void
  bulkEditMode: boolean
  selectedCell: { day: DayOfWeek; period: number } | null
  selectedCellKeys: string[]
  lessonNameInput: string
  setLessonNameInput: (val: string) => void
  saveSubmitting: boolean
  handleSave: (e: React.FormEvent) => void
  handleDelete: () => void
  inputRef: React.RefObject<HTMLInputElement | null>
  lessons: Lesson[]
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
  lessons
}: CellEditModalProps) {
  const [isConfirmingDelete, setIsConfirmingDelete] = React.useState(false)

  React.useEffect(() => {
    setIsConfirmingDelete(false)
  }, [isOpen])

  const findLesson = (day: DayOfWeek, period: number): Lesson | undefined => {
    return lessons.find(l => l.day_of_week === day && l.period === period)
  }

  const modalTitle = bulkEditMode
    ? `選択した ${selectedCellKeys.length} 個のコマの一括授業設定`
    : selectedCell
    ? `${DAYS_OF_WEEK_JP[selectedCell.day]} ${selectedCell.period}限 の授業設定`
    : '授業設定'

  const showDeleteBtn = !bulkEditMode && selectedCell && findLesson(selectedCell.day, selectedCell.period)

  // モーダル表示時にデフォルト教科からランダムに1件選出してプレースホルダーに設定
  const randomPlaceholder = React.useMemo(() => {
    if (!isOpen || ALL_SUBJECT_OPTIONS.length === 0) return '情報システム論'
    const randomIndex = Math.floor(Math.random() * ALL_SUBJECT_OPTIONS.length)
    return ALL_SUBJECT_OPTIONS[randomIndex].replace('\n', ' / ')
  }, [isOpen])

  const isKeyboardNavRef = React.useRef(false)

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title={modalTitle}
      initialFocusRef={inputRef}
      maxWidth="lg"
    >
      <form onSubmit={handleSave} className="space-y-4">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-bold text-foreground mb-1.5">
              デフォルト教科から選択
            </label>
            <select
              onKeyDown={(e) => {
                if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                  isKeyboardNavRef.current = true
                }
              }}
              onKeyUp={() => {
                setTimeout(() => {
                  isKeyboardNavRef.current = false
                }, 150)
              }}
              onWheel={(e) => {
                // セレクトボックスにフォーカスがある状態での誤ホイール回転による値変更を防止
                (e.target as HTMLElement).blur()
              }}
              onChange={(e) => {
                const val = e.target.value
                if (val) {
                  setLessonNameInput(val)
                  // キーボード矢印キーでの探索中以外（マウスクリック選択等）の場合のみ入力欄へフォーカス移動
                  if (!isKeyboardNavRef.current) {
                    setTimeout(() => {
                      if (inputRef.current) {
                        inputRef.current.focus()
                      }
                    }, 50)
                  }
                }
              }}
              value={ALL_SUBJECT_OPTIONS.includes(lessonNameInput) ? lessonNameInput : ''}
              className="w-full px-4 py-2.5 rounded-xl bg-secondary/60 border border-border text-foreground text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 transition-all cursor-pointer"
              disabled={saveSubmitting}
            >
              <option value="">-- 教科を選択 (または直接入力) --</option>
              {SUBJECT_CATEGORIES.map((cat) => (
                <optgroup key={cat.category} label={cat.category} className="font-semibold text-foreground bg-background">
                  {cat.options.map((opt) => (
                    <option key={opt} value={opt} className="font-normal">
                      {opt.replace('\n', ' / ')}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="lesson-input-field" className="block text-sm font-bold text-foreground">
                授業名 (自由入力)
              </label>
              <span className="text-xs text-muted-foreground font-mono">
                {lessonNameInput.length}/60
              </span>
            </div>
            <input
              id="lesson-input-field"
              ref={inputRef}
              type="text"
              value={lessonNameInput}
              maxLength={60}
              onChange={(e) => setLessonNameInput(e.target.value)}
              placeholder={`例: ${randomPlaceholder}…`}
              autoComplete="off"
              spellCheck={false}
              className="w-full px-4 py-2.5 rounded-xl bg-secondary/60 border border-border text-foreground placeholder-muted-foreground/60 text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 transition-all"
              required
              disabled={saveSubmitting}
            />
          </div>
        </div>

        <div className="flex gap-2.5 mt-6">
          {showDeleteBtn && (
            <button
              type="button"
              onClick={() => {
                if (isConfirmingDelete) {
                  handleDelete()
                } else {
                  setIsConfirmingDelete(true)
                }
              }}
              disabled={saveSubmitting}
              className={`flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 cursor-pointer ${
                isConfirmingDelete
                  ? 'bg-rose-600 text-white shadow-xs animate-zoom-in'
                  : 'bg-rose-600/10 border border-rose-500/20 text-rose-700 dark:text-rose-300 hover:bg-rose-600/20'
              }`}
            >
              <Trash2 className="size-4" />
              <span>{isConfirmingDelete ? '本当に削除？' : '削除'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            disabled={saveSubmitting}
            className="flex-1 py-2.5 rounded-xl bg-secondary hover:bg-secondary/80 text-muted-foreground text-sm font-bold transition-colors border border-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
          >
            キャンセル
          </button>

          <button
            type="submit"
            disabled={saveSubmitting}
            className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-sm font-bold transition-colors flex items-center justify-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 cursor-pointer"
          >
            {saveSubmitting ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Save className="size-4" />
            )}
            <span>保存</span>
          </button>
        </div>
      </form>
    </Dialog>
  )
}

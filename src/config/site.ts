import type { DayOfWeek } from '../types/database';

export interface SubjectColorRule {
  pattern: RegExp;
  className: string;
}

export interface DefaultLessonItem {
  day_of_week: DayOfWeek;
  period: number;
  lesson_name: string;
}

export interface SiteConfig {
  /** アプリケーション表示名（ヘッダー等） */
  siteName: string;
  /** ブラウザタブのタイトル */
  pageTitle: string;
  /** メタ説明文 */
  description: string;
  /** フッターに表示する任意のテキスト（空文字で非表示） */
  footerText: string;
  /** 外部フォントの CSS URL（空文字でシステムフォントを使用） */
  customFontStylesheetUrl: string;
  /** 時程・運用ルール設定 */
  schedule: {
    /** 1限の標準開始時刻 (HH:mm) */
    defaultStartTime: string;
    /** 通常時程の1コマ分数 */
    defaultLessonMinutes: number;
    /** 通常の休み時間（分） */
    defaultBreakMinutes: number;
    /** 昼休み時間（分） */
    defaultLunchBreakMinutes: number;
    /** 何限の後に昼休みを入れるか */
    lunchAfterPeriod: number;
    /** 最大時限数（1〜10） */
    maxPeriods: number;
    /** 翌日・翌週へ自動切替する時刻 (HH:mm) */
    rolloverTime: string;
    /** 日本の祝日を自動で空きコマ扱いにするか */
    enableJapaneseHolidays: boolean;
  };
  /** 教科別の色分けルール */
  subjectColorRules: SubjectColorRule[];
  /** 初期サンプル時間割（Supabase未接続のデモモードや初期リセット時に使用） */
  defaultLessons: DefaultLessonItem[];
}

/**
 * セルフホスト時のカスタマイズ集約ファイル。
 * サイト名・時程・祝日設定・教科カラー・初期時間割をここだけで変更できます。
 */
export const SITE_CONFIG: SiteConfig = {
  siteName: 'OpenTimetable',
  pageTitle: 'OpenTimetable | 授業時間割',
  description: 'リアルタイムに閲覧・管理できるオープンソースの授業時間割システム',
  footerText: '',
  customFontStylesheetUrl: '',
  schedule: {
    defaultStartTime: '09:00',
    defaultLessonMinutes: 50,
    defaultBreakMinutes: 10,
    defaultLunchBreakMinutes: 45,
    lunchAfterPeriod: 4,
    maxPeriods: 7,
    rolloverTime: '16:30',
    enableJapaneseHolidays: true,
  },
  subjectColorRules: [
    {
      pattern: /(国語|現代文|古典|古文|漢文|文学)/,
      className:
        'bg-rose-500/10 dark:bg-rose-500/25 text-rose-800 dark:text-rose-50 border-rose-500/25 dark:border-rose-400/55 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] dark:[text-shadow:0_1px_2px_rgba(0,0,0,0.45)]',
    },
    {
      pattern: /(英語|英会話|コミュニケーション|English)/i,
      className:
        'bg-indigo-500/10 dark:bg-indigo-500/25 text-indigo-800 dark:text-indigo-50 border-indigo-500/25 dark:border-indigo-400/55 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] dark:[text-shadow:0_1px_2px_rgba(0,0,0,0.45)]',
    },
    {
      pattern: /(体育|保健|スポーツ)/,
      className:
        'bg-fuchsia-500/10 dark:bg-fuchsia-500/25 text-fuchsia-800 dark:text-fuchsia-50 border-fuchsia-500/25 dark:border-fuchsia-400/55 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] dark:[text-shadow:0_1px_2px_rgba(0,0,0,0.45)]',
    },
    {
      pattern: /(数学|算数|情報|プログラミング)/,
      className:
        'bg-sky-500/10 dark:bg-sky-500/25 text-sky-800 dark:text-sky-50 border-sky-500/25 dark:border-sky-400/55 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] dark:[text-shadow:0_1px_2px_rgba(0,0,0,0.45)]',
    },
    {
      pattern: /(地理|歴史|日本史|世界史|公民|公共|社会|倫理|政経)/,
      className:
        'bg-amber-500/10 dark:bg-amber-500/25 text-amber-800 dark:text-amber-50 border-amber-500/25 dark:border-amber-400/55 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] dark:[text-shadow:0_1px_2px_rgba(0,0,0,0.45)]',
    },
    {
      pattern: /(理科|物理|化学|生物|地学|科学)/,
      className:
        'bg-emerald-500/10 dark:bg-emerald-500/25 text-emerald-800 dark:text-emerald-50 border-emerald-500/25 dark:border-emerald-400/55 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] dark:[text-shadow:0_1px_2px_rgba(0,0,0,0.45)]',
    },
    {
      pattern: /(美術|音楽|書道|芸術|家庭|技術)/,
      className:
        'bg-violet-500/10 dark:bg-violet-500/25 text-violet-800 dark:text-violet-50 border-violet-500/25 dark:border-violet-400/55 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] dark:[text-shadow:0_1px_2px_rgba(0,0,0,0.45)]',
    },
  ],
  defaultLessons: [
    // 1限
    { day_of_week: 'mon', period: 1, lesson_name: '現代国語' },
    { day_of_week: 'tue', period: 1, lesson_name: '数学I' },
    { day_of_week: 'wed', period: 1, lesson_name: '英語コミュニケーション' },
    { day_of_week: 'thu', period: 1, lesson_name: '物理基礎' },
    { day_of_week: 'fri', period: 1, lesson_name: '公共' },
    // 2限
    { day_of_week: 'mon', period: 2, lesson_name: '数学I' },
    { day_of_week: 'tue', period: 2, lesson_name: '英語コミュニケーション' },
    { day_of_week: 'wed', period: 2, lesson_name: '情報I' },
    { day_of_week: 'thu', period: 2, lesson_name: '現代国語' },
    { day_of_week: 'fri', period: 2, lesson_name: '保健体育' },
    // 3限
    { day_of_week: 'mon', period: 3, lesson_name: '地理総合' },
    { day_of_week: 'tue', period: 3, lesson_name: '歴史総合' },
    { day_of_week: 'wed', period: 3, lesson_name: '化学基礎' },
    { day_of_week: 'thu', period: 3, lesson_name: '数学A' },
    { day_of_week: 'fri', period: 3, lesson_name: '論理・表現' },
    // 4限
    { day_of_week: 'mon', period: 4, lesson_name: '論理・表現' },
    { day_of_week: 'tue', period: 4, lesson_name: '言語文化' },
    { day_of_week: 'wed', period: 4, lesson_name: '数学A' },
    { day_of_week: 'thu', period: 4, lesson_name: '歴史総合' },
    { day_of_week: 'fri', period: 4, lesson_name: '生物基礎' },
    // 5限
    { day_of_week: 'mon', period: 5, lesson_name: '化学基礎' },
    { day_of_week: 'tue', period: 5, lesson_name: '地理総合' },
    { day_of_week: 'wed', period: 5, lesson_name: '美術I\n音楽I' },
    { day_of_week: 'thu', period: 5, lesson_name: '保健体育' },
    { day_of_week: 'fri', period: 5, lesson_name: '言語文化' },
    // 6限
    { day_of_week: 'mon', period: 6, lesson_name: '保健体育' },
    { day_of_week: 'tue', period: 6, lesson_name: '現代国語' },
    { day_of_week: 'wed', period: 6, lesson_name: '総合的な探究' },
    { day_of_week: 'thu', period: 6, lesson_name: '情報I' },
    { day_of_week: 'fri', period: 6, lesson_name: 'LHR' },
  ],
};

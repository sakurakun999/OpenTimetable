import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"
import { DayOfWeek, Lesson } from '../types/database'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function getLessonColorClass(lessonName: string): string {
  if (!lessonName) return '';
  
  const name = lessonName.trim();
  
  if (/(現文|古文|国語|漢文)/.test(name)) {
    return 'bg-rose-500/10 dark:bg-rose-500/15 text-rose-800 dark:text-rose-100 border-rose-500/25 dark:border-rose-400/25';
  }
  if (/(英研|英語|発信)/.test(name)) {
    return 'bg-indigo-500/10 dark:bg-indigo-500/15 text-indigo-800 dark:text-indigo-100 border-indigo-500/25 dark:border-indigo-400/25';
  }
  if (/(体育|ダンス|柔道|保健)/.test(name)) {
    return 'bg-fuchsia-500/10 dark:bg-fuchsia-500/15 text-fuchsia-800 dark:text-fuchsia-100 border-fuchsia-500/25 dark:border-fuchsia-400/25';
  }
  if (/(数II|数B|数学|情報)/.test(name)) {
    return 'bg-sky-500/10 dark:bg-sky-500/15 text-sky-800 dark:text-sky-100 border-sky-500/25 dark:border-sky-400/25';
  }
  if (/(地理|公共|日本史|世界史)/.test(name)) {
    return 'bg-amber-500/10 dark:bg-amber-500/15 text-amber-800 dark:text-amber-100 border-amber-500/25 dark:border-amber-400/25';
  }
  if (/(化学|物理|生物|地学|理科|物質|生命)/.test(name)) {
    return 'bg-emerald-500/10 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-100 border-emerald-500/25 dark:border-emerald-400/25';
  }
  
  return 'bg-secondary/40 text-foreground border-border/80';
}

export function findLesson(lessons: Lesson[], day: DayOfWeek, period: number): Lesson | undefined {
  return lessons.find(l => l.day_of_week === day && l.period === period)
}

/**
 * 授業名を日本語として自然な位置（文字と数字の境目、中黒、複合語の切れ目など）で
 * 分割するためのトークン配列を生成する。
 */
export function smartSplitLessonName(name: string): string[] {
  if (!name) return [];

  let processed = name;

  // 1. 中黒（・）、スラッシュ（/／）、コロン（:：）、ハイフン（-）の直後で区切り
  processed = processed.replace(/([・/／:：-])/g, '$1\u200B');

  // 2. 文字（漢字・ひらがな・カタカナ等の非ASCII）と数字・ローマ数字・アルファベットの境界
  // 例: 情報I, 現文II, 英語III, 数学A, 日本史B, 地理1, 体育2
  processed = processed.replace(/([^\p{ASCII}Ⅰ-Ⅻ・/／:：\s])(?=[a-zA-Z0-9Ⅰ-Ⅻ])/gu, '$1\u200B');
  processed = processed.replace(/([a-zA-Z0-9Ⅰ-Ⅻ])(?=[^\p{ASCII}Ⅰ-Ⅻ・/／:：\s])/gu, '$1\u200B');

  // 3. 複合語境界: 「基礎」「探究」「総合」「表現」「演習」「研究」「特講」「実習」「コミュニケーション」「プログラミング」の前
  processed = processed.replace(/(?<=.)(?=(基礎|探究|総合|表現|演習|研究|特講|実習|コミュニケーション|プログラミング))/g, '\u200B');

  // 4. 「コミュニケーション」「プログラミング」の直後
  processed = processed.replace(/(?<=(コミュニケーション|プログラミング))(?=.)/g, '\u200B');

  // 5. カタカナ超長語「コミュニケーション」内部の自然な音節区切り（コミュニ・ケーション）
  processed = processed.replace(/(?<=コミュニ)(?=ケーション)/g, '\u200B');

  return processed.split('\u200B').filter(Boolean);
}

/**
 * 授業名の文字数・スパン数・表示コンテキストに応じた最適なフォントサイズクラスを返す。
 * プロジェクト規律に従い、極小フォント（10px/11px）は使わず、text-xs（12px）を下限として視認性を確保する。
 */
export function getSmartLessonFontSize(
  textLength: number,
  spanCount = 1,
  isMultiLine = false,
  context: 'weekly' | 'daily' | 'admin' | 'panel' = 'weekly'
): string {
  if (context === 'weekly') {
    if (spanCount > 1) {
      if (isMultiLine) {
        return textLength > 6 ? 'text-xs sm:text-sm md:text-base lg:text-lg font-bold' : 'text-sm sm:text-base md:text-lg lg:text-xl font-bold';
      }
      if (textLength <= 4) return 'text-base sm:text-lg md:text-xl lg:text-2xl font-black';
      if (textLength <= 7) return 'text-sm sm:text-base md:text-lg lg:text-xl font-bold';
      return 'text-xs sm:text-sm md:text-base lg:text-lg font-bold';
    }

    // 単一コマ (spanCount === 1)
    if (isMultiLine) {
      return textLength > 5 ? 'text-xs sm:text-sm md:text-sm lg:text-base font-semibold' : 'text-xs sm:text-sm md:text-base lg:text-lg font-semibold';
    }
    if (textLength <= 3) return 'text-sm sm:text-base md:text-lg lg:text-xl font-black';
    if (textLength <= 5) return 'text-xs sm:text-sm md:text-base lg:text-lg font-bold';
    return 'text-xs sm:text-sm md:text-sm lg:text-base font-bold';
  }

  if (context === 'daily') {
    if (spanCount > 1) {
      if (isMultiLine) {
        return textLength > 6 ? 'text-xs sm:text-sm md:text-base font-bold' : 'text-sm sm:text-base md:text-lg font-bold';
      }
      if (textLength <= 5) return 'text-lg sm:text-xl md:text-2xl font-bold';
      if (textLength <= 9) return 'text-base sm:text-lg md:text-xl font-bold';
      return 'text-sm sm:text-base md:text-lg font-bold';
    }

    // 単一コマ (spanCount === 1)
    if (isMultiLine) {
      return textLength > 6 ? 'text-xs sm:text-sm md:text-base font-bold' : 'text-sm sm:text-base md:text-lg font-bold';
    }
    if (textLength <= 5) return 'text-base sm:text-lg md:text-xl font-bold';
    if (textLength <= 9) return 'text-sm sm:text-base md:text-lg font-bold';
    return 'text-xs sm:text-sm md:text-base font-bold';
  }

  if (context === 'panel') {
    if (textLength <= 8) return 'text-lg sm:text-xl md:text-2xl font-black';
    if (textLength <= 12) return 'text-base sm:text-lg md:text-xl font-bold';
    return 'text-sm sm:text-base md:text-lg font-bold';
  }

  // admin
  if (textLength <= 5) return 'text-base md:text-lg font-bold';
  if (textLength <= 8) return 'text-sm md:text-base font-bold';
  return 'text-xs md:text-sm font-semibold';
}

/**
 * 日課時間割（DailyTimetable）において、1つの授業名が必要とするフォントサイズランクを判定
 * 3: large (text-base sm:text-lg md:text-xl font-bold)
 * 2: medium (text-sm sm:text-base md:text-lg font-bold)
 * 1: small (text-xs sm:text-sm md:text-base font-bold)
 * 0: xsmall (text-xs sm:text-sm md:text-base font-medium)
 */
export function getDailyLessonFontSizeRank(name: string): number {
  if (!name) return 3;
  const lines = name.split('\n');
  const isMultiLine = lines.length > 1;
  const maxLineLength = Math.max(...lines.map(l => l.length));

  if (isMultiLine) {
    if (maxLineLength <= 6) return 2; // medium
    if (maxLineLength <= 11) return 1; // small
    return 0; // xsmall
  }

  // 単一行
  if (maxLineLength <= 5) return 3; // large
  if (maxLineLength <= 9) return 2; // medium
  if (maxLineLength <= 14) return 1; // small
  return 0; // xsmall
}

/**
 * 曜日内に含まれる授業名リストから、一番小さい文字サイズに合わせて曜日内の統一フォントサイズクラスを返す。
 * セルごとに文字サイズがばらつくのを防止し、同一曜日内で美しく統一する。
 */
export function getDailyUnifiedFontSizeClass(lessonNames: string[]): string {
  const validNames = lessonNames.filter(n => Boolean(n && n.trim()));
  if (validNames.length === 0) {
    return 'text-base sm:text-lg md:text-xl font-bold';
  }

  const minRank = Math.min(...validNames.map(getDailyLessonFontSizeRank));

  switch (minRank) {
    case 3:
      return 'text-base sm:text-lg md:text-xl font-bold';
    case 2:
      return 'text-sm sm:text-base md:text-lg font-bold';
    case 1:
      return 'text-xs sm:text-sm md:text-base font-bold';
    case 0:
    default:
      return 'text-xs sm:text-sm md:text-base font-medium';
  }
}


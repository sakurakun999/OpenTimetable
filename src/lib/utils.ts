import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { SITE_CONFIG } from '../config/site';
import type { DayOfWeek, Lesson } from '../types/database';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getLessonColorClass(lessonName: string): string {
  if (!lessonName) return '';

  const name = lessonName.trim();
  for (const rule of SITE_CONFIG.subjectColorRules) {
    if (rule.pattern.test(name)) {
      return rule.className;
    }
  }

  return 'bg-secondary/40 dark:bg-zinc-700/45 text-foreground dark:text-zinc-50 border-border/80 dark:border-zinc-500/55 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.1)] dark:[text-shadow:0_1px_2px_rgba(0,0,0,0.45)]';
}

export function findLesson(lessons: Lesson[], day: DayOfWeek, period: number): Lesson | undefined {
  return lessons.find((l) => l.day_of_week === day && l.period === period);
}

export function smartSplitLessonName(name: string): string[] {
  if (!name) return [];

  let processed = name;
  processed = processed.replace(/([・/／:：-])/g, '$1\u200B');
  processed = processed.replace(/([^\p{ASCII}Ⅰ-Ⅻ・/／:：\s])(?=[a-zA-Z0-9Ⅰ-Ⅻ]{3,})/gu, '$1\u200B');
  processed = processed.replace(/([a-zA-Z0-9Ⅰ-Ⅻ])(?=[^\p{ASCII}Ⅰ-Ⅻ・/／:：\s])/gu, '$1\u200B');
  processed = processed.replace(
    /(.)(?=(基礎|探究|総合|表現|演習|研究|特講|実習|コミュニケーション|プログラミング))/g,
    '$1\u200B',
  );
  processed = processed.replace(/(コミュニケーション|プログラミング)(?=.)/g, '$1\u200B');
  processed = processed.replace(/(コミュニ)(?=ケーション)/g, '$1\u200B');

  return processed.split('\u200B').filter(Boolean);
}

export function getSmartLessonFontSize(
  textLength: number,
  spanCount = 1,
  isMultiLine = false,
  context: 'weekly' | 'daily' | 'admin' | 'panel' = 'weekly',
): string {
  if (context === 'weekly') {
    if (spanCount > 1) {
      if (isMultiLine) {
        return textLength > 6
          ? 'text-xs sm:text-sm md:text-base lg:text-lg font-bold'
          : 'text-sm sm:text-base md:text-lg lg:text-xl font-bold';
      }
      if (textLength <= 4) return 'text-base sm:text-lg md:text-xl lg:text-2xl font-black';
      if (textLength <= 7) return 'text-sm sm:text-base md:text-lg lg:text-xl font-bold';
      return 'text-xs sm:text-sm md:text-base lg:text-lg font-bold';
    }

    if (isMultiLine) {
      return textLength > 5
        ? 'text-xs sm:text-sm md:text-sm lg:text-base font-semibold'
        : 'text-xs sm:text-sm md:text-base lg:text-lg font-semibold';
    }
    if (textLength <= 3) return 'text-sm sm:text-base md:text-lg lg:text-xl font-black';
    if (textLength <= 5) return 'text-xs sm:text-sm md:text-base lg:text-lg font-bold';
    return 'text-xs sm:text-sm md:text-sm lg:text-base font-bold';
  }

  if (context === 'daily') {
    if (spanCount > 1) {
      if (isMultiLine) {
        return textLength > 6
          ? 'text-xs sm:text-sm md:text-base font-bold'
          : 'text-sm sm:text-base md:text-lg font-bold';
      }
      if (textLength <= 5) return 'text-lg sm:text-xl md:text-2xl font-bold';
      if (textLength <= 9) return 'text-base sm:text-lg md:text-xl font-bold';
      return 'text-sm sm:text-base md:text-lg font-bold';
    }

    if (isMultiLine) {
      return textLength > 6
        ? 'text-xs sm:text-sm md:text-base font-bold'
        : 'text-sm sm:text-base md:text-lg font-bold';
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

  if (textLength <= 5) return 'text-base md:text-lg font-bold';
  if (textLength <= 8) return 'text-sm md:text-base font-bold';
  return 'text-xs md:text-sm font-semibold';
}

export function getDailyLessonFontSizeRank(name: string): number {
  if (!name) return 3;
  const lines = name.split('\n');
  const isMultiLine = lines.length > 1;
  const maxLineLength = Math.max(...lines.map((l) => l.length));

  if (isMultiLine) {
    if (maxLineLength <= 6) return 2;
    if (maxLineLength <= 11) return 1;
    return 0;
  }

  if (maxLineLength <= 5) return 3;
  if (maxLineLength <= 9) return 2;
  if (maxLineLength <= 14) return 1;
  return 0;
}

export function getDailyUnifiedFontSizeClass(lessonNames: string[]): string {
  const validNames = lessonNames.filter((n) => Boolean(n && n.trim()));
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

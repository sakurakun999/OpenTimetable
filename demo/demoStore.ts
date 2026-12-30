import { DEFAULT_LESSONS, type DayOfWeek, type Lesson, type WeekType } from '../src/types/database';
import { SITE_CONFIG } from '../src/config/site';
import { getJSTParts } from '../src/lib/dateUtils';
import { safeStorageGet, safeStorageRemove, safeStorageSet } from '../src/lib/storage';

const DEMO_LESSONS_KEY = 'opentimetable-demo-lessons-v1';
const DEMO_TIME_MODE_KEY = 'opentimetable-demo-time-mode-v1';
const DEMO_AUTH_KEY = 'opentimetable-demo-auth-v1';
const JST_OFFSET_MS = 9 * 60 * 60 * 1000;

export type DemoTimePreset = 'live' | 'tue-2' | 'wed-lunch' | 'fri-after';

export interface DemoTimePresetOption {
  id: DemoTimePreset;
  shortLabel: string;
  description: string;
}

export const DEMO_TIME_PRESETS: DemoTimePresetOption[] = [
  { id: 'tue-2', shortLabel: '授業中 (火 10:15)', description: '2限の進行中ハイライト・残り時間表示を体験' },
  { id: 'wed-lunch', shortLabel: '昼休み (水 12:40)', description: '次授業カウントダウン・短縮準備の案内を体験' },
  { id: 'fri-after', shortLabel: '放課後 (金 17:00)', description: '週末自動シフトで翌週時間割へ切り替わる挙動を体験' },
  { id: 'live', shortLabel: '現在時刻', description: '実際の日本標準時 (JST) で表示' },
];

const VALID_DAYS = new Set<DayOfWeek>(['mon', 'tue', 'wed', 'thu', 'fri', 'sat']);

function buildInitialDemoLessons(): Lesson[] {
  const nowIso = new Date().toISOString();

  // 今週: 標準サンプル時間割 + 木曜の短縮45分時程（特別時程バッジの体験用）
  const currentLessons: Lesson[] = DEFAULT_LESSONS.map((item) => ({
    ...item,
    week_type: 'current' as WeekType,
    updated_at: nowIso,
  }));
  currentLessons.push({
    week_type: 'current',
    day_of_week: 'thu',
    period: 0,
    lesson_name: JSON.stringify({
      type: 'uniform',
      duration: 45,
      breakMinutes: 10,
      lunchBreakMinutes: 45,
      startTime: SITE_CONFIG.schedule.defaultStartTime,
    }),
    updated_at: nowIso,
  });

  // 翌週: 一部授業変更 + 土曜授業（動的6日表示と週末自動シフトの体験用）
  const nextLessons: Lesson[] = DEFAULT_LESSONS.map((item) => {
    let name = item.lesson_name;
    if (item.day_of_week === 'mon' && item.period === 5) name = '物理基礎';
    if (item.day_of_week === 'wed' && item.period === 6) name = '進路ガイダンス';
    if (item.day_of_week === 'fri' && item.period === 5) name = '英語演習';
    if (item.day_of_week === 'fri' && item.period === 6) name = '定期考査対策';
    return {
      ...item,
      week_type: 'next' as WeekType,
      lesson_name: name,
      updated_at: nowIso,
    };
  });
  nextLessons.push(
    { week_type: 'next', day_of_week: 'sat', period: 1, lesson_name: '数学演習', updated_at: nowIso },
    { week_type: 'next', day_of_week: 'sat', period: 2, lesson_name: '英語演習', updated_at: nowIso },
    { week_type: 'next', day_of_week: 'sat', period: 3, lesson_name: '土曜探究ゼミ', updated_at: nowIso },
  );

  return [...currentLessons, ...nextLessons];
}

function isValidLessonArray(value: unknown): value is Lesson[] {
  return (
    Array.isArray(value) &&
    value.every(
      (item) =>
        item !== null &&
        typeof item === 'object' &&
        typeof (item as Lesson).day_of_week === 'string' &&
        VALID_DAYS.has((item as Lesson).day_of_week) &&
        typeof (item as Lesson).period === 'number' &&
        typeof (item as Lesson).lesson_name === 'string',
    )
  );
}

function loadDemoLessons(): Lesson[] {
  const raw = safeStorageGet(DEMO_LESSONS_KEY);
  if (raw) {
    try {
      const parsed: unknown = JSON.parse(raw);
      if (isValidLessonArray(parsed) && parsed.length > 0) {
        return parsed.map((l) => ({ ...l, week_type: l.week_type === 'next' ? 'next' : 'current' }));
      }
    } catch {
      safeStorageRemove(DEMO_LESSONS_KEY);
    }
  }
  return buildInitialDemoLessons();
}

function loadTimePreset(): DemoTimePreset {
  const saved = safeStorageGet(DEMO_TIME_MODE_KEY);
  if (saved === 'live' || saved === 'tue-2' || saved === 'wed-lunch' || saved === 'fri-after') {
    return saved;
  }
  return 'tue-2';
}

function loadSignedIn(): boolean {
  const saved = safeStorageGet(DEMO_AUTH_KEY);
  return saved !== 'signed-out';
}

let lessonsState: Lesson[] = loadDemoLessons();
let timePresetState: DemoTimePreset = loadTimePreset();
let signedInState: boolean = loadSignedIn();
let demoEmailState = 'demo-admin@example.com';

const listeners = new Set<() => void>();

function notifyListeners() {
  for (const listener of listeners) {
    listener();
  }
}

export function subscribeDemoStore(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getDemoLessons(): Lesson[] {
  return lessonsState;
}

export function setDemoLessons(next: Lesson[]): void {
  lessonsState = next;
  safeStorageSet(DEMO_LESSONS_KEY, JSON.stringify(next));
  notifyListeners();
}

export function resetDemoLessons(): void {
  const initial = buildInitialDemoLessons();
  setDemoLessons(initial);
}

export function getDemoTimePreset(): DemoTimePreset {
  return timePresetState;
}

export function setDemoTimePreset(preset: DemoTimePreset): void {
  timePresetState = preset;
  safeStorageSet(DEMO_TIME_MODE_KEY, preset);
  notifyListeners();
}

export function getDemoDate(realNow: Date = new Date()): Date {
  if (timePresetState === 'live') {
    return realNow;
  }

  const { year, month, date, day } = getJSTParts(realNow);
  const diffToMonday = day === 0 ? 1 : 1 - day;

  let offsetDays = 0;
  let hour = 10;
  let minute = 15;

  if (timePresetState === 'tue-2') {
    offsetDays = 1;
    hour = 10;
    minute = 15;
  } else if (timePresetState === 'wed-lunch') {
    offsetDays = 2;
    hour = 12;
    minute = 40;
  } else if (timePresetState === 'fri-after') {
    offsetDays = 4;
    hour = 17;
    minute = 0;
  }

  const utcMs =
    Date.UTC(year, month - 1, date + diffToMonday + offsetDays, hour, minute, 0) - JST_OFFSET_MS;
  return new Date(utcMs);
}

export function isDemoSignedIn(): boolean {
  return signedInState;
}

export function getDemoUserEmail(): string {
  return demoEmailState;
}

export function signInDemoAdmin(email?: string): void {
  if (email && email.trim()) {
    demoEmailState = email.trim();
  }
  signedInState = true;
  safeStorageSet(DEMO_AUTH_KEY, 'signed-in');
  notifyListeners();
}

export function signOutDemoAdmin(): void {
  signedInState = false;
  safeStorageSet(DEMO_AUTH_KEY, 'signed-out');
  notifyListeners();
}

export function getDefaultLessonsForDemoWeek(weekType: WeekType): Lesson[] {
  const nowIso = new Date().toISOString();
  return DEFAULT_LESSONS.map((l) => ({
    ...l,
    week_type: weekType,
    updated_at: nowIso,
  }));
}

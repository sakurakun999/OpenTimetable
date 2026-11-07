import { DayOfWeek } from '../types/database'

// 日本時間 (JST) の各要素を取得するヘルパー関数
export const getJSTParts = (date: Date = new Date()) => {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Tokyo',
    hour12: false,
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
    weekday: 'short'
  });
  
  const parts = formatter.formatToParts(date);
  const getPart = (type: string) => parts.find(p => p.type === type)?.value || '';
  
  const hour = parseInt(getPart('hour'), 10);
  const minute = parseInt(getPart('minute'), 10);
  
  const weekdayMap: Record<string, number> = {
    Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6
  };
  const day = weekdayMap[getPart('weekday')] ?? date.getDay();
  
  return { hour, minute, day };
};

// 前日16:10以降は翌営業日の曜日を返す切り替えロジック
export const getActiveSchoolDay = (date: Date = new Date()): DayOfWeek => {
  const { hour, minute, day } = getJSTParts(date);
  const timeInMinutes = hour * 60 + minute;
  
  // 16:10のしきい値 (16 * 60 + 10 = 970)
  const shouldRollover = timeInMinutes >= 970;
  const shiftedDay = shouldRollover ? (day + 1) % 7 : day;
  
  const dayMap: Record<number, DayOfWeek> = {
    1: 'mon',
    2: 'tue',
    3: 'wed',
    4: 'thu',
    5: 'fri',
    6: 'mon', // 土曜日は月曜日に丸める
    0: 'mon'  // 日曜日は月曜日に丸める
  };
  
  return dayMap[shiftedDay] || 'mon';
};

// 日本時間の年月日文字列を取得するヘルパー関数
export const getJSTDateString = (date: Date = new Date()): string => {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Tokyo',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric'
  });
  return formatter.format(date);
};

// 時間を分に換算
export const timeToMinutes = (timeStr: string): number => {
  const [h, m] = timeStr.split(':').map(Number)
  return h * 60 + m
}

// 時限の時間帯定義 (8:40開始、50分授業、10分休み、4限と5限の間は45分、7限まで)
export const PERIODS = [
  { num: 1, start: '08:40', end: '09:30' },
  { num: 2, start: '09:40', end: '10:30' },
  { num: 3, start: '10:40', end: '11:30' },
  { num: 4, start: '11:40', end: '12:30' },
  { num: 5, start: '13:15', end: '14:05' },
  { num: 6, start: '14:15', end: '15:05' },
  { num: 7, start: '15:15', end: '16:05' }
]


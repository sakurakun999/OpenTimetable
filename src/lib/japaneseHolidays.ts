// 日本の「国民の祝日に関する法律」に基づく軽量な祝日判定ユーティリティ
// すべて UTC 基準で暦計算を行い、端末のタイムゾーンや夏時間の影響を受けない

const nthMonday = (year: number, month: number, nth: number): number => {
  const firstDay = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  const offset = (1 - firstDay + 7) % 7;
  return 1 + offset + (nth - 1) * 7;
};

const vernalEquinoxDay = (year: number): number =>
  Math.floor(20.8431 + 0.242194 * (year - 1980) - Math.floor((year - 1980) / 4));

const autumnEquinoxDay = (year: number): number =>
  Math.floor(23.2488 + 0.242194 * (year - 1980) - Math.floor((year - 1980) / 4));

const getBaseHolidayName = (year: number, month: number, day: number): string | null => {
  if (month === 1 && day === 1) return '元日';
  if (month === 1 && day === nthMonday(year, 1, 2)) return '成人の日';
  if (month === 2 && day === 11) return '建国記念の日';
  if (month === 2 && day === 23 && year >= 2020) return '天皇誕生日';
  if (month === 3 && day === vernalEquinoxDay(year)) return '春分の日';
  if (month === 4 && day === 29) return '昭和の日';
  if (month === 5 && day === 3) return '憲法記念日';
  if (month === 5 && day === 4) return 'みどりの日';
  if (month === 5 && day === 5) return 'こどもの日';
  if (month === 7 && day === nthMonday(year, 7, 3)) return '海の日';
  if (month === 8 && day === 11 && year >= 2016) return '山の日';
  if (month === 9 && day === nthMonday(year, 9, 3)) return '敬老の日';
  if (month === 9 && day === autumnEquinoxDay(year)) return '秋分の日';
  if (month === 10 && day === nthMonday(year, 10, 2)) return 'スポーツの日';
  if (month === 11 && day === 3) return '文化の日';
  if (month === 11 && day === 23) return '勤労感謝の日';
  return null;
};

export const getJapaneseHolidayName = (year: number, month: number, day: number): string | null => {
  const base = getBaseHolidayName(year, month, day);
  if (base) return base;

  const target = new Date(Date.UTC(year, month - 1, day));
  const dow = target.getUTCDay();

  if (dow !== 0) {
    for (let offset = 1; offset <= 3; offset++) {
      const prev = new Date(Date.UTC(year, month - 1, day - offset));
      const prevName = getBaseHolidayName(
        prev.getUTCFullYear(),
        prev.getUTCMonth() + 1,
        prev.getUTCDate(),
      );
      if (!prevName) break;
      if (prev.getUTCDay() === 0) return '振替休日';
    }
  }

  if (dow !== 0 && dow !== 6) {
    const prev = new Date(Date.UTC(year, month - 1, day - 1));
    const next = new Date(Date.UTC(year, month - 1, day + 1));
    if (
      getBaseHolidayName(prev.getUTCFullYear(), prev.getUTCMonth() + 1, prev.getUTCDate()) &&
      getBaseHolidayName(next.getUTCFullYear(), next.getUTCMonth() + 1, next.getUTCDate())
    ) {
      return '国民の休日';
    }
  }

  return null;
};

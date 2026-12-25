export interface CountdownBreakdown {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  totalMilliseconds: number;
  isToday: boolean;
  nextAnniversaryDate: Date;
  upcomingAnniversaryNumber: number;
}

export interface MarriageTenure {
  yearsCompleted: number;
  totalDaysTogether: number;
}

const DATE_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;

export function parseDateOnly(dateStr: string): { year: number; month: number; day: number } | null {
  const match = DATE_REGEX.exec(dateStr.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const probe = new Date(year, month - 1, day);
  if (
    probe.getFullYear() !== year ||
    probe.getMonth() !== month - 1 ||
    probe.getDate() !== day
  ) {
    return null;
  }
  return { year, month, day };
}

/**
 * Computes the next anniversary occurrence (local midnight) from a base YYYY-MM-DD anniversary date.
 * If today matches the anniversary month & day, flags `isToday = true` with zero remaining time.
 */
export function calculateAnniversaryCountdown(
  anniversaryDateStr: string,
  weddingYear: number,
  now: Date = new Date()
): CountdownBreakdown {
  const parsed = parseDateOnly(anniversaryDateStr) ?? {
    year: weddingYear || now.getFullYear(),
    month: 6,
    day: 14,
  };

  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const isToday =
    now.getMonth() + 1 === parsed.month && now.getDate() === parsed.day;

  const currentYearTarget = new Date(now.getFullYear(), parsed.month - 1, parsed.day, 0, 0, 0, 0);

  let nextTarget: Date;
  if (isToday) {
    nextTarget = currentYearTarget;
  } else if (currentYearTarget.getTime() > todayMidnight.getTime()) {
    nextTarget = currentYearTarget;
  } else {
    nextTarget = new Date(now.getFullYear() + 1, parsed.month - 1, parsed.day, 0, 0, 0, 0);
  }

  const diffMs = isToday ? 0 : Math.max(0, nextTarget.getTime() - now.getTime());
  const totalSeconds = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const safeWeddingYear = Number.isFinite(weddingYear) ? Math.round(weddingYear) : parsed.year;
  const upcomingAnniversaryNumber = Math.max(1, nextTarget.getFullYear() - safeWeddingYear);

  return {
    days,
    hours,
    minutes,
    seconds,
    totalMilliseconds: diffMs,
    isToday,
    nextAnniversaryDate: nextTarget,
    upcomingAnniversaryNumber,
  };
}

export function calculateMarriageTenure(
  anniversaryDateStr: string,
  weddingYear: number,
  now: Date = new Date()
): MarriageTenure {
  const parsed = parseDateOnly(anniversaryDateStr) ?? {
    year: weddingYear,
    month: 6,
    day: 14,
  };
  const safeWeddingYear = Number.isFinite(weddingYear) ? Math.round(weddingYear) : parsed.year;
  const origin = new Date(safeWeddingYear, parsed.month - 1, parsed.day, 0, 0, 0, 0);
  const diffMs = Math.max(0, now.getTime() - origin.getTime());
  const totalDaysTogether = Math.floor(diffMs / 86_400_000);

  let yearsCompleted = now.getFullYear() - safeWeddingYear;
  const hasHadAnniversaryThisYear =
    now.getMonth() + 1 > parsed.month ||
    (now.getMonth() + 1 === parsed.month && now.getDate() >= parsed.day);
  if (!hasHadAnniversaryThisYear) {
    yearsCompleted -= 1;
  }

  return {
    yearsCompleted: Math.max(0, yearsCompleted),
    totalDaysTogether,
  };
}

export function padTwo(value: number): string {
  return String(Math.max(0, Math.floor(value))).padStart(2, '0');
}

export function formatOrdinal(n: number): string {
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  switch (n % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
}

export function formatNiceDate(date: Date): string {
  return date.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

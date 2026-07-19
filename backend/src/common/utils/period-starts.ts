export interface PeriodStarts {
  day: Date;
  week: Date;
  month: Date;
  year: Date;
}

/** Start-of-day/week(Mon)/month/year boundaries relative to now, in local server time. */
export function getPeriodStarts(now: Date = new Date()): PeriodStarts {
  const day = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  const isoWeekday = day.getDay() === 0 ? 7 : day.getDay();
  const week = new Date(day);
  week.setDate(day.getDate() - (isoWeekday - 1));

  const month = new Date(now.getFullYear(), now.getMonth(), 1);
  const year = new Date(now.getFullYear(), 0, 1);

  return { day, week, month, year };
}

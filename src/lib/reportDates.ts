export const DAY_MS = 86_400_000;

export function isReportDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function monthBounds(month: string) {
  if (!isReportDate(`${month}-01`)) return null;
  const startDate = `${month}-01`;
  const end = new Date(startDate);
  end.setUTCMonth(end.getUTCMonth() + 1, 0);
  return { startDate, endDate: end.toISOString().slice(0, 10) };
}

export function localDateKey(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function completedMonthsBounds(now: Date, count: number) {
  const start = new Date(now.getFullYear(), now.getMonth() - count, 1);
  const end = new Date(now.getFullYear(), now.getMonth(), 0);
  return { startDate: localDateKey(start), endDate: localDateKey(end) };
}

export function completedWeeksBounds(now: Date, count: number) {
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7));
  const end = new Date(monday);
  end.setDate(end.getDate() - 1);
  const start = new Date(monday);
  start.setDate(start.getDate() - count * 7);
  return { startDate: localDateKey(start), endDate: localDateKey(end) };
}

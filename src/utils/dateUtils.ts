export const getTodayISODate = (): string => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

export const shiftISODate = (isoDate: string, deltaDays: number): string => {
  const base = new Date(`${isoDate}T12:00:00`);
  if (Number.isNaN(base.getTime())) return getTodayISODate();
  base.setDate(base.getDate() + deltaDays);
  const y = base.getFullYear();
  const m = String(base.getMonth() + 1).padStart(2, '0');
  const d = String(base.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

export const formatPersianDate = (dateStr?: string): string => {
  if (!dateStr) return '-';
  if (/^\d{4}-\d{2}-\d{2}/.test(dateStr)) {
    const dt = new Date(`${dateStr.slice(0, 10)}T12:00:00`);
    if (!Number.isNaN(dt.getTime())) {
      return dt.toLocaleDateString('fa-IR');
    }
  }
  return dateStr;
};

export const calculateDaysInclusive = (startDate: string, endDate: string): number => {
  const s = new Date(`${startDate}T12:00:00`);
  const e = new Date(`${endDate}T12:00:00`);
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime())) return 1;
  const diff = Math.round((e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24));
  return Math.max(1, diff + 1);
};

export const enumerateISODates = (
  startDate: string,
  endDate: string,
  maxDays = 45
): string[] => {
  const s = new Date(`${startDate}T12:00:00`);
  const e = new Date(`${endDate}T12:00:00`);
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime())) return [];
  const result: string[] = [];
  const cursor = new Date(s);
  let count = 0;
  while (cursor <= e && count < maxDays) {
    const y = cursor.getFullYear();
    const m = String(cursor.getMonth() + 1).padStart(2, '0');
    const d = String(cursor.getDate()).padStart(2, '0');
    result.push(`${y}-${m}-${d}`);
    cursor.setDate(cursor.getDate() + 1);
    count++;
  }
  return result;
};

const WEEKDAYS_PT_SHORT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'] as const;
const MONTHS_PT_SHORT = [
  'Jan',
  'Fev',
  'Mar',
  'Abr',
  'Mai',
  'Jun',
  'Jul',
  'Ago',
  'Set',
  'Out',
  'Nov',
  'Dez',
] as const;
const MONTHS_PT_FULL = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
] as const;

export const DATE_KEY_PATTERN = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;
export const MONTH_KEY_PATTERN = /^[0-9]{4}-[0-9]{2}$/;

export function isValidDateKey(value: unknown): value is string {
  if (typeof value !== 'string' || !DATE_KEY_PATTERN.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  if (m < 1 || m > 12 || d < 1 || d > 31) return false;
  const test = new Date(y, m - 1, d);
  return (
    test.getFullYear() === y &&
    test.getMonth() === m - 1 &&
    test.getDate() === d
  );
}

export function isValidMonthKey(value: unknown): value is string {
  if (typeof value !== 'string' || !MONTH_KEY_PATTERN.test(value)) return false;
  const m = Number(value.split('-')[1]);
  return m >= 1 && m <= 12;
}

export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getLocalMonthKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

export function parseLocalDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function formatDayLabel(dateKey: string): string {
  if (!isValidDateKey(dateKey)) return dateKey;
  const date = parseLocalDateKey(dateKey);
  const weekday = WEEKDAYS_PT_SHORT[date.getDay()];
  const day = String(date.getDate()).padStart(2, '0');
  const month = MONTHS_PT_SHORT[date.getMonth()];
  return `${weekday}, ${day} ${month}`;
}

export function formatMonthLabel(monthKey: string): string {
  if (!isValidMonthKey(monthKey)) return monthKey;
  const [year, monthStr] = monthKey.split('-');
  const monthIndex = Number(monthStr) - 1;
  return `${MONTHS_PT_FULL[monthIndex]} ${year}`;
}

export function formatMonthLowerName(monthKey: string): string {
  if (!isValidMonthKey(monthKey)) return monthKey;
  const monthIndex = Number(monthKey.split('-')[1]) - 1;
  return MONTHS_PT_FULL[monthIndex].toLowerCase();
}

export function getCurrentHHMM(date: Date = new Date()): string {
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function msUntilNextLocalMidnight(now: Date = new Date()): number {
  const nextMidnight = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
    0,
    0,
    0,
    250,
  );
  return Math.max(1000, nextMidnight.getTime() - now.getTime());
}

export type AppTab = 'today' | 'history' | 'expenses' | 'settings';

export type ExpenseCategory =
  | 'Aluguel/Cadeira'
  | 'Produtos/Lâminas'
  | 'Energia/Internet'
  | 'Marketing'
  | 'Outros';

export const EXPENSE_CATEGORIES: readonly ExpenseCategory[] = [
  'Aluguel/Cadeira',
  'Produtos/Lâminas',
  'Energia/Internet',
  'Marketing',
  'Outros',
] as const;

export const APP_LOGO_URL =
  '/assets/aistudio/WhatsApp_Image_2026-12-18_at_20.04.38_397c7ce9.jpeg';

export const VALIDATION_BOUNDS = {
  timePattern: /^[0-2][0-9]:[0-5][0-9]$/,
  shopNameMaxLength: 80,
  dayLabelMaxLength: 40,
  descriptionMaxLength: 120,
  dateLabelMaxLength: 24,
  monthLabelMaxLength: 32,
  notesMaxLength: 1000,
  maxRecentPrices: 3,
  maxCutPrice: 100000,
  maxExpenseAmount: 1000000,
  maxCutsPerDay: 500,
} as const;

export interface MonthOption {
  key: string;
  label: string;
  shortMonth: string;
}

export const AVAILABLE_MONTHS: MonthOption[] = [
  { key: '2026-10', label: 'Outubro 2026', shortMonth: 'Out' },
  { key: '2026-11', label: 'Novembro 2026', shortMonth: 'Nov' },
  { key: '2026-12', label: 'Dezembro 2026', shortMonth: 'Dez' },
  { key: '2027-01', label: 'Janeiro 2027', shortMonth: 'Jan' },
  { key: '2027-02', label: 'Fevereiro 2027', shortMonth: 'Fev' },
];

export const DEFAULT_MONTH_KEY = '2026-12';
export const TODAY_DATE_KEY = '2026-12-18';
export const TODAY_DISPLAY_LABEL = 'Sex, 18 Dez';

export interface AppSettings {
  shopName: string;
  defaultCutPrice: number;
  recentPrices: number[];
  notes: string;
}

export interface CutEntry {
  id: string;
  monthKey: string;
  dateKey: string;
  time: string;
  price: number;
  createdAt: number;
}

export interface DaySummary {
  id: string;
  monthKey: string;
  dateKey: string;
  label: string;
  cutsCount: number;
  avgPrice: number;
}

export interface ExpenseEntry {
  id: string;
  monthKey: string;
  category: ExpenseCategory;
  description: string;
  amount: number;
  dateLabel: string;
  createdAt: number;
}

export interface ClosedMonth {
  monthKey: string;
  monthLabel: string;
  totalCuts: number;
  grossRevenue: number;
  totalExpenses: number;
  netBalance: number;
  closedAt: number;
}

export interface LocalAppState {
  settings: AppSettings;
  cuts: CutEntry[];
  daySummaries: DaySummary[];
  expenses: ExpenseEntry[];
  closedMonths: Record<string, ClosedMonth>;
}

export function formatBRL(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  const abs = Math.abs(safe);
  const formatted = abs
    .toFixed(2)
    .replace('.', ',')
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return safe < 0 ? `- R$ ${formatted}` : `R$ ${formatted}`;
}

export function formatNumberPtBR(value: number, decimals = 1): string {
  const safe = Number.isFinite(value) ? value : 0;
  return safe.toFixed(decimals).replace('.', ',');
}

export function getCurrentHHMM(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function sanitizeTime(raw: string): string {
  const trimmed = raw.trim();
  if (VALIDATION_BOUNDS.timePattern.test(trimmed)) {
    const [hh, mm] = trimmed.split(':').map(Number);
    if (hh >= 0 && hh <= 23 && mm >= 0 && mm <= 59) {
      return trimmed;
    }
  }
  return getCurrentHHMM();
}

export function getMonthLabel(monthKey: string): string {
  return (
    AVAILABLE_MONTHS.find((m) => m.key === monthKey)?.label ?? 'Dezembro 2026'
  );
}

export function getMonthLowerName(monthKey: string): string {
  const label = getMonthLabel(monthKey);
  return label.split(' ')[0].toLowerCase();
}

export function getShortMonth(monthKey: string): string {
  return AVAILABLE_MONTHS.find((m) => m.key === monthKey)?.shortMonth ?? 'Dez';
}

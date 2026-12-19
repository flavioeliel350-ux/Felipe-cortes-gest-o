import { getCurrentHHMM } from './dates';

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
  './assets/aistudio/WhatsApp_Image_2026-12-18_at_20.04.38_397c7ce9.jpeg';

export const VALIDATION_BOUNDS = {
  timePattern: /^[0-2][0-9]:[0-5][0-9]$/,
  shopNameMaxLength: 80,
  dayLabelMaxLength: 40,
  descriptionMaxLength: 120,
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
}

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
  subtotal: number;
}

export interface ExpenseEntry {
  id: string;
  monthKey: string;
  category: ExpenseCategory;
  description: string;
  amount: number;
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
  lastActiveDateKey: string;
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

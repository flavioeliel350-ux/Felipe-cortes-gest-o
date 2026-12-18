import {
  EXPENSE_CATEGORIES,
  VALIDATION_BOUNDS,
  type ClosedMonth,
  type CutEntry,
  type DaySummary,
  type ExpenseCategory,
  type ExpenseEntry,
  type LocalAppState,
} from './types';

const STORAGE_KEY = 'navalhacaixa.localState.v1';

export const EMPTY_APP_STATE: LocalAppState = {
  settings: {
    shopName: 'Felipe Cortes Barbearia',
    defaultCutPrice: 0,
    recentPrices: [],
    notes: '',
  },
  cuts: [],
  daySummaries: [],
  expenses: [],
  closedMonths: {},
};

function isExpenseCategory(value: unknown): value is ExpenseCategory {
  return (
    typeof value === 'string' &&
    (EXPENSE_CATEGORIES as readonly string[]).includes(value)
  );
}

function toSafeNumber(value: unknown, min = 0, max = Number.MAX_SAFE_INTEGER): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 0;
  return Math.min(max, Math.max(min, value));
}

function sanitizeCut(raw: unknown): CutEntry | null {
  if (!raw || typeof raw !== 'object') return null;
  const item = raw as Partial<CutEntry>;
  if (
    typeof item.id !== 'string' ||
    typeof item.monthKey !== 'string' ||
    typeof item.dateKey !== 'string' ||
    typeof item.time !== 'string'
  ) {
    return null;
  }
  const price = toSafeNumber(item.price, 0.01, VALIDATION_BOUNDS.maxCutPrice);
  if (price <= 0) return null;
  return {
    id: item.id,
    monthKey: item.monthKey,
    dateKey: item.dateKey,
    time: item.time,
    price,
    createdAt: typeof item.createdAt === 'number' ? item.createdAt : Date.now(),
  };
}

function sanitizeDaySummary(raw: unknown): DaySummary | null {
  if (!raw || typeof raw !== 'object') return null;
  const item = raw as Partial<DaySummary>;
  if (
    typeof item.id !== 'string' ||
    typeof item.monthKey !== 'string' ||
    typeof item.dateKey !== 'string' ||
    typeof item.label !== 'string'
  ) {
    return null;
  }
  return {
    id: item.id,
    monthKey: item.monthKey,
    dateKey: item.dateKey,
    label: item.label.slice(0, VALIDATION_BOUNDS.dayLabelMaxLength),
    cutsCount: Math.round(
      toSafeNumber(item.cutsCount, 0, VALIDATION_BOUNDS.maxCutsPerDay),
    ),
    avgPrice: toSafeNumber(item.avgPrice, 0, VALIDATION_BOUNDS.maxCutPrice),
  };
}

function sanitizeExpense(raw: unknown): ExpenseEntry | null {
  if (!raw || typeof raw !== 'object') return null;
  const item = raw as Partial<ExpenseEntry>;
  if (
    typeof item.id !== 'string' ||
    typeof item.monthKey !== 'string' ||
    typeof item.description !== 'string' ||
    typeof item.dateLabel !== 'string' ||
    !isExpenseCategory(item.category)
  ) {
    return null;
  }
  const amount = toSafeNumber(item.amount, 0.01, VALIDATION_BOUNDS.maxExpenseAmount);
  if (amount <= 0) return null;
  return {
    id: item.id,
    monthKey: item.monthKey,
    category: item.category,
    description: item.description.slice(0, VALIDATION_BOUNDS.descriptionMaxLength),
    amount,
    dateLabel: item.dateLabel.slice(0, VALIDATION_BOUNDS.dateLabelMaxLength),
    createdAt: typeof item.createdAt === 'number' ? item.createdAt : Date.now(),
  };
}

function sanitizeClosedMonth(raw: unknown): ClosedMonth | null {
  if (!raw || typeof raw !== 'object') return null;
  const item = raw as Partial<ClosedMonth>;
  if (typeof item.monthKey !== 'string' || typeof item.monthLabel !== 'string') {
    return null;
  }
  return {
    monthKey: item.monthKey,
    monthLabel: item.monthLabel.slice(0, VALIDATION_BOUNDS.monthLabelMaxLength),
    totalCuts: toSafeNumber(item.totalCuts, 0, 50000),
    grossRevenue: toSafeNumber(item.grossRevenue, 0, 10000000),
    totalExpenses: toSafeNumber(item.totalExpenses, 0, 10000000),
    netBalance:
      typeof item.netBalance === 'number' && Number.isFinite(item.netBalance)
        ? item.netBalance
        : 0,
    closedAt: typeof item.closedAt === 'number' ? item.closedAt : Date.now(),
  };
}

export function loadLocalState(): LocalAppState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_APP_STATE;
    const parsed = JSON.parse(raw) as Partial<LocalAppState>;

    const rawSettings = parsed.settings ?? EMPTY_APP_STATE.settings;
    const recentPrices = Array.isArray(rawSettings.recentPrices)
      ? rawSettings.recentPrices
          .filter((p): p is number => typeof p === 'number' && Number.isFinite(p) && p > 0)
          .map((p) => Math.min(VALIDATION_BOUNDS.maxCutPrice, Math.round(p * 100) / 100))
          .slice(0, VALIDATION_BOUNDS.maxRecentPrices)
      : [];

    const closedMonths: Record<string, ClosedMonth> = {};
    if (parsed.closedMonths && typeof parsed.closedMonths === 'object') {
      for (const [key, val] of Object.entries(parsed.closedMonths)) {
        const clean = sanitizeClosedMonth(val);
        if (clean) closedMonths[key] = clean;
      }
    }

    return {
      settings: {
        shopName:
          typeof rawSettings.shopName === 'string' && rawSettings.shopName.trim()
            ? rawSettings.shopName.trim().slice(0, VALIDATION_BOUNDS.shopNameMaxLength)
            : EMPTY_APP_STATE.settings.shopName,
        defaultCutPrice: toSafeNumber(
          rawSettings.defaultCutPrice,
          0,
          VALIDATION_BOUNDS.maxCutPrice,
        ),
        recentPrices,
        notes:
          typeof rawSettings.notes === 'string'
            ? rawSettings.notes.slice(0, VALIDATION_BOUNDS.notesMaxLength)
            : '',
      },
      cuts: Array.isArray(parsed.cuts)
        ? parsed.cuts.map(sanitizeCut).filter((c): c is CutEntry => c !== null)
        : [],
      daySummaries: Array.isArray(parsed.daySummaries)
        ? parsed.daySummaries
            .map(sanitizeDaySummary)
            .filter((d): d is DaySummary => d !== null)
        : [],
      expenses: Array.isArray(parsed.expenses)
        ? parsed.expenses
            .map(sanitizeExpense)
            .filter((e): e is ExpenseEntry => e !== null)
        : [],
      closedMonths,
    };
  } catch {
    return EMPTY_APP_STATE;
  }
}

export function saveLocalState(state: LocalAppState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or private browsing errors gracefully.
  }
}

export function makeLocalId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now()}-${rand}`;
}

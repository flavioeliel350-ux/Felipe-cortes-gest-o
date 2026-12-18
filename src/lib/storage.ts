import {
  formatDayLabel,
  getLocalDateKey,
  isValidDateKey,
  isValidMonthKey,
} from './dates';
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

export function createEmptyAppState(todayDateKey: string = getLocalDateKey()): LocalAppState {
  return {
    lastActiveDateKey: todayDateKey,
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
}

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

function roundCurrency(value: number): number {
  return Math.round(value * 100) / 100;
}

function sanitizeCut(raw: unknown): CutEntry | null {
  if (!raw || typeof raw !== 'object') return null;
  const item = raw as Partial<CutEntry>;
  if (
    typeof item.id !== 'string' ||
    typeof item.time !== 'string' ||
    !isValidDateKey(item.dateKey)
  ) {
    return null;
  }
  const monthKey = item.dateKey.slice(0, 7);
  if (!isValidMonthKey(monthKey)) return null;
  const price = roundCurrency(
    toSafeNumber(item.price, 0.01, VALIDATION_BOUNDS.maxCutPrice),
  );
  if (price <= 0) return null;
  return {
    id: item.id,
    monthKey,
    dateKey: item.dateKey,
    time: item.time,
    price,
    createdAt: typeof item.createdAt === 'number' ? item.createdAt : Date.now(),
  };
}

function sanitizeDaySummary(raw: unknown): DaySummary | null {
  if (!raw || typeof raw !== 'object') return null;
  const item = raw as Partial<DaySummary>;
  if (typeof item.id !== 'string' || !isValidDateKey(item.dateKey)) {
    return null;
  }
  const cutsCount = Math.round(
    toSafeNumber(item.cutsCount, 0, VALIDATION_BOUNDS.maxCutsPerDay),
  );
  // Drop empty zero-cut records to keep history strictly real
  if (cutsCount <= 0) return null;
  const monthKey = item.dateKey.slice(0, 7);
  const avgPrice = roundCurrency(
    toSafeNumber(item.avgPrice, 0, VALIDATION_BOUNDS.maxCutPrice),
  );
  const subtotal =
    typeof item.subtotal === 'number' && Number.isFinite(item.subtotal) && item.subtotal >= 0
      ? roundCurrency(item.subtotal)
      : roundCurrency(cutsCount * avgPrice);

  return {
    id: item.dateKey,
    monthKey,
    dateKey: item.dateKey,
    label: formatDayLabel(item.dateKey),
    cutsCount,
    avgPrice: cutsCount > 0 ? roundCurrency(subtotal / cutsCount) : 0,
    subtotal,
  };
}

function sanitizeExpense(raw: unknown): ExpenseEntry | null {
  if (!raw || typeof raw !== 'object') return null;
  const item = raw as Partial<ExpenseEntry>;
  if (
    typeof item.id !== 'string' ||
    typeof item.description !== 'string' ||
    !isValidMonthKey(item.monthKey) ||
    !isExpenseCategory(item.category)
  ) {
    return null;
  }
  const amount = roundCurrency(
    toSafeNumber(item.amount, 0.01, VALIDATION_BOUNDS.maxExpenseAmount),
  );
  if (amount <= 0) return null;
  return {
    id: item.id,
    monthKey: item.monthKey,
    category: item.category,
    description: item.description.slice(0, VALIDATION_BOUNDS.descriptionMaxLength),
    amount,
    createdAt: typeof item.createdAt === 'number' ? item.createdAt : Date.now(),
  };
}

function sanitizeClosedMonth(raw: unknown): ClosedMonth | null {
  if (!raw || typeof raw !== 'object') return null;
  const item = raw as Partial<ClosedMonth>;
  if (!isValidMonthKey(item.monthKey) || typeof item.monthLabel !== 'string') {
    return null;
  }
  const totalCuts = Math.round(toSafeNumber(item.totalCuts, 0, 50000));
  const grossRevenue = roundCurrency(toSafeNumber(item.grossRevenue, 0, 10000000));
  const totalExpenses = roundCurrency(toSafeNumber(item.totalExpenses, 0, 10000000));
  const netBalance =
    typeof item.netBalance === 'number' && Number.isFinite(item.netBalance)
      ? roundCurrency(item.netBalance)
      : roundCurrency(grossRevenue - totalExpenses);

  // Drop empty/phantom closed snapshots with no activity
  if (totalCuts === 0 && grossRevenue === 0 && totalExpenses === 0) {
    return null;
  }

  return {
    monthKey: item.monthKey,
    monthLabel: item.monthLabel.slice(0, VALIDATION_BOUNDS.monthLabelMaxLength),
    totalCuts,
    grossRevenue,
    totalExpenses,
    netBalance,
    closedAt: typeof item.closedAt === 'number' ? item.closedAt : Date.now(),
  };
}

/**
 * Pure, idempotent rollover engine:
 * Archives any logged cuts from past local dates (`dateKey < todayDateKey`)
 * into `daySummaries` under their exact `YYYY-MM-DD` key, resetting the active
 * `cuts` list strictly to `todayDateKey` while preserving user settings.
 * Never fabricates empty days or phantom months.
 */
export function reconcileDayRollover(
  state: LocalAppState,
  todayDateKey: string,
): LocalAppState {
  const pastCuts = state.cuts.filter((c) => c.dateKey < todayDateKey);
  if (pastCuts.length === 0 && state.lastActiveDateKey === todayDateKey) {
    return state;
  }

  const remainingCuts = state.cuts.filter((c) => c.dateKey >= todayDateKey);
  const summaryMap = new Map<string, DaySummary>();
  for (const existing of state.daySummaries) {
    if (existing.cutsCount > 0) {
      summaryMap.set(existing.dateKey, existing);
    }
  }

  // Group past cuts strictly by their real local dateKey
  const pastByDate = new Map<string, CutEntry[]>();
  for (const cut of pastCuts) {
    const list = pastByDate.get(cut.dateKey) ?? [];
    list.push(cut);
    pastByDate.set(cut.dateKey, list);
  }

  for (const [dateKey, list] of pastByDate.entries()) {
    if (list.length === 0) continue;
    const addedSubtotal = roundCurrency(list.reduce((sum, c) => sum + c.price, 0));
    const existing = summaryMap.get(dateKey);

    if (existing) {
      const mergedCount = existing.cutsCount + list.length;
      const mergedSubtotal = roundCurrency(existing.subtotal + addedSubtotal);
      summaryMap.set(dateKey, {
        ...existing,
        label: formatDayLabel(dateKey),
        cutsCount: mergedCount,
        subtotal: mergedSubtotal,
        avgPrice: roundCurrency(mergedSubtotal / mergedCount),
      });
    } else {
      summaryMap.set(dateKey, {
        id: dateKey,
        monthKey: dateKey.slice(0, 7),
        dateKey,
        label: formatDayLabel(dateKey),
        cutsCount: list.length,
        subtotal: addedSubtotal,
        avgPrice: roundCurrency(addedSubtotal / list.length),
      });
    }
  }

  return {
    ...state,
    lastActiveDateKey: todayDateKey,
    cuts: remainingCuts,
    daySummaries: Array.from(summaryMap.values()).sort((a, b) =>
      b.dateKey.localeCompare(a.dateKey),
    ),
  };
}

export function loadLocalState(todayDateKey: string = getLocalDateKey()): LocalAppState {
  const empty = createEmptyAppState(todayDateKey);
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw) as Partial<LocalAppState>;

    const rawSettings = parsed.settings ?? empty.settings;
    const recentPrices = Array.isArray(rawSettings.recentPrices)
      ? rawSettings.recentPrices
          .filter((p): p is number => typeof p === 'number' && Number.isFinite(p) && p > 0)
          .map((p) => Math.min(VALIDATION_BOUNDS.maxCutPrice, roundCurrency(p)))
          .slice(0, VALIDATION_BOUNDS.maxRecentPrices)
      : [];

    const closedMonths: Record<string, ClosedMonth> = {};
    if (parsed.closedMonths && typeof parsed.closedMonths === 'object') {
      for (const [key, val] of Object.entries(parsed.closedMonths)) {
        const clean = sanitizeClosedMonth(val);
        if (clean && key === clean.monthKey) {
          closedMonths[key] = clean;
        }
      }
    }

    const sanitized: LocalAppState = {
      lastActiveDateKey: isValidDateKey(parsed.lastActiveDateKey)
        ? parsed.lastActiveDateKey
        : todayDateKey,
      settings: {
        shopName:
          typeof rawSettings.shopName === 'string' && rawSettings.shopName.trim()
            ? rawSettings.shopName.trim().slice(0, VALIDATION_BOUNDS.shopNameMaxLength)
            : empty.settings.shopName,
        defaultCutPrice: roundCurrency(
          toSafeNumber(rawSettings.defaultCutPrice, 0, VALIDATION_BOUNDS.maxCutPrice),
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

    return reconcileDayRollover(sanitized, todayDateKey);
  } catch {
    return empty;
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

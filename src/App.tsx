import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppShell } from './components/AppShell';
import { EditExpenseView } from './components/EditExpenseView';
import { ExpensesView } from './components/ExpensesView';
import { HistoryView, type HistoryRowItem } from './components/HistoryView';
import { MonthPickerSheet } from './components/MonthPickerSheet';
import { SettingsView } from './components/SettingsView';
import { TodayView } from './components/TodayView';
import {
  formatDayLabel,
  formatMonthLabel,
  getLocalDateKey,
  getLocalMonthKey,
  isValidMonthKey,
  msUntilNextLocalMidnight,
} from './lib/dates';
import {
  loadLocalState,
  makeLocalId,
  reconcileDayRollover,
  saveLocalState,
} from './lib/storage';
import {
  sanitizeTime,
  VALIDATION_BOUNDS,
  type AppTab,
  type CutEntry,
  type ExpenseCategory,
  type LocalAppState,
  type MonthOption,
} from './lib/types';

function roundCurrency(value: number): number {
  return Math.round(value * 100) / 100;
}

export default function App() {
  const [todayDateKey, setTodayDateKey] = useState<string>(() => getLocalDateKey());
  const currentMonthKey = todayDateKey.slice(0, 7);

  const [state, setState] = useState<LocalAppState>(() =>
    loadLocalState(getLocalDateKey()),
  );
  const [activeTab, setActiveTab] = useState<AppTab>('today');
  const [selectedMonthKey, setSelectedMonthKey] = useState<string>(() =>
    getLocalMonthKey(),
  );
  const [monthPickerOpen, setMonthPickerOpen] = useState(false);
  const [editingExpenseId, setEditingExpenseId] = useState<string | null>(null);

  const prevMonthKeyRef = useRef(currentMonthKey);

  // Persist every change immediately to localStorage
  useEffect(() => {
    saveLocalState(state);
  }, [state]);

  // Real-clock rollover check (midnight, focus, visibilitychange, safety tick)
  const checkCalendarRollover = useCallback(() => {
    const liveDateKey = getLocalDateKey();
    const liveMonthKey = liveDateKey.slice(0, 7);

    setTodayDateKey((prev) => (prev === liveDateKey ? prev : liveDateKey));
    setState((prev) => reconcileDayRollover(prev, liveDateKey));

    if (prevMonthKeyRef.current !== liveMonthKey) {
      const oldMonthKey = prevMonthKeyRef.current;
      prevMonthKeyRef.current = liveMonthKey;
      setSelectedMonthKey((prevSelected) =>
        prevSelected === oldMonthKey ? liveMonthKey : prevSelected,
      );
    }
  }, []);

  useEffect(() => {
    checkCalendarRollover();

    let midnightTimer = window.setTimeout(function tick() {
      checkCalendarRollover();
      midnightTimer = window.setTimeout(tick, msUntilNextLocalMidnight());
    }, msUntilNextLocalMidnight());

    const handleFocus = () => checkCalendarRollover();
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        checkCalendarRollover();
      }
    };
    const safetyInterval = window.setInterval(checkCalendarRollover, 60_000);

    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.clearTimeout(midnightTimer);
      window.clearInterval(safetyInterval);
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [checkCalendarRollover]);

  // Only expose real recorded months + current real local month
  const availableMonths: MonthOption[] = useMemo(() => {
    const keys = new Set<string>([currentMonthKey]);
    for (const c of state.cuts) {
      if (isValidMonthKey(c.monthKey)) keys.add(c.monthKey);
    }
    for (const d of state.daySummaries) {
      if (d.cutsCount > 0 && isValidMonthKey(d.monthKey)) keys.add(d.monthKey);
    }
    for (const e of state.expenses) {
      if (isValidMonthKey(e.monthKey)) keys.add(e.monthKey);
    }
    for (const key of Object.keys(state.closedMonths)) {
      if (isValidMonthKey(key)) keys.add(key);
    }

    return Array.from(keys)
      .sort((a, b) => b.localeCompare(a))
      .map((key) => ({ key, label: formatMonthLabel(key) }));
  }, [currentMonthKey, state.cuts, state.daySummaries, state.expenses, state.closedMonths]);

  // Guard selectedMonthKey so it always stays valid inside availableMonths
  const activeMonthKey = useMemo(() => {
    if (availableMonths.some((m) => m.key === selectedMonthKey)) {
      return selectedMonthKey;
    }
    return currentMonthKey;
  }, [availableMonths, selectedMonthKey, currentMonthKey]);

  const monthLabel = formatMonthLabel(activeMonthKey);
  const todayLabel = formatDayLabel(todayDateKey);
  const { settings } = state;

  const monthCuts = useMemo(() => {
    return state.cuts
      .filter((c) => c.monthKey === activeMonthKey)
      .sort((a, b) => {
        if (a.dateKey !== b.dateKey) return b.dateKey.localeCompare(a.dateKey);
        if (a.time !== b.time) return b.time.localeCompare(a.time);
        return b.createdAt - a.createdAt;
      });
  }, [state.cuts, activeMonthKey]);

  const monthDaySummaries = useMemo(() => {
    return state.daySummaries
      .filter((d) => d.monthKey === activeMonthKey && d.cutsCount > 0)
      .sort((a, b) => b.dateKey.localeCompare(a.dateKey));
  }, [state.daySummaries, activeMonthKey]);

  const monthExpensesList = useMemo(() => {
    return state.expenses
      .filter((e) => e.monthKey === activeMonthKey)
      .sort((a, b) => b.createdAt - a.createdAt);
  }, [state.expenses, activeMonthKey]);

  // Active "Today" cuts strictly match the device's real local dateKey
  const todayCuts = useMemo(() => {
    return state.cuts
      .filter((c) => c.dateKey === todayDateKey)
      .sort((a, b) => {
        if (a.time !== b.time) return b.time.localeCompare(a.time);
        return b.createdAt - a.createdAt;
      });
  }, [state.cuts, todayDateKey]);

  const todaySubtotal = useMemo(
    () => roundCurrency(todayCuts.reduce((sum, c) => sum + c.price, 0)),
    [todayCuts],
  );

  const historyRows: HistoryRowItem[] = useMemo(() => {
    const map = new Map<string, HistoryRowItem>();

    for (const day of monthDaySummaries) {
      map.set(day.dateKey, {
        id: day.id,
        dateKey: day.dateKey,
        label: formatDayLabel(day.dateKey),
        cutsCount: day.cutsCount,
        avgPrice: day.avgPrice,
        revenue: day.subtotal,
        isToday: day.dateKey === todayDateKey,
      });
    }

    const cutsByDate = new Map<string, CutEntry[]>();
    for (const cut of monthCuts) {
      const list = cutsByDate.get(cut.dateKey) ?? [];
      list.push(cut);
      cutsByDate.set(cut.dateKey, list);
    }

    for (const [dateKey, list] of cutsByDate.entries()) {
      const existing = map.get(dateKey);
      const liveRev = roundCurrency(list.reduce((s, c) => s + c.price, 0));
      const totalCount = (existing?.cutsCount ?? 0) + list.length;
      const totalRev = roundCurrency((existing?.revenue ?? 0) + liveRev);
      map.set(dateKey, {
        id: dateKey,
        dateKey,
        label: formatDayLabel(dateKey),
        cutsCount: totalCount,
        avgPrice: totalCount > 0 ? roundCurrency(totalRev / totalCount) : 0,
        revenue: totalRev,
        isToday: dateKey === todayDateKey,
      });
    }

    return Array.from(map.values()).sort((a, b) => b.dateKey.localeCompare(a.dateKey));
  }, [monthDaySummaries, monthCuts, todayDateKey]);

  const monthTotalCuts = useMemo(
    () => historyRows.reduce((sum, r) => sum + r.cutsCount, 0),
    [historyRows],
  );

  const monthRevenue = useMemo(
    () => roundCurrency(historyRows.reduce((sum, r) => sum + r.revenue, 0)),
    [historyRows],
  );

  const monthExpenses = useMemo(
    () => roundCurrency(monthExpensesList.reduce((sum, e) => sum + e.amount, 0)),
    [monthExpensesList],
  );

  const monthNetBalance = roundCurrency(monthRevenue - monthExpenses);
  const workingDaysCount = historyRows.filter((r) => r.cutsCount > 0).length;
  const avgPerDay = workingDaysCount > 0 ? monthTotalCuts / workingDaysCount : 0;

  const recentDays = useMemo(
    () => monthDaySummaries.filter((d) => d.dateKey !== todayDateKey),
    [monthDaySummaries, todayDateKey],
  );

  const activeEditingExpense = useMemo(
    () => monthExpensesList.find((e) => e.id === editingExpenseId) ?? null,
    [monthExpensesList, editingExpenseId],
  );

  const closedMonth = state.closedMonths[activeMonthKey] ?? null;

  // Handlers
  function handleAddCut(price: number, time: string) {
    // Always sync dateKey right at write time so midnight loggers hit the exact real day
    const liveDateKey = getLocalDateKey();
    const liveMonthKey = liveDateKey.slice(0, 7);
    const normalizedPrice = Math.min(
      VALIDATION_BOUNDS.maxCutPrice,
      Math.max(0.01, roundCurrency(price)),
    );
    const safeTime = sanitizeTime(time);

    const newCut: CutEntry = {
      id: makeLocalId('cut'),
      monthKey: liveMonthKey,
      dateKey: liveDateKey,
      time: safeTime,
      price: normalizedPrice,
      createdAt: Date.now(),
    };

    if (liveDateKey !== todayDateKey) {
      setTodayDateKey(liveDateKey);
    }
    if (activeMonthKey !== liveMonthKey) {
      setSelectedMonthKey(liveMonthKey);
    }

    setState((prev) => {
      const reconciled = reconcileDayRollover(prev, liveDateKey);
      const nextRecent = [
        normalizedPrice,
        ...reconciled.settings.recentPrices.filter(
          (p) => Math.round(p * 100) !== Math.round(normalizedPrice * 100),
        ),
      ].slice(0, VALIDATION_BOUNDS.maxRecentPrices);

      return {
        ...reconciled,
        settings: {
          ...reconciled.settings,
          defaultCutPrice:
            reconciled.settings.defaultCutPrice > 0
              ? reconciled.settings.defaultCutPrice
              : normalizedPrice,
          recentPrices: nextRecent,
        },
        cuts: [newCut, ...reconciled.cuts],
      };
    });
  }

  function handleUpdateCut(cutId: string, time: string, price: number) {
    const safeTime = sanitizeTime(time);
    const normalizedPrice = Math.min(
      VALIDATION_BOUNDS.maxCutPrice,
      Math.max(0.01, roundCurrency(price)),
    );
    setState((prev) => ({
      ...prev,
      cuts: prev.cuts.map((c) =>
        c.id === cutId ? { ...c, time: safeTime, price: normalizedPrice } : c,
      ),
    }));
  }

  function handleDeleteCut(cutId: string) {
    setState((prev) => ({
      ...prev,
      cuts: prev.cuts.filter((c) => c.id !== cutId),
    }));
  }

  function handleUpdateDaySummary(
    dateKey: string,
    _label: string,
    cutsCount: number,
    avgPrice: number,
  ) {
    const safeCount = Math.min(
      VALIDATION_BOUNDS.maxCutsPerDay,
      Math.max(0, Math.round(cutsCount)),
    );
    const safeAvg = Math.min(VALIDATION_BOUNDS.maxCutPrice, Math.max(0, roundCurrency(avgPrice)));

    setState((prev) => {
      if (safeCount <= 0) {
        return {
          ...prev,
          daySummaries: prev.daySummaries.filter((d) => d.dateKey !== dateKey),
        };
      }
      const nextSubtotal = roundCurrency(safeCount * safeAvg);
      const exists = prev.daySummaries.some((d) => d.dateKey === dateKey);
      const nextSummaries = exists
        ? prev.daySummaries.map((d) =>
            d.dateKey === dateKey
              ? {
                  ...d,
                  label: formatDayLabel(dateKey),
                  cutsCount: safeCount,
                  avgPrice: safeAvg,
                  subtotal: nextSubtotal,
                }
              : d,
          )
        : [
            ...prev.daySummaries,
            {
              id: dateKey,
              monthKey: dateKey.slice(0, 7),
              dateKey,
              label: formatDayLabel(dateKey),
              cutsCount: safeCount,
              avgPrice: safeAvg,
              subtotal: nextSubtotal,
            },
          ];
      return { ...prev, daySummaries: nextSummaries };
    });
  }

  function handleAddExpense(payload: {
    category: ExpenseCategory;
    description: string;
    amount: number;
  }) {
    const newExpense = {
      id: makeLocalId('exp'),
      monthKey: activeMonthKey,
      category: payload.category,
      description: payload.description.slice(0, VALIDATION_BOUNDS.descriptionMaxLength),
      amount: Math.min(
        VALIDATION_BOUNDS.maxExpenseAmount,
        Math.max(0.01, roundCurrency(payload.amount)),
      ),
      createdAt: Date.now(),
    };
    setState((prev) => ({
      ...prev,
      expenses: [newExpense, ...prev.expenses],
    }));
  }

  function handleUpdateExpense(
    expenseId: string,
    payload: {
      category: ExpenseCategory;
      description: string;
      amount: number;
    },
  ) {
    const normalizedAmount = Math.min(
      VALIDATION_BOUNDS.maxExpenseAmount,
      Math.max(0.01, roundCurrency(payload.amount)),
    );
    setState((prev) => ({
      ...prev,
      expenses: prev.expenses.map((e) =>
        e.id === expenseId
          ? {
              ...e,
              category: payload.category,
              description: payload.description.slice(0, VALIDATION_BOUNDS.descriptionMaxLength),
              amount: normalizedAmount,
            }
          : e,
      ),
    }));
  }

  function handleDeleteExpense(expenseId: string) {
    setState((prev) => ({
      ...prev,
      expenses: prev.expenses.filter((e) => e.id !== expenseId),
    }));
    if (editingExpenseId === expenseId) {
      setEditingExpenseId(null);
    }
  }

  function handleCloseMonth() {
    if (state.closedMonths[activeMonthKey]) return;
    setState((prev) => ({
      ...prev,
      closedMonths: {
        ...prev.closedMonths,
        [activeMonthKey]: {
          monthKey: activeMonthKey,
          monthLabel: monthLabel.slice(0, VALIDATION_BOUNDS.monthLabelMaxLength),
          totalCuts: monthTotalCuts,
          grossRevenue: monthRevenue,
          totalExpenses: monthExpenses,
          netBalance: monthNetBalance,
          closedAt: Date.now(),
        },
      },
    }));
  }

  function handleUpdateShopName(name: string) {
    const trimmed = name.trim().slice(0, VALIDATION_BOUNDS.shopNameMaxLength);
    if (!trimmed) return;
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, shopName: trimmed },
    }));
  }

  function handleUpdateDefaultPrice(price: number) {
    const safe = Math.min(VALIDATION_BOUNDS.maxCutPrice, Math.max(0, roundCurrency(price)));
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, defaultCutPrice: safe },
    }));
  }

  function handleUpdateNotes(notes: string) {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        notes: notes.slice(0, VALIDATION_BOUNDS.notesMaxLength),
      },
    }));
  }

  function handleSelectTab(tab: AppTab) {
    setActiveTab(tab);
    setEditingExpenseId(null);
  }

  const isEditingExpense = activeTab === 'expenses' && activeEditingExpense !== null;

  return (
    <>
      <AppShell
        shopName={settings.shopName}
        monthLabel={monthLabel}
        activeTab={activeTab}
        hideHeader={isEditingExpense}
        onSelectTab={handleSelectTab}
        onOpenMonthPicker={() => setMonthPickerOpen(true)}
      >
        {activeTab === 'today' && (
          <TodayView
            todayLabel={todayLabel}
            monthLabel={monthLabel}
            monthNetBalance={monthNetBalance}
            monthRevenue={monthRevenue}
            monthExpenses={monthExpenses}
            monthTotalCuts={monthTotalCuts}
            todaySubtotal={todaySubtotal}
            defaultCutPrice={settings.defaultCutPrice}
            recentPrices={settings.recentPrices}
            todayCuts={todayCuts}
            recentDays={recentDays}
            onAddCut={handleAddCut}
            onUpdateCut={handleUpdateCut}
            onDeleteCut={handleDeleteCut}
            onOpenHistory={() => handleSelectTab('history')}
          />
        )}

        {activeTab === 'history' && (
          <HistoryView
            rows={historyRows}
            totalCuts={monthTotalCuts}
            avgPerDay={avgPerDay}
            grossRevenue={monthRevenue}
            workingDaysCount={workingDaysCount}
            onUpdateDay={handleUpdateDaySummary}
            onOpenToday={() => handleSelectTab('today')}
          />
        )}

        {activeTab === 'expenses' && !activeEditingExpense && (
          <ExpensesView
            monthKey={activeMonthKey}
            revenue={monthRevenue}
            expenses={monthExpensesList}
            onAddExpense={handleAddExpense}
            onDeleteExpense={handleDeleteExpense}
            onEditExpense={(expense) => setEditingExpenseId(expense.id)}
          />
        )}

        {activeTab === 'expenses' && activeEditingExpense && (
          <EditExpenseView
            monthLabel={monthLabel}
            expense={activeEditingExpense}
            onBack={() => setEditingExpenseId(null)}
            onSave={handleUpdateExpense}
            onDelete={handleDeleteExpense}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            shopName={settings.shopName}
            defaultCutPrice={settings.defaultCutPrice}
            notes={settings.notes}
            monthKey={activeMonthKey}
            monthLabel={monthLabel}
            totalCuts={monthTotalCuts}
            grossRevenue={monthRevenue}
            totalExpenses={monthExpenses}
            netBalance={monthNetBalance}
            closedMonth={closedMonth}
            onCloseMonth={handleCloseMonth}
            onUpdateShopName={handleUpdateShopName}
            onUpdateDefaultPrice={handleUpdateDefaultPrice}
            onUpdateNotes={handleUpdateNotes}
          />
        )}
      </AppShell>

      <MonthPickerSheet
        open={monthPickerOpen}
        months={availableMonths}
        selectedMonthKey={activeMonthKey}
        onSelect={(key) => {
          setSelectedMonthKey(key);
          setEditingExpenseId(null);
        }}
        onClose={() => setMonthPickerOpen(false)}
      />
    </>
  );
}

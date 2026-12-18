import { useEffect, useMemo, useState } from 'react';
import { AppShell } from './components/AppShell';
import { EditExpenseView } from './components/EditExpenseView';
import { ExpensesView } from './components/ExpensesView';
import { HistoryView, type HistoryRowItem } from './components/HistoryView';
import { MonthPickerSheet } from './components/MonthPickerSheet';
import { SettingsView } from './components/SettingsView';
import { TodayView } from './components/TodayView';
import { loadLocalState, makeLocalId, saveLocalState } from './lib/storage';
import {
  DEFAULT_MONTH_KEY,
  getMonthLabel,
  sanitizeTime,
  TODAY_DATE_KEY,
  TODAY_DISPLAY_LABEL,
  VALIDATION_BOUNDS,
  type AppTab,
  type CutEntry,
  type ExpenseCategory,
  type LocalAppState,
} from './lib/types';

function extractDayNumber(dateLabel: string): number {
  const match = dateLabel.match(/\d{1,2}/);
  return match ? parseInt(match[0], 10) : 0;
}

export default function App() {
  const [state, setState] = useState<LocalAppState>(() => loadLocalState());
  const [activeTab, setActiveTab] = useState<AppTab>('today');
  const [selectedMonthKey, setSelectedMonthKey] = useState<string>(DEFAULT_MONTH_KEY);
  const [monthPickerOpen, setMonthPickerOpen] = useState(false);
  const [editingExpenseId, setEditingExpenseId] = useState<string | null>(null);

  // Persist every change immediately to localStorage
  useEffect(() => {
    saveLocalState(state);
  }, [state]);

  const monthLabel = getMonthLabel(selectedMonthKey);
  const { settings } = state;

  const monthCuts = useMemo(() => {
    return state.cuts
      .filter((c) => c.monthKey === selectedMonthKey)
      .sort((a, b) => {
        if (a.dateKey !== b.dateKey) return b.dateKey.localeCompare(a.dateKey);
        if (a.time !== b.time) return b.time.localeCompare(a.time);
        return b.createdAt - a.createdAt;
      });
  }, [state.cuts, selectedMonthKey]);

  const monthDaySummaries = useMemo(() => {
    return state.daySummaries
      .filter((d) => d.monthKey === selectedMonthKey)
      .sort((a, b) => b.dateKey.localeCompare(a.dateKey));
  }, [state.daySummaries, selectedMonthKey]);

  const monthExpensesList = useMemo(() => {
    return state.expenses
      .filter((e) => e.monthKey === selectedMonthKey)
      .sort((a, b) => {
        const dayDiff = extractDayNumber(b.dateLabel) - extractDayNumber(a.dateLabel);
        if (dayDiff !== 0) return dayDiff;
        return b.createdAt - a.createdAt;
      });
  }, [state.expenses, selectedMonthKey]);

  const todayCuts = useMemo(() => {
    if (selectedMonthKey !== DEFAULT_MONTH_KEY) return monthCuts;
    return monthCuts.filter((c) => c.dateKey === TODAY_DATE_KEY);
  }, [monthCuts, selectedMonthKey]);

  const todaySubtotal = useMemo(
    () => todayCuts.reduce((sum, c) => sum + c.price, 0),
    [todayCuts],
  );

  const historyRows: HistoryRowItem[] = useMemo(() => {
    const map = new Map<string, HistoryRowItem>();

    for (const day of monthDaySummaries) {
      map.set(day.dateKey, {
        id: day.id,
        dateKey: day.dateKey,
        label: day.label,
        cutsCount: day.cutsCount,
        avgPrice: day.avgPrice,
        revenue: day.cutsCount * day.avgPrice,
        isToday: day.dateKey === TODAY_DATE_KEY,
      });
    }

    const cutsByDate = new Map<string, CutEntry[]>();
    for (const cut of monthCuts) {
      const list = cutsByDate.get(cut.dateKey) ?? [];
      list.push(cut);
      cutsByDate.set(cut.dateKey, list);
    }

    for (const [dateKey, list] of cutsByDate.entries()) {
      const rev = list.reduce((s, c) => s + c.price, 0);
      const avg = list.length > 0 ? rev / list.length : 0;
      map.set(dateKey, {
        id: dateKey,
        dateKey,
        label: dateKey === TODAY_DATE_KEY ? TODAY_DISPLAY_LABEL : dateKey,
        cutsCount: list.length,
        avgPrice: avg,
        revenue: rev,
        isToday: dateKey === TODAY_DATE_KEY,
      });
    }

    return Array.from(map.values()).sort((a, b) => b.dateKey.localeCompare(a.dateKey));
  }, [monthDaySummaries, monthCuts]);

  const monthTotalCuts = useMemo(
    () => historyRows.reduce((sum, r) => sum + r.cutsCount, 0),
    [historyRows],
  );

  const monthRevenue = useMemo(
    () => historyRows.reduce((sum, r) => sum + r.revenue, 0),
    [historyRows],
  );

  const monthExpenses = useMemo(
    () => monthExpensesList.reduce((sum, e) => sum + e.amount, 0),
    [monthExpensesList],
  );

  const monthNetBalance = monthRevenue - monthExpenses;
  const workingDaysCount = historyRows.filter((r) => r.cutsCount > 0).length;
  const avgPerDay = workingDaysCount > 0 ? monthTotalCuts / workingDaysCount : 0;

  const recentDays = useMemo(
    () => monthDaySummaries.filter((d) => d.dateKey !== TODAY_DATE_KEY),
    [monthDaySummaries],
  );

  const activeEditingExpense = useMemo(
    () => monthExpensesList.find((e) => e.id === editingExpenseId) ?? null,
    [monthExpensesList, editingExpenseId],
  );

  const closedMonth = state.closedMonths[selectedMonthKey] ?? null;

  // Handlers
  function handleAddCut(price: number, time: string) {
    const normalizedPrice = Math.min(
      VALIDATION_BOUNDS.maxCutPrice,
      Math.max(0.01, Math.round(price * 100) / 100),
    );
    const safeTime = sanitizeTime(time);
    const dateKey =
      selectedMonthKey === DEFAULT_MONTH_KEY
        ? TODAY_DATE_KEY
        : `${selectedMonthKey}-18`;

    const newCut: CutEntry = {
      id: makeLocalId('cut'),
      monthKey: selectedMonthKey,
      dateKey,
      time: safeTime,
      price: normalizedPrice,
      createdAt: Date.now(),
    };

    setState((prev) => {
      const nextRecent = [
        normalizedPrice,
        ...prev.settings.recentPrices.filter(
          (p) => Math.round(p * 100) !== Math.round(normalizedPrice * 100),
        ),
      ].slice(0, VALIDATION_BOUNDS.maxRecentPrices);

      return {
        ...prev,
        settings: {
          ...prev.settings,
          defaultCutPrice:
            prev.settings.defaultCutPrice > 0
              ? prev.settings.defaultCutPrice
              : normalizedPrice,
          recentPrices: nextRecent,
        },
        cuts: [newCut, ...prev.cuts],
      };
    });
  }

  function handleUpdateCut(cutId: string, time: string, price: number) {
    const safeTime = sanitizeTime(time);
    const normalizedPrice = Math.min(
      VALIDATION_BOUNDS.maxCutPrice,
      Math.max(0.01, Math.round(price * 100) / 100),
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
    label: string,
    cutsCount: number,
    avgPrice: number,
  ) {
    const safeCount = Math.min(
      VALIDATION_BOUNDS.maxCutsPerDay,
      Math.max(0, Math.round(cutsCount)),
    );
    const safeAvg = Math.min(VALIDATION_BOUNDS.maxCutPrice, Math.max(0, avgPrice));

    setState((prev) => {
      const exists = prev.daySummaries.some((d) => d.dateKey === dateKey);
      const nextSummaries = exists
        ? prev.daySummaries.map((d) =>
            d.dateKey === dateKey
              ? { ...d, cutsCount: safeCount, avgPrice: safeAvg }
              : d,
          )
        : [
            ...prev.daySummaries,
            {
              id: dateKey,
              monthKey: dateKey.slice(0, 7),
              dateKey,
              label: label.slice(0, VALIDATION_BOUNDS.dayLabelMaxLength),
              cutsCount: safeCount,
              avgPrice: safeAvg,
            },
          ];
      return { ...prev, daySummaries: nextSummaries };
    });
  }

  function handleAddExpense(payload: {
    category: ExpenseCategory;
    description: string;
    amount: number;
    dateLabel: string;
  }) {
    const newExpense = {
      id: makeLocalId('exp'),
      monthKey: selectedMonthKey,
      category: payload.category,
      description: payload.description.slice(0, VALIDATION_BOUNDS.descriptionMaxLength),
      amount: Math.min(
        VALIDATION_BOUNDS.maxExpenseAmount,
        Math.max(0.01, Math.round(payload.amount * 100) / 100),
      ),
      dateLabel: payload.dateLabel.slice(0, VALIDATION_BOUNDS.dateLabelMaxLength),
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
      dateLabel: string;
    },
  ) {
    const normalizedAmount = Math.min(
      VALIDATION_BOUNDS.maxExpenseAmount,
      Math.max(0.01, Math.round(payload.amount * 100) / 100),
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
              dateLabel: payload.dateLabel.slice(0, VALIDATION_BOUNDS.dateLabelMaxLength),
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
    if (state.closedMonths[selectedMonthKey]) return;
    setState((prev) => ({
      ...prev,
      closedMonths: {
        ...prev.closedMonths,
        [selectedMonthKey]: {
          monthKey: selectedMonthKey,
          monthLabel: monthLabel.slice(0, VALIDATION_BOUNDS.monthLabelMaxLength),
          totalCuts: monthTotalCuts,
          grossRevenue: Math.round(monthRevenue * 100) / 100,
          totalExpenses: Math.round(monthExpenses * 100) / 100,
          netBalance: Math.round(monthNetBalance * 100) / 100,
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
    const safe = Math.min(VALIDATION_BOUNDS.maxCutPrice, Math.max(0, price));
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
            monthKey={selectedMonthKey}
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
            monthKey={selectedMonthKey}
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
        selectedMonthKey={selectedMonthKey}
        onSelect={(key) => {
          setSelectedMonthKey(key);
          setEditingExpenseId(null);
        }}
        onClose={() => setMonthPickerOpen(false)}
      />
    </>
  );
}

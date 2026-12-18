import React, { useState } from 'react';
import { Plus, ReceiptText, Trash2, X } from 'lucide-react';
import {
  EXPENSE_CATEGORIES,
  formatBRL,
  getMonthLowerName,
  getShortMonth,
  type ExpenseCategory,
  type ExpenseEntry,
} from '../lib/types';
import { CategoryIcon } from './CategoryIcon';

interface ExpensesViewProps {
  monthKey: string;
  revenue: number;
  expenses: ExpenseEntry[];
  onAddExpense: (payload: {
    category: ExpenseCategory;
    description: string;
    amount: number;
    dateLabel: string;
  }) => void;
  onDeleteExpense: (expenseId: string) => void;
  onEditExpense: (expense: ExpenseEntry) => void;
}

export function ExpensesView({
  monthKey,
  revenue,
  expenses,
  onAddExpense,
  onDeleteExpense,
  onEditExpense,
}: ExpensesViewProps) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<ExpenseCategory>('Aluguel/Cadeira');
  const [descInput, setDescInput] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [dateInput, setDateInput] = useState(`18 ${getShortMonth(monthKey)}`);
  const [formError, setFormError] = useState<string | null>(null);

  const totalExpenses = expenses.reduce((sum, item) => sum + item.amount, 0);
  const netBalance = revenue - totalExpenses;
  const expensePct =
    revenue > 0 ? Math.min(100, Math.round((totalExpenses / revenue) * 100)) : totalExpenses > 0 ? 100 : 0;
  const profitPct = revenue > 0 ? Math.max(0, 100 - expensePct) : 0;

  function openSheet() {
    setDateInput(`18 ${getShortMonth(monthKey)}`);
    setFormError(null);
    setSheetOpen(true);
  }

  function handleSaveExpense(e: React.FormEvent) {
    e.preventDefault();
    const numeric = parseFloat(amountInput.replace(',', '.'));
    if (!Number.isFinite(numeric) || numeric <= 0) {
      setFormError('Informe um valor válido maior que zero.');
      return;
    }
    const cleanDesc = (descInput.trim() || selectedCategory).slice(0, 120);
    const cleanDate = (dateInput.trim() || `18 ${getShortMonth(monthKey)}`).slice(0, 24);
    onAddExpense({
      category: selectedCategory,
      description: cleanDesc,
      amount: Math.round(numeric * 100) / 100,
      dateLabel: cleanDate,
    });
    setDescInput('');
    setAmountInput('');
    setFormError(null);
    setSheetOpen(false);
  }

  return (
    <div className="flex flex-col gap-gutter-md lg:gap-6">
      <h1 className="font-headline text-headline-lg text-dark-on-surface">
        Despesas e saldo
      </h1>

      <div className="flex flex-col gap-gutter-md lg:grid lg:grid-cols-12 lg:gap-6 lg:items-start">
        {/* Summary + Action Column */}
        <div className="flex flex-col gap-gutter-md lg:col-span-5">
          {/* Top Summary Card with Stacked Progress Bar */}
          <section
            aria-label="Comparativo de receita e despesas"
            className="bg-dark-surface-container-low border border-dark-outline-variant rounded-md p-card-pad flex flex-col gap-gutter-compact"
          >
            <div className="grid grid-cols-3 gap-gutter-sm">
              <div className="flex flex-col gap-gutter-xs min-w-0">
                <span className="font-label text-label-sm text-dark-on-surface-variant">
                  Receita
                </span>
                <span className="font-label text-label-lg text-dark-primary tabular-nums whitespace-nowrap truncate">
                  {formatBRL(revenue)}
                </span>
              </div>
              <div className="flex flex-col gap-gutter-xs min-w-0">
                <span className="font-label text-label-sm text-dark-on-surface-variant">
                  Despesas
                </span>
                <span className="font-label text-label-lg text-dark-error tabular-nums whitespace-nowrap truncate">
                  {formatBRL(totalExpenses)}
                </span>
              </div>
              <div className="flex flex-col gap-gutter-xs min-w-0">
                <span className="font-label text-label-sm text-dark-on-surface-variant">
                  Saldo líquido
                </span>
                <span className="font-label text-label-lg text-dark-on-surface tabular-nums whitespace-nowrap truncate">
                  {formatBRL(netBalance)}
                </span>
              </div>
            </div>

            {/* Stacked Progress Bar (Expenses vs Revenue) */}
            <div className="flex flex-col gap-gutter-xs pt-gutter-xs">
              <div
                className="w-full h-3 rounded-full bg-dark-primary-container overflow-hidden flex"
                role="img"
                aria-label={`Despesas representam ${expensePct}% da receita mensal`}
              >
                <div
                  className="h-full bg-dark-error transition-all duration-300"
                  style={{ width: `${expensePct}%` }}
                />
                <div
                  className="h-full bg-dark-primary transition-all duration-300"
                  style={{ width: `${profitPct}%` }}
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-label text-label-sm text-dark-error tabular-nums">
                  {expensePct}% comprometido em custos
                </span>
                <span className="font-label text-label-sm text-dark-primary tabular-nums whitespace-nowrap">
                  {profitPct}% lucro
                </span>
              </div>
            </div>
          </section>

          {/* Add Expense Action Button */}
          <button
            type="button"
            onClick={openSheet}
            className="w-full inline-flex items-center justify-center gap-gutter-sm min-h-[48px] px-gutter-md py-gutter-compact rounded bg-dark-surface-container-low border border-dark-outline-variant text-dark-on-surface font-label text-label-lg hover:bg-dark-surface-container-high active:scale-[0.99] transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-primary whitespace-nowrap"
          >
            <Plus className="w-4 h-4 text-dark-primary shrink-0" aria-hidden="true" />
            <span>Adicionar despesa</span>
          </button>
        </div>

        {/* Chronological Expenses List */}
        <section
          className="flex flex-col gap-gutter-sm lg:col-span-7"
          aria-label="Lista de despesas do mês"
        >
          <div className="flex items-center justify-between px-gutter-xs">
            <h2 className="font-title text-title-md text-dark-on-surface">
              Lançamentos de {getMonthLowerName(monthKey)}
            </h2>
            <span className="font-label text-label-sm text-dark-on-surface-variant tabular-nums">
              {expenses.length} {expenses.length === 1 ? 'item' : 'itens'}
            </span>
          </div>

          {expenses.length === 0 ? (
            <div className="bg-dark-surface-container-low border border-dark-outline-variant rounded-md px-card-pad py-10 text-center flex flex-col items-center gap-2">
              <ReceiptText className="w-6 h-6 text-dark-on-surface-variant" aria-hidden="true" />
              <p className="font-body text-body-md text-dark-on-surface-variant">
                Nenhuma despesa adicionada ainda.
              </p>
              <span className="font-label text-label-sm text-dark-on-surface-variant">
                Toque em Adicionar despesa para registrar custos do mês.
              </span>
            </div>
          ) : (
            <ul className="bg-dark-surface-container-low border border-dark-outline-variant rounded-md divide-y divide-dark-outline-variant">
              {expenses.map((expense) => (
                <li
                  key={expense.id}
                  className="flex items-center justify-between gap-gutter-sm px-card-pad py-gutter-compact min-h-[64px] hover:bg-dark-surface transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => onEditExpense(expense)}
                    className="flex-1 flex items-center gap-gutter-compact min-w-0 text-left cursor-pointer"
                  >
                    <span className="w-9 h-9 rounded-full bg-dark-error-container text-dark-error flex items-center justify-center shrink-0">
                      <CategoryIcon category={expense.category} className="w-4 h-4" />
                    </span>
                    <div className="flex flex-col min-w-0">
                      <span className="font-label text-label-lg text-dark-on-surface truncate">
                        {expense.description}
                      </span>
                      <span className="font-label text-label-sm text-dark-on-surface-variant truncate">
                        {expense.dateLabel} · {expense.category}
                      </span>
                    </div>
                  </button>

                  <div className="flex items-center gap-gutter-xs shrink-0">
                    <button
                      type="button"
                      onClick={() => onEditExpense(expense)}
                      className="font-label text-label-lg text-dark-error tabular-nums hover:underline cursor-pointer whitespace-nowrap"
                    >
                      - {formatBRL(expense.amount)}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteExpense(expense.id)}
                      aria-label={`Excluir ${expense.description}`}
                      className="w-10 h-10 rounded flex items-center justify-center text-dark-on-surface-variant hover:text-dark-error hover:bg-dark-error-container transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Add Expense Bottom Sheet Modal */}
      {sheetOpen && (
        <div
          className="fixed inset-0 z-50 bg-matte-black/75 backdrop-blur-xs flex items-end md:items-center justify-center"
          role="dialog"
          aria-modal="true"
          aria-label="Nova despesa"
          onClick={() => setSheetOpen(false)}
        >
          <form
            onSubmit={handleSaveExpense}
            className="w-full max-w-[420px] bg-dark-surface-container-low rounded-t-xl md:rounded-md border-t md:border border-dark-outline-variant p-card-pad flex flex-col gap-gutter-md"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-title text-title-md text-dark-on-surface">Nova despesa</h3>
              <button
                type="button"
                onClick={() => setSheetOpen(false)}
                aria-label="Fechar"
                className="w-10 h-10 rounded flex items-center justify-center text-dark-on-surface-variant hover:bg-dark-surface cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-dark-on-surface">Categoria</span>
              <div className="flex flex-wrap gap-gutter-xs">
                {EXPENSE_CATEGORIES.map((category) => {
                  const active = category === selectedCategory;
                  return (
                    <button
                      key={category}
                      type="button"
                      onClick={() => setSelectedCategory(category)}
                      className={`min-h-[34px] px-gutter-compact py-gutter-xs rounded-full border font-label text-label-sm transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'border-dark-primary bg-dark-primary-container text-dark-on-primary-container'
                          : 'border-dark-outline-variant bg-dark-surface text-dark-on-surface hover:border-dark-outline'
                      }`}
                    >
                      {category}
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-dark-on-surface">Descrição</span>
              <input
                type="text"
                maxLength={120}
                value={descInput}
                onChange={(e) => setDescInput(e.target.value)}
                placeholder="Ex.: Pacote de lâminas"
                className="w-full min-h-[44px] px-gutter-compact rounded bg-dark-surface border border-dark-outline-variant text-body-md text-dark-on-surface focus:border-dark-primary focus:ring-1 focus:ring-dark-primary focus:outline-none"
              />
            </label>

            <div className="grid grid-cols-2 gap-gutter-compact">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-dark-on-surface">Valor (R$)</span>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={amountInput}
                  onChange={(e) => setAmountInput(e.target.value)}
                  placeholder="0,00"
                  className="w-full min-h-[44px] px-gutter-compact rounded bg-dark-surface border border-dark-outline-variant text-body-md text-dark-on-surface tabular-nums focus:border-dark-primary focus:ring-1 focus:ring-dark-primary focus:outline-none"
                />
              </label>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-dark-on-surface">Data</span>
                <input
                  type="text"
                  maxLength={24}
                  value={dateInput}
                  onChange={(e) => setDateInput(e.target.value)}
                  className="w-full min-h-[44px] px-gutter-compact rounded bg-dark-surface border border-dark-outline-variant text-body-md text-dark-on-surface focus:border-dark-primary focus:ring-1 focus:ring-dark-primary focus:outline-none"
                />
              </label>
            </div>

            {formError && (
              <p className="font-label text-label-sm text-dark-error text-center">{formError}</p>
            )}

            <button
              type="submit"
              className="w-full min-h-[48px] rounded bg-dark-primary text-dark-on-primary font-label text-label-lg hover:opacity-95 transition-opacity cursor-pointer"
            >
              Salvar despesa
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

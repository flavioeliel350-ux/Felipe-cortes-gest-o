import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, Trash2 } from 'lucide-react';
import {
  EXPENSE_CATEGORIES,
  formatBRL,
  type ExpenseCategory,
  type ExpenseEntry,
} from '../lib/types';
import { CategoryIcon } from './CategoryIcon';

interface EditExpenseViewProps {
  monthLabel: string;
  expense: ExpenseEntry;
  onBack: () => void;
  onSave: (
    expenseId: string,
    payload: {
      category: ExpenseCategory;
      description: string;
      amount: number;
      dateLabel: string;
    },
  ) => void;
  onDelete: (expenseId: string) => void;
}

export function EditExpenseView({
  monthLabel,
  expense,
  onBack,
  onSave,
  onDelete,
}: EditExpenseViewProps) {
  const [category, setCategory] = useState<ExpenseCategory>(expense.category);
  const [description, setDescription] = useState(expense.description);
  const [amount, setAmount] = useState(expense.amount.toFixed(2));
  const [dateLabel, setDateLabel] = useState(expense.dateLabel);
  const [feedback, setFeedback] = useState<{ text: string; isError: boolean } | null>(null);

  const previewAmount = Math.max(0, parseFloat(amount.replace(',', '.')) || 0);
  const previewDesc = description.trim() || category;
  const previewDate = dateLabel.trim() || expense.dateLabel;

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const numeric = parseFloat(amount.replace(',', '.'));
    if (!Number.isFinite(numeric) || numeric <= 0) {
      setFeedback({ text: 'Informe um valor válido maior que zero.', isError: true });
      return;
    }
    onSave(expense.id, {
      category,
      description: (description.trim() || category).slice(0, 120),
      amount: Math.round(numeric * 100) / 100,
      dateLabel: (dateLabel.trim() || expense.dateLabel).slice(0, 24),
    });
    setFeedback({ text: 'Alterações salvas.', isError: false });
  }

  function handleDelete() {
    onDelete(expense.id);
    onBack();
  }

  return (
    <div className="flex flex-col gap-gutter-md lg:max-w-xl">
      {/* Contextual Header */}
      <header className="flex items-center justify-between gap-gutter-sm pb-gutter-sm border-b border-dark-outline-variant">
        <div className="flex items-center gap-gutter-sm min-w-0">
          <button
            type="button"
            onClick={onBack}
            aria-label="Voltar para Despesas"
            className="w-10 h-10 -ml-gutter-xs rounded-full flex items-center justify-center text-dark-on-surface hover:bg-dark-surface-container-low transition-colors cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-5 h-5" aria-hidden="true" />
          </button>
          <h1 className="font-headline text-headline-md text-dark-on-surface tracking-tight truncate">
            Editar despesa
          </h1>
        </div>
        <span className="font-label text-label-sm text-dark-on-brass-container bg-dark-brass-container px-gutter-sm py-gutter-xs rounded-full shrink-0 whitespace-nowrap">
          {monthLabel}
        </span>
      </header>

      {/* Selected Expense Preview Strip */}
      <section
        aria-label="Resumo da despesa selecionada"
        className="bg-dark-surface-container-low border border-dark-outline-variant rounded-md p-card-pad flex items-center justify-between gap-gutter-sm"
      >
        <div className="flex items-center gap-gutter-compact min-w-0">
          <span className="w-10 h-10 rounded-full bg-dark-error-container text-dark-error flex items-center justify-center shrink-0">
            <CategoryIcon category={category} className="w-4 h-4" />
          </span>
          <div className="flex flex-col min-w-0">
            <span className="font-title text-title-md text-dark-on-surface truncate">
              {previewDesc}
            </span>
            <span className="font-label text-label-sm text-dark-on-surface-variant truncate">
              {previewDate} · {category}
            </span>
          </div>
        </div>
        <span className="font-title text-title-md text-dark-error tabular-nums shrink-0 whitespace-nowrap">
          - {formatBRL(previewAmount)}
        </span>
      </section>

      {/* Edit Expense Form Card */}
      <form
        onSubmit={handleSave}
        aria-label="Formulário de edição de despesa"
        className="bg-dark-surface-container-low border border-dark-outline-variant rounded-md p-card-pad flex flex-col gap-gutter-md"
      >
        {/* Category Chips */}
        <div className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-dark-on-surface">Categoria</span>
          <div className="flex flex-wrap gap-gutter-xs">
            {EXPENSE_CATEGORIES.map((cat) => {
              const active = cat === category;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`min-h-[34px] px-gutter-compact py-gutter-xs rounded-full border font-label text-label-sm transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'border-dark-primary bg-dark-primary-container text-dark-on-primary-container'
                      : 'border-dark-outline-variant bg-dark-surface text-dark-on-surface hover:border-dark-outline'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        {/* Description */}
        <label className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-dark-on-surface">Descrição</span>
          <input
            type="text"
            maxLength={120}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Ex.: Pacote de lâminas"
            className="w-full min-h-[44px] px-gutter-compact rounded bg-dark-surface border border-dark-outline-variant text-body-md text-dark-on-surface focus:border-dark-primary focus:ring-1 focus:ring-dark-primary focus:outline-none"
          />
        </label>

        {/* Amount & Date */}
        <div className="grid grid-cols-2 gap-gutter-compact">
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-dark-on-surface">Valor (R$)</span>
            <input
              type="number"
              step="0.01"
              min="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full min-h-[44px] px-gutter-compact rounded bg-dark-surface border border-dark-outline-variant text-body-md text-dark-on-surface tabular-nums focus:border-dark-primary focus:ring-1 focus:ring-dark-primary focus:outline-none"
            />
          </label>
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-dark-on-surface">Data</span>
            <input
              type="text"
              maxLength={24}
              value={dateLabel}
              onChange={(e) => setDateLabel(e.target.value)}
              className="w-full min-h-[44px] px-gutter-compact rounded bg-dark-surface border border-dark-outline-variant text-body-md text-dark-on-surface focus:border-dark-primary focus:ring-1 focus:ring-dark-primary focus:outline-none"
            />
          </label>
        </div>

        {/* Actions */}
        <footer className="flex flex-col gap-gutter-sm pt-gutter-xs">
          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-gutter-sm min-h-[48px] px-gutter-lg py-gutter-compact rounded bg-dark-primary text-dark-on-primary font-label text-label-lg hover:opacity-95 active:scale-[0.99] transition-all cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Salvar alterações</span>
          </button>

          <button
            type="button"
            onClick={handleDelete}
            className="w-full inline-flex items-center justify-center gap-gutter-sm min-h-[48px] px-gutter-lg py-gutter-compact rounded bg-dark-error-container border border-dark-error/40 text-dark-error font-label text-label-lg hover:opacity-90 active:scale-[0.99] transition-all cursor-pointer"
          >
            <Trash2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Excluir despesa</span>
          </button>

          {feedback && (
            <p
              className={`font-label text-label-sm text-center pt-gutter-xs ${
                feedback.isError ? 'text-dark-error' : 'text-dark-primary'
              }`}
            >
              {feedback.text}
            </p>
          )}
        </footer>
      </form>
    </div>
  );
}

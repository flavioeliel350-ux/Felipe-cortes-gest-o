import React, { useEffect, useState } from 'react';
import {
  Check,
  ChevronRight,
  Copy,
  Download,
  FileBarChart2,
  NotebookPen,
  Scissors,
  Store,
} from 'lucide-react';
import { formatBRL, VALIDATION_BOUNDS, type ClosedMonth } from '../lib/types';

interface SettingsViewProps {
  shopName: string;
  defaultCutPrice: number;
  notes: string;
  monthKey: string;
  monthLabel: string;
  totalCuts: number;
  grossRevenue: number;
  totalExpenses: number;
  netBalance: number;
  closedMonth: ClosedMonth | null;
  onCloseMonth: () => void;
  onUpdateShopName: (name: string) => void;
  onUpdateDefaultPrice: (price: number) => void;
  onUpdateNotes: (notes: string) => void;
}

export function SettingsView({
  shopName,
  defaultCutPrice,
  notes,
  monthKey,
  monthLabel,
  totalCuts,
  grossRevenue,
  totalExpenses,
  netBalance,
  closedMonth,
  onCloseMonth,
  onUpdateShopName,
  onUpdateDefaultPrice,
  onUpdateNotes,
}: SettingsViewProps) {
  const [summaryVisible, setSummaryVisible] = useState(false);
  const [copied, setCopied] = useState(false);

  const [editingShop, setEditingShop] = useState(false);
  const [shopNameDraft, setShopNameDraft] = useState(shopName);

  const [priceDraft, setPriceDraft] = useState(
    defaultCutPrice > 0 ? defaultCutPrice.toFixed(2) : '',
  );
  const [priceSaved, setPriceSaved] = useState(false);

  const [notesDraft, setNotesDraft] = useState(notes);

  useEffect(() => {
    setPriceDraft(defaultCutPrice > 0 ? defaultCutPrice.toFixed(2) : '');
  }, [defaultCutPrice]);

  useEffect(() => {
    setNotesDraft(notes);
  }, [notes]);

  const activeTotalCuts = closedMonth ? closedMonth.totalCuts : totalCuts;
  const activeRevenue = closedMonth ? closedMonth.grossRevenue : grossRevenue;
  const activeExpenses = closedMonth ? closedMonth.totalExpenses : totalExpenses;
  const activeNet = closedMonth ? closedMonth.netBalance : netBalance;

  const summaryText = [
    `${shopName} — Resumo ${monthLabel}`,
    `Cortes realizados: ${activeTotalCuts}`,
    `Receita bruta: ${formatBRL(activeRevenue)}`,
    `Despesas: ${formatBRL(activeExpenses)}`,
    `Saldo líquido: ${formatBRL(activeNet)}`,
    notes.trim() ? `Observações: ${notes.trim()}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  function handleMonthSummaryClick() {
    setSummaryVisible(true);
    if (!closedMonth) {
      onCloseMonth();
    }
  }

  async function handleCopySummary() {
    try {
      await navigator.clipboard.writeText(summaryText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  function handleDownloadCSV() {
    const csv = [
      'Indicador,Valor',
      `Mês,${monthLabel}`,
      `Cortes,${activeTotalCuts}`,
      `Receita bruta,${activeRevenue.toFixed(2)}`,
      `Despesas,${activeExpenses.toFixed(2)}`,
      `Saldo líquido,${activeNet.toFixed(2)}`,
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `resumo-${monthKey}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  function handleSaveShop(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = shopNameDraft.trim();
    if (!trimmed) return;
    onUpdateShopName(trimmed.slice(0, VALIDATION_BOUNDS.shopNameMaxLength));
    setEditingShop(false);
  }

  function handleSaveDefaultPrice(e: React.FormEvent) {
    e.preventDefault();
    const parsed = parseFloat(priceDraft.replace(',', '.'));
    const nextPrice =
      Number.isFinite(parsed) && parsed > 0
        ? Math.min(VALIDATION_BOUNDS.maxCutPrice, Math.round(parsed * 100) / 100)
        : 0;
    onUpdateDefaultPrice(nextPrice);
    setPriceSaved(true);
    setTimeout(() => setPriceSaved(false), 1800);
  }

  return (
    <div className="flex flex-col gap-gutter-md lg:max-w-xl">
      <h1 className="font-headline text-headline-lg text-dark-on-surface">
        Ajustes do caixa
      </h1>

      {/* Month-End Summary / Export Card */}
      <section aria-label="Fechamento mensal" className="flex flex-col gap-gutter-sm">
        <button
          type="button"
          onClick={handleMonthSummaryClick}
          className="w-full text-left bg-dark-surface-container-low border border-dark-outline-variant rounded-md p-card-pad flex items-center justify-between gap-gutter-sm hover:border-dark-outline transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-primary"
        >
          <div className="flex items-center gap-gutter-compact min-w-0">
            <span className="w-10 h-10 rounded-full bg-dark-primary-container text-dark-primary flex items-center justify-center shrink-0">
              <FileBarChart2 className="w-5 h-5" aria-hidden="true" />
            </span>
            <div className="flex flex-col gap-gutter-xs min-w-0">
              <span className="font-title text-title-md text-dark-on-surface">
                Fechar mês / Resumo
              </span>
              <span className="font-body text-body-md text-dark-on-surface-variant tabular-nums truncate">
                {monthLabel} · Líquido {formatBRL(activeNet)}
                {closedMonth ? ' · Fechado' : ''}
              </span>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-dark-on-surface-variant shrink-0" aria-hidden="true" />
        </button>

        {(summaryVisible || closedMonth) && (
          <div className="bg-dark-surface-container-low border border-dark-outline-variant rounded-md p-card-pad flex flex-col gap-gutter-compact">
            <p className="font-label text-label-sm text-dark-primary">
              Resumo de {monthLabel} pronto para compartilhar.
            </p>
            <div className="grid grid-cols-2 gap-gutter-sm py-gutter-sm border-y border-dark-outline-variant">
              <div className="flex flex-col">
                <span className="font-label text-label-sm text-dark-on-surface-variant">Cortes</span>
                <span className="font-title text-title-md text-dark-on-surface tabular-nums">
                  {activeTotalCuts}
                </span>
              </div>
              <div className="flex flex-col">
                <span className="font-label text-label-sm text-dark-on-surface-variant">Receita bruta</span>
                <span className="font-title text-title-md text-dark-primary tabular-nums">
                  {formatBRL(activeRevenue)}
                </span>
              </div>
              <div className="flex flex-col">
                <span className="font-label text-label-sm text-dark-on-surface-variant">Despesas</span>
                <span className="font-title text-title-md text-dark-error tabular-nums">
                  {formatBRL(activeExpenses)}
                </span>
              </div>
              <div className="flex flex-col">
                <span className="font-label text-label-sm text-dark-on-surface-variant">Saldo líquido</span>
                <span className="font-title text-title-md text-dark-on-surface tabular-nums">
                  {formatBRL(activeNet)}
                </span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-gutter-sm">
              <button
                type="button"
                onClick={() => void handleCopySummary()}
                className="min-h-[44px] px-3 rounded bg-dark-primary text-dark-on-primary font-label text-label-md inline-flex items-center justify-center gap-2 hover:opacity-95 transition-opacity cursor-pointer whitespace-nowrap"
              >
                {copied ? <Check className="w-4 h-4" aria-hidden="true" /> : <Copy className="w-4 h-4" aria-hidden="true" />}
                <span>{copied ? 'Copiado' : 'Copiar resumo'}</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadCSV}
                className="min-h-[44px] px-3 rounded bg-dark-surface border border-dark-outline-variant text-dark-on-surface font-label text-label-md inline-flex items-center justify-center gap-2 hover:bg-dark-surface-container-high transition-colors cursor-pointer whitespace-nowrap"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>Baixar CSV</span>
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Default Cut Price */}
      <form
        onSubmit={handleSaveDefaultPrice}
        aria-label="Valor padrão do corte"
        className="bg-dark-surface-container-low border border-dark-outline-variant rounded-md p-card-pad flex flex-col gap-gutter-sm"
      >
        <div className="flex items-center gap-gutter-compact">
          <span className="w-9 h-9 rounded-full bg-dark-brass-container text-dark-brass flex items-center justify-center shrink-0">
            <Scissors className="w-4 h-4" aria-hidden="true" />
          </span>
          <div className="flex flex-col min-w-0">
            <span className="font-label text-label-lg text-dark-on-surface">
              Valor padrão do corte
            </span>
            <span className="font-label text-label-sm text-dark-on-surface-variant tabular-nums">
              Atual: {formatBRL(defaultCutPrice)}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-gutter-sm pt-gutter-xs">
          <div className="relative flex items-center flex-1">
            <span
              aria-hidden="true"
              className="absolute left-gutter-compact font-label text-label-md text-dark-on-surface-variant"
            >
              R$
            </span>
            <input
              type="number"
              inputMode="decimal"
              step="0.01"
              min="0"
              value={priceDraft}
              onChange={(e) => setPriceDraft(e.target.value)}
              placeholder="0,00"
              aria-label="Valor padrão do corte em reais"
              className="w-full min-h-[44px] pl-9 pr-gutter-compact rounded bg-dark-surface border border-dark-outline-variant text-body-md text-dark-on-surface tabular-nums focus:border-dark-primary focus:ring-1 focus:ring-dark-primary focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="min-h-[44px] px-4 rounded bg-dark-primary text-dark-on-primary font-label text-label-md hover:opacity-95 transition-opacity cursor-pointer whitespace-nowrap shrink-0"
          >
            {priceSaved ? 'Salvo' : 'Salvar'}
          </button>
        </div>
      </form>

      {/* Local Notes */}
      <section
        aria-label="Observações do caixa"
        className="bg-dark-surface-container-low border border-dark-outline-variant rounded-md p-card-pad flex flex-col gap-gutter-sm"
      >
        <div className="flex items-center gap-gutter-compact">
          <span className="w-9 h-9 rounded-full bg-dark-brass-container text-dark-brass flex items-center justify-center shrink-0">
            <NotebookPen className="w-4 h-4" aria-hidden="true" />
          </span>
          <div className="flex flex-col min-w-0">
            <span className="font-label text-label-lg text-dark-on-surface">
              Observações do caixa
            </span>
            <span className="font-label text-label-sm text-dark-on-surface-variant">
              Anotações salvas neste aparelho
            </span>
          </div>
        </div>
        <textarea
          rows={3}
          maxLength={VALIDATION_BOUNDS.notesMaxLength}
          value={notesDraft}
          onChange={(e) => {
            setNotesDraft(e.target.value);
            onUpdateNotes(e.target.value);
          }}
          placeholder="Ex.: Lembrar de repor lâminas na segunda-feira."
          className="w-full p-gutter-compact rounded bg-dark-surface border border-dark-outline-variant text-body-md text-dark-on-surface focus:border-dark-primary focus:ring-1 focus:ring-dark-primary focus:outline-none resize-y"
        />
      </section>

      {/* Shop Profile Settings */}
      <section
        aria-label="Dados da barbearia"
        className="bg-dark-surface-container-low border border-dark-outline-variant rounded-md p-card-pad flex flex-col gap-gutter-sm"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-gutter-compact min-w-0">
            <span className="w-9 h-9 rounded-full bg-dark-brass-container text-dark-brass flex items-center justify-center shrink-0">
              <Store className="w-4 h-4" aria-hidden="true" />
            </span>
            <div className="flex flex-col min-w-0">
              <span className="font-label text-label-lg text-dark-on-surface truncate">
                {shopName}
              </span>
              <span className="font-label text-label-sm text-dark-on-surface-variant">
                Dados salvos localmente
              </span>
            </div>
          </div>
          {!editingShop && (
            <button
              type="button"
              onClick={() => {
                setShopNameDraft(shopName);
                setEditingShop(true);
              }}
              className="font-label text-label-md text-dark-primary hover:underline cursor-pointer whitespace-nowrap shrink-0"
            >
              Alterar
            </button>
          )}
        </div>

        {editingShop && (
          <form onSubmit={handleSaveShop} className="flex flex-col gap-gutter-sm pt-gutter-sm border-t border-dark-outline-variant">
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-dark-on-surface">
                Nome da barbearia
              </span>
              <input
                type="text"
                maxLength={VALIDATION_BOUNDS.shopNameMaxLength}
                value={shopNameDraft}
                onChange={(e) => setShopNameDraft(e.target.value)}
                className="w-full min-h-[44px] px-gutter-compact rounded bg-dark-surface border border-dark-outline-variant text-body-md text-dark-on-surface focus:border-dark-primary focus:ring-1 focus:ring-dark-primary focus:outline-none"
              />
            </label>
            <div className="flex items-center gap-gutter-sm">
              <button
                type="submit"
                className="flex-1 min-h-[44px] rounded bg-dark-primary text-dark-on-primary font-label text-label-md cursor-pointer"
              >
                Salvar nome
              </button>
              <button
                type="button"
                onClick={() => setEditingShop(false)}
                className="min-h-[44px] px-4 rounded bg-dark-surface border border-dark-outline-variant text-dark-on-surface font-label text-label-md cursor-pointer"
              >
                Cancelar
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}

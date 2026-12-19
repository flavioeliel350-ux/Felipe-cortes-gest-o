import React, { useEffect, useRef, useState } from 'react';
import {
  Clock,
  Pencil,
  PlusCircle,
  Scissors,
  Trash2,
  X,
} from 'lucide-react';
import { getCurrentHHMM } from '../lib/dates';
import {
  formatBRL,
  type CutEntry,
  type DaySummary,
} from '../lib/types';

interface TodayViewProps {
  todayLabel: string;
  monthLabel: string;
  monthNetBalance: number;
  monthRevenue: number;
  monthExpenses: number;
  monthTotalCuts: number;
  todaySubtotal: number;
  defaultCutPrice: number;
  recentPrices: number[];
  todayCuts: CutEntry[];
  recentDays: DaySummary[];
  onAddCut: (price: number, time: string) => void;
  onUpdateCut: (cutId: string, time: string, price: number) => void;
  onDeleteCut: (cutId: string) => void;
  onOpenHistory: () => void;
}

export function TodayView({
  todayLabel,
  monthLabel,
  monthNetBalance,
  monthRevenue,
  monthExpenses,
  monthTotalCuts,
  todaySubtotal,
  defaultCutPrice,
  recentPrices,
  todayCuts,
  recentDays,
  onAddCut,
  onUpdateCut,
  onDeleteCut,
  onOpenHistory,
}: TodayViewProps) {
  const [priceInput, setPriceInput] = useState<string>(
    defaultCutPrice > 0 ? defaultCutPrice.toFixed(2) : '',
  );
  const [feedback, setFeedback] = useState<{ text: string; isError?: boolean } | null>(null);

  const [editingCut, setEditingCut] = useState<CutEntry | null>(null);
  const [modalTime, setModalTime] = useState('');
  const [modalPrice, setModalPrice] = useState('');

  const prevDefaultPriceRef = useRef(defaultCutPrice);

  useEffect(() => {
    if (prevDefaultPriceRef.current !== defaultCutPrice) {
      prevDefaultPriceRef.current = defaultCutPrice;
      if (defaultCutPrice > 0) {
        setPriceInput(defaultCutPrice.toFixed(2));
        setFeedback((prev) => (prev?.isError ? null : prev));
      }
    }
  }, [defaultCutPrice]);

  function handleAddSubmit(e?: React.FormEvent) {
    if (e) e.preventDefault();
    const trimmed = priceInput.trim();
    const numeric = parseFloat(trimmed.replace(',', '.'));
    if (!trimmed || !Number.isFinite(numeric) || numeric <= 0) {
      setFeedback({
        text: 'Informe um valor maior que R$ 0,00 para adicionar o corte.',
        isError: true,
      });
      return;
    }
    const rounded = Math.round(numeric * 100) / 100;
    const time = getCurrentHHMM();
    onAddCut(rounded, time);
    setPriceInput(rounded.toFixed(2));
    setFeedback({ text: `Corte de ${formatBRL(rounded)} adicionado às ${time}.` });
  }

  function openEditModal(cut: CutEntry) {
    setEditingCut(cut);
    setModalTime(cut.time);
    setModalPrice(cut.price.toFixed(2));
  }

  function handleSaveEdit() {
    if (!editingCut) return;
    const numeric = parseFloat(modalPrice.replace(',', '.'));
    if (!Number.isFinite(numeric) || numeric <= 0) return;
    onUpdateCut(
      editingCut.id,
      modalTime.trim() || editingCut.time,
      Math.round(numeric * 100) / 100,
    );
    setEditingCut(null);
  }

  function handleDeleteFromModal() {
    if (!editingCut) return;
    onDeleteCut(editingCut.id);
    setEditingCut(null);
  }

  return (
    <div className="flex flex-col gap-gutter-md lg:gap-6">
      {/* Desktop page title */}
      <div className="hidden md:flex items-baseline justify-between gap-4">
        <h1 className="font-headline text-headline-lg text-dark-on-surface">
          Hoje · {todayLabel}
        </h1>
        <span className="font-label text-label-sm text-dark-on-surface-variant">
          {monthLabel}
        </span>
      </div>

      {/* Responsive 2-column split on desktop; single column faithful stack on mobile */}
      <div className="flex flex-col gap-gutter-md lg:grid lg:grid-cols-12 lg:gap-6 lg:items-start">
        {/* Left column: Hero KPI + Quick Cut Logger */}
        <div className="flex flex-col gap-gutter-md lg:col-span-5">
          {/* Hero KPI Card: Monthly Net Balance */}
          <section
            aria-label="Resumo financeiro do mês"
            className="bg-dark-surface-container-low border border-dark-outline-variant rounded-md p-card-pad flex flex-col gap-gutter-compact"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-label text-label-md text-dark-on-surface-variant">
                Saldo líquido do mês
              </span>
              <span className="font-label text-label-sm text-dark-on-surface-variant tabular-nums">
                {monthTotalCuts} {monthTotalCuts === 1 ? 'corte' : 'cortes'}
              </span>
            </div>

            <div className="flex items-baseline justify-between gap-gutter-sm">
              <p className="font-display text-display-lg-mobile text-dark-primary tabular-nums">
                {formatBRL(monthNetBalance)}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-gutter-compact pt-gutter-sm border-t border-dark-outline-variant">
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm text-dark-on-surface-variant">
                  Receita
                </span>
                <span className="font-title text-title-md text-dark-primary tabular-nums">
                  {formatBRL(monthRevenue)}
                </span>
              </div>
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm text-dark-on-surface-variant">
                  Despesas
                </span>
                <span className="font-title text-title-md text-dark-error tabular-nums">
                  {formatBRL(monthExpenses)}
                </span>
              </div>
            </div>
          </section>

          {/* Quick-Select & Custom Cut Logger */}
          <section
            aria-label="Registro rápido de cortes"
            className="bg-dark-surface-container-low border border-dark-outline-variant rounded-md p-card-pad flex flex-col gap-gutter-md"
          >
            <header className="flex items-center justify-between gap-gutter-sm">
              <div className="flex flex-col">
                <h2 className="font-title text-title-md text-dark-on-surface">
                  Hoje · {todayLabel}
                </h2>
                <span className="font-label text-label-sm text-dark-on-surface-variant">
                  {defaultCutPrice > 0
                    ? 'Informe ou escolha o valor do serviço'
                    : 'Defina o valor do corte para iniciar'}
                </span>
              </div>
              <span className="w-9 h-9 rounded-full bg-dark-brass-container text-dark-brass flex items-center justify-center shrink-0">
                <Scissors className="w-4 h-4" aria-hidden="true" />
              </span>
            </header>

            <form onSubmit={handleAddSubmit} noValidate className="flex flex-col gap-gutter-sm">
              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="custom-cut-price" className="w-full flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-dark-on-surface">
                    Valor do corte (R$)
                  </span>
                  <div className="relative flex items-center">
                    <span
                      aria-hidden="true"
                      className="absolute left-gutter-compact font-label text-label-lg text-dark-on-surface-variant"
                    >
                      R$
                    </span>
                    <input
                      id="custom-cut-price"
                      type="number"
                      inputMode="decimal"
                      step="0.01"
                      min="0"
                      value={priceInput}
                      aria-invalid={feedback?.isError ? true : undefined}
                      onChange={(e) => {
                        setPriceInput(e.target.value);
                        if (feedback?.isError) setFeedback(null);
                      }}
                      placeholder="0,00"
                      className={`w-full min-h-[48px] pl-10 pr-gutter-compact py-gutter-sm rounded bg-dark-surface border font-headline text-headline-md text-dark-on-surface tabular-nums focus:outline-none ${
                        feedback?.isError
                          ? 'border-dark-error focus:border-dark-error focus:ring-1 focus:ring-dark-error'
                          : 'border-dark-outline-variant focus:border-dark-primary focus:ring-1 focus:ring-dark-primary'
                      }`}
                    />
                  </div>
                </label>

                {/* Last 3 Custom Values (Interactive Pills) */}
                {recentPrices.length > 0 && (
                  <div
                    className="flex items-center gap-gutter-xs pt-gutter-xs flex-wrap"
                    aria-label="Últimos valores utilizados"
                  >
                    <span className="font-label text-label-sm text-dark-on-surface-variant shrink-0">
                      Recentes:
                    </span>
                    <div className="flex flex-wrap items-center gap-gutter-xs">
                      {recentPrices.slice(0, 3).map((price) => (
                        <button
                          key={price}
                          type="button"
                          onClick={() => {
                            setPriceInput(price.toFixed(2));
                            setFeedback(null);
                          }}
                          className="inline-flex items-center min-h-[32px] px-gutter-sm py-gutter-xs rounded-full bg-dark-surface border border-dark-outline-variant text-dark-primary font-label text-label-sm tabular-nums hover:border-dark-primary active:scale-[0.97] transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-primary whitespace-nowrap"
                        >
                          {formatBRL(price)}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-gutter-sm min-h-[48px] px-gutter-lg py-gutter-compact rounded bg-dark-primary text-dark-on-primary font-label text-label-lg hover:opacity-95 active:scale-[0.99] transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-primary focus-visible:ring-offset-2 focus-visible:ring-offset-dark-surface-container-low whitespace-nowrap"
              >
                <PlusCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Adicionar corte</span>
              </button>

              {feedback && (
                <p
                  role={feedback.isError ? 'alert' : 'status'}
                  className={`font-label text-label-sm text-center ${
                    feedback.isError ? 'text-dark-error' : 'text-dark-brass'
                  }`}
                >
                  {feedback.text}
                </p>
              )}
            </form>

            {/* Automated Midnight Closure Indicator */}
            <div className="flex items-center justify-center gap-gutter-xs pt-gutter-sm border-t border-dark-outline-variant text-dark-on-surface-variant">
              <Clock className="w-4 h-4 text-dark-brass shrink-0" aria-hidden="true" />
              <span className="font-label text-label-sm">
                Fechamento automático diário à meia-noite
              </span>
            </div>
          </section>
        </div>

        {/* Right column: Today's Logged Cuts + Recent Days */}
        <div className="flex flex-col gap-gutter-md lg:col-span-7">
          {/* Today's Logged Cuts List */}
          <section className="flex flex-col gap-gutter-sm" aria-label="Cortes registrados hoje">
            <div className="flex items-center justify-between px-gutter-xs gap-2">
              <h2 className="font-title text-title-md text-dark-on-surface">Cortes de hoje</h2>
              <span className="font-label text-label-sm text-dark-on-surface-variant tabular-nums">
                {todayCuts.length} {todayCuts.length === 1 ? 'registro' : 'registros'} · {formatBRL(todaySubtotal)}
              </span>
            </div>

            {todayCuts.length === 0 ? (
              <div className="bg-dark-surface-container-low border border-dark-outline-variant rounded-md px-card-pad py-8 text-center flex flex-col items-center gap-2">
                <Scissors className="w-6 h-6 text-dark-on-surface-variant" aria-hidden="true" />
                <p className="font-body text-body-md text-dark-on-surface-variant">
                  Nenhum corte registrado hoje ainda.
                </p>
              </div>
            ) : (
              <ul className="bg-dark-surface-container-low border border-dark-outline-variant rounded-md divide-y divide-dark-outline-variant">
                {todayCuts.map((cut) => (
                  <li
                    key={cut.id}
                    className="flex items-center justify-between gap-gutter-sm px-card-pad py-gutter-compact min-h-[56px]"
                  >
                    <div className="flex items-center gap-gutter-compact min-w-0">
                      <span className="w-8 h-8 rounded-full bg-dark-brass-container text-dark-brass flex items-center justify-center shrink-0">
                        <Scissors className="w-4 h-4" aria-hidden="true" />
                      </span>
                      <div className="flex flex-col min-w-0">
                        <span className="font-label text-label-lg text-dark-on-surface tabular-nums">
                          {cut.time}
                        </span>
                        <span className="font-label text-label-sm text-dark-on-surface-variant">
                          Serviço registrado
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-gutter-xs shrink-0">
                      <span className="font-title text-title-md text-dark-primary tabular-nums whitespace-nowrap">
                        {formatBRL(cut.price)}
                      </span>
                      <button
                        type="button"
                        onClick={() => openEditModal(cut)}
                        aria-label={`Editar corte das ${cut.time}`}
                        className="w-10 h-10 rounded flex items-center justify-center text-dark-on-surface-variant hover:text-dark-primary hover:bg-dark-surface transition-colors cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteCut(cut.id)}
                        aria-label={`Remover corte das ${cut.time}`}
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

          {/* Recent Days List */}
          <section className="flex flex-col gap-gutter-sm" aria-label="Dias recentes">
            <div className="flex items-center justify-between px-gutter-xs">
              <h2 className="font-title text-title-md text-dark-on-surface">Dias recentes</h2>
              <button
                type="button"
                onClick={onOpenHistory}
                className="font-label text-label-md text-dark-primary hover:underline cursor-pointer whitespace-nowrap"
              >
                Ver mês todo
              </button>
            </div>

            {recentDays.length === 0 ? (
              <div className="bg-dark-surface-container-low border border-dark-outline-variant rounded-md px-card-pad py-6 text-center">
                <p className="font-body text-body-md text-dark-on-surface-variant">
                  Sem fechamentos anteriores neste mês.
                </p>
              </div>
            ) : (
              <ul className="bg-dark-surface-container-low border border-dark-outline-variant rounded-md divide-y divide-dark-outline-variant">
                {recentDays.slice(0, 3).map((day) => (
                  <li key={day.id}>
                    <button
                      type="button"
                      onClick={onOpenHistory}
                      className="w-full text-left flex items-center justify-between px-card-pad py-gutter-compact min-h-[56px] hover:bg-dark-surface transition-colors cursor-pointer"
                    >
                      <div className="flex flex-col">
                        <span className="font-label text-label-lg text-dark-on-surface">
                          {day.label}
                        </span>
                        <span className="font-label text-label-sm text-dark-on-surface-variant tabular-nums">
                          {day.cutsCount} {day.cutsCount === 1 ? 'corte' : 'cortes'} · {formatBRL(day.avgPrice)}
                        </span>
                      </div>
                      <div className="flex items-center gap-gutter-xs shrink-0">
                        <span className="font-title text-title-md text-dark-primary tabular-nums whitespace-nowrap">
                          {formatBRL(day.subtotal)}
                        </span>
                        <Pencil className="w-4 h-4 text-dark-on-surface-variant" aria-hidden="true" />
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>

      {/* Edit Logged Cut Bottom Sheet Modal */}
      {editingCut && (
        <div
          className="fixed inset-0 z-50 bg-matte-black/75 backdrop-blur-xs flex items-end md:items-center justify-center"
          role="dialog"
          aria-modal="true"
          aria-label="Editar corte registrado"
          onClick={() => setEditingCut(null)}
        >
          <div
            className="w-full max-w-[420px] bg-dark-surface-container-low rounded-t-xl md:rounded-md border-t md:border border-dark-outline-variant p-card-pad flex flex-col gap-gutter-md"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-title text-title-md text-dark-on-surface">
                Editar corte registrado
              </h3>
              <button
                type="button"
                onClick={() => setEditingCut(null)}
                aria-label="Fechar"
                className="w-10 h-10 rounded flex items-center justify-center text-dark-on-surface-variant hover:bg-dark-surface cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-gutter-compact">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-dark-on-surface">Horário</span>
                <input
                  type="text"
                  value={modalTime}
                  onChange={(e) => setModalTime(e.target.value)}
                  placeholder="18:10"
                  className="w-full min-h-[44px] px-gutter-compact rounded bg-dark-surface border border-dark-outline-variant text-body-md text-dark-on-surface tabular-nums focus:border-dark-primary focus:ring-1 focus:ring-dark-primary focus:outline-none"
                />
              </label>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-dark-on-surface">Valor (R$)</span>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={modalPrice}
                  onChange={(e) => setModalPrice(e.target.value)}
                  className="w-full min-h-[44px] px-gutter-compact rounded bg-dark-surface border border-dark-outline-variant text-body-md text-dark-on-surface tabular-nums focus:border-dark-primary focus:ring-1 focus:ring-dark-primary focus:outline-none"
                />
              </label>
            </div>

            <div className="flex flex-col gap-gutter-sm">
              <button
                type="button"
                onClick={handleSaveEdit}
                className="w-full min-h-[48px] rounded bg-dark-primary text-dark-on-primary font-label text-label-lg hover:opacity-95 transition-opacity cursor-pointer"
              >
                Salvar alteração
              </button>
              <button
                type="button"
                onClick={handleDeleteFromModal}
                className="w-full min-h-[44px] rounded bg-dark-error-container border border-dark-error/40 text-dark-error font-label text-label-md hover:opacity-90 transition-opacity cursor-pointer"
              >
                Remover corte
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

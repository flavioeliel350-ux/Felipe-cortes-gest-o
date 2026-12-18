import { useState } from 'react';
import { CalendarDays, ChevronRight, X } from 'lucide-react';
import {
  formatBRL,
  formatNumberPtBR,
  TODAY_DATE_KEY,
  TODAY_DISPLAY_LABEL,
} from '../lib/types';

export interface HistoryRowItem {
  id: string;
  dateKey: string;
  label: string;
  cutsCount: number;
  avgPrice: number;
  revenue: number;
  isToday: boolean;
}

interface HistoryViewProps {
  rows: HistoryRowItem[];
  totalCuts: number;
  avgPerDay: number;
  grossRevenue: number;
  workingDaysCount: number;
  onUpdateDay: (dateKey: string, label: string, cutsCount: number, avgPrice: number) => void;
  onOpenToday: () => void;
}

export function HistoryView({
  rows,
  totalCuts,
  avgPerDay,
  grossRevenue,
  workingDaysCount,
  onUpdateDay,
  onOpenToday,
}: HistoryViewProps) {
  const [editingRow, setEditingRow] = useState<HistoryRowItem | null>(null);
  const [modalCuts, setModalCuts] = useState('0');

  function handleRowClick(row: HistoryRowItem) {
    if (row.isToday) {
      onOpenToday();
      return;
    }
    setEditingRow(row);
    setModalCuts(String(row.cutsCount));
  }

  function handleSave() {
    if (!editingRow) return;
    const cuts = Math.max(0, Math.min(500, parseInt(modalCuts || '0', 10) || 0));
    onUpdateDay(
      editingRow.dateKey,
      editingRow.label,
      cuts,
      editingRow.avgPrice,
    );
    setEditingRow(null);
  }

  return (
    <div className="flex flex-col gap-gutter-md lg:gap-6">
      <div className="flex items-center justify-between gap-2">
        <h1 className="font-headline text-headline-lg text-dark-on-surface">
          Histórico do mês
        </h1>
        <span className="font-label text-label-sm text-dark-on-surface-variant tabular-nums whitespace-nowrap">
          {workingDaysCount} {workingDaysCount === 1 ? 'dia útil' : 'dias úteis'}
        </span>
      </div>

      {/* Summary Strip */}
      <section
        aria-label="Resumo mensal de cortes"
        className="bg-dark-surface-container-low border border-dark-outline-variant rounded-md p-card-pad grid grid-cols-3 gap-gutter-sm"
      >
        <div className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-sm text-dark-on-surface-variant">
            Total cortes
          </span>
          <span className="font-headline text-headline-md text-dark-on-surface tabular-nums">
            {totalCuts}
          </span>
        </div>
        <div className="flex flex-col gap-gutter-xs border-l border-dark-outline-variant pl-gutter-sm">
          <span className="font-label text-label-sm text-dark-on-surface-variant">
            Média/dia
          </span>
          <span className="font-headline text-headline-md text-dark-on-surface tabular-nums">
            {formatNumberPtBR(avgPerDay, 1)}
          </span>
        </div>
        <div className="flex flex-col gap-gutter-xs border-l border-dark-outline-variant pl-gutter-sm min-w-0">
          <span className="font-label text-label-sm text-dark-on-surface-variant">
            Receita bruta
          </span>
          <span className="font-label text-label-lg text-dark-primary tabular-nums whitespace-nowrap truncate">
            {formatBRL(grossRevenue)}
          </span>
        </div>
      </section>

      {/* Day-by-Day Ledger */}
      <section className="flex flex-col gap-gutter-sm" aria-label="Lançamentos por dia">
        <div className="flex items-center justify-between px-gutter-xs">
          <h2 className="font-title text-title-md text-dark-on-surface">
            Lançamentos diários
          </h2>
          <span className="font-label text-label-sm text-dark-on-surface-variant">
            Toque para editar
          </span>
        </div>

        {rows.length === 0 ? (
          <div className="bg-dark-surface-container-low border border-dark-outline-variant rounded-md px-card-pad py-10 text-center flex flex-col items-center gap-2">
            <CalendarDays className="w-6 h-6 text-dark-on-surface-variant" aria-hidden="true" />
            <p className="font-body text-body-md text-dark-on-surface-variant">
              Nenhum corte registrado neste mês.
            </p>
            <span className="font-label text-label-sm text-dark-on-surface-variant">
              Registre serviços na aba Hoje para acompanhar o histórico diário.
            </span>
          </div>
        ) : (
          <ul className="bg-dark-surface-container-low border border-dark-outline-variant rounded-md divide-y divide-dark-outline-variant">
            {rows.map((row) => (
              <li key={row.id}>
                <button
                  type="button"
                  onClick={() => handleRowClick(row)}
                  className="w-full text-left flex items-center justify-between px-card-pad py-gutter-compact min-h-[60px] hover:bg-dark-surface transition-colors cursor-pointer"
                >
                  <div className="flex flex-col gap-gutter-xs min-w-0">
                    <div className="flex items-center gap-gutter-xs">
                      <span className="font-label text-label-lg text-dark-on-surface">
                        {row.isToday && row.dateKey === TODAY_DATE_KEY
                          ? TODAY_DISPLAY_LABEL
                          : row.label}
                      </span>
                      {row.isToday && (
                        <span className="font-label text-label-sm text-dark-primary">
                          · Hoje
                        </span>
                      )}
                    </div>
                    <span className="font-label text-label-sm text-dark-on-surface-variant tabular-nums">
                      {row.cutsCount} {row.cutsCount === 1 ? 'corte' : 'cortes'} · {formatBRL(row.avgPrice)}/corte
                    </span>
                  </div>
                  <div className="flex items-center gap-gutter-xs shrink-0">
                    <span className="font-title text-title-md text-dark-primary tabular-nums whitespace-nowrap">
                      {formatBRL(row.revenue)}
                    </span>
                    <ChevronRight className="w-4 h-4 text-dark-on-surface-variant" aria-hidden="true" />
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Edit Day Bottom Sheet Modal */}
      {editingRow && (
        <div
          className="fixed inset-0 z-50 bg-matte-black/75 backdrop-blur-xs flex items-end md:items-center justify-center"
          role="dialog"
          aria-modal="true"
          aria-label="Editar dia"
          onClick={() => setEditingRow(null)}
        >
          <div
            className="w-full max-w-[420px] bg-dark-surface-container-low rounded-t-xl md:rounded-md border-t md:border border-dark-outline-variant p-card-pad flex flex-col gap-gutter-md"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-title text-title-md text-dark-on-surface">
                Editar · {editingRow.label}
              </h3>
              <button
                type="button"
                onClick={() => setEditingRow(null)}
                aria-label="Fechar"
                className="w-10 h-10 rounded flex items-center justify-center text-dark-on-surface-variant hover:bg-dark-surface cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-dark-on-surface">
                Cortes realizados
              </span>
              <input
                type="number"
                min="0"
                max="500"
                value={modalCuts}
                onChange={(e) => setModalCuts(e.target.value)}
                className="w-full min-h-[48px] px-gutter-compact rounded bg-dark-surface border border-dark-outline-variant font-headline text-headline-md text-dark-on-surface tabular-nums focus:border-dark-primary focus:ring-1 focus:ring-dark-primary focus:outline-none"
              />
            </label>

            <button
              type="button"
              onClick={handleSave}
              className="w-full min-h-[48px] rounded bg-dark-primary text-dark-on-primary font-label text-label-lg hover:opacity-95 transition-opacity cursor-pointer"
            >
              Atualizar registro
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

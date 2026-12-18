import { Check, X } from 'lucide-react';
import type { MonthOption } from '../lib/types';

interface MonthPickerSheetProps {
  open: boolean;
  months: MonthOption[];
  selectedMonthKey: string;
  onSelect: (monthKey: string) => void;
  onClose: () => void;
}

export function MonthPickerSheet({
  open,
  months,
  selectedMonthKey,
  onSelect,
  onClose,
}: MonthPickerSheetProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-matte-black/75 backdrop-blur-xs flex items-end md:items-center justify-center"
      role="dialog"
      aria-modal="true"
      aria-label="Selecionar mês"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[420px] bg-dark-surface-container-low rounded-t-xl md:rounded-md border-t md:border border-dark-outline-variant p-card-pad flex flex-col gap-gutter-compact"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h3 className="font-title text-title-md text-dark-on-surface">Selecionar período</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="w-10 h-10 rounded flex items-center justify-center text-dark-on-surface-variant hover:text-dark-on-surface hover:bg-dark-surface transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <ul className="divide-y divide-dark-outline-variant border border-dark-outline-variant rounded-md overflow-hidden bg-dark-surface">
          {months.map((month) => {
            const isActive = month.key === selectedMonthKey;
            return (
              <li key={month.key}>
                <button
                  type="button"
                  onClick={() => {
                    onSelect(month.key);
                    onClose();
                  }}
                  className={`w-full min-h-[48px] px-card-pad py-gutter-compact flex items-center justify-between text-left transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-dark-primary-container/60 text-dark-primary'
                      : 'text-dark-on-surface hover:bg-dark-surface-container-high'
                  }`}
                >
                  <span className="font-label text-label-lg">{month.label}</span>
                  {isActive && <Check className="w-4 h-4 text-dark-primary" aria-hidden="true" />}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

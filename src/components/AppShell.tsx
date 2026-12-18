import React from 'react';
import {
  CalendarDays,
  ChevronDown,
  ReceiptText,
  Scissors,
  SlidersHorizontal,
} from 'lucide-react';
import { APP_LOGO_URL, type AppTab } from '../lib/types';

interface AppShellProps {
  shopName: string;
  monthLabel: string;
  activeTab: AppTab;
  hideHeader?: boolean;
  onSelectTab: (tab: AppTab) => void;
  onOpenMonthPicker: () => void;
  children: React.ReactNode;
}

const NAV_ITEMS: { id: AppTab; label: string; Icon: typeof Scissors }[] = [
  { id: 'today', label: 'Hoje', Icon: Scissors },
  { id: 'history', label: 'Histórico', Icon: CalendarDays },
  { id: 'expenses', label: 'Despesas', Icon: ReceiptText },
  { id: 'settings', label: 'Ajustes', Icon: SlidersHorizontal },
];

function BrandLogo() {
  return (
    <div className="h-9 w-[44px] rounded-sm overflow-hidden bg-[#0E0E10] border border-dark-outline-variant/60 shrink-0 flex items-center justify-center">
      <img
        src={APP_LOGO_URL}
        alt="LF Barbearia logo"
        className="w-full h-full object-cover object-center"
      />
    </div>
  );
}

export function AppShell({
  shopName,
  monthLabel,
  activeTab,
  hideHeader = false,
  onSelectTab,
  onOpenMonthPicker,
  children,
}: AppShellProps) {
  return (
    <div className="min-h-screen bg-dark-surface text-dark-on-surface flex flex-col md:flex-row">
      {/* Desktop Sidebar Rail */}
      <aside
        aria-label="Navegação principal"
        className="hidden md:flex md:w-64 lg:w-72 md:shrink-0 md:flex-col md:sticky md:top-0 md:h-screen bg-dark-surface-container-low border-r border-dark-outline-variant p-6 justify-between"
      >
        <div className="flex flex-col gap-8">
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <BrandLogo />
              <span className="font-headline text-title-md text-dark-on-surface tracking-tight truncate">
                {shopName}
              </span>
            </div>
            <button
              type="button"
              onClick={onOpenMonthPicker}
              className="w-full inline-flex items-center justify-between gap-2 px-3 min-h-[40px] rounded-full bg-dark-surface border border-dark-outline-variant text-dark-on-surface font-label text-label-sm hover:bg-dark-surface-container-high transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>{monthLabel}</span>
              <ChevronDown className="w-4 h-4 text-dark-on-surface-variant shrink-0" aria-hidden="true" />
            </button>
          </div>

          <nav aria-label="Seções do aplicativo">
            <ul className="flex flex-col gap-1">
              {NAV_ITEMS.map(({ id, label, Icon }) => {
                const isActive = activeTab === id;
                return (
                  <li key={id}>
                    <button
                      type="button"
                      onClick={() => onSelectTab(id)}
                      aria-current={isActive ? 'page' : undefined}
                      className={`w-full min-h-[44px] px-3 rounded-md flex items-center gap-3 font-label text-label-lg transition-colors cursor-pointer whitespace-nowrap ${
                        isActive
                          ? 'bg-dark-primary-container text-dark-primary'
                          : 'text-dark-on-surface-variant hover:text-dark-on-surface hover:bg-dark-surface'
                      }`}
                    >
                      <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
                      <span>{label}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>

        <p className="font-label text-label-sm text-dark-on-surface-variant">
          NavalhaCaixa
        </p>
      </aside>

      {/* Mobile + Main Content Column */}
      <div className="flex-1 flex flex-col min-w-0 max-w-[430px] w-full mx-auto md:max-w-none md:mx-0 border-x border-dark-outline-variant md:border-x-0">
        {/* Mobile Top App Bar (Shared Shell) */}
        {!hideHeader && (
          <header className="md:hidden sticky top-0 z-20 bg-dark-surface border-b border-dark-outline-variant px-page-margin py-gutter-compact flex flex-col gap-gutter-sm">
            <div className="flex items-center gap-gutter-compact min-w-0">
              <BrandLogo />
              <span className="font-headline text-headline-md text-dark-on-surface tracking-tight truncate min-w-0">
                {shopName}
              </span>
            </div>
            <div className="flex items-center justify-between gap-gutter-xs">
              <button
                type="button"
                onClick={onOpenMonthPicker}
                className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs min-h-[34px] rounded-full bg-dark-surface-container-low border border-dark-outline-variant text-dark-on-surface font-label text-label-sm hover:bg-dark-surface-container-high transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>{monthLabel}</span>
                <ChevronDown className="w-3.5 h-3.5 text-dark-on-surface-variant" aria-hidden="true" />
              </button>
            </div>
          </header>
        )}

        {/* Screen Content */}
        <main className="flex-1 px-page-margin py-gutter-md pb-24 md:pb-10 md:px-8 md:py-8 lg:px-10 lg:py-8 w-full md:max-w-5xl md:mx-auto">
          {children}
        </main>

        {/* Mobile Bottom Tab Bar (Shared Shell) */}
        <nav
          aria-label="Navegação principal"
          className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-dark-surface-container-low border-t border-dark-outline-variant px-gutter-sm py-gutter-xs max-w-[430px] mx-auto"
        >
          <ul className="grid grid-cols-4 items-center">
            {NAV_ITEMS.map(({ id, label, Icon }) => {
              const isActive = activeTab === id;
              return (
                <li key={id}>
                  <button
                    type="button"
                    onClick={() => onSelectTab(id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`w-full flex flex-col items-center justify-center gap-gutter-xs min-h-[48px] transition-colors cursor-pointer ${
                      isActive
                        ? 'text-dark-primary'
                        : 'text-dark-on-surface-variant hover:text-dark-on-surface'
                    }`}
                  >
                    <Icon
                      className={`w-5 h-5 ${isActive ? 'stroke-[2.5]' : 'stroke-[1.75]'}`}
                      aria-hidden="true"
                    />
                    <span className="font-label text-label-sm whitespace-nowrap">{label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </div>
  );
}

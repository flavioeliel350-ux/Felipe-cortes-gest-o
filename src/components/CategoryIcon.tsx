import { Armchair, Coffee, Megaphone, ReceiptText, Scissors, Zap } from 'lucide-react';
import type { ExpenseCategory } from '../lib/types';

export function CategoryIcon({
  category,
  className = 'w-4 h-4',
}: {
  category: ExpenseCategory;
  className?: string;
}) {
  switch (category) {
    case 'Aluguel/Cadeira':
      return <Armchair className={className} aria-hidden="true" />;
    case 'Produtos/Lâminas':
      return <Scissors className={className} aria-hidden="true" />;
    case 'Energia/Internet':
      return <Zap className={className} aria-hidden="true" />;
    case 'Marketing':
      return <Megaphone className={className} aria-hidden="true" />;
    case 'Outros':
      return <Coffee className={className} aria-hidden="true" />;
    default:
      return <ReceiptText className={className} aria-hidden="true" />;
  }
}

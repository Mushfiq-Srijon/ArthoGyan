import { Banknote, Bus, GraduationCap, HeartPulse, House, PiggyBank, Shapes, ShoppingBasket, Users, Zap, type LucideIcon } from 'lucide-react';
import type { ExpenseCategory } from '@/types/domain';
import { CATEGORIES } from '@/lib/categories';
import { cn } from '@/lib/cn';

export const CATEGORY_ICONS: Record<ExpenseCategory, LucideIcon> = {
  housing: House,
  groceries: ShoppingBasket,
  utilities: Zap,
  education: GraduationCap,
  healthcare: HeartPulse,
  transport: Bus,
  debt: Banknote,
  family: Users,
  savings: PiggyBank,
  other: Shapes,
};

export function CategoryIcon({ category, className, size = 'md' }: { category: ExpenseCategory; className?: string; size?: 'sm' | 'md' }) {
  const Icon = CATEGORY_ICONS[category];
  const color = CATEGORIES[category].color;
  return (
    <span
      className={cn('grid shrink-0 place-items-center rounded-[11px]', size === 'sm' ? 'size-8' : 'size-10', className)}
      style={{ background: `color-mix(in srgb, ${color} 14%, transparent)`, color }}
      aria-hidden
    >
      <Icon className={size === 'sm' ? 'size-4' : 'size-[18px]'} />
    </span>
  );
}

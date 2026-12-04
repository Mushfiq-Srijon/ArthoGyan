import type { ExpenseCategory } from '@/types/domain';

export type CategoryKind = 'essential' | 'flexible' | 'savings';

export interface CategoryMeta {
  id: ExpenseCategory;
  label: string;
  kind: CategoryKind;
  /** Chart colour chosen to read well on both light and dark surfaces. */
  color: string;
}

export const CATEGORIES: Record<ExpenseCategory, CategoryMeta> = {
  housing: { id: 'housing', label: 'Housing', kind: 'essential', color: '#4263eb' },
  groceries: { id: 'groceries', label: 'Groceries', kind: 'essential', color: '#0ea5a0' },
  utilities: { id: 'utilities', label: 'Utilities', kind: 'essential', color: '#e8a317' },
  education: { id: 'education', label: 'Education', kind: 'essential', color: '#8b5cf6' },
  healthcare: { id: 'healthcare', label: 'Healthcare', kind: 'essential', color: '#e5484d' },
  transport: { id: 'transport', label: 'Transport', kind: 'essential', color: '#0ea5e9' },
  debt: { id: 'debt', label: 'Debt / Loans', kind: 'essential', color: '#64748b' },
  family: { id: 'family', label: 'Family support', kind: 'flexible', color: '#ea7a35' },
  savings: { id: 'savings', label: 'Savings', kind: 'savings', color: '#22a55b' },
  other: { id: 'other', label: 'Other', kind: 'flexible', color: '#a78bfa' },
};

export const CATEGORY_LIST = Object.values(CATEGORIES);

export function categoryLabel(c: ExpenseCategory) {
  return CATEGORIES[c].label;
}

export function categoryKind(c: ExpenseCategory): CategoryKind {
  return CATEGORIES[c].kind;
}

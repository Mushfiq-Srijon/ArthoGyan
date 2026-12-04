import type { CurrencyCode } from '@/types/domain';
import type { BudgetAllocation, BudgetSummary } from '@/lib/finance/budget';
import { minorToInput, parseMajorToMinor } from '@/lib/money';
import { CATEGORY_LIST, type CategoryKind } from '@/lib/categories';

export type AllocationKey = keyof BudgetAllocation;
export type AllocationDraft = Record<AllocationKey, string>;

export const ZERO_PLAN: BudgetAllocation = { plannedIncome: 0, essentialBudget: 0, flexibleBudget: 0, plannedSavings: 0 };

export function toDraft(a: BudgetAllocation, currency: CurrencyCode): AllocationDraft {
  return {
    plannedIncome: minorToInput(a.plannedIncome, currency),
    essentialBudget: minorToInput(a.essentialBudget, currency),
    flexibleBudget: minorToInput(a.flexibleBudget, currency),
    plannedSavings: minorToInput(a.plannedSavings, currency),
  };
}

/** Parses a draft. Invalid fields are reported separately and treated as 0 for live totals. */
export function parseDraft(d: AllocationDraft, currency: CurrencyCode): { plan: BudgetAllocation; valid: boolean } {
  let valid = true;
  const read = (v: string) => {
    const n = v.trim() ? parseMajorToMinor(v, currency) : null;
    if (n === null) valid = false;
    return n ?? 0;
  };
  const plan = {
    plannedIncome: read(d.plannedIncome),
    essentialBudget: read(d.essentialBudget),
    flexibleBudget: read(d.flexibleBudget),
    plannedSavings: read(d.plannedSavings),
  };
  return { plan, valid };
}

export function sameAllocation(a: BudgetAllocation, b: BudgetAllocation) {
  return (
    a.plannedIncome === b.plannedIncome &&
    a.essentialBudget === b.essentialBudget &&
    a.flexibleBudget === b.flexibleBudget &&
    a.plannedSavings === b.plannedSavings
  );
}

/** A starting plan built from what is already recorded for the month (received + expected, paid + unpaid). */
export function planFromRecords(s: BudgetSummary): BudgetAllocation {
  return {
    plannedIncome: s.projectedIncome,
    essentialBudget: s.essentialSpent + s.essentialCommitted,
    flexibleBudget: s.flexibleSpent + s.flexibleCommitted,
    plannedSavings: s.savingsSetAside + s.savingsCommitted,
  };
}

export interface KindMeta {
  key: Exclude<AllocationKey, 'plannedIncome'>;
  kind: CategoryKind;
  label: string;
  color: string;
  categories: string;
}

const categoriesOf = (kind: CategoryKind) =>
  CATEGORY_LIST.filter((c) => c.kind === kind)
    .map((c) => c.label)
    .join(', ');

export const ALLOCATION_KINDS: KindMeta[] = [
  { key: 'essentialBudget', kind: 'essential', label: 'Essential expenses', color: 'var(--chart-expense)', categories: categoriesOf('essential') },
  { key: 'flexibleBudget', kind: 'flexible', label: 'Flexible spending', color: 'var(--chart-scenario)', categories: categoriesOf('flexible') },
  { key: 'plannedSavings', kind: 'savings', label: 'Savings', color: 'var(--chart-income)', categories: 'Deposits recorded under the Savings category' },
];

export function actualsFor(kind: CategoryKind, s: BudgetSummary) {
  if (kind === 'essential') return { spent: s.essentialSpent, committed: s.essentialCommitted };
  if (kind === 'flexible') return { spent: s.flexibleSpent, committed: s.flexibleCommitted };
  return { spent: s.savingsSetAside, committed: s.savingsCommitted };
}

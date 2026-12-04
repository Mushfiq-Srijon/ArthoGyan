import type { MonthKey } from '@/types/domain';

export const qk = {
  household: ['household'] as const,
  settings: ['settings'] as const,
  dashboard: (period: MonthKey) => ['dashboard', period] as const,
  remittances: ['remittances'] as const,
  expenses: ['expenses'] as const,
  budget: (period: MonthKey) => ['budget', period] as const,
  goals: ['goals'] as const,
  scenarios: ['scenarios'] as const,
  conversations: ['conversations'] as const,
  reports: (months: MonthKey[]) => ['reports', months.join(',')] as const,
};

/** Query roots that depend on household records; invalidated after any record change. */
export const RECORD_DEPENDENT_ROOTS = ['dashboard', 'remittances', 'expenses', 'budget', 'goals', 'reports', 'household'];

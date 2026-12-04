import type { Budget, CurrencyCode, Expense, MonthKey, Remittance } from '@/types/domain';
import { expectedIncome, monthRangeOf, paidExpenses, receivedIncome, unpaidObligations } from './ledger';

export interface BudgetAllocation {
  plannedIncome: number;
  essentialBudget: number;
  flexibleBudget: number;
  plannedSavings: number;
}

export interface BudgetSummary {
  period: MonthKey;
  currency: CurrencyCode;
  /** Planned (user-entered) */
  plan: BudgetAllocation;
  allocated: number;
  /** Planned income − allocations. Negative means over-allocated. */
  remainder: number;
  overAllocatedBy: number;
  /** Actual (recorded) */
  receivedIncome: number;
  essentialSpent: number;
  flexibleSpent: number;
  savingsSetAside: number;
  /** Projected (pending items still in this month) */
  expectedIncome: number;
  essentialCommitted: number;
  flexibleCommitted: number;
  savingsCommitted: number;
  projectedIncome: number;
  projectedOutflows: number;
  projectedRemainder: number;
}

export function allocationOf(b: Pick<Budget, keyof BudgetAllocation>): BudgetAllocation {
  return {
    plannedIncome: b.plannedIncome,
    essentialBudget: b.essentialBudget,
    flexibleBudget: b.flexibleBudget,
    plannedSavings: b.plannedSavings,
  };
}

export function summarizeBudget(
  period: MonthKey,
  currency: CurrencyCode,
  plan: BudgetAllocation,
  remittances: Remittance[],
  expenses: Expense[],
): BudgetSummary {
  const range = monthRangeOf(period);
  const allocated = plan.essentialBudget + plan.flexibleBudget + plan.plannedSavings;
  const remainder = plan.plannedIncome - allocated;

  const received = receivedIncome(remittances, range, currency).amountMinor;
  const expected = expectedIncome(remittances, range, currency).amountMinor;
  const essentialSpent = paidExpenses(expenses, range, currency, 'essential').amountMinor;
  const flexibleSpent = paidExpenses(expenses, range, currency, 'flexible').amountMinor;
  const savingsSetAside = paidExpenses(expenses, range, currency, 'savings').amountMinor;
  const essentialCommitted = unpaidObligations(expenses, range, currency, 'essential').amountMinor;
  const flexibleCommitted = unpaidObligations(expenses, range, currency, 'flexible').amountMinor;
  const savingsCommitted = unpaidObligations(expenses, range, currency, 'savings').amountMinor;

  const projectedIncome = received + expected;
  const projectedOutflows =
    essentialSpent + flexibleSpent + savingsSetAside + essentialCommitted + flexibleCommitted + savingsCommitted;

  return {
    period,
    currency,
    plan,
    allocated,
    remainder,
    overAllocatedBy: Math.max(0, -remainder),
    receivedIncome: received,
    essentialSpent,
    flexibleSpent,
    savingsSetAside,
    expectedIncome: expected,
    essentialCommitted,
    flexibleCommitted,
    savingsCommitted,
    projectedIncome,
    projectedOutflows,
    projectedRemainder: projectedIncome - projectedOutflows,
  };
}

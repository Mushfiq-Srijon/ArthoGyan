import type {
  CurrencyCode,
  Expense,
  ExpenseCategory,
  ISODate,
  Money,
  MonthKey,
  ObligationState,
  Remittance,
} from '@/types/domain';
import { addDays, daysBetween, isWithin, monthEnd, monthKey, monthStart } from '@/lib/dates';
import { categoryKind, type CategoryKind } from '@/lib/categories';

/**
 * Deterministic household ledger calculations (blueprint §10).
 * Pure functions: same inputs always produce the same outputs.
 */

export interface DateRange {
  start: ISODate;
  end: ISODate;
}

export function monthRangeOf(key: MonthKey): DateRange {
  return { start: monthStart(key), end: monthEnd(key) };
}

/** A transfer counts as cash only once it is received, with a received amount and date. */
export function isReceivedCash(r: Remittance, currency: CurrencyCode): boolean {
  return r.status === 'received' && r.received !== null && r.receivedDate !== null && r.received.currency === currency;
}

export function isPending(r: Remittance): boolean {
  return r.status === 'expected' || r.status === 'delayed';
}

/** Actual income: received transfers whose received date falls in the range. */
export function receivedIncome(remittances: Remittance[], range: DateRange, currency: CurrencyCode): Money {
  let total = 0;
  for (const r of remittances) {
    if (isReceivedCash(r, currency) && isWithin(r.receivedDate!, range.start, range.end)) total += r.received!.amountMinor;
  }
  return { amountMinor: total, currency };
}

/** Expected income: pending transfers expected in the range, kept separate from received income. */
export function expectedIncome(remittances: Remittance[], range: DateRange, currency: CurrencyCode): Money {
  let total = 0;
  for (const r of remittances) {
    if (isPending(r) && r.received?.currency === currency && isWithin(r.expectedDate, range.start, range.end)) {
      total += r.received.amountMinor;
    }
  }
  return { amountMinor: total, currency };
}

export function isPaid(e: Expense): boolean {
  return e.status === 'paid' && e.paidDate !== null;
}

/** Actual expenses: paid expenses whose paid date falls in the range. */
export function paidExpenses(expenses: Expense[], range: DateRange, currency: CurrencyCode, kind?: CategoryKind): Money {
  let total = 0;
  for (const e of expenses) {
    if (!isPaid(e) || e.amount.currency !== currency) continue;
    if (kind && categoryKind(e.category) !== kind) continue;
    if (isWithin(e.paidDate!, range.start, range.end)) total += e.amount.amountMinor;
  }
  return { amountMinor: total, currency };
}

/** Unpaid obligations due in the range (planned outflows). */
export function unpaidObligations(expenses: Expense[], range: DateRange, currency: CurrencyCode, kind?: CategoryKind): Money {
  let total = 0;
  for (const e of expenses) {
    if (isPaid(e) || e.amount.currency !== currency) continue;
    if (kind && categoryKind(e.category) !== kind) continue;
    if (isWithin(e.dueDate, range.start, range.end)) total += e.amount.amountMinor;
  }
  return { amountMinor: total, currency };
}

/**
 * Available household balance as of a date:
 * opening balance + received transfers − paid expenses (all in the base currency).
 * Expected or delayed transfers are never counted as available cash.
 */
export function availableBalance(
  opening: Money,
  openingDate: ISODate,
  remittances: Remittance[],
  expenses: Expense[],
  asOf: ISODate,
): Money {
  const range = { start: openingDate, end: asOf };
  const income = receivedIncome(remittances, range, opening.currency);
  const spent = paidExpenses(expenses, range, opening.currency);
  return { amountMinor: opening.amountMinor + income.amountMinor - spent.amountMinor, currency: opening.currency };
}

export function obligationState(e: Expense, today: ISODate, soonDays = 7): ObligationState {
  if (isPaid(e)) return 'paid';
  const diff = daysBetween(today, e.dueDate);
  if (diff < 0) return 'overdue';
  if (diff <= soonDays) return 'due-soon';
  return 'upcoming';
}

/** Unpaid obligations that are overdue or due within the horizon, earliest first. */
export function upcomingObligations(expenses: Expense[], today: ISODate, horizonDays: number): Expense[] {
  const end = addDays(today, horizonDays);
  return expenses
    .filter((e) => !isPaid(e) && e.dueDate <= end)
    .sort((a, b) => (a.dueDate < b.dueDate ? -1 : a.dueDate > b.dueDate ? 1 : 0));
}

export interface MonthlyCashflowPoint {
  month: MonthKey;
  income: number;
  expenses: number;
  net: number;
}

export function monthlyCashflow(
  remittances: Remittance[],
  expenses: Expense[],
  months: MonthKey[],
  currency: CurrencyCode,
): MonthlyCashflowPoint[] {
  return months.map((m) => {
    const range = monthRangeOf(m);
    const income = receivedIncome(remittances, range, currency).amountMinor;
    const spent = paidExpenses(expenses, range, currency).amountMinor;
    return { month: m, income, expenses: spent, net: income - spent };
  });
}

export interface CategoryTotal {
  category: ExpenseCategory;
  amountMinor: number;
  count: number;
}

/** Category totals for expenses whose effective date (paid date, else due date) is in range. */
export function categoryTotals(
  expenses: Expense[],
  range: DateRange,
  currency: CurrencyCode,
  options: { paidOnly?: boolean } = {},
): CategoryTotal[] {
  const map = new Map<ExpenseCategory, CategoryTotal>();
  for (const e of expenses) {
    if (e.amount.currency !== currency) continue;
    if (options.paidOnly && !isPaid(e)) continue;
    const date = isPaid(e) ? e.paidDate! : e.dueDate;
    if (!isWithin(date, range.start, range.end)) continue;
    const t = map.get(e.category) ?? { category: e.category, amountMinor: 0, count: 0 };
    t.amountMinor += e.amount.amountMinor;
    t.count += 1;
    map.set(e.category, t);
  }
  return [...map.values()].sort((a, b) => b.amountMinor - a.amountMinor);
}

/** Effective month an expense belongs to (paid date when paid, otherwise due date). */
export function expenseMonth(e: Expense): MonthKey {
  return monthKey(isPaid(e) ? e.paidDate! : e.dueDate);
}

/** Monthly cost of recurring commitments, normalised to a month. */
export function recurringMonthlyCommitment(expenses: Expense[], currency: CurrencyCode, month: MonthKey): Money {
  const range = monthRangeOf(month);
  let total = 0;
  for (const e of expenses) {
    if (!e.isRecurring || e.amount.currency !== currency) continue;
    if (!isWithin(e.dueDate, range.start, range.end)) continue;
    total += e.amount.amountMinor;
  }
  return { amountMinor: total, currency };
}

export function remittanceFees(remittances: Remittance[], range: DateRange): Map<CurrencyCode, number> {
  const fees = new Map<CurrencyCode, number>();
  for (const r of remittances) {
    if (r.status !== 'received' || !r.fee || !r.receivedDate) continue;
    if (!isWithin(r.receivedDate, range.start, range.end)) continue;
    fees.set(r.fee.currency, (fees.get(r.fee.currency) ?? 0) + r.fee.amountMinor);
  }
  return fees;
}

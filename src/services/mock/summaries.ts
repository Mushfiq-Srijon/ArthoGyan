import type { DashboardService, ReportService, SettingsService } from '../contracts';
import type { ActivityItem, DashboardSummary, ReportSummary } from '@/types/api';
import type { CurrencyCode, Money } from '@/types/domain';
import { getDataset, latency, mutate, resetDataset } from './store';
import { monthKey, monthRange, todayISO } from '@/lib/dates';
import {
  availableBalance,
  categoryTotals,
  expectedIncome,
  isPaid,
  isPending,
  monthRangeOf,
  monthlyCashflow,
  paidExpenses,
  receivedIncome,
  unpaidObligations,
  upcomingObligations,
} from '@/lib/finance/ledger';
import { categoryLabel } from '@/lib/categories';
import { countryInfo } from '@/lib/currencies';

const clone = <T>(v: T): T => structuredClone(v);

export const mockDashboardService: DashboardService = {
  async getSummary(period) {
    await latency(320);
    const d = getDataset();
    const today = todayISO();
    const currency = d.household.baseCurrency;
    const range = monthRangeOf(period);
    const budget = d.budgets.find((b) => b.period === period);

    const recent: ActivityItem[] = [
      ...d.remittances
        .filter((r) => r.status === 'received' && r.receivedDate)
        .map<ActivityItem>((r) => ({
          id: `a-${r.id}`,
          kind: 'remittance',
          date: r.receivedDate!,
          title: `Transfer from ${r.senderLabel}`,
          subtitle: countryInfo(r.sendingCountry)?.name ?? r.sendingCountry,
          amount: r.received!,
          direction: 'in',
          status: 'Received',
          refId: r.id,
        })),
      ...d.expenses
        .filter((e) => isPaid(e))
        .map<ActivityItem>((e) => ({
          id: `a-${e.id}`,
          kind: 'expense',
          date: e.paidDate!,
          title: e.title,
          subtitle: categoryLabel(e.category),
          amount: e.amount,
          direction: 'out',
          status: 'Paid',
          refId: e.id,
        })),
    ]
      .filter((a) => a.date <= today)
      .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))
      .slice(0, 7);

    const summary: DashboardSummary = {
      asOf: today,
      period,
      currency,
      availableBalance: availableBalance(d.openingBalance, d.openingBalanceDate, d.remittances, d.expenses, today),
      incomeReceived: receivedIncome(d.remittances, range, currency),
      incomeExpected: expectedIncome(d.remittances, range, currency),
      expensesPaid: paidExpenses(d.expenses, range, currency),
      obligationsUnpaid: unpaidObligations(d.expenses, range, currency),
      plannedSavings: budget ? { amountMinor: budget.plannedSavings, currency } : null,
      savingsSetAside: paidExpenses(d.expenses, range, currency, 'savings'),
      cashflow: monthlyCashflow(d.remittances, d.expenses, monthRange(monthKey(today), 12), currency),
      upcoming: upcomingObligations(d.expenses, today, 21).slice(0, 8),
      pendingTransfers: d.remittances.filter(isPending).sort((a, b) => (a.expectedDate < b.expectedDate ? -1 : 1)),
      recent,
    };
    return clone(summary);
  },
};

export const mockReportService: ReportService = {
  async getSummary(months) {
    await latency(380);
    const d = getDataset();
    const currency = d.household.baseCurrency;
    const range = { start: monthRangeOf(months[0]).start, end: monthRangeOf(months[months.length - 1]).end };
    const monthly = monthlyCashflow(d.remittances, d.expenses, months, currency);
    const income = receivedIncome(d.remittances, range, currency);
    const expenses = paidExpenses(d.expenses, range, currency);

    const senderMap = new Map<string, ReportSummary['senders'][number]>();
    const inRange = d.remittances.filter((r) => {
      const date = r.receivedDate ?? r.expectedDate;
      return date >= range.start && date <= range.end;
    });
    for (const r of inRange) {
      if (r.status !== 'received' || !r.received) continue;
      const key = `${r.senderLabel}|${r.sendingCountry}`;
      const entry = senderMap.get(key) ?? { label: r.senderLabel, country: r.sendingCountry, count: 0, received: { amountMinor: 0, currency }, fees: [] as Money[] };
      entry.count += 1;
      entry.received = { amountMinor: entry.received.amountMinor + r.received.amountMinor, currency };
      if (r.fee) {
        const existing = entry.fees.find((f) => f.currency === r.fee!.currency);
        if (existing) existing.amountMinor += r.fee.amountMinor;
        else entry.fees.push({ ...r.fee });
      }
      senderMap.set(key, entry);
    }

    const summary: ReportSummary = {
      generatedAt: new Date().toISOString(),
      currency,
      months,
      monthly,
      totals: {
        income,
        expenses,
        net: { amountMinor: income.amountMinor - expenses.amountMinor, currency },
        expected: expectedIncome(d.remittances, range, currency),
      },
      categories: categoryTotals(d.expenses, range, currency, { paidOnly: true }),
      senders: [...senderMap.values()].sort((a, b) => b.received.amountMinor - a.received.amountMinor),
      remittances: inRange.sort((a, b) => ((a.receivedDate ?? a.expectedDate) < (b.receivedDate ?? b.expectedDate) ? 1 : -1)),
      goals: d.goals,
    };
    return clone(summary);
  },
};

export const mockSettingsService: SettingsService = {
  async get() {
    await latency(80);
    return clone(getDataset().settings);
  },
  async update(patch) {
    await latency(150);
    return clone(mutate((d) => Object.assign(d.settings, clone(patch))));
  },
  async resetDemo() {
    await latency(500);
    resetDataset();
  },
  async exportData() {
    await latency(250);
    return clone(getDataset());
  },
};

export function baseCurrency(): CurrencyCode {
  return getDataset().household.baseCurrency;
}

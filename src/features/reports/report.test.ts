import { describe, expect, it } from 'vitest';
import { generateSeed } from '@/data/seed';
import { getDataset, resetDataset } from '@/services/mock/store';
import { mockReportService } from '@/services/mock/summaries';
import { monthRange } from '@/lib/dates';
import { availableBalance } from '@/lib/finance/ledger';
import { toCsv } from '@/lib/download';
import { buildAssistantFacts } from '@/features/assistant/facts';
import { narrate, reportCsv } from './report';

const TODAY = '2026-12-05';

describe('csv helper', () => {
  it('quotes separators and neutralises formula injection', () => {
    const csv = toCsv([['a,b', 'say "hi"', '=SUM(A1)', -1500, null]]);
    expect(csv).toBe(`"a,b","say ""hi""",'=SUM(A1),-1500,`);
  });
});

describe('report summary and export', () => {
  it('reconciles income, expenses and net, and exports every section', async () => {
    // localStorage is unavailable in the node test environment, so the store falls back to memory.
    resetDataset();
    const months = monthRange(TODAY.slice(0, 7), 6);
    const r = await mockReportService.getSummary(months);
    const monthlyIncome = r.monthly.reduce((s, m) => s + m.income, 0);
    const monthlyExpenses = r.monthly.reduce((s, m) => s + m.expenses, 0);
    expect(r.totals.income.amountMinor).toBe(monthlyIncome);
    expect(r.totals.expenses.amountMinor).toBe(monthlyExpenses);
    expect(r.totals.net.amountMinor).toBe(monthlyIncome - monthlyExpenses);

    const csv = reportCsv(r, TODAY);
    for (const heading of ['Monthly summary', 'Paid expenses by category', 'Remittance history', 'Savings goals']) expect(csv).toContain(heading);
    expect(csv.split('\r\n').length).toBeGreaterThan(r.monthly.length + r.remittances.length);

    const lines = narrate(r, { money: (m) => String(m), month: (k) => k });
    expect(lines[0]).toContain(String(r.totals.income.amountMinor));
  });
});

describe('assistant facts', () => {
  it('are computed deterministically and never count an expected transfer as cash', () => {
    const seed = generateSeed(TODAY);
    const start = availableBalance(seed.openingBalance, seed.openingBalanceDate, seed.remittances, seed.expenses, TODAY).amountMinor;
    const args = {
      today: TODAY,
      currency: 'BDT' as const,
      inputs30: { today: TODAY, horizonDays: 30, currency: 'BDT' as const, startingBalanceMinor: start, remittances: seed.remittances, expenses: seed.expenses },
      remittances: seed.remittances,
      goals: seed.goals,
      budget: seed.budgets.find((b) => b.period === '2026-12') ?? null,
      scenarios: [],
    };
    const a = buildAssistantFacts(args);
    const b = buildAssistantFacts(args);
    expect(a).toEqual(b);
    expect(a.availableMinor).toBe(start);
    expect(a.nextTransfer?.status).toBe('Delayed');
    expect(a.lateScenario?.shortfallMinor).toBeGreaterThan(0);
    expect(a.savedScenario).toBeNull();
    expect(getDataset().household.baseCurrency).toBe('BDT');
  });
});

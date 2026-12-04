import type { AssistantFacts } from '@/types/api';
import type { AssistantContextScope, Budget, CurrencyCode, ISODate, Remittance, SavingsGoal, Scenario } from '@/types/domain';
import { categoryTotals, isPending, monthRangeOf, paidExpenses, receivedIncome, expectedIncome } from '@/lib/finance/ledger';
import { baselineAssumption, projectScenario, type ScenarioInputs } from '@/lib/finance/scenario';
import { goalProgress } from '@/lib/finance/goals';
import { categoryLabel } from '@/lib/categories';
import { monthKey } from '@/lib/dates';

export const LATE_SCENARIO_DAYS = 14;
const STATUS_LABEL: Record<Remittance['status'], string> = { expected: 'Expected', delayed: 'Delayed', received: 'Received', cancelled: 'Cancelled' };

interface FactInputs {
  today: ISODate;
  currency: CurrencyCode;
  inputs30: ScenarioInputs;
  remittances: Remittance[];
  goals: SavingsGoal[];
  budget: Budget | null;
  scenarios: Scenario[];
}

/**
 * Computes every figure the assistant may explain. All arithmetic happens here,
 * deterministically, before any text is produced (blueprint §9: AI never calculates).
 */
export function buildAssistantFacts({ today, currency, inputs30, remittances, goals, budget, scenarios }: FactInputs): AssistantFacts {
  const period = monthKey(today);
  const range = monthRangeOf(period);
  const next = remittances.filter(isPending).sort((a, b) => (a.expectedDate < b.expectedDate ? -1 : 1))[0];
  const base = projectScenario(inputs30, next ? baselineAssumption(next) : null);
  const late = next ? projectScenario(inputs30, { ...baselineAssumption(next), delayDays: LATE_SCENARIO_DAYS }) : null;
  const firstLate = late?.atRisk[0];

  const paid = categoryTotals(inputs30.expenses, range, currency, { paidOnly: true });
  const spent = paid.reduce((s, c) => s + c.amountMinor, 0);
  const latest = scenarios[0];

  return {
    period,
    currency,
    today,
    availableMinor: inputs30.startingBalanceMinor,
    receivedMinor: receivedIncome(remittances, range, currency).amountMinor,
    expectedMinor: expectedIncome(remittances, range, currency).amountMinor,
    next30ObligationsMinor: base.events.filter((e) => e.type !== 'inflow').reduce((s, e) => s + e.amountMinor, 0),
    next30Count: base.obligationsTotal,
    next30Shortfall: base.shortfallMinor,
    nextTransfer: next
      ? { label: next.senderLabel, date: next.expectedDate, amountMinor: base.transferNetMinor, status: STATUS_LABEL[next.status] }
      : null,
    lateScenario: late
      ? {
          delayDays: LATE_SCENARIO_DAYS,
          shortfallMinor: late.shortfallMinor,
          firstAtRisk: firstLate?.label ?? null,
          firstAtRiskDate: firstLate?.scheduledDate ?? null,
          savingsCoveredMinor: late.savingsCoveredMinor,
          savingsPlannedMinor: late.savingsPlannedMinor,
        }
      : null,
    topCategories: paid.map((c) => ({ label: categoryLabel(c.category), amountMinor: c.amountMinor, share: spent ? (c.amountMinor / spent) * 100 : 0 })),
    monthSpentMinor: paidExpenses(inputs30.expenses, range, currency).amountMinor,
    goals: goals
      .filter((g) => g.status === 'active' && g.target.currency === currency)
      .map((g) => {
        const p = goalProgress(g, today);
        return { name: g.name, health: p.health, requiredMonthlyMinor: p.requiredMonthlyMinor, plannedMinor: g.plannedContribution.amountMinor, remainingMinor: p.remainingMinor };
      }),
    plannedSavingsMinor: budget?.plannedSavings ?? 0,
    savedScenario: latest
      ? {
          name: latest.name,
          shortfallMinor: latest.result.shortfallMinor,
          projectedEndMinor: latest.result.projectedEndMinor,
          delayDays: latest.assumptions.delayDays,
          transferDate: latest.result.transferDate,
          transferNetMinor: latest.result.transferNetMinor,
          baselineTransferNetMinor: latest.baseline.transferNetMinor,
          obligationsCovered: latest.result.obligationsCovered,
          obligationsTotal: latest.result.obligationsTotal,
          savingsCoveredMinor: latest.result.savingsCoveredMinor,
          savingsPlannedMinor: latest.result.savingsPlannedMinor,
          baselineShortfallMinor: latest.baseline.shortfallMinor,
        }
      : null,
  };
}

export const SCOPE_META: Record<AssistantContextScope, { label: string; description: string }> = {
  monthSummary: { label: 'This month’s totals', description: 'Income received, spending by category' },
  expectedRemittances: { label: 'Expected transfers', description: 'Next transfer, its status and estimated date' },
  unpaidObligations: { label: 'Unpaid obligations', description: 'Bills due in the next 30 days' },
  goals: { label: 'Savings goals', description: 'Progress and required contributions' },
  scenario: { label: 'Latest saved scenario', description: 'Result from the simulator' },
};

export const SCOPE_ORDER: AssistantContextScope[] = ['monthSummary', 'expectedRemittances', 'unpaidObligations', 'goals', 'scenario'];

/** Human-readable figures for each scope, shown in the context panel and stored with the message. */
export function figuresFor(scope: AssistantContextScope, f: AssistantFacts, money: (minor: number) => string, date: (d: ISODate) => string): { label: string; value: string }[] {
  switch (scope) {
    case 'monthSummary':
      return [
        { label: 'Received this month', value: money(f.receivedMinor) },
        { label: 'Paid this month', value: money(f.monthSpentMinor) },
        { label: 'Available today', value: money(f.availableMinor) },
      ];
    case 'expectedRemittances':
      return f.nextTransfer
        ? [
            { label: 'Next transfer', value: `${money(f.nextTransfer.amountMinor)} · ${f.nextTransfer.status}` },
            { label: 'Estimated date', value: date(f.nextTransfer.date) },
            { label: 'Still expected this month', value: money(f.expectedMinor) },
          ]
        : [{ label: 'Next transfer', value: 'None recorded' }];
    case 'unpaidObligations':
      return [
        { label: 'Due in next 30 days', value: `${money(f.next30ObligationsMinor)} (${f.next30Count})` },
        { label: 'Lowest point shortfall', value: f.next30Shortfall ? money(f.next30Shortfall) : 'None' },
      ];
    case 'goals':
      return f.goals.length ? f.goals.map((g) => ({ label: g.name, value: `${money(g.remainingMinor)} left` })) : [{ label: 'Goals', value: 'None active' }];
    case 'scenario':
      return f.savedScenario
        ? [
            { label: f.savedScenario.name, value: f.savedScenario.shortfallMinor ? `Short ${money(f.savedScenario.shortfallMinor)}` : 'No shortfall' },
          ]
        : [{ label: 'Saved scenario', value: 'None saved yet' }];
  }
}

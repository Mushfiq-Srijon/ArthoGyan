import { describe, expect, it } from 'vitest';
import type { SavingsGoal } from '@/types/domain';
import { summarizeBudget } from '@/lib/finance/budget';
import { goalProgress } from '@/lib/finance/goals';
import { generateSeed } from '@/data/seed';
import { monthKey } from '@/lib/dates';
import { parseDraft, planFromRecords, sameAllocation, toDraft, ZERO_PLAN } from './allocation';

describe('budget allocation drafts', () => {
  it('round-trips a saved plan through editable strings', () => {
    const plan = { plannedIncome: 7_800_000, essentialBudget: 6_500_050, flexibleBudget: 550_000, plannedSavings: 600_000 };
    const { plan: parsed, valid } = parseDraft(toDraft(plan, 'BDT'), 'BDT');
    expect(valid).toBe(true);
    expect(sameAllocation(parsed, plan)).toBe(true);
  });

  it('flags invalid input but keeps live totals usable', () => {
    const draft = { ...toDraft(ZERO_PLAN, 'BDT'), plannedIncome: '78,000', essentialBudget: 'abc' };
    const { plan, valid } = parseDraft(draft, 'BDT');
    expect(valid).toBe(false);
    expect(plan.plannedIncome).toBe(7_800_000);
    expect(plan.essentialBudget).toBe(0);
  });

  it('builds a starting plan that reconciles with recorded figures', () => {
    const today = '2026-12-05';
    const seed = generateSeed(today);
    const recorded = summarizeBudget(monthKey(today), 'BDT', ZERO_PLAN, seed.remittances, seed.expenses);
    const plan = planFromRecords(recorded);
    const withPlan = summarizeBudget(monthKey(today), 'BDT', plan, seed.remittances, seed.expenses);
    expect(plan.plannedIncome).toBe(recorded.receivedIncome + recorded.expectedIncome);
    expect(withPlan.remainder).toBe(withPlan.projectedRemainder);
  });
});

describe('goal contribution rounding', () => {
  it('rounds the required monthly amount up to whole currency units', () => {
    const goal: SavingsGoal = {
      id: 'g',
      householdId: 'h',
      name: 'Test',
      target: { amountMinor: 6_000_000, currency: 'BDT' },
      current: { amountMinor: 2_150_000, currency: 'BDT' },
      targetDate: '2027-06-05',
      plannedContribution: { amountMinor: 400_000, currency: 'BDT' },
      status: 'active',
      note: null,
      createdAt: '',
    };
    const p = goalProgress(goal, '2026-12-05');
    expect(p.requiredMonthlyMinor % 100).toBe(0);
    expect(p.requiredMonthlyMinor * p.monthsLeft).toBeGreaterThanOrEqual(p.remainingMinor);
    expect(p.health).toBe('needs-adjustment');
  });
});

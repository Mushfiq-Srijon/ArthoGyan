import { describe, expect, it } from 'vitest';
import { convert, CurrencyMismatchError, minorToInput, netReceived, parseMajorToMinor, sum } from '@/lib/money';
import { formatMoney } from '@/lib/format';
import { generateSeed } from '@/data/seed';
import { availableBalance, monthlyCashflow, receivedIncome, expectedIncome, monthRangeOf, upcomingObligations, obligationState } from './ledger';
import { baselineAssumption, projectScenario } from './scenario';
import { goalProgress } from './goals';
import { summarizeBudget } from './budget';
import { addDays, monthKey, monthRange } from '@/lib/dates';
import type { Expense, Remittance, SavingsGoal } from '@/types/domain';

const TODAY = '2026-12-05';

describe('money', () => {
  it('parses user input without floating-point drift', () => {
    expect(parseMajorToMinor('0.1', 'BDT')).toBe(10);
    expect(parseMajorToMinor('12,500.75', 'BDT')).toBe(1250075);
    expect(parseMajorToMinor('1.005', 'BDT')).toBe(101);
    expect(parseMajorToMinor('1.2345', 'KWD')).toBe(1235);
    expect(parseMajorToMinor('abc', 'BDT')).toBeNull();
    expect(parseMajorToMinor('-5', 'BDT')).toBeNull();
  });

  it('round-trips minor units to input strings', () => {
    expect(minorToInput(1250075, 'BDT')).toBe('12500.75');
    expect(minorToInput(1250000, 'BDT')).toBe('12500');
    expect(minorToInput(1250050, 'BDT')).toBe('12500.5');
  });

  it('refuses to sum different currencies', () => {
    expect(() => sum([{ amountMinor: 1, currency: 'BDT' }, { amountMinor: 1, currency: 'AED' }], 'BDT')).toThrow(CurrencyMismatchError);
  });

  it('converts with a single rounding step and handles 3-digit currencies', () => {
    expect(convert({ amountMinor: 240000, currency: 'AED' }, 32.8, 'BDT').amountMinor).toBe(7872000);
    expect(convert({ amountMinor: 1000, currency: 'KWD' }, 392.5, 'BDT').amountMinor).toBe(39250);
  });

  it('deducts same-currency fees before conversion', () => {
    const net = netReceived({ amountMinor: 240000, currency: 'AED' }, { amountMinor: 2500, currency: 'AED' }, 32.8, 'BDT');
    expect(net.amountMinor).toBe(7790000);
  });

  it('formats BDT with lakh grouping by default', () => {
    expect(formatMoney({ amountMinor: 12345600, currency: 'BDT' })).toBe('৳1,23,456');
    expect(formatMoney({ amountMinor: 12345650, currency: 'BDT' })).toBe('৳1,23,456.50');
  });
});

function remit(partial: Partial<Remittance>): Remittance {
  return {
    id: 'r', householdId: 'h', senderLabel: 'S', sendingCountry: 'AE',
    sent: { amountMinor: 100000, currency: 'AED' }, received: { amountMinor: 3000000, currency: 'BDT' },
    fee: null, exchangeRate: 30, rateSource: 'sample', rateDate: null, expectedDate: TODAY,
    originalExpectedDate: null, receivedDate: null, status: 'expected', reference: null, note: null, createdAt: '',
    ...partial,
  };
}

function expense(partial: Partial<Expense>): Expense {
  return {
    id: 'e', householdId: 'h', title: 'Rent', category: 'housing', amount: { amountMinor: 2000000, currency: 'BDT' },
    dueDate: TODAY, paidDate: null, status: 'unpaid', isRecurring: true, recurrence: 'monthly', note: null, createdAt: '',
    ...partial,
  };
}

describe('ledger', () => {
  it('keeps expected transfers out of received income and balance', () => {
    const list = [
      remit({ id: 'a', status: 'received', receivedDate: '2026-12-02' }),
      remit({ id: 'b', status: 'expected', expectedDate: '2026-12-10' }),
      remit({ id: 'c', status: 'delayed', expectedDate: '2026-12-12' }),
    ];
    const range = monthRangeOf('2026-12');
    expect(receivedIncome(list, range, 'BDT').amountMinor).toBe(3000000);
    expect(expectedIncome(list, range, 'BDT').amountMinor).toBe(6000000);
    const bal = availableBalance({ amountMinor: 0, currency: 'BDT' }, '2026-11-01', list, [], TODAY);
    expect(bal.amountMinor).toBe(3000000);
  });

  it('classifies obligations and lists upcoming ones earliest first', () => {
    const list = [
      expense({ id: '1', dueDate: '2026-12-20' }),
      expense({ id: '2', dueDate: '2026-12-01' }),
      expense({ id: '3', dueDate: '2026-12-08' }),
      expense({ id: '4', dueDate: '2026-12-03', status: 'paid', paidDate: '2026-12-03' }),
    ];
    expect(upcomingObligations(list, TODAY, 7).map((e) => e.id)).toEqual(['2', '3']);
    expect(obligationState(list[1], TODAY)).toBe('overdue');
    expect(obligationState(list[2], TODAY)).toBe('due-soon');
    expect(obligationState(list[0], TODAY)).toBe('upcoming');
    expect(obligationState(list[3], TODAY)).toBe('paid');
  });
});

describe('scenario engine', () => {
  const transfer = remit({ id: 't', status: 'expected', expectedDate: addDays(TODAY, 3), received: { amountMinor: 3000000, currency: 'BDT' }, exchangeRate: 30 });
  const rent = expense({ id: 'rent', dueDate: addDays(TODAY, 6), amount: { amountMinor: 2000000, currency: 'BDT' } });
  const savings = expense({ id: 'sav', title: 'Savings', category: 'savings', dueDate: addDays(TODAY, 8), amount: { amountMinor: 500000, currency: 'BDT' } });
  const inputs = { today: TODAY, horizonDays: 30, currency: 'BDT' as const, startingBalanceMinor: 1000000, remittances: [transfer], expenses: [rent, savings] };

  it('baseline covers rent when funds arrive first', () => {
    const r = projectScenario(inputs, baselineAssumption(transfer));
    expect(r.shortfallMinor).toBe(0);
    expect(r.obligationsCovered).toBe(1);
    expect(r.savingsCoveredMinor).toBe(500000);
    expect(r.projectedEndMinor).toBe(1000000 + 3000000 - 2000000 - 500000);
  });

  it('a delay past the rent date produces a temporary shortfall', () => {
    const r = projectScenario(inputs, { ...baselineAssumption(transfer), delayDays: 7 });
    expect(r.transferDate).toBe(addDays(TODAY, 10));
    expect(r.shortfallMinor).toBe(1000000);
    expect(r.firstShortfallDate).toBe(addDays(TODAY, 6));
    expect(r.atRisk.map((e) => e.sourceId)).toEqual(['rent']);
    expect(r.dueBeforeTransfer.map((e) => e.sourceId)).toEqual(['rent', 'sav']);
    // savings could not be set aside because cash was negative on that date
    expect(r.savingsCoveredMinor).toBe(0);
  });

  it('never counts a transfer pushed beyond the horizon', () => {
    const r = projectScenario(inputs, { ...baselineAssumption(transfer), delayDays: 40 });
    expect(r.transferInHorizon).toBe(false);
    expect(r.events.some((e) => e.type === 'inflow')).toBe(false);
  });

  it('applies smaller amounts and fees deterministically', () => {
    const a = { ...baselineAssumption(transfer), sentAmountMinor: 80000, feeMinor: 2000 };
    const r = projectScenario(inputs, a);
    expect(r.transferNetMinor).toBe(78000 * 30);
  });
});

describe('goals', () => {
  const goal: SavingsGoal = {
    id: 'g', householdId: 'h', name: 'Fund', target: { amountMinor: 6000000, currency: 'BDT' },
    current: { amountMinor: 2400000, currency: 'BDT' }, targetDate: '2027-06-05',
    plannedContribution: { amountMinor: 400000, currency: 'BDT' }, status: 'active', note: null, createdAt: '',
  };
  it('flags a goal that needs a higher contribution', () => {
    const p = goalProgress(goal, TODAY);
    expect(p.percent).toBe(40);
    expect(p.remainingMinor).toBe(3600000);
    expect(p.monthsLeft).toBe(6);
    expect(p.requiredMonthlyMinor).toBe(600000);
    expect(p.health).toBe('needs-adjustment');
  });
  it('caps visual progress but keeps the actual percentage', () => {
    const p = goalProgress({ ...goal, current: { amountMinor: 7200000, currency: 'BDT' } }, TODAY);
    expect(p.percent).toBe(120);
    expect(p.percentVisual).toBe(100);
    expect(p.health).toBe('achieved');
  });
});

describe('budget', () => {
  it('reports over-allocation without changing values', () => {
    const s = summarizeBudget('2026-12', 'BDT', { plannedIncome: 100, essentialBudget: 80, flexibleBudget: 20, plannedSavings: 10 }, [], []);
    expect(s.remainder).toBe(-10);
    expect(s.overAllocatedBy).toBe(10);
    expect(s.plan.essentialBudget).toBe(80);
  });
});

describe('seeded dataset', () => {
  const seed = generateSeed(TODAY);
  it('reconciles to the intended available balance on the seed date', () => {
    const bal = availableBalance(seed.openingBalance, seed.openingBalanceDate, seed.remittances, seed.expenses, TODAY);
    expect(bal.amountMinor).toBe(1480000);
    expect(seed.openingBalance.amountMinor).toBeGreaterThan(0);
  });
  it('has twelve months of history for charts', () => {
    const points = monthlyCashflow(seed.remittances, seed.expenses, monthRange(monthKey(TODAY), 12), 'BDT');
    expect(points.filter((p) => p.income > 0).length).toBeGreaterThanOrEqual(11);
  });
  it('demonstrates a pre-rent shortfall when the delayed transfer slips a week', () => {
    const current = seed.remittances.find((r) => r.id === 'rem-current')!;
    const inputs = { today: TODAY, horizonDays: 30, currency: 'BDT' as const, startingBalanceMinor: 1480000, remittances: seed.remittances, expenses: seed.expenses };
    const base = projectScenario(inputs, baselineAssumption(current));
    const late = projectScenario(inputs, { ...baselineAssumption(current), delayDays: 7 });
    expect(base.shortfallMinor).toBe(0);
    expect(late.shortfallMinor).toBeGreaterThan(0);
  });
  it('budget summary separates actual and expected income', () => {
    const b = seed.budgets.find((x) => x.period === monthKey(TODAY))!;
    const s = summarizeBudget(b.period, 'BDT', b, seed.remittances, seed.expenses);
    expect(s.expectedIncome).toBeGreaterThan(0);
  });
});

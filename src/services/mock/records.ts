import type {
  BudgetService,
  ExpenseService,
  GoalService,
  HouseholdService,
  RemittanceService,
  ScenarioService,
} from '../contracts';
import type { Budget, Expense, Remittance, SavingsGoal, Scenario } from '@/types/domain';
import { getDataset, latency, mutate, newId, NotFoundError } from './store';
import { todayISO } from '@/lib/dates';

const clone = <T>(v: T): T => structuredClone(v);
const now = () => new Date().toISOString();

function byDateDesc<T extends { expectedDate?: string; dueDate?: string }>(a: T, b: T) {
  const da = a.expectedDate ?? a.dueDate ?? '';
  const db = b.expectedDate ?? b.dueDate ?? '';
  return da < db ? 1 : da > db ? -1 : 0;
}

export const mockHouseholdService: HouseholdService = {
  async getContext() {
    await latency(120);
    const d = getDataset();
    return clone({
      today: todayISO(),
      user: d.user,
      household: d.household,
      openingBalance: d.openingBalance,
      openingBalanceDate: d.openingBalanceDate,
      seededOn: d.seededOn,
    });
  },
  async updateHousehold(patch) {
    await latency(300);
    return clone(mutate((d) => Object.assign(d.household, patch)));
  },
};

export const mockRemittanceService: RemittanceService = {
  async list() {
    await latency();
    return clone([...getDataset().remittances].sort(byDateDesc));
  },
  async get(id) {
    await latency(150);
    const r = getDataset().remittances.find((x) => x.id === id);
    if (!r) throw new NotFoundError('Transfer');
    return clone(r);
  },
  async create(input) {
    await latency(420);
    const record: Remittance = { ...clone(input), id: newId('rem'), householdId: getDataset().household.id, createdAt: now() };
    mutate((d) => d.remittances.push(record));
    return clone(record);
  },
  async update(id, patch) {
    await latency(380);
    return clone(
      mutate((d) => {
        const r = d.remittances.find((x) => x.id === id);
        if (!r) throw new NotFoundError('Transfer');
        return Object.assign(r, clone(patch));
      }),
    );
  },
  async remove(id) {
    await latency(320);
    mutate((d) => {
      d.remittances = d.remittances.filter((x) => x.id !== id);
    });
  },
};

export const mockExpenseService: ExpenseService = {
  async list() {
    await latency();
    return clone([...getDataset().expenses].sort(byDateDesc));
  },
  async get(id) {
    await latency(150);
    const e = getDataset().expenses.find((x) => x.id === id);
    if (!e) throw new NotFoundError('Expense');
    return clone(e);
  },
  async create(input) {
    await latency(420);
    const record: Expense = { ...clone(input), id: newId('exp'), householdId: getDataset().household.id, createdAt: now() };
    mutate((d) => d.expenses.push(record));
    return clone(record);
  },
  async update(id, patch) {
    await latency(380);
    return clone(
      mutate((d) => {
        const e = d.expenses.find((x) => x.id === id);
        if (!e) throw new NotFoundError('Expense');
        return Object.assign(e, clone(patch));
      }),
    );
  },
  async remove(id) {
    await latency(320);
    mutate((d) => {
      d.expenses = d.expenses.filter((x) => x.id !== id);
    });
  },
  async markPaid(id, paidDate) {
    await latency(300);
    return clone(
      mutate((d) => {
        const e = d.expenses.find((x) => x.id === id);
        if (!e) throw new NotFoundError('Expense');
        e.status = 'paid';
        e.paidDate = paidDate;
        return e;
      }),
    );
  },
};

export const mockBudgetService: BudgetService = {
  async get(period) {
    await latency(200);
    const b = getDataset().budgets.find((x) => x.period === period);
    return b ? clone(b) : null;
  },
  async save(period, input) {
    await latency(380);
    return clone(
      mutate((d) => {
        let b = d.budgets.find((x) => x.period === period);
        if (!b) {
          b = { id: newId('bud'), householdId: d.household.id, period, currency: d.household.baseCurrency, ...input, updatedAt: now() } satisfies Budget;
          d.budgets.push(b);
        } else {
          Object.assign(b, input, { updatedAt: now() });
        }
        return b;
      }),
    );
  },
};

export const mockGoalService: GoalService = {
  async list() {
    await latency();
    return clone(getDataset().goals);
  },
  async create(input) {
    await latency(420);
    const goal: SavingsGoal = { ...clone(input), id: newId('goal'), householdId: getDataset().household.id, status: 'active', createdAt: now() };
    mutate((d) => d.goals.push(goal));
    return clone(goal);
  },
  async update(id, patch) {
    await latency(360);
    return clone(
      mutate((d) => {
        const g = d.goals.find((x) => x.id === id);
        if (!g) throw new NotFoundError('Goal');
        return Object.assign(g, clone(patch));
      }),
    );
  },
  async setArchived(id, archived) {
    await latency(300);
    return clone(
      mutate((d) => {
        const g = d.goals.find((x) => x.id === id);
        if (!g) throw new NotFoundError('Goal');
        g.status = archived ? 'archived' : 'active';
        return g;
      }),
    );
  },
  async remove(id) {
    await latency(300);
    mutate((d) => {
      d.goals = d.goals.filter((x) => x.id !== id);
    });
  },
  async recordContribution(id, amountMinor) {
    await latency(320);
    return clone(
      mutate((d) => {
        const g = d.goals.find((x) => x.id === id);
        if (!g) throw new NotFoundError('Goal');
        g.current = { ...g.current, amountMinor: g.current.amountMinor + amountMinor };
        return g;
      }),
    );
  },
};

export const mockScenarioService: ScenarioService = {
  async list() {
    await latency(200);
    return clone([...getDataset().scenarios].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)));
  },
  async save(input) {
    await latency(360);
    const d = getDataset();
    const scenario: Scenario = {
      id: newId('scn'),
      householdId: d.household.id,
      name: input.name,
      basePeriod: todayISO(),
      currency: d.household.baseCurrency,
      assumptions: clone(input.assumptions),
      result: clone(input.result),
      baseline: clone(input.baseline),
      createdAt: now(),
    };
    mutate((data) => data.scenarios.push(scenario));
    return clone(scenario);
  },
  async remove(id) {
    await latency(250);
    mutate((d) => {
      d.scenarios = d.scenarios.filter((s) => s.id !== id);
    });
  },
};

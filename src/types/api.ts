/**
 * Request/response contracts matching the planned ArthoGyan API (/api/v1, blueprint §8).
 * Mock services implement these shapes today; HTTP services will implement them later.
 */
import type {
  AppSettings,
  AssistantContextScope,
  AssistantConversation,
  Budget,
  CurrencyCode,
  Expense,
  Household,
  ISODate,
  Money,
  MonthKey,
  Remittance,
  SavingsGoal,
  Scenario,
  ScenarioAssumptions,
  User,
} from './domain';
import type { CategoryTotal, MonthlyCashflowPoint } from '@/lib/finance/ledger';

export type RemittanceInput = Omit<Remittance, 'id' | 'householdId' | 'createdAt'>;
export type ExpenseInput = Omit<Expense, 'id' | 'householdId' | 'createdAt'>;
export type GoalInput = Omit<SavingsGoal, 'id' | 'householdId' | 'createdAt' | 'status'>;
export type BudgetInput = Pick<Budget, 'plannedIncome' | 'essentialBudget' | 'flexibleBudget' | 'plannedSavings'>;

export interface HouseholdContext {
  today: ISODate;
  user: User;
  household: Household;
  openingBalance: Money;
  openingBalanceDate: ISODate;
  seededOn: ISODate;
}

/** GET /api/v1/dashboard?period= */
export interface DashboardSummary {
  asOf: ISODate;
  period: MonthKey;
  currency: CurrencyCode;
  availableBalance: Money;
  incomeReceived: Money;
  incomeExpected: Money;
  expensesPaid: Money;
  obligationsUnpaid: Money;
  plannedSavings: Money | null;
  savingsSetAside: Money;
  cashflow: MonthlyCashflowPoint[];
  upcoming: Expense[];
  pendingTransfers: Remittance[];
  recent: ActivityItem[];
}

export interface ActivityItem {
  id: string;
  kind: 'remittance' | 'expense';
  date: ISODate;
  title: string;
  subtitle: string;
  amount: Money;
  direction: 'in' | 'out';
  status: string;
  refId: string;
}

/** POST /api/v1/scenarios */
export interface SaveScenarioRequest {
  name: string;
  assumptions: ScenarioAssumptions;
  result: Scenario['result'];
  baseline: Scenario['baseline'];
}

/** POST /api/v1/assistant/messages */
export interface AssistantMessageRequest {
  conversationId: string | null;
  content: string;
  shareScopes: AssistantContextScope[];
  /** Locally computed figures the user agreed to share. Arithmetic is never delegated to AI. */
  figures: { label: string; value: string }[];
  scopeFacts: AssistantFacts;
}

/** Deterministic facts computed by ArthoGyan that a provider may explain (not calculate). */
export interface AssistantFacts {
  period: MonthKey;
  currency: CurrencyCode;
  today: ISODate;
  availableMinor: number;
  receivedMinor: number;
  expectedMinor: number;
  next30ObligationsMinor: number;
  next30Count: number;
  next30Shortfall: number;
  nextTransfer: { label: string; date: ISODate; amountMinor: number; status: string } | null;
  lateScenario: { delayDays: number; shortfallMinor: number; firstAtRisk: string | null; firstAtRiskDate: ISODate | null; savingsCoveredMinor: number; savingsPlannedMinor: number } | null;
  topCategories: { label: string; amountMinor: number; share: number }[];
  monthSpentMinor: number;
  goals: { name: string; health: string; requiredMonthlyMinor: number; plannedMinor: number; remainingMinor: number }[];
  plannedSavingsMinor: number;
  savedScenario: {
    name: string;
    shortfallMinor: number;
    projectedEndMinor: number;
    delayDays: number;
    transferDate: ISODate;
    transferNetMinor: number;
    baselineTransferNetMinor: number;
    obligationsCovered: number;
    obligationsTotal: number;
    savingsCoveredMinor: number;
    savingsPlannedMinor: number;
    baselineShortfallMinor: number;
  } | null;
}

export interface AssistantMessageResponse {
  conversation: AssistantConversation;
}

/** GET /api/v1/reports/summary */
export interface ReportSummary {
  generatedAt: string;
  currency: CurrencyCode;
  months: MonthKey[];
  monthly: MonthlyCashflowPoint[];
  totals: { income: Money; expenses: Money; net: Money; expected: Money };
  categories: CategoryTotal[];
  senders: { label: string; country: string; count: number; received: Money; fees: Money[] }[];
  remittances: Remittance[];
  goals: SavingsGoal[];
}

export type SettingsPatch = Partial<AppSettings>;

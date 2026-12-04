/**
 * ArthoGyan domain types.
 * These mirror the future FastAPI/PostgreSQL entities (blueprint §8) so mock
 * services can later be swapped for HTTP services without touching the UI.
 * All monetary values are integer minor units with an explicit ISO currency.
 */

export type CurrencyCode = 'BDT' | 'AED' | 'SAR' | 'MYR' | 'QAR' | 'KWD' | 'USD' | 'GBP' | 'EUR' | 'SGD';

/** ISO 8601 calendar date (YYYY-MM-DD), interpreted in the household's local time. */
export type ISODate = string;
/** ISO 8601 timestamp (UTC). */
export type ISODateTime = string;
/** Calendar month key, e.g. "2026-12". */
export type MonthKey = string;

export interface Money {
  /** Integer amount in the currency's minor unit (e.g. paisa for BDT). */
  amountMinor: number;
  currency: CurrencyCode;
}

export interface User {
  id: string;
  email: string;
  displayName: string;
  preferredLocale: string;
  preferredCurrency: CurrencyCode;
  createdAt: ISODateTime;
}

export type HouseholdRole = 'planner' | 'sender' | 'member';

export interface HouseholdMember {
  id: string;
  householdId: string;
  name: string;
  relation: string;
  role: HouseholdRole;
  location: string;
}

export interface Household {
  id: string;
  name: string;
  ownerUserId: string;
  baseCurrency: CurrencyCode;
  countryCode: string;
  city: string;
  members: HouseholdMember[];
  createdAt: ISODateTime;
}

export type RemittanceStatus = 'expected' | 'received' | 'delayed' | 'cancelled';
export type RateSource = 'sample' | 'user';

export interface Remittance {
  id: string;
  householdId: string;
  senderLabel: string;
  /** ISO 3166-1 alpha-2 country code. */
  sendingCountry: string;
  sent: Money;
  /** Amount that arrives (or is estimated to arrive) in the destination currency, after fees. */
  received: Money | null;
  fee: Money | null;
  exchangeRate: number | null;
  rateSource: RateSource | null;
  rateDate: ISODate | null;
  expectedDate: ISODate;
  /** Original expected date, kept when a transfer is delayed. */
  originalExpectedDate: ISODate | null;
  receivedDate: ISODate | null;
  status: RemittanceStatus;
  reference: string | null;
  note: string | null;
  createdAt: ISODateTime;
}

export type ExpenseCategory =
  | 'housing'
  | 'groceries'
  | 'utilities'
  | 'education'
  | 'healthcare'
  | 'transport'
  | 'debt'
  | 'family'
  | 'savings'
  | 'other';

export type ExpenseStatus = 'paid' | 'unpaid';
export type Recurrence = 'weekly' | 'monthly' | 'quarterly' | 'yearly';

export interface Expense {
  id: string;
  householdId: string;
  title: string;
  category: ExpenseCategory;
  amount: Money;
  dueDate: ISODate;
  paidDate: ISODate | null;
  status: ExpenseStatus;
  isRecurring: boolean;
  recurrence: Recurrence | null;
  note: string | null;
  createdAt: ISODateTime;
}

/** Derived display state for an obligation. */
export type ObligationState = 'paid' | 'overdue' | 'due-soon' | 'upcoming';

export interface Budget {
  id: string;
  householdId: string;
  period: MonthKey;
  currency: CurrencyCode;
  plannedIncome: number;
  essentialBudget: number;
  flexibleBudget: number;
  plannedSavings: number;
  updatedAt: ISODateTime;
}

export type GoalStatus = 'active' | 'archived';

export interface SavingsGoal {
  id: string;
  householdId: string;
  name: string;
  target: Money;
  current: Money;
  targetDate: ISODate;
  plannedContribution: Money;
  status: GoalStatus;
  note: string | null;
  createdAt: ISODateTime;
}

export interface ScenarioAssumptions {
  remittanceId: string;
  /** Sent amount in the remittance's source currency (minor units). */
  sentAmountMinor: number;
  feeMinor: number;
  exchangeRate: number;
  delayDays: number;
  horizonDays: number;
}

export interface ScenarioResultSnapshot {
  startingBalanceMinor: number;
  projectedEndMinor: number;
  lowestBalanceMinor: number;
  shortfallMinor: number;
  obligationsCovered: number;
  obligationsTotal: number;
  savingsPlannedMinor: number;
  savingsCoveredMinor: number;
  transferNetMinor: number;
  transferDate: ISODate;
}

export interface Scenario {
  id: string;
  householdId: string;
  name: string;
  basePeriod: ISODate;
  currency: CurrencyCode;
  assumptions: ScenarioAssumptions;
  result: ScenarioResultSnapshot;
  baseline: ScenarioResultSnapshot;
  createdAt: ISODateTime;
}

export type AssistantRole = 'user' | 'assistant';

export interface AssistantStructuredContent {
  summary: string;
  observations: string[];
  suggestions: string[];
  assumptions: string[];
  missingInformation: string[];
  confidenceNote: string;
  disclaimer: string;
}

export interface AssistantContextSnapshot {
  period: MonthKey;
  shared: AssistantContextScope[];
  figures: { label: string; value: string }[];
}

export type AssistantContextScope = 'monthSummary' | 'expectedRemittances' | 'unpaidObligations' | 'goals' | 'scenario';

export interface AssistantMessage {
  id: string;
  conversationId: string;
  role: AssistantRole;
  content: string;
  structured: AssistantStructuredContent | null;
  contextSnapshot: AssistantContextSnapshot | null;
  status: 'complete' | 'error';
  createdAt: ISODateTime;
}

export interface AssistantConversation {
  id: string;
  householdId: string;
  title: string;
  createdAt: ISODateTime;
  messages: AssistantMessage[];
}

export type NumberLocale = 'en-IN' | 'en-US';

export interface AppSettings {
  numberLocale: NumberLocale;
  currencyDisplay: 'symbol' | 'code';
  dateFormat: 'dmy' | 'mdy';
  notifications: {
    overdueBills: boolean;
    upcomingBills: boolean;
    remittanceUpdates: boolean;
    goalReminders: boolean;
  };
  assistantDefaultContext: AssistantContextScope[];
  assistantConsent: boolean;
  simulateAssistantOutage: boolean;
  dismissedNotificationIds: string[];
  readNotificationIds: string[];
}

export interface DemoDataset {
  version: number;
  seededOn: ISODate;
  user: User;
  household: Household;
  /** Cash on hand at the start of the recorded history (BDT). */
  openingBalance: Money;
  openingBalanceDate: ISODate;
  remittances: Remittance[];
  expenses: Expense[];
  budgets: Budget[];
  goals: SavingsGoal[];
  scenarios: Scenario[];
  conversations: AssistantConversation[];
  settings: AppSettings;
}

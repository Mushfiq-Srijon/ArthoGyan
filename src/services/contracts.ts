import type {
  AppSettings,
  AssistantConversation,
  Budget,
  DemoDataset,
  Expense,
  Household,
  ISODate,
  MonthKey,
  Remittance,
  SavingsGoal,
  Scenario,
} from '@/types/domain';
import type {
  AssistantMessageRequest,
  AssistantMessageResponse,
  BudgetInput,
  DashboardSummary,
  ExpenseInput,
  GoalInput,
  HouseholdContext,
  RemittanceInput,
  ReportSummary,
  SaveScenarioRequest,
  SettingsPatch,
} from '@/types/api';

/**
 * Service contracts. Each method maps to a planned /api/v1 operation.
 * Round 1 ships mock implementations only; HTTP implementations will satisfy
 * the same interfaces so screens do not change when the backend arrives.
 */

export interface HouseholdService {
  /** GET /api/v1/me + household */
  getContext(): Promise<HouseholdContext>;
  updateHousehold(patch: Partial<Pick<Household, 'name' | 'city'>>): Promise<Household>;
}

export interface DashboardService {
  /** GET /api/v1/dashboard?period= */
  getSummary(period: MonthKey): Promise<DashboardSummary>;
}

export interface RemittanceService {
  list(): Promise<Remittance[]>;
  get(id: string): Promise<Remittance>;
  create(input: RemittanceInput): Promise<Remittance>;
  update(id: string, patch: Partial<RemittanceInput>): Promise<Remittance>;
  remove(id: string): Promise<void>;
}

export interface ExpenseService {
  list(): Promise<Expense[]>;
  get(id: string): Promise<Expense>;
  create(input: ExpenseInput): Promise<Expense>;
  update(id: string, patch: Partial<ExpenseInput>): Promise<Expense>;
  remove(id: string): Promise<void>;
  markPaid(id: string, paidDate: ISODate): Promise<Expense>;
}

export interface BudgetService {
  /** GET /api/v1/budgets/{period} */
  get(period: MonthKey): Promise<Budget | null>;
  /** PUT /api/v1/budgets/{period} */
  save(period: MonthKey, input: BudgetInput): Promise<Budget>;
}

export interface GoalService {
  list(): Promise<SavingsGoal[]>;
  create(input: GoalInput): Promise<SavingsGoal>;
  update(id: string, patch: Partial<GoalInput>): Promise<SavingsGoal>;
  setArchived(id: string, archived: boolean): Promise<SavingsGoal>;
  remove(id: string): Promise<void>;
  recordContribution(id: string, amountMinor: number): Promise<SavingsGoal>;
}

export interface ScenarioService {
  list(): Promise<Scenario[]>;
  save(input: SaveScenarioRequest): Promise<Scenario>;
  remove(id: string): Promise<void>;
}

export interface AssistantService {
  /** Whether a real provider is configured server-side. Always false in Round 1. */
  readonly isLive: boolean;
  listConversations(): Promise<AssistantConversation[]>;
  sendMessage(req: AssistantMessageRequest): Promise<AssistantMessageResponse>;
  deleteConversation(id: string): Promise<void>;
}

export interface ReportService {
  /** GET /api/v1/reports/summary */
  getSummary(months: MonthKey[]): Promise<ReportSummary>;
}

export interface SettingsService {
  get(): Promise<AppSettings>;
  update(patch: SettingsPatch): Promise<AppSettings>;
  resetDemo(): Promise<void>;
  /** GET /api/v1/me/export — a copy of the household's records for the user to keep. */
  exportData(): Promise<DemoDataset>;
}

export interface Services {
  household: HouseholdService;
  dashboard: DashboardService;
  remittances: RemittanceService;
  expenses: ExpenseService;
  budgets: BudgetService;
  goals: GoalService;
  scenarios: ScenarioService;
  assistant: AssistantService;
  reports: ReportService;
  settings: SettingsService;
}

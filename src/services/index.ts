import type { Services } from './contracts';
import {
  mockBudgetService,
  mockExpenseService,
  mockGoalService,
  mockHouseholdService,
  mockRemittanceService,
  mockScenarioService,
} from './mock/records';
import { mockDashboardService, mockReportService, mockSettingsService } from './mock/summaries';
import { mockAssistantService } from './mock/assistant';

/**
 * Single composition point for data services (blueprint §6).
 * Round 1 is frontend-only, so every service is the local mock implementation.
 * When the ArthoGyan API exists, HTTP implementations of the same contracts
 * are selected here — screens and hooks do not change.
 */
const mockServices: Services = {
  household: mockHouseholdService,
  dashboard: mockDashboardService,
  remittances: mockRemittanceService,
  expenses: mockExpenseService,
  budgets: mockBudgetService,
  goals: mockGoalService,
  scenarios: mockScenarioService,
  assistant: mockAssistantService,
  reports: mockReportService,
  settings: mockSettingsService,
};

export const DATA_SOURCE = 'mock' as const;
export const services: Services = mockServices;

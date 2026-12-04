import type {
  AppSettings,
  Budget,
  DemoDataset,
  Expense,
  ExpenseCategory,
  ISODate,
  Recurrence,
  Remittance,
  SavingsGoal,
} from '@/types/domain';
import { addDays, addMonths, monthKey, parseDate, shiftMonth } from '@/lib/dates';
import { majorToMinor, netReceived } from '@/lib/money';
import { availableBalance } from '@/lib/finance/ledger';

/**
 * Seeded demo household for Hackathon Round 1.
 * Every name and amount is fictional and synthetic. The dataset is generated
 * relative to the day it is first created so that charts and due dates always
 * look current; it is then stored locally and stays stable until reset.
 */

export const DATASET_VERSION = 3;
export const HOUSEHOLD_ID = 'hh-rahman';
const BDT = 'BDT' as const;
const CREATED = '2025-11-01T08:00:00.000Z';

/** Target available cash on the seed date, chosen so a delayed transfer creates a visible pre-rent gap. */
const TARGET_AVAILABLE_TODAY = 14_800;

export const DEFAULT_SETTINGS: AppSettings = {
  numberLocale: 'en-IN',
  currencyDisplay: 'symbol',
  dateFormat: 'dmy',
  notifications: { overdueBills: true, upcomingBills: true, remittanceUpdates: true, goalReminders: true },
  assistantDefaultContext: ['monthSummary', 'expectedRemittances', 'unpaidObligations'],
  assistantConsent: false,
  simulateAssistantOutage: false,
  dismissedNotificationIds: [],
  readNotificationIds: [],
};

const bdt = (major: number) => ({ amountMinor: majorToMinor(major, BDT), currency: BDT });
const aed = (major: number) => ({ amountMinor: majorToMinor(major, 'AED'), currency: 'AED' as const });
const myr = (major: number) => ({ amountMinor: majorToMinor(major, 'MYR'), currency: 'MYR' as const });

export function generateSeed(today: ISODate): DemoDataset {
  const anchor = addDays(today, -3);
  const cycle = (k: number, offset: number) => addDays(addMonths(anchor, k), offset);

  // ---------------------------------------------------------------- remittances
  const remittances: Remittance[] = [];
  const karimAmounts = [2250, 2250, 2200, 2450, 2250, 3050, 2250, 2150, 2250, 2350, 2250];
  const karimRates = [32.35, 32.4, 32.52, 32.6, 32.48, 32.7, 32.66, 32.71, 32.8, 32.74, 32.82];
  const lateCycles = new Set([3, 8]);

  for (let k = -11; k <= -1; k++) {
    const i = k + 11;
    const sent = aed(karimAmounts[i]);
    const fee = aed(25);
    const rate = karimRates[i];
    const expected = cycle(k, 2);
    const late = lateCycles.has(i);
    const receivedDate = late ? cycle(k, 6) : expected;
    remittances.push({
      id: `rem-k${i}`,
      householdId: HOUSEHOLD_ID,
      senderLabel: 'Karim Rahman',
      sendingCountry: 'AE',
      sent,
      received: netReceived(sent, fee, rate, BDT),
      fee,
      exchangeRate: rate,
      rateSource: 'sample',
      rateDate: receivedDate,
      expectedDate: late ? receivedDate : expected,
      originalExpectedDate: late ? expected : null,
      receivedDate,
      status: 'received',
      reference: `EXH-${(48210 + i * 37).toString()}`,
      note: i === 5 ? 'Includes Eid bonus from employer.' : late ? 'Arrived 4 days after the usual date (exchange-house holiday).' : null,
      createdAt: CREATED,
    });
  }

  const nasrinRates: Record<number, number> = { [-10]: 26.0, [-7]: 26.1, [-4]: 26.25, [-1]: 26.2 };
  for (const [kStr, rate] of Object.entries(nasrinRates)) {
    const k = Number(kStr);
    const sent = myr(650);
    const fee = myr(10);
    const date = cycle(k, 7);
    remittances.push({
      id: `rem-n${k + 11}`,
      householdId: HOUSEHOLD_ID,
      senderLabel: 'Nasrin Akter',
      sendingCountry: 'MY',
      sent,
      received: netReceived(sent, fee, rate, BDT),
      fee,
      exchangeRate: rate,
      rateSource: 'sample',
      rateDate: date,
      expectedDate: date,
      originalExpectedDate: null,
      receivedDate: date,
      status: 'received',
      reference: null,
      note: 'Quarterly support towards Nusrat’s studies.',
      createdAt: CREATED,
    });
  }

  remittances.push({
    id: 'rem-cancelled',
    householdId: HOUSEHOLD_ID,
    senderLabel: 'Karim Rahman',
    sendingCountry: 'AE',
    sent: aed(600),
    received: null,
    fee: null,
    exchangeRate: null,
    rateSource: null,
    rateDate: null,
    expectedDate: cycle(-5, 14),
    originalExpectedDate: null,
    receivedDate: null,
    status: 'cancelled',
    reference: null,
    note: 'Medical top-up cancelled by sender — covered locally instead.',
    createdAt: CREATED,
  });

  const currentSent = aed(2250);
  const currentFee = aed(25);
  remittances.push({
    id: 'rem-current',
    householdId: HOUSEHOLD_ID,
    senderLabel: 'Karim Rahman',
    sendingCountry: 'AE',
    sent: currentSent,
    received: netReceived(currentSent, currentFee, 32.8, BDT),
    fee: currentFee,
    exchangeRate: 32.8,
    rateSource: 'sample',
    rateDate: today,
    expectedDate: addDays(today, 3),
    originalExpectedDate: addDays(today, -1),
    receivedDate: null,
    status: 'delayed',
    reference: 'EXH-48655',
    note: 'Sender reports a processing hold at the exchange house; new estimated date shared by Karim.',
    createdAt: CREATED,
  });

  remittances.push({
    id: 'rem-next',
    householdId: HOUSEHOLD_ID,
    senderLabel: 'Karim Rahman',
    sendingCountry: 'AE',
    sent: currentSent,
    received: netReceived(currentSent, currentFee, 32.8, BDT),
    fee: currentFee,
    exchangeRate: 32.8,
    rateSource: 'sample',
    rateDate: today,
    expectedDate: cycle(1, 2),
    originalExpectedDate: null,
    receivedDate: null,
    status: 'expected',
    reference: null,
    note: 'Usual monthly transfer.',
    createdAt: CREATED,
  });

  // ---------------------------------------------------------------- expenses
  const expenses: Expense[] = [];
  const add = (
    k: number,
    offset: number,
    key: string,
    title: string,
    category: ExpenseCategory,
    amount: number,
    recurrence: Recurrence | null,
    note: string | null = null,
  ) => {
    const due = cycle(k, offset);
    const forceUnpaid = k === 0 && key === 'electricity';
    const paid = due < today && !forceUnpaid;
    expenses.push({
      id: `exp-${key}-${k + 11}`,
      householdId: HOUSEHOLD_ID,
      title,
      category,
      amount: bdt(amount),
      dueDate: due,
      paidDate: paid ? due : null,
      status: paid ? 'paid' : 'unpaid',
      isRecurring: recurrence !== null,
      recurrence,
      note,
      createdAt: CREATED,
    });
  };

  for (let k = -11; k <= 1; k++) {
    const i = k + 11;
    const month = parseDate(cycle(k, 1)).getMonth() + 1;
    const summer = month >= 4 && month <= 9;
    add(k, 1, 'electricity', 'DESCO electricity bill', 'utilities', (summer ? 3350 : 2150) + (i % 3) * 120, 'monthly');
    add(k, 2, 'groceries-a', 'Groceries — first half of month', 'groceries', 9200 + (i % 4) * 250, 'monthly');
    add(k, 9, 'rent', 'House rent — Mirpur flat', 'housing', k <= -7 ? 23500 : 25000, 'monthly', k === -6 ? 'Rent revised by landlord this month.' : null);
    add(k, 10, 'savings', 'Monthly deposit → Emergency fund', 'savings', 6000, 'monthly');
    add(k, 11, 'family', 'Support for Nanu (grandmother)', 'family', 5000, 'monthly');
    add(k, 12, 'school', 'School tuition — Nusrat & Arif', 'education', 6500, 'monthly');
    add(k, 12, 'gas', 'Titas gas bill', 'utilities', 1080, 'monthly');
    add(k, 15, 'emi', 'Microfinance loan instalment', 'debt', 6000, 'monthly');
    add(k, 16, 'groceries-b', 'Groceries — second half of month', 'groceries', 7800 + (i % 3) * 300, 'monthly');
    add(k, 18, 'internet', 'Home internet', 'utilities', 1200, 'monthly');
    add(k, 20, 'transport', 'Transport & school rickshaw', 'transport', 3600 + (i % 2) * 400, 'monthly');
    add(k, 22, 'medicine', 'Ammu’s regular medicines', 'healthcare', 2400, 'monthly');
  }
  add(-9, 7, 'winter', 'Winter clothes for children', 'other', 4800, null);
  add(-8, 5, 'admission', 'Annual school admission & books', 'education', 9500, null);
  add(-6, 6, 'eid', 'Eid clothes & gifts', 'other', 11500, null);
  add(-3, 19, 'dental', 'Dental treatment — Arif', 'healthcare', 3500, null);
  add(-2, 13, 'wedding', 'Cousin’s wedding gift', 'family', 3000, null);
  add(-1, 8, 'fan', 'Ceiling fan repair', 'housing', 1800, null);

  // ---------------------------------------------------------------- budgets
  const thisMonth = monthKey(today);
  const budgets: Budget[] = [-2, -1, 0, 1].map((delta) => ({
    id: `bud-${shiftMonth(thisMonth, delta)}`,
    householdId: HOUSEHOLD_ID,
    period: shiftMonth(thisMonth, delta),
    currency: BDT,
    plannedIncome: majorToMinor(78000, BDT),
    essentialBudget: majorToMinor(65000, BDT),
    flexibleBudget: majorToMinor(5500, BDT),
    plannedSavings: majorToMinor(6000, BDT),
    updatedAt: CREATED,
  }));

  // ---------------------------------------------------------------- goals
  const goals: SavingsGoal[] = [
    {
      id: 'goal-emergency',
      householdId: HOUSEHOLD_ID,
      name: 'Emergency fund',
      target: bdt(150000),
      current: bdt(66000),
      targetDate: addMonths(today, 14),
      plannedContribution: bdt(6000),
      status: 'active',
      note: 'Three months of essential costs, kept aside for illness or a missed transfer.',
      createdAt: CREATED,
    },
    {
      id: 'goal-hsc',
      householdId: HOUSEHOLD_ID,
      name: 'Nusrat’s HSC admission & coaching',
      target: bdt(60000),
      current: bdt(21500),
      targetDate: addMonths(today, 6),
      plannedContribution: bdt(4000),
      status: 'active',
      note: 'College admission fees and six months of coaching.',
      createdAt: CREATED,
    },
    {
      id: 'goal-fridge',
      householdId: HOUSEHOLD_ID,
      name: 'Refrigerator replacement',
      target: bdt(42000),
      current: bdt(42000),
      targetDate: addMonths(today, 1),
      plannedContribution: bdt(3500),
      status: 'active',
      note: null,
      createdAt: CREATED,
    },
  ];

  // ---------------------------------------------------------------- opening balance
  const openingBalanceDate = addDays(addMonths(anchor, -11), -1);
  const provisional = { amountMinor: 0, currency: BDT };
  const net = availableBalance(provisional, openingBalanceDate, remittances, expenses, today).amountMinor;
  const openingBalance = { amountMinor: majorToMinor(TARGET_AVAILABLE_TODAY, BDT) - net, currency: BDT };

  return {
    version: DATASET_VERSION,
    seededOn: today,
    user: {
      id: 'usr-salma',
      email: 'salma.rahman@demo.arthogyan.example',
      displayName: 'Salma Rahman',
      preferredLocale: 'en-BD',
      preferredCurrency: BDT,
      createdAt: CREATED,
    },
    household: {
      id: HOUSEHOLD_ID,
      name: 'Rahman household',
      ownerUserId: 'usr-salma',
      baseCurrency: BDT,
      countryCode: 'BD',
      city: 'Mirpur, Dhaka',
      createdAt: CREATED,
      members: [
        { id: 'm1', householdId: HOUSEHOLD_ID, name: 'Salma Rahman', relation: 'Household planner', role: 'planner', location: 'Dhaka' },
        { id: 'm2', householdId: HOUSEHOLD_ID, name: 'Karim Rahman', relation: 'Husband, works abroad', role: 'sender', location: 'Dubai, UAE' },
        { id: 'm3', householdId: HOUSEHOLD_ID, name: 'Nasrin Akter', relation: 'Sister-in-law', role: 'sender', location: 'Kuala Lumpur, Malaysia' },
        { id: 'm4', householdId: HOUSEHOLD_ID, name: 'Nusrat', relation: 'Daughter, 17', role: 'member', location: 'Dhaka' },
        { id: 'm5', householdId: HOUSEHOLD_ID, name: 'Arif', relation: 'Son, 11', role: 'member', location: 'Dhaka' },
        { id: 'm6', householdId: HOUSEHOLD_ID, name: 'Ammu', relation: 'Mother-in-law', role: 'member', location: 'Dhaka' },
      ],
    },
    openingBalance,
    openingBalanceDate,
    remittances,
    expenses,
    budgets,
    goals,
    scenarios: [],
    conversations: [],
    settings: DEFAULT_SETTINGS,
  };
}

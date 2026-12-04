import type { CurrencyCode, Expense, ExpenseCategory, ISODate, Remittance, ScenarioResultSnapshot } from '@/types/domain';
import { addDays, daysBetween } from '@/lib/dates';
import { netReceived } from '@/lib/money';
import { ILLUSTRATIVE_RATES_TO_BDT } from '@/lib/currencies';
import { isPaid, isPending } from './ledger';

/**
 * Irregular-income simulator engine (blueprint §4.5, §10).
 * Projects day-by-day household cash over a horizon from:
 *   starting available balance + pending transfers (on their assumed arrival date)
 *   − unpaid obligations (on their due date; overdue items are treated as due today).
 * Expected transfers never count as cash before their assumed arrival date.
 * Same-day ordering: incoming funds are applied before payments due that day.
 * Savings are deferrable: only the portion that cash on hand can cover is set aside.
 */

export interface TransferAssumption {
  remittanceId: string;
  sentAmountMinor: number;
  feeMinor: number;
  exchangeRate: number;
  delayDays: number;
}

export interface ScenarioInputs {
  today: ISODate;
  horizonDays: number;
  currency: CurrencyCode;
  startingBalanceMinor: number;
  remittances: Remittance[];
  expenses: Expense[];
}

export type CashEventType = 'inflow' | 'obligation' | 'savings';

export interface TimelineEntry {
  id: string;
  sourceId: string;
  type: CashEventType;
  label: string;
  /** Date used in the projection. */
  date: ISODate;
  /** Original due/expected date (may be earlier than `date` when overdue). */
  scheduledDate: ISODate;
  amountMinor: number;
  category?: ExpenseCategory;
  isTargetTransfer: boolean;
  balanceBeforeMinor: number;
  balanceAfterMinor: number;
  /** Obligations: paid in full from cash on hand. Savings: fully set aside. */
  covered: boolean;
  coveredMinor: number;
}

export interface DailyBalance {
  date: ISODate;
  balanceMinor: number;
}

export interface ScenarioResult extends ScenarioResultSnapshot {
  currency: CurrencyCode;
  horizonEnd: ISODate;
  events: TimelineEntry[];
  daily: DailyBalance[];
  lowestBalanceDate: ISODate;
  firstShortfallDate: ISODate | null;
  atRisk: TimelineEntry[];
  dueBeforeTransfer: TimelineEntry[];
  transferInHorizon: boolean;
  targetLabel: string | null;
}

/** Best available rate for a transfer: recorded rate, else implied by amounts, else illustrative sample rate. */
export function rateFor(r: Remittance): number {
  if (r.exchangeRate && r.exchangeRate > 0) return r.exchangeRate;
  if (r.received && r.sent.amountMinor > 0) {
    const fee = r.fee && r.fee.currency === r.sent.currency ? r.fee.amountMinor : 0;
    const base = r.sent.amountMinor - fee;
    if (base > 0) return Math.round((r.received.amountMinor / base) * 10000) / 10000;
  }
  return ILLUSTRATIVE_RATES_TO_BDT[r.sent.currency] ?? 1;
}

export function baselineAssumption(r: Remittance): TransferAssumption {
  return {
    remittanceId: r.id,
    sentAmountMinor: r.sent.amountMinor,
    feeMinor: r.fee && r.fee.currency === r.sent.currency ? r.fee.amountMinor : 0,
    exchangeRate: rateFor(r),
    delayDays: 0,
  };
}

export function transferNetMinor(r: Remittance, a: TransferAssumption, currency: CurrencyCode): number {
  return netReceived(
    { amountMinor: a.sentAmountMinor, currency: r.sent.currency },
    { amountMinor: a.feeMinor, currency: r.sent.currency },
    a.exchangeRate,
    currency,
  ).amountMinor;
}

function laterOf(a: ISODate, b: ISODate) {
  return a > b ? a : b;
}

export function projectScenario(inputs: ScenarioInputs, assumption: TransferAssumption | null): ScenarioResult {
  const { today, horizonDays, currency } = inputs;
  const horizonEnd = addDays(today, horizonDays);
  const raw: Omit<TimelineEntry, 'balanceBeforeMinor' | 'balanceAfterMinor' | 'covered' | 'coveredMinor'>[] = [];

  let transferNet = 0;
  let transferDate = today;
  let transferInHorizon = false;
  let targetLabel: string | null = null;

  for (const r of inputs.remittances) {
    if (!isPending(r)) continue;
    const isTarget = assumption?.remittanceId === r.id;
    let amount: number;
    let date: ISODate;
    if (isTarget && assumption) {
      amount = transferNetMinor(r, assumption, currency);
      date = addDays(laterOf(r.expectedDate, today), assumption.delayDays);
      transferNet = amount;
      transferDate = date;
      targetLabel = r.senderLabel;
    } else {
      if (!r.received || r.received.currency !== currency) continue;
      amount = r.received.amountMinor;
      date = laterOf(r.expectedDate, today);
    }
    if (date > horizonEnd) continue;
    if (isTarget) transferInHorizon = true;
    raw.push({
      id: `in-${r.id}`,
      sourceId: r.id,
      type: 'inflow',
      label: r.senderLabel,
      date,
      scheduledDate: r.expectedDate,
      amountMinor: amount,
      isTargetTransfer: isTarget,
    });
  }

  for (const e of inputs.expenses) {
    if (isPaid(e) || e.amount.currency !== currency || e.dueDate > horizonEnd) continue;
    raw.push({
      id: `out-${e.id}`,
      sourceId: e.id,
      type: e.category === 'savings' ? 'savings' : 'obligation',
      label: e.title,
      date: laterOf(e.dueDate, today),
      scheduledDate: e.dueDate,
      amountMinor: e.amount.amountMinor,
      category: e.category,
      isTargetTransfer: false,
    });
  }

  const order: Record<CashEventType, number> = { inflow: 0, obligation: 1, savings: 2 };
  raw.sort((a, b) => (a.date !== b.date ? (a.date < b.date ? -1 : 1) : order[a.type] - order[b.type] || a.id.localeCompare(b.id)));

  let balance = inputs.startingBalanceMinor;
  let lowest = balance;
  let lowestDate = today;
  let firstShortfallDate: ISODate | null = null;
  let covered = 0;
  let total = 0;
  let savingsPlanned = 0;
  let savingsCovered = 0;

  const events: TimelineEntry[] = raw.map((ev) => {
    const before = balance;
    let after = before;
    let isCovered = true;
    let coveredMinor = ev.amountMinor;
    if (ev.type === 'inflow') {
      after = before + ev.amountMinor;
    } else if (ev.type === 'obligation') {
      total += 1;
      isCovered = before >= ev.amountMinor;
      coveredMinor = Math.max(0, Math.min(before, ev.amountMinor));
      if (isCovered) covered += 1;
      after = before - ev.amountMinor;
    } else {
      savingsPlanned += ev.amountMinor;
      coveredMinor = Math.max(0, Math.min(before, ev.amountMinor));
      isCovered = coveredMinor === ev.amountMinor;
      savingsCovered += coveredMinor;
      after = before - coveredMinor;
    }
    balance = after;
    if (after < lowest) {
      lowest = after;
      lowestDate = ev.date;
    }
    if (after < 0 && firstShortfallDate === null) firstShortfallDate = ev.date;
    return { ...ev, balanceBeforeMinor: before, balanceAfterMinor: after, covered: isCovered, coveredMinor };
  });

  const daily: DailyBalance[] = [];
  let running = inputs.startingBalanceMinor;
  let idx = 0;
  const days = daysBetween(today, horizonEnd);
  for (let i = 0; i <= days; i++) {
    const d = addDays(today, i);
    while (idx < events.length && events[idx].date === d) {
      running = events[idx].balanceAfterMinor;
      idx++;
    }
    daily.push({ date: d, balanceMinor: running });
  }

  const atRisk = events.filter((e) => e.type === 'obligation' && !e.covered);
  const dueBeforeTransfer =
    assumption && transferInHorizon
      ? events.filter((e) => e.type !== 'inflow' && e.date < transferDate)
      : assumption
        ? events.filter((e) => e.type !== 'inflow')
        : [];

  return {
    currency,
    horizonEnd,
    events,
    daily,
    startingBalanceMinor: inputs.startingBalanceMinor,
    projectedEndMinor: balance,
    lowestBalanceMinor: lowest,
    lowestBalanceDate: lowestDate,
    shortfallMinor: Math.max(0, -lowest),
    firstShortfallDate,
    obligationsCovered: covered,
    obligationsTotal: total,
    savingsPlannedMinor: savingsPlanned,
    savingsCoveredMinor: savingsCovered,
    transferNetMinor: transferNet,
    transferDate,
    transferInHorizon,
    atRisk,
    dueBeforeTransfer,
    targetLabel,
  };
}

export function toSnapshot(r: ScenarioResult): ScenarioResultSnapshot {
  return {
    startingBalanceMinor: r.startingBalanceMinor,
    projectedEndMinor: r.projectedEndMinor,
    lowestBalanceMinor: r.lowestBalanceMinor,
    shortfallMinor: r.shortfallMinor,
    obligationsCovered: r.obligationsCovered,
    obligationsTotal: r.obligationsTotal,
    savingsPlannedMinor: r.savingsPlannedMinor,
    savingsCoveredMinor: r.savingsCoveredMinor,
    transferNetMinor: r.transferNetMinor,
    transferDate: r.transferDate,
  };
}

export interface ExplainFormatters {
  money: (minor: number) => string;
  date: (d: ISODate) => string;
}

/** Plain-language, deterministic explanation of how the scenario differs from the baseline. */
export function explainScenario(
  baseline: ScenarioResult,
  scenario: ScenarioResult,
  assumption: TransferAssumption,
  base: TransferAssumption,
  horizonDays: number,
  f: ExplainFormatters,
): string[] {
  const lines: string[] = [];
  const who = scenario.targetLabel ?? 'the selected sender';

  if (!scenario.transferInHorizon) {
    lines.push(
      `The transfer from ${who} is now assumed to arrive on ${f.date(scenario.transferDate)}, which is after this ${horizonDays}-day window, so it is not counted as available cash here.`,
    );
  } else if (assumption.delayDays > 0) {
    lines.push(
      `The transfer from ${who} is now assumed to arrive on ${f.date(scenario.transferDate)}, ${assumption.delayDays} day${assumption.delayDays === 1 ? '' : 's'} later than the baseline date of ${f.date(baseline.transferDate)}.`,
    );
  }

  const newlyBefore = scenario.dueBeforeTransfer.filter(
    (e) => !baseline.dueBeforeTransfer.some((b) => b.id === e.id) && e.type === 'obligation',
  );
  if (newlyBefore.length > 0) {
    const names = newlyBefore.slice(0, 3).map((e) => `${e.label} (${f.date(e.scheduledDate)})`);
    const more = newlyBefore.length > 3 ? ` and ${newlyBefore.length - 3} more` : '';
    lines.push(`${newlyBefore.length === 1 ? 'One obligation now falls' : `${newlyBefore.length} obligations now fall`} due before the funds arrive: ${names.join(', ')}${more}.`);
  }

  const netDiff = scenario.transferNetMinor - baseline.transferNetMinor;
  if (netDiff !== 0 && scenario.transferInHorizon) {
    const reasons: string[] = [];
    if (assumption.sentAmountMinor !== base.sentAmountMinor) reasons.push('a different sent amount');
    if (assumption.feeMinor !== base.feeMinor) reasons.push('a different fee');
    if (assumption.exchangeRate !== base.exchangeRate) reasons.push('an assumed exchange rate');
    lines.push(
      `With ${reasons.join(', ') || 'these assumptions'}, the household would receive ${f.money(scenario.transferNetMinor)} instead of ${f.money(baseline.transferNetMinor)} (${netDiff > 0 ? '+' : '−'}${f.money(Math.abs(netDiff))}).`,
    );
  }

  if (scenario.shortfallMinor > 0) {
    const first = scenario.atRisk[0];
    const tempo = scenario.transferInHorizon && first && first.date < scenario.transferDate ? 'temporary ' : '';
    lines.push(
      first
        ? `${first.label} is due on ${f.date(first.scheduledDate)}${scenario.transferInHorizon && first.date < scenario.transferDate ? ' before the transfer arrives' : ''}, so the plan shows a ${tempo}shortfall of up to ${f.money(scenario.shortfallMinor)} (lowest point on ${f.date(scenario.lowestBalanceDate)}).`
        : `The plan shows a shortfall of up to ${f.money(scenario.shortfallMinor)}.`,
    );
    lines.push(`${scenario.obligationsCovered} of ${scenario.obligationsTotal} obligations can be paid on time from cash on hand${baseline.shortfallMinor === 0 ? `, compared with all ${baseline.obligationsTotal} in the baseline` : ''}.`);
  } else {
    lines.push(`All ${scenario.obligationsTotal} obligations in the next ${horizonDays} days can still be paid on time from cash on hand.`);
  }

  if (scenario.savingsPlannedMinor > 0) {
    const sDiff = scenario.savingsCoveredMinor - baseline.savingsCoveredMinor;
    lines.push(
      scenario.savingsCoveredMinor >= scenario.savingsPlannedMinor
        ? `The planned savings of ${f.money(scenario.savingsPlannedMinor)} can still be set aside.`
        : scenario.savingsCoveredMinor === 0
          ? `The planned savings deposit of ${f.money(scenario.savingsPlannedMinor)} could not be made on schedule because there is no cash on hand on that date.`
          : `Only ${f.money(scenario.savingsCoveredMinor)} of the planned ${f.money(scenario.savingsPlannedMinor)} savings could be set aside on schedule${sDiff < 0 ? ` (${f.money(Math.abs(sDiff))} less than the baseline)` : ''}.`,
    );
  }

  const endDiff = scenario.projectedEndMinor - baseline.projectedEndMinor;
  const skippedSavings = baseline.savingsCoveredMinor - scenario.savingsCoveredMinor;
  lines.push(
    `Projected balance on ${f.date(scenario.horizonEnd)}: ${f.money(scenario.projectedEndMinor)}${endDiff !== 0 ? ` (${endDiff > 0 ? '+' : '−'}${f.money(Math.abs(endDiff))} vs baseline)` : ' (same as baseline)'}${
      endDiff > 0 && skippedSavings > 0 ? ' — higher only because the savings deposit was not made, not because the household is better off' : ''
    }.`,
  );
  return lines;
}

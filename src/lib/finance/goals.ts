import type { ISODate, SavingsGoal } from '@/types/domain';
import { addMonths, daysBetween } from '@/lib/dates';
import { minorFactor } from '@/lib/money';

export type GoalHealth = 'achieved' | 'on-track' | 'needs-adjustment' | 'past-due' | 'archived';

export interface GoalProgress {
  /** Actual percentage (may exceed 100). */
  percent: number;
  /** Percentage capped at 100 for visual progress. */
  percentVisual: number;
  remainingMinor: number;
  monthsLeft: number;
  requiredMonthlyMinor: number;
  /** Positive when the planned contribution is below what is required. */
  monthlyGapMinor: number;
  health: GoalHealth;
  /** Date the goal would be reached at the planned contribution, if it is positive. */
  projectedDate: ISODate | null;
}

const AVG_DAYS_PER_MONTH = 30.44;

export function goalProgress(goal: SavingsGoal, today: ISODate): GoalProgress {
  const target = goal.target.amountMinor;
  const current = goal.current.amountMinor;
  const percent = target > 0 ? (current / target) * 100 : 0;
  const remaining = Math.max(0, target - current);
  const daysLeft = daysBetween(today, goal.targetDate);
  const monthsLeft = daysLeft <= 0 ? 0 : Math.max(1, Math.ceil(daysLeft / AVG_DAYS_PER_MONTH));
  // A monthly plan is rounded up to whole currency units (e.g. ৳6,417 rather than ৳6,416.67).
  const unit = minorFactor(goal.target.currency);
  const required = remaining === 0 ? 0 : monthsLeft === 0 ? remaining : Math.ceil(remaining / monthsLeft / unit) * unit;
  const planned = goal.plannedContribution.amountMinor;
  const gap = Math.max(0, required - planned);
  const projectedDate = remaining === 0 ? today : planned > 0 ? addMonths(today, Math.ceil(remaining / planned)) : null;

  let health: GoalHealth;
  if (goal.status === 'archived') health = 'archived';
  else if (remaining === 0) health = 'achieved';
  else if (daysLeft < 0) health = 'past-due';
  else if (gap > 0) health = 'needs-adjustment';
  else health = 'on-track';

  return {
    percent,
    percentVisual: Math.min(100, Math.max(0, percent)),
    remainingMinor: remaining,
    monthsLeft,
    requiredMonthlyMinor: required,
    monthlyGapMinor: gap,
    health,
    projectedDate,
  };
}

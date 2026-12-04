import { z } from 'zod';
import type { CurrencyCode, SavingsGoal } from '@/types/domain';
import type { GoalInput } from '@/types/api';
import { minorToInput, parseMajorToMinor } from '@/lib/money';
import { addMonths, todayISO } from '@/lib/dates';

const amount = (label: string, allowZero: boolean) =>
  z
    .string()
    .trim()
    .min(1, `Enter the ${label}`)
    .refine((v) => parseMajorToMinor(v, 'BDT') !== null, 'Use numbers only, e.g. 50000')
    .refine((v) => allowZero || (parseMajorToMinor(v, 'BDT') ?? 0) > 0, 'The amount must be more than zero');

export const goalSchema = z
  .object({
    name: z.string().trim().min(2, 'Give the goal a short name').max(60, 'Keep it under 60 characters'),
    target: amount('target amount', false),
    current: amount('amount saved so far (0 if none)', true),
    targetDate: z.string().min(1, 'Choose a target date'),
    planned: amount('planned monthly contribution (0 if none)', true),
    note: z.string().trim().max(240, 'Keep notes under 240 characters'),
  })
  .superRefine((v, ctx) => {
    if (v.targetDate && v.targetDate <= todayISO()) ctx.addIssue({ code: 'custom', path: ['targetDate'], message: 'Choose a date in the future' });
    const t = parseMajorToMinor(v.target, 'BDT');
    const c = parseMajorToMinor(v.current, 'BDT');
    if (t !== null && c !== null && c > t) ctx.addIssue({ code: 'custom', path: ['current'], message: 'Saved so far cannot be more than the target' });
  });

export type GoalFormValues = z.infer<typeof goalSchema>;

export function goalDefaults(g: SavingsGoal | null): GoalFormValues {
  if (!g) return { name: '', target: '', current: '0', targetDate: addMonths(todayISO(), 12), planned: '', note: '' };
  const cur = g.target.currency;
  return {
    name: g.name,
    target: minorToInput(g.target.amountMinor, cur),
    current: minorToInput(g.current.amountMinor, cur),
    targetDate: g.targetDate,
    planned: minorToInput(g.plannedContribution.amountMinor, cur),
    note: g.note ?? '',
  };
}

export function toGoalInput(v: GoalFormValues, currency: CurrencyCode): GoalInput {
  const m = (s: string) => ({ amountMinor: parseMajorToMinor(s, currency) ?? 0, currency });
  return {
    name: v.name.trim(),
    target: m(v.target),
    current: m(v.current),
    targetDate: v.targetDate,
    plannedContribution: m(v.planned),
    note: v.note.trim() || null,
  };
}

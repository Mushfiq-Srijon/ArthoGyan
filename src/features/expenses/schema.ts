import { z } from 'zod';
import type { CurrencyCode, Expense, ExpenseCategory, Recurrence } from '@/types/domain';
import type { ExpenseInput } from '@/types/api';
import { minorToInput, parseMajorToMinor } from '@/lib/money';
import { todayISO } from '@/lib/dates';

export const expenseSchema = z
  .object({
    title: z.string().trim().min(2, 'Give the expense a short name').max(60, 'Keep it under 60 characters'),
    category: z.string().min(1, 'Choose a category'),
    amount: z
      .string()
      .trim()
      .min(1, 'Enter the amount')
      .refine((v) => parseMajorToMinor(v, 'BDT') !== null, 'Use numbers only, e.g. 25000')
      .refine((v) => (parseMajorToMinor(v, 'BDT') ?? 0) > 0, 'The amount must be more than zero'),
    dueDate: z.string().min(1, 'Choose a due date'),
    status: z.enum(['paid', 'unpaid']),
    paidDate: z.string(),
    isRecurring: z.boolean(),
    recurrence: z.enum(['weekly', 'monthly', 'quarterly', 'yearly']),
    note: z.string().trim().max(240, 'Keep notes under 240 characters'),
  })
  .superRefine((v, ctx) => {
    if (v.status === 'paid') {
      if (!v.paidDate) ctx.addIssue({ code: 'custom', path: ['paidDate'], message: 'Enter the date it was paid' });
      else if (v.paidDate > todayISO()) ctx.addIssue({ code: 'custom', path: ['paidDate'], message: 'A paid date cannot be in the future' });
    }
  });

export type ExpenseFormValues = z.infer<typeof expenseSchema>;

export function expenseDefaults(e: Expense | null): ExpenseFormValues {
  if (!e)
    return {
      title: '',
      category: 'groceries',
      amount: '',
      dueDate: todayISO(),
      status: 'unpaid',
      paidDate: '',
      isRecurring: false,
      recurrence: 'monthly',
      note: '',
    };
  return {
    title: e.title,
    category: e.category,
    amount: minorToInput(e.amount.amountMinor, e.amount.currency),
    dueDate: e.dueDate,
    status: e.status,
    paidDate: e.paidDate ?? '',
    isRecurring: e.isRecurring,
    recurrence: e.recurrence ?? 'monthly',
    note: e.note ?? '',
  };
}

export function toExpenseInput(v: ExpenseFormValues, currency: CurrencyCode): ExpenseInput {
  return {
    title: v.title.trim(),
    category: v.category as ExpenseCategory,
    amount: { amountMinor: parseMajorToMinor(v.amount, currency) ?? 0, currency },
    dueDate: v.dueDate,
    status: v.status,
    paidDate: v.status === 'paid' ? v.paidDate : null,
    isRecurring: v.isRecurring,
    recurrence: v.isRecurring ? (v.recurrence as Recurrence) : null,
    note: v.note.trim() || null,
  };
}

export const RECURRENCE_LABEL: Record<Recurrence, string> = {
  weekly: 'Weekly',
  monthly: 'Monthly',
  quarterly: 'Quarterly',
  yearly: 'Yearly',
};

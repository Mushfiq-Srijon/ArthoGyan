import { useMutation, useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { services } from '@/services';
import { qk } from '@/hooks/queryKeys';
import { useInvalidateRecords } from '@/hooks/useHousehold';
import type { ExpenseInput } from '@/types/api';
import type { Expense, ISODate } from '@/types/domain';

export function useExpenses() {
  return useQuery({ queryKey: qk.expenses, queryFn: () => services.expenses.list() });
}

export function useSaveExpense() {
  const invalidate = useInvalidateRecords();
  return useMutation({
    mutationFn: ({ id, input }: { id?: string; input: ExpenseInput }) => (id ? services.expenses.update(id, input) : services.expenses.create(input)),
    onSuccess: async (e, vars) => {
      await invalidate();
      toast.success(vars.id ? 'Bill changed' : 'Bill saved', {
        description: e.status === 'paid' ? `${e.title}: marked as paid and taken off the money available now.` : `${e.title}: added to “Bills due soon”. Press “Paid” when you pay it.`,
      });
    },
    onError: () => toast.error('The bill could not be saved', { description: 'Nothing was changed. Please try again.' }),
  });
}

export function useDeleteExpense() {
  const invalidate = useInvalidateRecords();
  return useMutation({
    mutationFn: (id: string) => services.expenses.remove(id),
    onSuccess: async () => {
      await invalidate();
      toast.success('Bill deleted', { description: 'All totals have been updated.' });
    },
    onError: () => toast.error('The bill could not be deleted', { description: 'Nothing was changed. Please try again.' }),
  });
}

/** Marks an obligation as paid, with an undo action in the confirmation toast. */
export function useMarkPaid() {
  const invalidate = useInvalidateRecords();
  return useMutation({
    mutationFn: ({ expense, date }: { expense: Expense; date: ISODate }) => services.expenses.markPaid(expense.id, date),
    onSuccess: async (_e, { expense }) => {
      await invalidate();
      toast.success(`${expense.title} marked as paid`, {
        description: 'Pressed by mistake? Press Undo.',
        action: {
          label: 'Undo',
          onClick: async () => {
            await services.expenses.update(expense.id, { status: 'unpaid', paidDate: null });
            await invalidate();
          },
        },
      });
    },
    onError: () => toast.error('Could not mark the expense as paid'),
  });
}

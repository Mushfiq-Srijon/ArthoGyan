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
      toast.success(vars.id ? 'Expense updated' : 'Expense added', { description: `${e.title} · ${e.status === 'paid' ? 'paid' : 'planned obligation'}` });
    },
    onError: () => toast.error('The expense could not be saved', { description: 'Nothing was changed. Please try again.' }),
  });
}

export function useDeleteExpense() {
  const invalidate = useInvalidateRecords();
  return useMutation({
    mutationFn: (id: string) => services.expenses.remove(id),
    onSuccess: async () => {
      await invalidate();
      toast.success('Expense deleted');
    },
    onError: () => toast.error('The expense could not be deleted'),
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

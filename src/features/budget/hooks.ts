import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { services } from '@/services';
import { qk } from '@/hooks/queryKeys';
import type { BudgetInput } from '@/types/api';
import type { MonthKey } from '@/types/domain';
import { formatMonth } from '@/lib/format';

export function useBudget(period: MonthKey) {
  return useQuery({ queryKey: qk.budget(period), queryFn: () => services.budgets.get(period) });
}

export function useSaveBudget() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ period, input }: { period: MonthKey; input: BudgetInput }) => services.budgets.save(period, input),
    onSuccess: async (b) => {
      await Promise.all([qc.invalidateQueries({ queryKey: ['budget'] }), qc.invalidateQueries({ queryKey: ['dashboard'] })]);
      toast.success(`Plan for ${formatMonth(b.period)} saved`, { description: 'Dashboard and reports now use these allocations.' });
    },
    onError: () => toast.error('The plan could not be saved', { description: 'Your allocations were not changed.' }),
  });
}

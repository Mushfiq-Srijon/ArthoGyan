import { useQuery } from '@tanstack/react-query';
import { services } from '@/services';
import { qk } from '@/hooks/queryKeys';

export function useExpenses() {
  return useQuery({ queryKey: qk.expenses, queryFn: () => services.expenses.list() });
}

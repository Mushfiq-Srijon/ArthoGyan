import { useQuery } from '@tanstack/react-query';
import { services } from '@/services';
import { qk } from '@/hooks/queryKeys';

export function useRemittances() {
  return useQuery({ queryKey: qk.remittances, queryFn: () => services.remittances.list() });
}

import { useQuery } from '@tanstack/react-query';
import { services } from '@/services';
import { qk } from '@/hooks/queryKeys';
import type { MonthKey } from '@/types/domain';

export function useDashboard(period: MonthKey) {
  return useQuery({ queryKey: qk.dashboard(period), queryFn: () => services.dashboard.getSummary(period) });
}

import { useMutation, useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { services } from '@/services';
import { qk } from '@/hooks/queryKeys';
import { useInvalidateRecords } from '@/hooks/useHousehold';
import type { RemittanceInput } from '@/types/api';

export function useRemittances() {
  return useQuery({ queryKey: qk.remittances, queryFn: () => services.remittances.list() });
}

export function useSaveRemittance() {
  const invalidate = useInvalidateRecords();
  return useMutation({
    mutationFn: ({ id, input }: { id?: string; input: RemittanceInput }) =>
      id ? services.remittances.update(id, input) : services.remittances.create(input),
    onSuccess: async (r, vars) => {
      await invalidate();
      toast.success(vars.id ? 'Transfer changed' : 'Transfer saved', {
        description:
          r.status === 'received'
            ? `${r.senderLabel}: it is now counted in “Money available now” on your Dashboard.`
            : `${r.senderLabel}: shown as “still coming”. It will be counted when you mark it Received.`,
      });
    },
    onError: () => toast.error('The transfer could not be saved', { description: 'Nothing was changed. Please try again.' }),
  });
}

export function useDeleteRemittance() {
  const invalidate = useInvalidateRecords();
  return useMutation({
    mutationFn: (id: string) => services.remittances.remove(id),
    onSuccess: async () => {
      await invalidate();
      toast.success('Transfer deleted', { description: 'All totals have been updated.' });
    },
    onError: () => toast.error('The transfer could not be deleted'),
  });
}

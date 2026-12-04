import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { services } from '@/services';

/** Restores the seeded demo household and refreshes every screen. */
export function useResetDemo() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => services.settings.resetDemo(),
    onSuccess: async () => {
      await qc.invalidateQueries();
      toast.success('Demo data restored', { description: 'The sample household is back to its original state.' });
    },
    onError: () => toast.error('Could not reset the demo data'),
  });
}

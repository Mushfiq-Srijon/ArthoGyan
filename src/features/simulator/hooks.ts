import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { services } from '@/services';
import { qk } from '@/hooks/queryKeys';
import type { SaveScenarioRequest } from '@/types/api';

export function useScenarios() {
  return useQuery({ queryKey: qk.scenarios, queryFn: () => services.scenarios.list() });
}

export function useSaveScenario() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (req: SaveScenarioRequest) => services.scenarios.save(req),
    onSuccess: async (s) => {
      await qc.invalidateQueries({ queryKey: qk.scenarios });
      toast.success(`Scenario “${s.name}” saved`, { description: 'Saved in this browser. Select two or more to compare them.' });
    },
    onError: () => toast.error('The scenario could not be saved'),
  });
}

export function useDeleteScenario() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => services.scenarios.remove(id),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: qk.scenarios });
      toast.success('Scenario deleted');
    },
    onError: () => toast.error('The scenario could not be deleted'),
  });
}

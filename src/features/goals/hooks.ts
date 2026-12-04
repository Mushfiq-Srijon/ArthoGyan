import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { services } from '@/services';
import { qk } from '@/hooks/queryKeys';
import type { GoalInput } from '@/types/api';
import type { SavingsGoal } from '@/types/domain';
import { formatMoney } from '@/lib/format';

export function useGoals() {
  return useQuery({ queryKey: qk.goals, queryFn: () => services.goals.list() });
}

function useInvalidateGoals() {
  const qc = useQueryClient();
  return () => Promise.all([qc.invalidateQueries({ queryKey: qk.goals }), qc.invalidateQueries({ queryKey: ['reports'] })]);
}

export function useSaveGoal() {
  const invalidate = useInvalidateGoals();
  return useMutation({
    mutationFn: ({ id, input }: { id?: string; input: GoalInput }) => (id ? services.goals.update(id, input) : services.goals.create(input)),
    onSuccess: async (g, vars) => {
      await invalidate();
      toast.success(vars.id ? 'Goal updated' : 'Savings goal created', { description: g.name });
    },
    onError: () => toast.error('The goal could not be saved', { description: 'Nothing was changed. Please try again.' }),
  });
}

/** Applies a single field change chosen by the user (e.g. accepting a suggested contribution). */
export function usePatchGoal() {
  const invalidate = useInvalidateGoals();
  return useMutation({
    mutationFn: ({ goal, patch }: { goal: SavingsGoal; patch: Partial<GoalInput>; message: string }) => services.goals.update(goal.id, patch),
    onSuccess: async (_g, { message }) => {
      await invalidate();
      toast.success(message);
    },
    onError: () => toast.error('The goal could not be updated'),
  });
}

export function useArchiveGoal() {
  const invalidate = useInvalidateGoals();
  return useMutation({
    mutationFn: ({ goal, archived }: { goal: SavingsGoal; archived: boolean }) => services.goals.setArchived(goal.id, archived),
    onSuccess: async (g, { archived, goal }) => {
      await invalidate();
      toast.success(archived ? `${g.name} archived` : `${g.name} restored`, {
        action: archived
          ? {
              label: 'Undo',
              onClick: async () => {
                await services.goals.setArchived(goal.id, false);
                await invalidate();
              },
            }
          : undefined,
      });
    },
    onError: () => toast.error('The goal could not be updated'),
  });
}

export function useDeleteGoal() {
  const invalidate = useInvalidateGoals();
  return useMutation({
    mutationFn: (id: string) => services.goals.remove(id),
    onSuccess: async () => {
      await invalidate();
      toast.success('Goal deleted');
    },
    onError: () => toast.error('The goal could not be deleted'),
  });
}

export function useRecordContribution() {
  const invalidate = useInvalidateGoals();
  return useMutation({
    mutationFn: ({ goal, amountMinor }: { goal: SavingsGoal; amountMinor: number }) => services.goals.recordContribution(goal.id, amountMinor),
    onSuccess: async (g, { amountMinor }) => {
      await invalidate();
      toast.success(`Recorded ${formatMoney({ amountMinor, currency: g.current.currency })} for ${g.name}`, {
        description: 'This updates your plan only — ArthoGyan does not hold or move money.',
      });
    },
    onError: () => toast.error('The contribution could not be recorded'),
  });
}

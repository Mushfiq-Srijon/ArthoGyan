import { useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { services } from '@/services';
import { qk } from '@/hooks/queryKeys';
import { useCashPosition } from '@/hooks/useCashPosition';
import { useFormat } from '@/hooks/useHousehold';
import { useGoals } from '@/features/goals/hooks';
import { useBudget } from '@/features/budget/hooks';
import { useScenarios } from '@/features/simulator/hooks';
import type { AssistantMessageRequest } from '@/types/api';
import type { AssistantConversation } from '@/types/domain';
import { buildAssistantFacts } from './facts';

export function useConversations() {
  return useQuery({ queryKey: qk.conversations, queryFn: () => services.assistant.listConversations() });
}

export function useSendMessage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (req: AssistantMessageRequest) => services.assistant.sendMessage(req),
    onSuccess: ({ conversation }) => {
      qc.setQueryData<AssistantConversation[]>(qk.conversations, (list = []) => [conversation, ...list.filter((c) => c.id !== conversation.id)]);
    },
    onError: () => toast.error('The message could not be sent', { description: 'Please try again.' }),
  });
}

export function useDeleteConversation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => services.assistant.deleteConversation(id),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: qk.conversations });
      toast.success('Conversation deleted');
    },
    onError: () => toast.error('The conversation could not be deleted'),
  });
}

/** Deterministic household facts the assistant may explain, built from the shared record queries. */
export function useAssistantFacts() {
  const cash = useCashPosition();
  const { thisMonth } = useFormat();
  const goals = useGoals();
  const budget = useBudget(thisMonth);
  const scenarios = useScenarios();

  const ready = cash.ready && goals.data !== undefined && budget.data !== undefined && scenarios.data !== undefined;
  const facts = useMemo(() => {
    if (!ready || !cash.ready) return null;
    return buildAssistantFacts({
      today: cash.today,
      currency: cash.currency,
      inputs30: cash.inputsFor(30),
      remittances: cash.remittances,
      goals: goals.data ?? [],
      budget: budget.data ?? null,
      scenarios: scenarios.data ?? [],
    });
  }, [ready, cash, goals.data, budget.data, scenarios.data]);

  return { facts, isError: cash.isError || goals.isError || budget.isError || scenarios.isError };
}

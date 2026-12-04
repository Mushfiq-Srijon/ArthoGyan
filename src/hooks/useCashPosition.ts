import { useMemo } from 'react';
import { useHouseholdContext } from './useHousehold';
import { useRemittances } from '@/features/remittances/hooks';
import { useExpenses } from '@/features/expenses/hooks';
import { availableBalance } from '@/lib/finance/ledger';
import type { ScenarioInputs } from '@/lib/finance/scenario';
import { todayISO } from '@/lib/dates';

/** Household cash position and simulator inputs derived from the shared record queries. */
export function useCashPosition() {
  const ctx = useHouseholdContext();
  const rem = useRemittances();
  const exp = useExpenses();
  const today = todayISO();

  return useMemo(() => {
    const ready = Boolean(ctx.data && rem.data && exp.data);
    if (!ready) return { ready: false as const, isError: ctx.isError || rem.isError || exp.isError };
    const household = ctx.data!;
    const currency = household.household.baseCurrency;
    const available = availableBalance(household.openingBalance, household.openingBalanceDate, rem.data!, exp.data!, today);
    const inputsFor = (horizonDays: number): ScenarioInputs => ({
      today,
      horizonDays,
      currency,
      startingBalanceMinor: available.amountMinor,
      remittances: rem.data!,
      expenses: exp.data!,
    });
    return {
      ready: true as const,
      isError: false,
      today,
      currency,
      available,
      household,
      remittances: rem.data!,
      expenses: exp.data!,
      inputsFor,
    };
  }, [ctx.data, rem.data, exp.data, ctx.isError, rem.isError, exp.isError, today]);
}

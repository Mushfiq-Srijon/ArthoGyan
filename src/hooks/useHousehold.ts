import { useCallback, useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { services } from '@/services';
import { qk, RECORD_DEPENDENT_ROOTS } from './queryKeys';
import { toast } from 'sonner';
import type { AppSettings, CurrencyCode, Household, ISODate, Money, MonthKey } from '@/types/domain';
import type { SettingsPatch } from '@/types/api';
import { DEFAULT_SETTINGS } from '@/data/seed';
import { formatDate, formatMoney, formatMonth, type FormatPrefs, type MoneyFormatOptions } from '@/lib/format';
import { monthKey, todayISO } from '@/lib/dates';

export function useHouseholdContext() {
  return useQuery({ queryKey: qk.household, queryFn: () => services.household.getContext(), staleTime: 60_000 });
}

export function useSettings() {
  return useQuery({ queryKey: qk.settings, queryFn: () => services.settings.get(), staleTime: Infinity });
}

export function useUpdateSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (patch: SettingsPatch) => services.settings.update(patch),
    onMutate: async (patch) => {
      await qc.cancelQueries({ queryKey: qk.settings });
      const prev = qc.getQueryData<AppSettings>(qk.settings);
      if (prev) qc.setQueryData<AppSettings>(qk.settings, { ...prev, ...patch });
      return { prev };
    },
    onError: (_e, _p, ctx) => {
      if (ctx?.prev) qc.setQueryData(qk.settings, ctx.prev);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: qk.settings }),
  });
}

export function useUpdateHousehold() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (patch: Partial<Pick<Household, 'name' | 'city'>>) => services.household.updateHousehold(patch),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: qk.household });
      toast.success('Household profile saved');
    },
    onError: () => toast.error('The profile could not be saved'),
  });
}

/** Invalidates every query derived from household records so totals reconcile everywhere. */
export function useInvalidateRecords() {
  const qc = useQueryClient();
  return useCallback(
    () => Promise.all(RECORD_DEPENDENT_ROOTS.map((root) => qc.invalidateQueries({ queryKey: [root] }))),
    [qc],
  );
}

export interface Formatters {
  prefs: FormatPrefs;
  currency: CurrencyCode;
  today: ISODate;
  thisMonth: MonthKey;
  money: (m: Money, opts?: MoneyFormatOptions) => string;
  /** Formats minor units in the household base currency. */
  base: (minor: number, opts?: MoneyFormatOptions) => string;
  date: (d: ISODate, style?: 'short' | 'long' | 'day') => string;
  month: (k: MonthKey, style?: 'long' | 'short') => string;
}

/** Locale-aware formatters bound to the user's settings and the household base currency. */
export function useFormat(): Formatters {
  const settings = useSettings().data ?? DEFAULT_SETTINGS;
  const household = useHouseholdContext().data;
  const currency = household?.household.baseCurrency ?? 'BDT';
  const today = todayISO();
  return useMemo(() => {
    const prefs: FormatPrefs = {
      numberLocale: settings.numberLocale,
      currencyDisplay: settings.currencyDisplay,
      dateFormat: settings.dateFormat,
    };
    return {
      prefs,
      currency,
      today,
      thisMonth: monthKey(today),
      money: (m, opts) => formatMoney(m, prefs, opts),
      base: (minor, opts) => formatMoney({ amountMinor: minor, currency }, prefs, opts),
      date: (d, style) => formatDate(d, prefs, style),
      month: (k, style) => formatMonth(k, style),
    };
  }, [settings.numberLocale, settings.currencyDisplay, settings.dateFormat, currency, today]);
}

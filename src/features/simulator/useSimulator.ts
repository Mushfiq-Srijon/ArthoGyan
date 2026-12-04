import { useCallback, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { Remittance } from '@/types/domain';
import { useCashPosition } from '@/hooks/useCashPosition';
import { useFormat } from '@/hooks/useHousehold';
import { isPending } from '@/lib/finance/ledger';
import { baselineAssumption, explainScenario, projectScenario, type ScenarioResult, type TransferAssumption } from '@/lib/finance/scenario';

export type Horizon = 30 | 45 | 60;

export interface Preset {
  id: string;
  label: string;
  description: string;
  apply: (base: TransferAssumption) => TransferAssumption;
}

/** Scenario presets for the judging demo. Each is applied relative to the baseline, never stacked. */
export const PRESETS: Preset[] = [
  { id: 'late-7', label: '1 week late', description: 'Same amount, 7 days later', apply: (b) => ({ ...b, delayDays: 7 }) },
  { id: 'late-14', label: '2 weeks late', description: 'Same amount, 14 days later', apply: (b) => ({ ...b, delayDays: 14 }) },
  { id: 'smaller', label: '25% smaller', description: 'Arrives on time, 75% of the amount', apply: (b) => ({ ...b, sentAmountMinor: Math.round(b.sentAmountMinor * 0.75) }) },
  {
    id: 'late-smaller',
    label: 'Late and smaller',
    description: '10 days late and 80% of the amount',
    apply: (b) => ({ ...b, delayDays: 10, sentAmountMinor: Math.round(b.sentAmountMinor * 0.8) }),
  },
  { id: 'fee', label: 'Higher fee', description: 'Transfer fee doubles', apply: (b) => ({ ...b, feeMinor: b.feeMinor > 0 ? b.feeMinor * 2 : 2500 }) },
];

export function sameAssumption(a: TransferAssumption, b: TransferAssumption) {
  return a.remittanceId === b.remittanceId && a.sentAmountMinor === b.sentAmountMinor && a.feeMinor === b.feeMinor && a.exchangeRate === b.exchangeRate && a.delayDays === b.delayDays;
}

export interface SimulatorState {
  ready: boolean;
  isError: boolean;
  pending: Remittance[];
  transfer: Remittance | null;
  base: TransferAssumption | null;
  assumption: TransferAssumption | null;
  horizon: Horizon;
  baseline: ScenarioResult | null;
  scenario: ScenarioResult | null;
  explanation: string[];
  isModified: boolean;
  activePreset: string | null;
  startingBalanceMinor: number;
  selectTransfer: (id: string) => void;
  update: (patch: Partial<TransferAssumption>) => void;
  applyPreset: (p: Preset) => void;
  setHorizon: (h: Horizon) => void;
  reset: () => void;
  load: (a: TransferAssumption, horizon: number) => boolean;
}

export function useSimulator(): SimulatorState {
  const cash = useCashPosition();
  const fmt = useFormat();
  const [params, setParams] = useSearchParams();
  const [horizon, setHorizon] = useState<Horizon>(30);
  /** Overrides keyed by transfer so switching transfers keeps each one's edits. */
  const [overrides, setOverrides] = useState<Record<string, TransferAssumption>>({});

  const pending = useMemo(
    () => (cash.ready ? cash.remittances.filter(isPending).sort((a, b) => (a.expectedDate < b.expectedDate ? -1 : 1)) : []),
    [cash],
  );
  const requested = params.get('transfer');
  const transfer = pending.find((r) => r.id === requested) ?? pending[0] ?? null;
  const base = useMemo(() => (transfer ? baselineAssumption(transfer) : null), [transfer]);
  const assumption = transfer && base ? (overrides[transfer.id] ?? base) : null;

  const baseline = useMemo(() => (cash.ready && base ? projectScenario(cash.inputsFor(horizon), base) : cash.ready ? projectScenario(cash.inputsFor(horizon), null) : null), [cash, base, horizon]);
  const scenario = useMemo(() => (cash.ready && assumption ? projectScenario(cash.inputsFor(horizon), assumption) : baseline), [cash, assumption, horizon, baseline]);

  const explanation = useMemo(() => {
    if (!baseline || !scenario || !assumption || !base) return [];
    return explainScenario(baseline, scenario, assumption, base, horizon, { money: (m) => fmt.base(m), date: (d) => fmt.date(d) });
  }, [baseline, scenario, assumption, base, horizon, fmt]);

  const selectTransfer = useCallback(
    (id: string) =>
      setParams(
        (p) => {
          p.set('transfer', id);
          return p;
        },
        { replace: true },
      ),
    [setParams],
  );

  const update = useCallback(
    (patch: Partial<TransferAssumption>) => {
      if (!transfer || !base) return;
      setOverrides((o) => ({ ...o, [transfer.id]: { ...(o[transfer.id] ?? base), ...patch } }));
    },
    [transfer, base],
  );

  const applyPreset = useCallback((p: Preset) => base && transfer && setOverrides((o) => ({ ...o, [transfer.id]: p.apply(base) })), [base, transfer]);

  const reset = useCallback(() => {
    if (!transfer) return;
    setOverrides((o) => {
      const next = { ...o };
      delete next[transfer.id];
      return next;
    });
  }, [transfer]);

  const load = useCallback(
    (a: TransferAssumption, h: number) => {
      if (!pending.some((r) => r.id === a.remittanceId)) return false;
      selectTransfer(a.remittanceId);
      setOverrides((o) => ({ ...o, [a.remittanceId]: a }));
      setHorizon(([30, 45, 60] as const).find((x) => x === h) ?? 30);
      return true;
    },
    [pending, selectTransfer],
  );

  const isModified = Boolean(assumption && base && !sameAssumption(assumption, base));
  const activePreset = base && assumption ? (PRESETS.find((p) => sameAssumption(p.apply(base), assumption))?.id ?? null) : null;

  return {
    ready: cash.ready,
    isError: cash.isError,
    pending,
    transfer,
    base,
    assumption,
    horizon,
    baseline,
    scenario,
    explanation,
    isModified,
    activePreset,
    startingBalanceMinor: cash.ready ? cash.available.amountMinor : 0,
    selectTransfer,
    update,
    applyPreset,
    setHorizon,
    reset,
    load,
  };
}

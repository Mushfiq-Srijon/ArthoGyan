import { AnimatePresence, motion } from 'motion/react';
import { CircleCheck, Columns2, TriangleAlert } from 'lucide-react';
import type { ReactNode } from 'react';
import { Card, CardHeader } from '@/components/ui/Card';
import { TrustLabel } from '@/components/ui/Badge';
import { useFormat } from '@/hooks/useHousehold';
import type { ScenarioResult } from '@/lib/finance/scenario';
import { cn } from '@/lib/cn';

/** Headline result: shortfall or "still covered", animated whenever the outcome changes. */
export function VerdictBanner({ scenario, isModified, compact }: { scenario: ScenarioResult; isModified: boolean; compact?: boolean }) {
  const { base, date } = useFormat();
  const short = scenario.shortfallMinor > 0;
  const key = `${short}-${scenario.shortfallMinor}-${scenario.obligationsCovered}`;
  if (compact) {
    return (
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={key}
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          role="status"
          className={cn(
            'flex items-center gap-2.5 rounded-2xl border px-3.5 py-2.5 shadow-md backdrop-blur',
            short ? 'border-caution/40 bg-caution-soft' : 'border-positive/35 bg-positive-soft',
          )}
        >
          <span className={cn('shrink-0', short ? 'text-caution' : 'text-positive')} aria-hidden>
            {short ? <TriangleAlert className="size-5" /> : <CircleCheck className="size-5" />}
          </span>
          <p className="min-w-0 flex-1 text-[14px] font-semibold leading-5 text-fg">
            {short ? `Money runs short by ${base(scenario.shortfallMinor)}` : 'Every bill can be paid on time'}
            <span className="block text-xs font-medium text-fg-muted">
              {isModified ? 'What if' : 'Normal plan'} · {scenario.obligationsCovered} of {scenario.obligationsTotal} bills on time
            </span>
          </p>
        </motion.div>
      </AnimatePresence>
    );
  }
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={key}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -6 }}
        transition={{ duration: 0.22 }}
        role="status"
        className={cn(
          'flex items-start gap-3 rounded-card border p-4 sm:p-5',
          short ? 'border-caution/35 bg-caution-soft' : 'border-positive/30 bg-positive-soft',
        )}
      >
        <span className={cn('grid size-10 shrink-0 place-items-center rounded-xl bg-surface shadow-xs', short ? 'text-caution' : 'text-positive')} aria-hidden>
          {short ? <TriangleAlert className="size-5" /> : <CircleCheck className="size-5" />}
        </span>
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-2 font-display text-[17px] font-semibold leading-6 text-fg">
            {short
              ? `Money would run short by up to ${base(scenario.shortfallMinor)} for a while`
              : 'Every bill can still be paid on time'}
            <TrustLabel>{isModified ? 'What if' : 'Normal plan'}</TrustLabel>
          </p>
          <p className="mt-1 text-[13px] leading-5 text-fg-muted">
            {short
              ? `${scenario.obligationsCovered} of ${scenario.obligationsTotal} bills can be paid on time. Money first runs out on ${date(scenario.firstShortfallDate ?? scenario.lowestBalanceDate)}, before the transfer arrives.`
              : `All ${scenario.obligationsTotal} bills in this period can be paid on their due dates. The lowest point is ${base(scenario.lowestBalanceMinor)} on ${date(scenario.lowestBalanceDate)}.`}
          </p>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}

interface Row {
  label: string;
  baseline: ReactNode;
  scenario: ReactNode;
  delta?: { value: number; goodWhenPositive: boolean; format: (n: number) => string; neutral?: boolean; note?: string } | null;
  emphasis?: boolean;
}

function Delta({ value, goodWhenPositive, format, neutral, note }: NonNullable<Row['delta']>) {
  if (value === 0) return <span className="text-xs text-fg-subtle">No change</span>;
  const good = goodWhenPositive ? value > 0 : value < 0;
  return (
    <motion.span
      key={value}
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      title={note}
      className={cn(
        'tabular inline-flex rounded-full px-2 py-0.5 text-xs font-semibold',
        neutral ? 'bg-neutral-soft text-fg-muted' : good ? 'bg-positive-soft text-positive' : 'bg-caution-soft text-caution',
      )}
    >
      {format(value)}
      {note && <span className="sr-only"> ({note})</span>}
    </motion.span>
  );
}

export function ComparisonPanel({ baseline, scenario, horizon }: { baseline: ScenarioResult; scenario: ScenarioResult; horizon: number }) {
  const { base, date } = useFormat();
  const signed = (n: number) => base(n, { signed: true });
  const skippedSavings = scenario.projectedEndMinor > baseline.projectedEndMinor && scenario.savingsCoveredMinor < baseline.savingsCoveredMinor;
  const transferDate = (r: ScenarioResult) => (r.transferInHorizon ? date(r.transferDate) : `After window (${date(r.transferDate)})`);

  const rows: Row[] = [
    { label: 'Transfer arrives', baseline: transferDate(baseline), scenario: transferDate(scenario), delta: null },
    {
      label: 'Net amount received',
      baseline: base(baseline.transferNetMinor),
      scenario: base(scenario.transferNetMinor),
      delta: { value: scenario.transferNetMinor - baseline.transferNetMinor, goodWhenPositive: true, format: signed },
    },
    {
      label: 'Bills paid on time',
      baseline: `${baseline.obligationsCovered} of ${baseline.obligationsTotal}`,
      scenario: `${scenario.obligationsCovered} of ${scenario.obligationsTotal}`,
      delta: { value: scenario.obligationsCovered - baseline.obligationsCovered, goodWhenPositive: true, format: (n) => `${n > 0 ? '+' : ''}${n}` },
    },
    {
      label: 'Lowest money on hand',
      baseline: `${base(baseline.lowestBalanceMinor)} · ${date(baseline.lowestBalanceDate, 'day')}`,
      scenario: `${base(scenario.lowestBalanceMinor)} · ${date(scenario.lowestBalanceDate, 'day')}`,
      delta: { value: scenario.lowestBalanceMinor - baseline.lowestBalanceMinor, goodWhenPositive: true, format: signed },
    },
    {
      label: 'Money missing (shortfall)',
      baseline: baseline.shortfallMinor ? base(baseline.shortfallMinor) : 'None',
      scenario: scenario.shortfallMinor ? base(scenario.shortfallMinor) : 'None',
      delta: { value: scenario.shortfallMinor - baseline.shortfallMinor, goodWhenPositive: false, format: signed },
      emphasis: true,
    },
    {
      label: 'Savings put aside on time',
      baseline: `${base(baseline.savingsCoveredMinor)} of ${base(baseline.savingsPlannedMinor)}`,
      scenario: `${base(scenario.savingsCoveredMinor)} of ${base(scenario.savingsPlannedMinor)}`,
      delta: { value: scenario.savingsCoveredMinor - baseline.savingsCoveredMinor, goodWhenPositive: true, format: signed },
    },
    {
      label: `Money left after ${horizon} days`,
      baseline: base(baseline.projectedEndMinor),
      scenario: base(scenario.projectedEndMinor),
      delta: {
        value: scenario.projectedEndMinor - baseline.projectedEndMinor,
        goodWhenPositive: true,
        format: signed,
        ...(skippedSavings
          ? { neutral: true, note: 'Higher only because the savings deposit was not made' }
          : {}),
      },
      emphasis: true,
    },
  ];

  return (
    <Card>
      <CardHeader icon={<Columns2 />} title="Normal plan vs What if" description={`Starting from ${base(baseline.startingBalanceMinor)} you have today · next ${horizon} days`} />
      <div className="px-2 pb-3 pt-3 sm:px-3">
        <div className="hidden grid-cols-[minmax(0,1.3fr)_1fr_1fr_110px] gap-3 px-3 pb-2 text-xs font-medium text-fg-subtle md:grid">
          <span>Measure</span>
          <span>Normal plan</span>
          <span>What if</span>
          <span className="text-right">Change</span>
        </div>
        <ul className="divide-y divide-line">
          {rows.map((r) => (
            <li key={r.label} className={cn('grid gap-x-3 gap-y-1 px-3 py-3 md:grid-cols-[minmax(0,1.3fr)_1fr_1fr_110px] md:items-center', r.emphasis && 'md:bg-surface-2/40')}>
              <span className="text-[13px] font-medium text-fg">{r.label}</span>
              <span className="tabular text-[13px] text-fg-muted">
                <span className="mr-1.5 text-[11px] text-fg-subtle md:hidden">Normal</span>
                {r.baseline}
              </span>
              <span className="tabular text-[13px] font-semibold text-fg">
                <span className="mr-1.5 text-[11px] font-normal text-fg-subtle md:hidden">What if</span>
                {r.scenario}
              </span>
              <span className="md:text-right">{r.delta ? <Delta {...r.delta} /> : null}</span>
            </li>
          ))}
        </ul>
      </div>
    </Card>
  );
}

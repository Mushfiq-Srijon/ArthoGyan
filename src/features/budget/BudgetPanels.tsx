import { motion } from 'motion/react';
import { Equal, Info, Minus, Plus, Scale } from 'lucide-react';
import type { ReactNode } from 'react';
import type { BudgetAllocation, BudgetSummary } from '@/lib/finance/budget';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { TrustLabel } from '@/components/ui/Badge';
import { AnimatedNumber } from '@/components/ui/Display';
import { useFormat } from '@/hooks/useHousehold';
import { Term } from '@/components/help/HelpHint';
import { cn } from '@/lib/cn';
import { ALLOCATION_KINDS } from './allocation';

/** Stacked bar showing how planned income is split; overflow is drawn past the income marker. */
export function AllocationBar({ plan }: { plan: BudgetAllocation }) {
  const { base } = useFormat();
  const allocated = plan.essentialBudget + plan.flexibleBudget + plan.plannedSavings;
  const scale = Math.max(plan.plannedIncome, allocated, 1);
  const incomePct = (plan.plannedIncome / scale) * 100;
  const remainder = plan.plannedIncome - allocated;
  return (
    <div>
      <div className="relative h-4 w-full overflow-hidden rounded-full bg-surface-3" role="img" aria-label={`Allocated ${base(allocated)} of planned income ${base(plan.plannedIncome)}`}>
        <div className="flex h-full">
          {ALLOCATION_KINDS.map((k) => (
            <motion.div
              key={k.key}
              className="h-full first:rounded-l-full"
              style={{ background: k.color }}
              initial={false}
              animate={{ width: `${(plan[k.key] / scale) * 100}%` }}
              transition={{ type: 'spring', stiffness: 220, damping: 30 }}
            />
          ))}
        </div>
        {allocated > plan.plannedIncome && (
          <motion.div
            className="absolute inset-y-0 border-l-2 border-dashed border-negative bg-[repeating-linear-gradient(135deg,transparent_0_4px,rgb(192_54_44/0.25)_4px_8px)]"
            initial={false}
            animate={{ left: `${incomePct}%`, right: 0 }}
          />
        )}
      </div>
      <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-fg-muted">
        {ALLOCATION_KINDS.map((k) => (
          <span key={k.key} className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-full" style={{ background: k.color }} aria-hidden />
            {k.label} <span className="tabular font-medium text-fg">{base(plan[k.key], { compact: true })}</span>
          </span>
        ))}
        <span className={cn('ml-auto font-medium tabular', remainder < 0 ? 'text-negative' : 'text-fg')}>
          {remainder < 0 ? `Over by ${base(-remainder)}` : `Unallocated ${base(remainder)}`}
        </span>
      </div>
    </div>
  );
}

/** Spent (solid) and still-due (hatched) against a planned amount. */
export function SpendBar({ planned, spent, committed, color, label }: { planned: number; spent: number; committed: number; color: string; label: string }) {
  const scale = Math.max(planned, spent + committed, 1);
  return (
    <div className="relative h-2 w-full overflow-hidden rounded-full bg-surface-3" role="img" aria-label={label}>
      <div className="flex h-full">
        <motion.div className="h-full" style={{ background: color }} initial={{ width: 0 }} animate={{ width: `${(spent / scale) * 100}%` }} transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }} />
        <motion.div
          className="h-full opacity-45"
          style={{ background: `repeating-linear-gradient(135deg, ${color} 0 3px, transparent 3px 6px)` }}
          initial={{ width: 0 }}
          animate={{ width: `${(committed / scale) * 100}%` }}
          transition={{ duration: 0.7, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
        />
      </div>
      {planned > 0 && planned < scale && <span className="absolute inset-y-0 w-0.5 bg-fg" style={{ left: `${(planned / scale) * 100}%` }} aria-hidden />}
    </div>
  );
}

function FormulaRow({ sign, label, value, tag, strong }: { sign: 'plus' | 'minus' | 'equals' | null; label: string; value: string; tag?: ReactNode; strong?: boolean }) {
  const Icon = sign === 'plus' ? Plus : sign === 'minus' ? Minus : sign === 'equals' ? Equal : null;
  return (
    <li className={cn('flex items-center gap-3 py-2.5', strong && 'border-t border-line pt-3.5')}>
      <span className="grid size-6 shrink-0 place-items-center rounded-md bg-surface-2 text-fg-subtle" aria-hidden>
        {Icon && <Icon className="size-3.5" />}
      </span>
      <span className={cn('min-w-0 flex-1 text-[13px]', strong ? 'font-semibold text-fg' : 'text-fg-muted')}>
        {label} {tag && <span className="ml-1 align-middle">{tag}</span>}
      </span>
      <span className={cn('tabular text-sm', strong ? 'font-bold text-fg' : 'font-medium text-fg')}>{value}</span>
    </li>
  );
}

export function ProjectionCard({ summary }: { summary: BudgetSummary }) {
  const { base, month } = useFormat();
  const s = summary;
  const paid = s.essentialSpent + s.flexibleSpent + s.savingsSetAside;
  const due = s.essentialCommitted + s.flexibleCommitted + s.savingsCommitted;
  const positive = s.projectedRemainder >= 0;
  return (
    <Card className="overflow-hidden">
      <div className={cn('px-5 pb-5 pt-5 sm:px-6', positive ? 'bg-gradient-to-b from-positive-soft to-transparent' : 'bg-gradient-to-b from-caution-soft to-transparent')}>
        <p className="flex flex-wrap items-center gap-2 text-[15px] font-semibold text-fg">
          Money left at the end of {month(s.period)}
          <span className="text-[13px] font-medium text-fg-muted">
            (<Term k="projected">projected</Term>)
          </span>
        </p>
        <AnimatedNumber
          value={s.projectedRemainder}
          format={(n) => base(n)}
          className={cn('mt-2 block font-display text-[32px] font-bold leading-none tracking-tight', positive ? 'text-fg' : 'text-caution')}
        />
        <p className="mt-2 text-xs leading-5 text-fg-muted">
          {positive
            ? `If expected transfers arrive and every unpaid obligation in ${month(s.period)} is paid, this is what remains.`
            : `Recorded obligations in ${month(s.period)} exceed income received and still expected. Review the simulator to see when the gap appears.`}
        </p>
      </div>
      <CardBody className="pt-1">
        <ul aria-label="How the projection is calculated">
          <FormulaRow sign={null} label="Income received" value={base(s.receivedIncome)} tag={<TrustLabel>Actual</TrustLabel>} />
          <FormulaRow sign="plus" label="Transfers still expected" value={base(s.expectedIncome)} tag={<TrustLabel>Expected</TrustLabel>} />
          <FormulaRow sign="minus" label="Paid so far (incl. savings)" value={base(paid)} tag={<TrustLabel>Actual</TrustLabel>} />
          <FormulaRow sign="minus" label="Unpaid obligations this month" value={base(due)} tag={<TrustLabel>Planned</TrustLabel>} />
          <FormulaRow sign="equals" label="Projected remainder" value={base(s.projectedRemainder)} strong />
        </ul>
      </CardBody>
    </Card>
  );
}

export function BudgetLegend() {
  const items = [
    { tag: 'Planned', text: 'Your allocation for the month. Only changes when you save the plan.' },
    { tag: 'Actual', text: 'Transfers received and expenses marked paid in this month.' },
    { tag: 'Expected', text: 'Transfers not yet received. Never counted as cash before they arrive.' },
    { tag: 'Projected', text: 'Actual plus what is still expected or unpaid in the month.' },
  ];
  return (
    <Card>
      <CardHeader icon={<Info />} title="How to read this plan" as="h3" />
      <CardBody className="pt-3">
        <dl className="space-y-2.5">
          {items.map((i) => (
            <div key={i.tag} className="flex items-start gap-3">
              <dt className="w-[74px] shrink-0 pt-px">
                <TrustLabel>{i.tag}</TrustLabel>
              </dt>
              <dd className="text-xs leading-5 text-fg-muted">{i.text}</dd>
            </div>
          ))}
        </dl>
      </CardBody>
    </Card>
  );
}

export function IncomeCoverage({ summary }: { summary: BudgetSummary }) {
  const { base } = useFormat();
  const planned = summary.plan.plannedIncome;
  const scale = Math.max(planned, summary.projectedIncome, 1);
  return (
    <div className="rounded-2xl border border-line bg-surface-2/50 p-4">
      <p className="flex items-center gap-2 text-[13px] font-medium text-fg">
        <Scale className="size-4 text-fg-subtle" aria-hidden /> Planned vs recorded income
      </p>
      <div className="relative mt-3 h-2 overflow-hidden rounded-full bg-surface-3" role="img" aria-label={`Received ${base(summary.receivedIncome)}, expected ${base(summary.expectedIncome)}, planned ${base(planned)}`}>
        <div className="flex h-full">
          <motion.div className="h-full bg-positive-strong" initial={{ width: 0 }} animate={{ width: `${(summary.receivedIncome / scale) * 100}%` }} transition={{ duration: 0.7 }} />
          <motion.div
            className="h-full bg-[repeating-linear-gradient(135deg,var(--info)_0_3px,transparent_3px_6px)] opacity-70"
            initial={{ width: 0 }}
            animate={{ width: `${(summary.expectedIncome / scale) * 100}%` }}
            transition={{ duration: 0.7, delay: 0.1 }}
          />
        </div>
        {planned > 0 && <span className="absolute inset-y-0 w-0.5 bg-fg" style={{ left: `calc(${(planned / scale) * 100}% - 1px)` }} aria-hidden />}
      </div>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-fg-muted">
        <span>
          <span className="font-medium text-positive">Received</span> {base(summary.receivedIncome)}
        </span>
        <span>
          <span className="font-medium text-info">Expected</span> {base(summary.expectedIncome)}
        </span>
        <span>
          <span className="font-medium text-fg">Planned</span> {base(planned)}
        </span>
      </div>
    </div>
  );
}
